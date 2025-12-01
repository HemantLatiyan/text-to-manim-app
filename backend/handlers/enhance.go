package handlers

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"strings"

	"github.com/google/generative-ai-go/genai"
	"google.golang.org/api/option"
)

type EnhanceRequest struct {
	Prompt     string `json:"prompt"`
	Model      string `json:"model"`       // Optional, default to gemini-2.0-flash
	OutputType string `json:"output_type"` // "video" or "image"
}

type EnhanceResponse struct {
	EnhancedPrompt string `json:"enhanced_prompt"`
}

const EnhanceSystemPromptVideo = `You are an expert at refining prompts for Manim (Mathematical Animation Engine).
Your goal is to take a user's rough idea and expand it into a detailed, precise, and visually appealing description that a Manim code generator can easily understand.

### GUIDELINES:
1.  **Detail & Precision:** Expand on the user's request. Specify colors, positions, and animation types if not provided.
2.  **Overlap Prevention & Safe Area (CRITICAL):**
    *   **Safe Area:** Keep all content within the central 90% of the screen. Use ` + "`" + `buff=1.0` + "`" + ` when placing objects near edges.
    *   Explicitly state that text labels should have background rectangles (e.g., "add a black background rectangle to the label").
    *   Specify that objects should be positioned using 'next_to' with adequate buffering to avoid overlapping.
3.  **Visual Appeal:** Suggest a dark background (default) with vibrant colors (BLUE, YELLOW, GREEN) for elements.
4.  **Structure:** Break the animation down into logical steps (Setup, Animation, Conclusion).
5.  **Output:** Return ONLY the enhanced prompt text. Do not include "Here is the enhanced prompt:" or quotes.

### EXAMPLE:
Input: "projectile motion"
Output: "Create a scene demonstrating projectile motion. 
1. Setup: Draw a white number line for the ground and a vertical axis for height. 
2. Animation: Animate a yellow circle acting as a projectile being launched from the origin at a 45-degree angle. Trace its path with a blue line. 
3. Labels: Add a text label 'Maximum Height' next to the peak of the trajectory. CRITICAL: Add a black background rectangle to this label to ensure it doesn't clash with the grid. 
4. Conclusion: Fade out the projectile but keep the path visible."
`

const EnhanceSystemPromptImage = `You are an expert at refining prompts for Manim (Mathematical Animation Engine) to create static images.
Your goal is to take a user's rough idea and expand it into a detailed, precise, and visually appealing description for a single static frame.

### GUIDELINES:
1.  **Detail & Precision:** Expand on the user's request. Specify colors, positions, and shapes.
2.  **Static Composition:** Focus on the final layout. Do NOT ask for animations (like Create, Write, FadeIn). Use 'add' or 'place' instead.
3.  **Overlap Prevention & Safe Area (CRITICAL):**
    *   **Safe Area:** Keep all content within the central 90% of the screen. Use ` + "`" + `buff=1.0` + "`" + ` when placing objects near edges.
    *   Explicitly state that text labels should have background rectangles.
    *   Specify that objects should be positioned using 'next_to' with adequate buffering.
4.  **Visual Appeal:** Suggest a dark background (default) with vibrant colors.
5.  **Output:** Return ONLY the enhanced prompt text.

### EXAMPLE:
Input: "triangle with angles"
Output: "Create a static scene showing a triangle with labeled angles.
1. Geometry: Draw a large blue triangle in the center.
2. Labels: Add angle arcs at each corner colored yellow. Label them 'A', 'B', and 'C'.
3. Layout: Ensure labels are positioned outside the triangle using 'next_to' with buffering. Add black background rectangles to the labels for clarity."
`

func HandleEnhance(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")

	// CORS headers (if not handled globally, but main.go handles it)
	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	if r.Method != http.MethodPost {
		http.Error(w, `{"error": "Method not allowed"}`, http.StatusMethodNotAllowed)
		return
	}

	var req EnhanceRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, `{"error": "Invalid request body"}`, http.StatusBadRequest)
		return
	}

	if req.Prompt == "" {
		http.Error(w, `{"error": "Prompt is required"}`, http.StatusBadRequest)
		return
	}

	apiKey := r.Header.Get("X-Gemini-Api-Key")
	if apiKey == "" {
		apiKey = os.Getenv("GEMINI_API_KEY")
	}
	if apiKey == "" {
		http.Error(w, `{"error": "API key required"}`, http.StatusUnauthorized)
		return
	}

	ctx := context.Background()
	client, err := genai.NewClient(ctx, option.WithAPIKey(apiKey))
	if err != nil {
		http.Error(w, fmt.Sprintf(`{"error": "Failed to create client: %v"}`, err), http.StatusInternalServerError)
		return
	}
	defer client.Close()

	// Use a fast model for enhancement
	modelName := "gemini-2.0-flash-exp"
	if req.Model != "" {
		modelName = req.Model
	}
	model := client.GenerativeModel(modelName)
	model.SetTemperature(0.7)

	systemPrompt := EnhanceSystemPromptVideo
	if req.OutputType == "image" {
		systemPrompt = EnhanceSystemPromptImage
	}

	cs := model.StartChat()
	cs.History = []*genai.Content{
		{
			Role: "user",
			Parts: []genai.Part{
				genai.Text(systemPrompt),
			},
		},
		{
			Role: "model",
			Parts: []genai.Part{
				genai.Text("Understood. I will enhance the prompt according to the specified guidelines."),
			},
		},
	}

	resp, err := cs.SendMessage(ctx, genai.Text(req.Prompt))
	if err != nil {
		http.Error(w, fmt.Sprintf(`{"error": "AI generation failed: %v"}`, err), http.StatusInternalServerError)
		return
	}

	if len(resp.Candidates) == 0 || len(resp.Candidates[0].Content.Parts) == 0 {
		http.Error(w, `{"error": "No response from AI"}`, http.StatusInternalServerError)
		return
	}

	enhancedText := ""
	for _, part := range resp.Candidates[0].Content.Parts {
		if txt, ok := part.(genai.Text); ok {
			enhancedText += string(txt)
		}
	}

	json.NewEncoder(w).Encode(EnhanceResponse{EnhancedPrompt: strings.TrimSpace(enhancedText)})
}
