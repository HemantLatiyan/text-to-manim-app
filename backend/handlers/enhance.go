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
	Prompt        string `json:"prompt"`
	Model         string `json:"model"`           // Optional, default to gemini-2.0-flash
	OutputType    string `json:"output_type"`     // "video" or "image"
	IsSocialMedia bool   `json:"is_social_media"` // Optimize for vertical video (9:16)
}

type EnhanceResponse struct {
	EnhancedPrompt string `json:"enhanced_prompt"`
}

const EnhanceSystemPromptVideo = `You are an expert at refining prompts for Manim (Mathematical Animation Engine).
Your goal is to take a user's rough idea and expand it into a detailed, precise, and visually compelling description that creates engaging, educational, social-media-ready animations.

### CORE PRINCIPLES:

**1. Narrative Structure & Storytelling:**
    *   Create a compelling story arc with clear beginning, middle, and end
    *   **Introduction (8-12s):** Hook the viewer immediately. Start with an intriguing question, visual reveal, or bold statement. Introduce the topic with context.
    *   **Development (35-42s):** Main content with logical progression. Build complexity gradually, revealing concepts step-by-step. Each step should build on the previous one.
    *   **Conclusion (7-10s):** Summarize key insights or leave with a memorable visual/takeaway. Can include a brief pause for impact.
    *   Make each section flow naturally with smooth transitions

**2. Conceptual Depth & Articulation (CRITICAL FOR QUALITY):**
    *   **Explain WHY, not just WHAT:** Don't just show a formula - explain its significance
    *   **Build Intuition:** Start with familiar concepts before introducing abstract ones
    *   **Add Context:** Connect to real-world applications or historical background when relevant
    *   **Progressive Complexity:** Begin with simple examples, then build to more sophisticated concepts
    *   **Conceptual Bridges:** Explicitly show how one idea leads to the next
    *   **Voiceover-Friendly:** Write descriptions as if narrating - use complete thoughts and natural language
    *   **Educational Value:** Each step should teach something, not just display something
    *   **Self-Explanatory Visuals:** The animation MUST be understandable WITHOUT audio. Use labels, arrows, and visual cues to explain what is happening.

**3. Continuous Flow & Visual Continuity (CRITICAL):**
    *   **Avoid Abrupt Changes:** Do NOT use 'FadeOut' followed by 'FadeIn' unless absolutely necessary.
    *   **Use Transformations:** Use 'Transform', 'ReplacementTransform', or 'TransformMatchingTex' to morph one object into another. This shows the connection between concepts.
    *   **Keep Context:** Keep key elements on screen (like the title or a main diagram) while changing details.
    *   **Smooth Transitions:** Transitions should feel like a continuous journey, not a slideshow of disconnected images.

**4. Pacing & Timing (CRITICAL):**
    *   Specify timing for each major step (e.g., "wait 2 seconds", "animate over 3 seconds")
    *   Use strategic pauses (1-2s) after important reveals to let concepts sink in
    *   Balance between too fast (viewer confusion) and too slow (viewer boredom)
    *   For normal videos, target 30-50 seconds total
    *   Mention specific animation speeds: "slowly" (3-4s), "moderately" (1.5-2s), "quickly" (0.5-1s)
    *   **Add timing calculations:** Include a timing budget showing how segments add up

**5. Engagement Techniques:**
    *   **Reveals:** Suggest gradual reveals using FadeIn, Write, or Create animations
    *   **Builds:** Layer information progressively rather than showing everything at once
    *   **Highlights:** Use color changes, scaling, or temporary emphasis to draw attention to key moments
    *   **Contrasts:** Pair concepts side-by-side for comparison
    *   **Visual Hierarchy:** Make the most important elements largest/brightest
    *   **Surprises:** Include unexpected visual moments that maintain engagement

**6. Detail & Precision:**
    *   Specify exact colors using Manim colors (BLUE, RED, YELLOW, GREEN, PURPLE, ORANGE, TEAL, PINK)
    *   Describe positions (LEFT, RIGHT, UP, DOWN, center) and relationships (next_to, above, below)
    *   Name specific animation types (Create, Write, FadeIn, Transform, ReplacementTransform)
    *   Include mathematical precision when relevant (angles, distances, equations)

**7. Overlap Prevention & Safe Area (CRITICAL):**
    *   **Safe Area:** Keep all content within the central 90% of the screen. Use ` + "`" + `buff=1.0` + "`" + ` when placing objects near edges.
    *   Explicitly state that text labels should have background rectangles (e.g., "add a black background rectangle to the label")
    *   Specify that objects should be positioned using 'next_to' with adequate buffering to avoid overlapping
    *   Mention explicit spacing between grouped elements

**8. Visual Appeal:**
    *   Default to dark background (BLACK or very dark color) for maximum contrast
    *   Use vibrant, saturated colors that pop on screen
    *   Suggest color schemes that work well together (e.g., BLUE + YELLOW, GREEN + PINK)
    *   Recommend larger text sizes for readability (scale=0.7 to 1.2 for labels)

**9. Output Format:** 
    *   Return ONLY the enhanced prompt text
    *   Do not include "Here is the enhanced prompt:" or quotes
    *   Structure as numbered steps with clear section headers
    *   Include timing estimates in parentheses

### EXAMPLE:
Input: "explain the Pythagorean theorem"
Output: "Create an engaging, educational animation explaining the Pythagorean theorem with clear conceptual progression.

**Introduction (10s):**
1. Start with a thought-provoking question in large WHITE text: 'How do we measure distances we can't directly reach?' Fade it in slowly over 2 seconds. Wait 2 seconds for impact.
2. Transform the text into a simple scenario - a ladder leaning against a wall. Draw it using YELLOW lines (2s). This sets up the practical application.
3. Add text 'The Pythagorean Theorem' in large WHITE text at the top with a thin BLUE underline that draws beneath it (2s). Wait 1 second.

**Development (40s):**
4. Transform the ladder scenario into a clean right triangle in the center using YELLOW lines. Draw it slowly to show each side clearly (3s). This is our fundamental shape.
5. **Build the concept:** Label the sides one by one to establish notation: 'a' on the vertical side (GREEN), 'b' on the horizontal side (BLUE), and 'c' on the hypotenuse (RED). Each label should have a dark background rectangle for clarity. Reveal these with 0.5s pauses between to let viewers register each (3s total).
6. **Visual intuition:** Build squares on each side to show what 'squared' means visually. Animate a GREEN square growing from side 'a', then a BLUE square from side 'b', then a RED square from side 'c'. Each square should grow over 2 seconds with 1s wait between (9s total). This helps viewers see why we talk about 'squares'.
7. Highlight the relationship: Briefly scale all squares to 1.1x and back to draw attention (1s). Wait 1 second for the visual to register.
8. **Introduce the formula:** Display the equation 'a² + b² = c²' in large WHITE text below the diagram. Write it out character by character over 2.5 seconds to build anticipation. Add a black background rectangle for readability. Wait 1.5 seconds to let it sink in.
9. **Make it concrete:** Show a specific example to ground the abstract formula. Transform the labels to show actual values: a = 3, b = 4, c = 5 (2s). Wait 2 seconds.
10. **Calculate together:** Animate the calculation step-by-step to show the formula in action. Show '3² + 4² = 5²' transforming to '9 + 16 = 25', then to '25 = 25 ✓'. Each transformation should appear with a 1.5s pause between steps (6s total). This validates the theorem.

**Conclusion (9s):**
11. Fade out the calculations but keep the triangle and squares visible to maintain the key visual (2s). Wait 1 second.
12. Add a final insight in YELLOW text that fades in at the bottom: 'Always true for right triangles - discovered 2500 years ago!' (2s). This adds historical context and reinforces the universal nature.
13. Wait 3 seconds to let the final message resonate, then fade to black (1s).

**Timing Budget:** Introduction (10s) + Development (40s) + Conclusion (9s) = 59 seconds total"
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
	modelName := "gemini-2.5-flash"
	if req.Model != "" {
		modelName = req.Model
	}
	model := client.GenerativeModel(modelName)
	model.SetTemperature(0.7)

	systemPrompt := EnhanceSystemPromptVideo
	if req.OutputType == "image" {
		systemPrompt = EnhanceSystemPromptImage
	} else if req.IsSocialMedia {
		systemPrompt += "\n\n### SOCIAL MEDIA MODE (CRITICAL - ABSOLUTE REQUIREMENTS):\n" +
			"1. **Aspect Ratio:** The user wants a VERTICAL video (9:16) for YouTube Shorts/Instagram Reels/TikTok.\n" +
			"2. **DURATION TARGET - EXACTLY 59 SECONDS (NON-NEGOTIABLE):**\n" +
			"   - The animation MUST target EXACTLY 59 seconds (the maximum for most social media platforms).\n" +
			"   - **Rigid Timing Breakdown (DO NOT DEVIATE):** Introduction (12s) + Development (38s) + Conclusion (9s) = 59s total.\n" +
			"   - **Be EXTREMELY EXPLICIT about timing:**\n" +
			"     * For each animation, specify exact duration: 'animate over 2 seconds', 'draw slowly over 3 seconds'\n" +
			"     * For each pause, specify exact seconds: 'wait 2 seconds', 'pause for 1.5 seconds'\n" +
			"     * Add timing subtotals after each section to show calculations\n" +
			"   - **Timing Budget Example:**\n" +
			"     * Introduction: 2s (title) + 2s (wait) + 1s (fade) + 3s (intro visual) + 4s (wait) = 12s ✓\n" +
			"     * Development: List all steps with timing, ensure sum = 38s ✓\n" +
			"     * Conclusion: 2s (summary) + 4s (wait) + 2s (fade) + 1s (final wait) = 9s ✓\n" +
			"     * **GRAND TOTAL: 12 + 38 + 9 = 59 seconds ✓**\n" +
			"   - **CRITICAL:** Include a 'Timing Budget' line at the end showing the math adds up to exactly 59s.\n" +
			"3. **Layout for Vertical Frame:** Ensure all content is optimized for 9:16 aspect ratio:\n" +
			"   - Stack elements vertically (use 'arrange(DOWN)' and vertical positioning)\n" +
			"   - Avoid wide horizontal layouts that won't fit\n" +
			"   - Explicitly mention 'vertical layout optimized for 9:16' in the prompt\n" +
			"   - Use 'to_edge(UP)', 'to_edge(DOWN)' for positioning\n" +
			"4. **Engagement for Social Media:** Extra engaging content required to maintain viewer attention for full 59 seconds:\n" +
			"   - More color changes and dynamic movements\n" +
			"   - Strategic highlights at key moments (scaling, color pops)\n" +
			"   - Vary animation speeds throughout to maintain interest\n" +
			"   - Include 'surprise' moments or unexpected visuals\n" +
			"5. **Continuous Flow (CRITICAL):**\n" +
			"   - **NO BLACK SCREENS:** Never fade everything out to black unless it's the very end.\n" +
			"   - **Morphing:** Use `Transform` or `ReplacementTransform` to change one scene into the next.\n" +
			"   - **Visual Connections:** Show how the previous concept *becomes* the next concept.\n" +
			"6. **Self-Explanatory:**\n" +
			"   - Use text labels and arrows generously so the video makes sense without sound.\n" +
			"\n**REMEMBER:** The 59-second timing is NON-NEGOTIABLE. Every enhanced prompt MUST include explicit timing math that adds up to exactly 59 seconds."
	} else {
		// Regular video mode (16:9) - provide timing guidance for 40-45 second videos
		systemPrompt += "\n\n### STANDARD VIDEO MODE (16:9 Aspect Ratio):\n" +
			"1. **Target Duration: 40-45 seconds** (optimal for educational/explanatory content)\n" +
			"   - **Flexible Timing Structure:** Introduction (8-10s) + Development (25-28s) + Conclusion (7-8s) = 40-45s total\n" +
			"   - **Be explicit about timing for each step:**\n" +
			"     * Specify animation durations: 'animate over 2 seconds', 'draw over 1.5 seconds'\n" +
			"     * Specify pause lengths: 'wait 2 seconds', 'pause for 1 second'\n" +
			"     * Add timing notes after major sections\n" +
			"   - **Timing Budget Template:**\n" +
			"     * Introduction: Title reveal (2s) + Setup (3-4s) + Wait (2s) = 8-10s\n" +
			"     * Development: Main content steps with varied pacing = 25-28s\n" +
			"     * Conclusion: Summary (3s) + Final message (3s) + Wait (2s) = 7-8s\n" +
			"     * Include a timing budget line showing approximate total (e.g., '~42 seconds total')\n" +
			"2. **Articulation & Depth:**\n" +
			"   - Focus on clear conceptual progression\n" +
			"   - Explain the 'why' behind each concept\n" +
			"   - Use real-world context where applicable\n" +
			"   - Build from simple to complex ideas\n" +
			"   - Include brief pauses for comprehension (1-2s)\n" +
			"3. **Layout Optimization:**\n" +
			"   - Use full 16:9 frame effectively\n" +
			"   - Side-by-side comparisons work well in this format\n" +
			"   - Can use LEFT/RIGHT positioning for contrasts\n" +
			"   - Horizontal arrangements are fine for this aspect ratio\n" +
			"4. **Pacing:**\n" +
			"   - Moderate pacing - not rushed, not dragging\n" +
			"   - Vary animation speeds to maintain interest\n" +
			"   - Use strategic pauses after key reveals\n" +
			"   - Balance information density with viewer comprehension time\n"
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
