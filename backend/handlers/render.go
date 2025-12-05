package handlers

import (
	"bytes"
	"context"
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
	Code          string `json:"code"`
	Filename      string `json:"filename"`
	Quality       string `json:"quality"` // low, medium, high
	Model         string `json:"model,omitempty"`
	Provider      string `json:"provider,omitempty"`
	OutputType    string `json:"output_type,omitempty"` // "video" or "image"
	IsSocialMedia bool   `json:"is_social_media,omitempty"`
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

	fmt.Printf("Render Request: Filename=%s, Quality=%s, OutputType=%s\n", req.Filename, req.Quality, req.OutputType)

	// Sanitize filename
	filename := sanitizeFilename(req.Filename)
	if filename == "" {
		filename = "animation"
	}

	// Quality settings
	// Quality settings
	qualityFlag := "-qm" // medium
	switch req.Quality {
	case "low":
		qualityFlag = "-ql"
	case "high":
		qualityFlag = "-qh"
	}

	if req.IsSocialMedia {
		// Override quality flag for resolution, but keep quality level (medium/high)
		// Manim allows -r H,W.
		// We'll use -r 1080,1920 for social media.
		// Note: -qm sets 720p. If we pass -r, it overrides resolution.
		// We should append -r 1080,1920.
	}

	isImage := req.OutputType == "image"
	if isImage {
		qualityFlag = "-s" // Save last frame
		// For images, Manim saves to "images" folder inside media_dir usually, or just alongside video if configured.
		// Default structure: media_dir/images/scene_name/GenScene.png
		// But with -o outputFilename, it might behave differently.
		// Let's verify behavior. Usually -s -o filename.png works.
	}

	extension := ".mp4"
	if isImage {
		extension = ".png"
	}

	outputFilename := fmt.Sprintf("%s%s", filename, extension)
	sceneID := uuid.New().String()
	codeFilename := fmt.Sprintf("temp_code/%s.py", sceneID)

	// Use a temp directory for Manim build artifacts to keep generated_videos clean
	tempBuildDir := filepath.Join("temp_code", "build_"+sceneID)
	os.MkdirAll(tempBuildDir, 0755)

	// Cleanup defer
	defer func() {
		os.Remove(codeFilename)
		os.RemoveAll(tempBuildDir) // Remove the temp build dir
	}()

	currentCode := req.Code
	maxRetries := 3

	var lastErrOutput string

	for attempt := 0; attempt < maxRetries; attempt++ {
		// Write code to file
		codeContent := "from manim import *\nimport numpy as np\n\n"
		if req.IsSocialMedia {
			codeContent += "config.pixel_width = 1080\n"
			codeContent += "config.pixel_height = 1920\n"
			codeContent += "config.frame_width = 9.0\n"
			codeContent += "config.frame_height = 16.0\n\n"
		}
		codeContent += currentCode

		err := os.WriteFile(codeFilename, []byte(codeContent), 0644)
		if err != nil {
			json.NewEncoder(w).Encode(RenderResponse{Status: "error", Message: "Failed to write code file: " + err.Error()})
			return
		}

		// Run Manim
		// manim -qm -o output.mp4 --media_dir temp_build_dir temp_code/scene.py GenScene
		manimPath := "manim"

		var args []string
		if req.IsSocialMedia {
			// For social media, we avoid -qm/-qh as they might enforce 16:9 aspect ratio defaults.
			// We set resolution and FPS explicitly.
			fps := "30"
			width := "720"
			height := "1280"

			switch req.Quality {
			case "high":
				fps = "60"
				width = "1080"
				height = "1920"
			case "low":
				fps = "15"
				width = "480"
				height = "854"
			}
			resolution := fmt.Sprintf("%s,%s", width, height)
			args = []string{"--fps", fps, "--resolution", resolution, "--progress_bar", "none", "-o", outputFilename, "--media_dir", tempBuildDir}
		} else {
			args = []string{qualityFlag, "--progress_bar", "none", "-o", outputFilename, "--media_dir", tempBuildDir}
		}

		args = append(args, codeFilename, "GenScene")

		// If image, we use -s (set above) which renders the last frame.
		// We rely on -o to name the file correctly with .png extension.

		fmt.Printf("Running Manim with args: %v\n", args)

		// 5-minute timeout per render attempt to prevent infinite renders
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Minute)
		defer cancel()

		cmd := exec.CommandContext(ctx, manimPath, args...)
		var stdout, stderr bytes.Buffer
		cmd.Stdout = &stdout
		cmd.Stderr = &stderr

		fmt.Printf("Starting render attempt %d/%d for %s...\n", attempt+1, maxRetries, sceneID)
		start := time.Now()
		err = cmd.Run()
		duration := time.Since(start)

		// Check if timeout was triggered
		if ctx.Err() == context.DeadlineExceeded {
			fmt.Printf("Render TIMED OUT after %v (5 min limit exceeded)\n", duration)
			lastErrOutput = "Render timed out after 5 minutes. The scene is too complex - try simplifying 3D surfaces, reducing particle counts, or avoiding .become() in updaters."
			continue
		}

		fmt.Printf("Render finished in %v. Error: %v\n", duration, err)

		if err == nil {
			// Success!
			if isImage {
				// For images, Manim usually outputs to media_dir/images/scene_name/GenScene.png
				// OR if -o is specified, it might put it in media_dir/images/outputFilename

				// We want to move it to generated_videos/images/outputFilename

				// Search in tempBuildDir
				finalPath := filepath.Join("generated_videos", "images", outputFilename)
				found := false

				_ = filepath.Walk(tempBuildDir, func(path string, info os.FileInfo, err error) error {
					if err != nil {
						return err
					}
					if !info.IsDir() && info.Name() == outputFilename {
						os.Rename(path, finalPath)
						found = true
						return filepath.SkipDir
					}
					return nil
				})

				if found {
					json.NewEncoder(w).Encode(RenderResponse{Status: "success", VideoURL: "/images/" + outputFilename})
					return
				}
			} else {
				// Video handling
				// Manim outputs to media_dir/videos/scene_name/quality/outputFilename
				// We want to move it to generated_videos/videos/outputFilename

				finalPath := filepath.Join("generated_videos", "videos", outputFilename)
				found := false

				// Walk the temp build directory to find the output file
				err := filepath.Walk(tempBuildDir, func(path string, info os.FileInfo, err error) error {
					if err != nil {
						return err
					}
					if !info.IsDir() && info.Name() == outputFilename {
						// Found it! Move it.
						os.Rename(path, finalPath)
						found = true
						return filepath.SkipDir // Stop searching
					}
					// Also check for GenScene.mp4 as fallback
					if !info.IsDir() && info.Name() == "GenScene.mp4" {
						os.Rename(path, finalPath)
						found = true
						return filepath.SkipDir
					}
					return nil
				})

				if found {
					generateThumbnail(finalPath, filename)
					json.NewEncoder(w).Encode(RenderResponse{Status: "success", VideoURL: "/videos/" + outputFilename})
					return
				}

				if err != nil {
					fmt.Printf("Error walking temp dir: %v\n", err)
				}
			}
			// If we get here, we couldn't find the file
			fmt.Println("Error: Could not find generated file.")

			// Debug: List files in the temp directory
			fmt.Printf("Listing files in %s:\n", tempBuildDir)
			filepath.Walk(tempBuildDir, func(path string, info os.FileInfo, err error) error {
				if err != nil {
					return err
				}
				fmt.Println(path)
				return nil
			})

			json.NewEncoder(w).Encode(RenderResponse{Status: "error", Message: "Render successful but output file not found"})
			return
		}

		// If failed, try auto-correction
		lastErrOutput = stderr.String()

		// Print full error to terminal for debugging
		fmt.Println("========== MANIM ERROR OUTPUT ==========")
		fmt.Println(lastErrOutput)
		fmt.Println("========================================")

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
