package handlers

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"text-to-manim/prompts"

	"github.com/google/generative-ai-go/genai"
	"google.golang.org/api/option"
)

type ChatRequest struct {
	Prompt        string `json:"prompt"`
	PreviousCode  string `json:"previous_code,omitempty"`
	Model         string `json:"model,omitempty"`
	Provider      string `json:"provider,omitempty"` // google, openai, anthropic, deepseek
	IsSocialMedia bool   `json:"is_social_media,omitempty"`
}

type ChatResponse struct {
	Code     string `json:"code"`
	Filename string `json:"filename"`
	Error    string `json:"error,omitempty"`
}

func HandleChat(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")

	// 1. Get API Key from Header
	apiKey := r.Header.Get("X-Gemini-Api-Key")
	if apiKey == "" {
		http.Error(w, `{"error": "Missing X-Gemini-Api-Key header"}`, http.StatusUnauthorized)
		return
	}

	// 2. Parse Request Body
	var req ChatRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, `{"error": "Invalid request body"}`, http.StatusBadRequest)
		return
	}

	// 3. Construct Prompt
	fullPrompt := prompts.SystemPrompt
	if req.PreviousCode != "" {
		fullPrompt += fmt.Sprintf("\n\nPREVIOUS CODE:\n%s\n\nINSTRUCTION: Modify the previous code based on the user request. Keep the same class name 'GenScene'.", req.PreviousCode)
	}
	fullPrompt += fmt.Sprintf("\n\nUser Request: %s\n\nJSON Response:", req.Prompt)

	if req.IsSocialMedia {
		fullPrompt += "\n\n### SOCIAL MEDIA MODE (CRITICAL - ABSOLUTE REQUIREMENTS):\n" +
			"1. **Vertical Video (9:16):** The user wants a VERTICAL video for YouTube Shorts/Instagram Reels/TikTok.\n" +
			"2. **Configuration:** You MUST NOT set config values. They are pre-configured externally. Do NOT include these lines in your code.\n" +
			"3. **DURATION - EXACTLY 59 SECONDS (NON-NEGOTIABLE):**\n" +
			"   - The animation MUST be EXACTLY 59 seconds long. This is CRITICAL for social media platform limits.\n" +
			"   - **You MUST calculate the total timing before writing code.**\n" +
			"   - **Timing Calculation Formula:**\n" +
			"     * Every `self.play()` call consumes time based on `run_time` parameter (default: 1 second)\n" +
			"     * Every `self.wait(n)` call consumes exactly n seconds\n" +
			"     * Total Time = Σ(all play run_times) + Σ(all wait times)\n" +
			"     * Target: Total Time = 59 seconds\n" +
			"   - **Required Timing Breakdown Template:**\n" +
			"     * Introduction: 10-12 seconds (title reveal, setup)\n" +
			"     * Development: 38-40 seconds (main content, step-by-step)\n" +
			"     * Conclusion: 8-9 seconds (summary, final message)\n" +
			"     * TOTAL: Must equal 59 seconds\n" +
			"   - **Explicit Timing Example:**\n" +
			"     ```python\n" +
			"     # Introduction (12s total)\n" +
			"     self.play(Write(title), run_time=2)  # 2s\n" +
			"     self.wait(2)  # 2s\n" +
			"     self.play(FadeOut(title), run_time=1)  # 1s\n" +
			"     self.play(Create(shape), run_time=3)  # 3s\n" +
			"     self.wait(4)  # 4s\n" +
			"     # Subtotal: 2+2+1+3+4 = 12s\n" +
			"     \n" +
			"     # Development (38s total)\n" +
			"     # ... (multiple animations and waits totaling 38s)\n" +
			"     \n" +
			"     # Conclusion (9s total)\n" +
			"     self.play(FadeIn(conclusion), run_time=2)  # 2s\n" +
			"     self.wait(4)  # 4s\n" +
			"     self.play(FadeOut(everything), run_time=2)  # 2s\n" +
			"     self.wait(1)  # 1s\n" +
			"     # Subtotal: 2+4+2+1 = 9s\n" +
			"     \n" +
			"     # GRAND TOTAL: 12 + 38 + 9 = 59 seconds ✓\n" +
			"     ```\n" +
			"   - **Implementation Requirements:**\n" +
			"     * Add comments showing timing calculations for each section\n" +
			"     * Use strategic `self.wait()` calls to reach exactly 59 seconds\n" +
			"     * Vary `run_time` parameters: fast (0.5-1s), medium (1.5-2.5s), slow (3-4s)\n" +
			"     * Include pauses after important reveals (2-3s) for viewer comprehension\n" +
			"     * Add a final `self.wait(1)` at the end to ensure clean finish\n" +
			"4. **Layout:** Ensure all content fits within the narrow vertical frame (9:16). Stack elements vertically. Use `to_edge(UP)`, `to_edge(DOWN)`, `arrange(DOWN)` appropriately.\n" +
			"5. **Engagement:** Social media requires highly engaging content:\n" +
			"   - Use dynamic color changes and scaling\n" +
			"   - Add visual highlights at key moments\n" +
			"   - Vary animation speeds to maintain interest\n" +
			"   - Include strategic pauses for impact\n\n" +
			"**CRITICAL REMINDER:** Calculate your total timing BEFORE writing code. The video MUST be 59 seconds. If your calculation shows less than 59s, add more wait() calls. If more than 59s, reduce run_time values or wait durations."
	}

	// 4. Determine Provider and Call API
	var responseText string
	var err error

	provider := req.Provider
	if provider == "" {
		provider = "google" // Default
	}

	switch provider {
	case "google":
		responseText, err = callGemini(apiKey, fullPrompt, req.Model)
	case "openai":
		responseText, err = callOpenAI(apiKey, fullPrompt, req.Model)
	case "anthropic":
		responseText, err = callAnthropic(apiKey, fullPrompt, req.Model)
	case "deepseek":
		responseText, err = callDeepSeek(apiKey, fullPrompt, req.Model)
	default:
		json.NewEncoder(w).Encode(ChatResponse{Error: "Unsupported provider: " + provider})
		return
	}

	if err != nil {
		json.NewEncoder(w).Encode(ChatResponse{Error: fmt.Sprintf("%s API error: %v", provider, err)})
		return
	}

	// 5. Clean Response
	text := cleanResponse(responseText)

	// 6. Parse JSON Response
	var chatResp ChatResponse
	if err := json.Unmarshal([]byte(text), &chatResp); err != nil {
		// Fallback: treat entire text as code if JSON parse fails
		chatResp = ChatResponse{
			Code:     text,
			Filename: "generated_animation",
		}
	}

	json.NewEncoder(w).Encode(chatResp)
}

func cleanResponse(text string) string {
	text = strings.TrimSpace(text)
	// Find first '{' and last '}'
	start := strings.Index(text, "{")
	end := strings.LastIndex(text, "}")

	if start != -1 && end != -1 && end > start {
		return text[start : end+1]
	}

	// Fallback to existing logic if no braces found (though likely invalid JSON)
	if strings.HasPrefix(text, "```json") {
		text = text[7:]
	} else if strings.HasPrefix(text, "```") {
		text = text[3:]
	}
	text = strings.TrimSuffix(text, "```")
	return strings.TrimSpace(text)
}

func callGemini(apiKey, prompt, modelName string) (string, error) {
	ctx := context.Background()
	client, err := genai.NewClient(ctx, option.WithAPIKey(apiKey))
	if err != nil {
		return "", err
	}
	defer client.Close()

	if modelName == "" {
		modelName = "gemini-2.5-flash"
	}
	model := client.GenerativeModel(modelName)

	resp, err := model.GenerateContent(ctx, genai.Text(prompt))
	if err != nil {
		return "", err
	}

	if len(resp.Candidates) == 0 || len(resp.Candidates[0].Content.Parts) == 0 {
		return "", fmt.Errorf("no content returned")
	}

	part := resp.Candidates[0].Content.Parts[0]
	content, ok := part.(genai.Text)
	if !ok {
		return "", fmt.Errorf("unexpected response format")
	}
	return string(content), nil
}

func callOpenAI(apiKey, prompt, modelName string) (string, error) {
	if modelName == "" {
		modelName = "gpt-4o"
	}

	reqBody := map[string]interface{}{
		"model": modelName,
		"messages": []map[string]string{
			{"role": "user", "content": prompt},
		},
	}

	return makeJSONRequest("https://api.openai.com/v1/chat/completions", apiKey, reqBody, func(data map[string]interface{}) (string, error) {
		choices, ok := data["choices"].([]interface{})
		if !ok || len(choices) == 0 {
			return "", fmt.Errorf("invalid response format")
		}
		message, ok := choices[0].(map[string]interface{})["message"].(map[string]interface{})
		if !ok {
			return "", fmt.Errorf("invalid message format")
		}
		return message["content"].(string), nil
	})
}

func callAnthropic(apiKey, prompt, modelName string) (string, error) {
	if modelName == "" {
		modelName = "claude-3-5-sonnet-20240620"
	}

	reqBody := map[string]interface{}{
		"model":      modelName,
		"max_tokens": 4096,
		"messages": []map[string]string{
			{"role": "user", "content": prompt},
		},
	}

	// Anthropic requires x-api-key header, handled in makeJSONRequest wrapper if customized,
	// but here we'll use a custom helper since headers differ (x-api-key vs Authorization)

	jsonBody, _ := json.Marshal(reqBody)
	req, _ := http.NewRequest("POST", "https://api.anthropic.com/v1/messages", strings.NewReader(string(jsonBody)))
	req.Header.Set("x-api-key", apiKey)
	req.Header.Set("anthropic-version", "2023-06-01")
	req.Header.Set("content-type", "application/json")

	client := &http.Client{}
	resp, err := client.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("api error: %s", resp.Status)
	}

	var data map[string]interface{}
	if err := json.NewDecoder(resp.Body).Decode(&data); err != nil {
		return "", err
	}

	content, ok := data["content"].([]interface{})
	if !ok || len(content) == 0 {
		return "", fmt.Errorf("invalid response format")
	}
	text, ok := content[0].(map[string]interface{})["text"].(string)
	if !ok {
		return "", fmt.Errorf("invalid text format")
	}
	return text, nil
}

func callDeepSeek(apiKey, prompt, modelName string) (string, error) {
	if modelName == "" {
		modelName = "deepseek-chat"
	}

	reqBody := map[string]interface{}{
		"model": modelName,
		"messages": []map[string]string{
			{"role": "user", "content": prompt},
		},
	}

	return makeJSONRequest("https://api.deepseek.com/chat/completions", apiKey, reqBody, func(data map[string]interface{}) (string, error) {
		choices, ok := data["choices"].([]interface{})
		if !ok || len(choices) == 0 {
			return "", fmt.Errorf("invalid response format")
		}
		message, ok := choices[0].(map[string]interface{})["message"].(map[string]interface{})
		if !ok {
			return "", fmt.Errorf("invalid message format")
		}
		return message["content"].(string), nil
	})
}

func makeJSONRequest(url, apiKey string, body interface{}, extractor func(map[string]interface{}) (string, error)) (string, error) {
	jsonBody, _ := json.Marshal(body)
	req, _ := http.NewRequest("POST", url, strings.NewReader(string(jsonBody)))
	req.Header.Set("Authorization", "Bearer "+apiKey)
	req.Header.Set("Content-Type", "application/json")

	client := &http.Client{}
	resp, err := client.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("api error: %s", resp.Status)
	}

	var data map[string]interface{}
	if err := json.NewDecoder(resp.Body).Decode(&data); err != nil {
		return "", err
	}

	return extractor(data)
}
