package service

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"strings"
	"time"

	"word-learning/config"
)

type AIService struct {
	HTTPClient *http.Client
}

var AIServiceApp = &AIService{
	HTTPClient: &http.Client{Timeout: 60 * time.Second},
}

// AIProvider 仅区分模型名；对话 URL 统一来自配置 AI_URL（百炼 OpenAI 兼容）
type AIProvider struct {
	Model string
}

// 支持的AI服务商（均走阿里云百炼 compatible-mode，与 AI_KEY 一致）
var providers = map[string]AIProvider{
	"qwen": {
		Model: "qwen-plus",
	},
	"deepseek": {
		Model: "deepseek-v3.2",
	},
}

func dashscopeChatCompletionsURL() string {
	base := strings.TrimSpace(config.AppConfig.AIURL)
	if base == "" {
		base = "https://dashscope.aliyuncs.com/compatible-mode/v1"
	}
	base = strings.TrimSuffix(base, "/")
	if strings.HasSuffix(base, "/chat/completions") {
		return base
	}
	return base + "/chat/completions"
}

// APIRequest 请求结构
type APIRequest struct {
	Model    string                   `json:"model"`
	Messages []map[string]interface{} `json:"messages"`
}

// APIResponse 响应结构
type APIResponse struct {
	ID      string   `json:"id"`
	Object  string   `json:"object"`
	Created int64    `json:"created"`
	Model   string   `json:"model"`
	Choices []Choice `json:"choices"`
	Usage   Usage    `json:"usage"`
}

type Choice struct {
	Index        int         `json:"index"`
	Message      Message     `json:"message"`
	FinishReason string      `json:"finish_reason"`
}

type Message struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

type Usage struct {
	PromptTokens     int `json:"prompt_tokens"`
	CompletionTokens int `json:"completion_tokens"`
	TotalTokens      int `json:"total_tokens"`
}

func (s *AIService) callAIAPI(url string, apiKey string, model string, messages []map[string]interface{}) (string, error) {
	requestBody := APIRequest{
		Model:    model,
		Messages: messages,
	}

	jsonData, err := json.Marshal(requestBody)
	if err != nil {
		return "", err
	}

	req, err := http.NewRequestWithContext(context.Background(), "POST", url, bytes.NewBuffer(jsonData))
	if err != nil {
		return "", err
	}

	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+apiKey)

	log.Printf("[AI] 请求 API, URL: %s, Model: %s", url, model)
	resp, err := s.HTTPClient.Do(req)
	if err != nil {
		log.Printf("[AI] 请求失败: %v", err)
		return "", fmt.Errorf("请求失败: %v", err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return "", fmt.Errorf("读取响应失败: %v", err)
	}

	log.Printf("[AI] 响应状态码: %d, body: %s", resp.StatusCode, string(body))

	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("API返回错误: %s", string(body))
	}

	var response APIResponse
	if err := json.Unmarshal(body, &response); err != nil {
		return "", fmt.Errorf("解析响应失败: %v", err)
	}

	if len(response.Choices) == 0 {
		return "", fmt.Errorf("未获取到有效响应")
	}

	return response.Choices[0].Message.Content, nil
}

// StructuredWordAI 智能查询要求 AI 返回的 JSON 形态
type StructuredWordAI struct {
	Definition string   `json:"definition"`
	Examples   []string `json:"examples"`
	MemoryTip  string   `json:"memory_tip"`
}

// GetWordStructuredJSON 调用大模型，要求仅返回含 definition 与恰好 3 条 examples 的 JSON
func (s *AIService) GetWordStructuredJSON(word string, provider string) (*StructuredWordAI, error) {
	cfg := config.AppConfig
	p, ok := providers[provider]
	if !ok {
		return nil, fmt.Errorf("不支持的AI服务商: %s，支持: qwen, deepseek", provider)
	}
	apiKey := cfg.AIKey
	if apiKey == "" || strings.Contains(apiKey, "your_") {
		return mockStructuredWordAI(word), nil
	}

	userMessage := fmt.Sprintf(`英文单词：%s
请只输出一个合法 JSON 对象，不要 markdown 代码围栏，不要任何其它说明文字。
JSON 格式严格为：
{"definition":"（中文释义，可含音标、词性说明）","examples":["例句1（英文，可含中文翻译）","例句2","例句3"],"memory_tip":"（一条中文记忆技巧，150字以内）"}
其中 examples 数组必须恰好包含 3 个字符串；memory_tip 为字符串，可为简短技巧。`, word)

	messages := []map[string]interface{}{
		{"role": "user", "content": userMessage},
	}

	raw, err := s.callAIAPI(dashscopeChatCompletionsURL(), apiKey, p.Model, messages)
	if err != nil {
		return nil, err
	}
	raw = extractJSONObject(strings.TrimSpace(raw))

	var out StructuredWordAI
	if err := json.Unmarshal([]byte(raw), &out); err != nil {
		return nil, fmt.Errorf("解析 AI JSON 失败: %w，原始片段: %.200s", err, raw)
	}
	if strings.TrimSpace(out.Definition) == "" {
		return nil, fmt.Errorf("AI 返回的 definition 为空")
	}
	if len(out.Examples) != 3 {
		return nil, fmt.Errorf("AI 返回的 examples 数量须为 3，实际: %d", len(out.Examples))
	}
	return &out, nil
}

func extractJSONObject(s string) string {
	s = strings.TrimSpace(s)
	if strings.HasPrefix(s, "```") {
		s = strings.TrimPrefix(s, "```")
		s = strings.TrimSpace(s)
		s = strings.TrimPrefix(s, "json")
		s = strings.TrimSpace(s)
		if i := strings.Index(s, "```"); i >= 0 {
			s = strings.TrimSpace(s[:i])
		}
	}
	return strings.TrimSpace(s)
}

func mockStructuredWordAI(word string) *StructuredWordAI {
	return &StructuredWordAI{
		Definition: fmt.Sprintf("【%s】（模拟数据）中文释义：常见英语词汇；词性依语境而定。配置有效 AI_KEY 后返回真实释义。", word),
		Examples: []string{
			fmt.Sprintf("This is the first example with \"%s.\"|第一条关于「%s」的例句。", word, word),
			fmt.Sprintf("Here is another sentence using \"%s\".|第二条使用「%s」的例句。", word, word),
			fmt.Sprintf("Can you use \"%s\" in context?|第三条与「%s」相关的例句。", word, word),
		},
		MemoryTip: fmt.Sprintf("（模拟）联想 \"%s\" 的发音或拼写，编一个小故事帮助记忆。", word),
	}
}

// GetImageExplanation 通过图片获取单词讲解
func (s *AIService) GetImageExplanation(imageBase64 string, word string, provider string) (string, error) {
	cfg := config.AppConfig
	
	// 根据provider选择API Key
	var apiKey string
	p, ok := providers[provider]
	if !ok {
		return "", fmt.Errorf("不支持的AI服务商: %s，支持: qwen, deepseek", provider)
	}
	
	// deepseek 和 qwen 都使用阿里云百炼的 API Key
	apiKey = cfg.AIKey

	// 如果API密钥为空或为占位符，使用模拟数据
	if apiKey == "" || strings.Contains(apiKey, "your_") {
		return fmt.Sprintf("图片讲解功能需要有效的API密钥。单词 '%s' 的模拟讲解：这是一个示例讲解，请配置有效的API密钥以使用完整功能。", word), nil
	}

	// 构建视觉消息内容
	content := []map[string]interface{}{
		{"type": "image", "image": imageBase64},
		{"type": "text", "text": fmt.Sprintf("请解释这个单词: %s", word)},
	}

	messages := []map[string]interface{}{
		{"role": "user", "content": content},
	}

	return s.callAIAPI(dashscopeChatCompletionsURL(), apiKey, p.Model, messages)
}
