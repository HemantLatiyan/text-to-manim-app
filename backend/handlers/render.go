package handlers

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"text-to-manim/prompts"
	"time"

	"github.com/google/uuid"
)

type RenderRequest struct {
	Code     string `json:"code"`
	Filename string `json:"filename"`
	Quality  string `json:"quality"` // low, medium, high
	Model    string `json:"model,omitempty"`
	Provider string `json:"provider,omitempty"`
}

type RenderResponse struct {
	Status   string `json:"status"`
	VideoURL string `json:"video_url,omitempty"`
	Message  string `json:"message,omitempty"`
}

func HandleRender(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")

	apiKey := r.Header.Get("X-Gemini-Api-Key")
	// Note: apiKey might be empty if user hasn't set it, but we only need it for auto-correction.
	// If render succeeds without error, we don't need it.

	var req RenderRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, `{"error": "Invalid request body"}`, http.StatusBadRequest)
		return
	}

	// Sanitize filename
	filename := sanitizeFilename(req.Filename)
	if filename == "" {
		filename = "animation"
	}

	// Quality settings
	qualityFlag := "-qm" // medium
	qualityFolder := "720p30"
	switch req.Quality {
	case "low":
		qualityFlag = "-ql"
		qualityFolder = "480p15"
	case "high":
		qualityFlag = "-qh"
		qualityFolder = "1080p60"
	}

	outputFilename := fmt.Sprintf("%s.mp4", filename)
	sceneID := uuid.New().String()
	codeFilename := fmt.Sprintf("temp_code/%s.py", sceneID)

	// Cleanup defer
	defer func() {
		os.Remove(codeFilename)
		os.RemoveAll(filepath.Join("generated_videos", "videos", sceneID))
	}()

	currentCode := req.Code
	maxRetries := 3

	var lastErrOutput string

	for attempt := 0; attempt < maxRetries; attempt++ {
		// Write code to file
		err := os.WriteFile(codeFilename, []byte("from manim import *\nimport numpy as np\n\n"+currentCode), 0644)
		if err != nil {
			json.NewEncoder(w).Encode(RenderResponse{Status: "error", Message: "Failed to write code file: " + err.Error()})
			return
		}

		// Run Manim
		// manim -qm -o output.mp4 --media_dir generated_videos temp_code/scene.py GenScene
		manimPath := "manim"

		cmd := exec.Command(manimPath, qualityFlag, "-o", outputFilename, "--media_dir", "generated_videos", codeFilename, "GenScene")
		var stdout, stderr bytes.Buffer
		cmd.Stdout = &stdout
		cmd.Stderr = &stderr

		fmt.Printf("Starting render attempt %d/%d for %s...\n", attempt+1, maxRetries, sceneID)
		start := time.Now()
		err = cmd.Run()
		duration := time.Since(start)
		fmt.Printf("Render finished in %v. Error: %v\n", duration, err)

		if err == nil {
			// Success!
			// Find the file
			// Expected: generated_videos/videos/sceneID/qualityFolder/outputFilename
			expectedPath := filepath.Join("generated_videos", "videos", sceneID, qualityFolder, outputFilename)
			finalPath := filepath.Join("generated_videos", outputFilename)

			if _, err := os.Stat(expectedPath); err == nil {
				os.Rename(expectedPath, finalPath)
				generateThumbnail(finalPath, filename)
				json.NewEncoder(w).Encode(RenderResponse{Status: "success", VideoURL: "/videos/" + outputFilename})
				return
			}

			// Fallback check for GenScene.mp4
			altPath := filepath.Join("generated_videos", "videos", sceneID, qualityFolder, "GenScene.mp4")
			if _, err := os.Stat(altPath); err == nil {
				os.Rename(altPath, finalPath)
				generateThumbnail(finalPath, filename)
				json.NewEncoder(w).Encode(RenderResponse{Status: "success", VideoURL: "/videos/" + outputFilename})
				return
			}
		}

		// If failed, try auto-correction
		lastErrOutput = stderr.String()
		if attempt < maxRetries-1 {
			if apiKey == "" {
				fmt.Println("Cannot auto-correct: No API Key provided")
				break // Cannot fix without key
			}

			fmt.Println("Attempting auto-correction...")
			newCode, fixErr := autoCorrectCode(apiKey, currentCode, lastErrOutput, req.Model, req.Provider)
			if fixErr != nil {
				fmt.Printf("Auto-correction failed: %v\n", fixErr)
			} else {
				currentCode = newCode
				fmt.Println("Applied auto-correction.")
				continue
			}
		}
	}

	json.NewEncoder(w).Encode(RenderResponse{Status: "error", Message: "Render failed after retries. Last error: " + lastErrOutput})
}

func sanitizeFilename(name string) string {
	// Simple sanitization
	return strings.Map(func(r rune) rune {
		if (r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') || (r >= '0' && r <= '9') || r == '-' || r == '_' {
			return r
		}
		return -1
	}, name)
}

func generateThumbnail(videoPath, filename string) {
	thumbnailPath := filepath.Join("generated_videos", "thumbnails", filename+".png")
	// ffmpeg -i video.mp4 -ss 00:00:01.000 -vframes 1 -y thumbnail.png
	cmd := exec.Command("ffmpeg", "-i", videoPath, "-ss", "00:00:01.000", "-vframes", "1", "-y", thumbnailPath)
	if err := cmd.Run(); err != nil {
		fmt.Printf("Error generating thumbnail for %s: %v\n", videoPath, err)
	} else {
		fmt.Printf("Generated thumbnail for %s\n", videoPath)
	}
}

func autoCorrectCode(apiKey, code, errorMsg, modelName, provider string) (string, error) {
	// For now, we'll default to Gemini for auto-correction if provider is not specified or supported for this specific task
	// But ideally we should use the same provider.
	// Since we implemented callGemini, callOpenAI etc in chat.go, we should probably move those to a shared package or duplicate logic.
	// For simplicity in this task, I will keep using Gemini for auto-correction or implement a simple switch if I can access the helper functions.
	// However, the helper functions are in the same package 'handlers', so I can use them!

	fullPrompt := strings.Replace(prompts.ErrorCorrectionPrompt, "{error_message}", errorMsg, 1)
	fullPrompt = strings.Replace(fullPrompt, "{code}", code, 1)
	fullPrompt += "\n\nReturn ONLY the corrected code in JSON format: {\"code\": \"...\"}"

	var responseText string
	var err error

	if provider == "" {
		provider = "google"
	}

	switch provider {
	case "google":
		responseText, err = callGemini(apiKey, fullPrompt, modelName)
	case "openai":
		responseText, err = callOpenAI(apiKey, fullPrompt, modelName)
	case "anthropic":
		responseText, err = callAnthropic(apiKey, fullPrompt, modelName)
	case "deepseek":
		responseText, err = callDeepSeek(apiKey, fullPrompt, modelName)
	default:
		return "", fmt.Errorf("unsupported provider: %s", provider)
	}

	if err != nil {
		return "", err
	}

	// Clean and parse
	content := cleanResponse(responseText)

	var data struct {
		Code string `json:"code"`
	}
	if err := json.Unmarshal([]byte(content), &data); err != nil {
		// Fallback
		return content, nil
	}

	return data.Code, nil
}
