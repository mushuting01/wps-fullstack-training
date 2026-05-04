package api

import (
	"encoding/base64"
	"encoding/json"
	"io"
	"log"
	"strconv"
	"strings"

	"word-learning/middleware"
	"word-learning/model"
	"word-learning/service"
	"word-learning/utils"

	"github.com/gin-gonic/gin"
)

type WordHandler struct {
	wordService *service.WordService
	aiService   *service.AIService
}

func NewWordHandler() *WordHandler {
	return &WordHandler{
		wordService: service.WordServiceApp,
		aiService:   service.AIServiceApp,
	}
}

// CreateWordRequest 创建单词请求（手动保存 AI 结果时传 definition、examples×3、ai_provider）
type CreateWordRequest struct {
	WordText     string   `json:"word_text" binding:"required"`
	Translation  string   `json:"translation"`
	Definition   string   `json:"definition"`
	Examples     []string `json:"examples"`
	AiProvider   string   `json:"ai_provider"`
	Phonetic     string   `json:"phonetic"`
	PartOfSpeech string   `json:"part_of_speech"`
	Example      string   `json:"example"`
	Notes        string   `json:"notes"`
}

// CreateWord 创建单词
func (h *WordHandler) CreateWord(c *gin.Context) {
	userID := middleware.GetUserID(c)

	var req CreateWordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.Fail(c, "参数错误: "+err.Error())
		return
	}

	wt := strings.TrimSpace(req.WordText)
	if dup, _ := h.wordService.FindUserWordByText(userID, wt); dup != nil {
		utils.Fail(c, "该单词已在单词本中")
		return
	}

	translation := strings.TrimSpace(req.Translation)
	if d := strings.TrimSpace(req.Definition); d != "" {
		translation = d
	}

	exampleField := req.Example
	if len(req.Examples) > 0 {
		if len(req.Examples) != 3 {
			utils.Fail(c, "例句 examples 必须恰好包含 3 条")
			return
		}
		b, err := json.Marshal(req.Examples)
		if err != nil {
			utils.Fail(c, "例句序列化失败")
			return
		}
		exampleField = string(b)
	}

	if strings.TrimSpace(req.AiProvider) != "" {
		if translation == "" {
			utils.Fail(c, "保存 AI 结果时请提供释义 definition 或 translation")
			return
		}
		if len(req.Examples) != 3 {
			utils.Fail(c, "保存 AI 结果时请提供恰好 3 条 examples")
			return
		}
	}

	word := &model.Word{
		WordText:     wt,
		Translation:  translation,
		Phonetic:     req.Phonetic,
		PartOfSpeech: req.PartOfSpeech,
		Example:      exampleField,
		Notes:        req.Notes,
		AiProvider:   strings.TrimSpace(req.AiProvider),
	}

	if err := h.wordService.CreateWord(userID, word); err != nil {
		if err.Error() == "该单词已在单词本中" {
			utils.Fail(c, err.Error())
			return
		}
		utils.ServerError(c, "创建失败: "+err.Error())
		return
	}

	utils.SuccessWithMessage(c, "创建成功", word)
}

// GetWord 获取单词
func (h *WordHandler) GetWord(c *gin.Context) {
	userID := middleware.GetUserID(c)
	wordID, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		utils.Fail(c, "无效的单词ID")
		return
	}

	word, err := h.wordService.GetWordByID(userID, uint(wordID))
	if err != nil {
		utils.Fail(c, err.Error())
		return
	}

	utils.Success(c, word)
}

// GetWords 获取所有单词
func (h *WordHandler) GetWords(c *gin.Context) {
	userID := middleware.GetUserID(c)

	words, err := h.wordService.GetWordsByUserID(userID)
	if err != nil {
		utils.ServerError(c, "查询失败: "+err.Error())
		return
	}

	utils.Success(c, gin.H{
		"list":  words,
		"total": len(words),
	})
}

// GetWordsWithPage 分页获取单词
func (h *WordHandler) GetWordsWithPage(c *gin.Context) {
	userID := middleware.GetUserID(c)

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "10"))

	if page < 1 {
		page = 1
	}
	if pageSize < 1 || pageSize > 100 {
		pageSize = 10
	}

	words, total, err := h.wordService.GetWordsByUserIDWithPage(userID, page, pageSize)
	if err != nil {
		utils.ServerError(c, "查询失败: "+err.Error())
		return
	}

	utils.Success(c, gin.H{
		"list":      words,
		"total":     total,
		"page":      page,
		"page_size": pageSize,
	})
}

// UpdateWord 更新单词
func (h *WordHandler) UpdateWord(c *gin.Context) {
	userID := middleware.GetUserID(c)
	wordID, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		utils.Fail(c, "无效的单词ID")
		return
	}

	var req CreateWordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.Fail(c, "参数错误: "+err.Error())
		return
	}

	translation := strings.TrimSpace(req.Translation)
	if d := strings.TrimSpace(req.Definition); d != "" {
		translation = d
	}
	exampleField := req.Example
	if len(req.Examples) == 3 {
		b, err := json.Marshal(req.Examples)
		if err != nil {
			utils.Fail(c, "例句序列化失败")
			return
		}
		exampleField = string(b)
	} else if len(req.Examples) > 0 {
		utils.Fail(c, "例句 examples 须不传或恰好 3 条")
		return
	}

	word := &model.Word{
		WordText:     strings.TrimSpace(req.WordText),
		Translation:  translation,
		Phonetic:     req.Phonetic,
		PartOfSpeech: req.PartOfSpeech,
		Example:      exampleField,
		Notes:        req.Notes,
		AiProvider:   strings.TrimSpace(req.AiProvider),
	}

	if err := h.wordService.UpdateWord(userID, uint(wordID), word); err != nil {
		utils.Fail(c, err.Error())
		return
	}

	utils.SuccessWithMessage(c, "更新成功", nil)
}

// DeleteWord 删除单词（软删除）
func (h *WordHandler) DeleteWord(c *gin.Context) {
	userID := middleware.GetUserID(c)
	wordID, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		utils.Fail(c, "无效的单词ID")
		return
	}

	if err := h.wordService.DeleteWord(userID, uint(wordID)); err != nil {
		utils.Fail(c, err.Error())
		return
	}

	utils.SuccessWithMessage(c, "删除成功", nil)
}

// SearchWords 搜索单词
func (h *WordHandler) SearchWords(c *gin.Context) {
	userID := middleware.GetUserID(c)
	keyword := c.Query("keyword")

	if keyword == "" {
		utils.Fail(c, "请提供搜索关键词")
		return
	}

	words, err := h.wordService.SearchWords(userID, keyword)
	if err != nil {
		utils.ServerError(c, "搜索失败: "+err.Error())
		return
	}

	utils.Success(c, gin.H{
		"list":  words,
		"total": len(words),
	})
}

// SmartLookupWord 智能查询：已保存则读库；否则调 AI，返回 JSON（释义+3 例句），不写库
func (h *WordHandler) SmartLookupWord(c *gin.Context) {
	userID := middleware.GetUserID(c)
	word := strings.TrimSpace(c.Query("word"))
	provider := strings.TrimSpace(c.DefaultQuery("ai_provider", "qwen"))
	if word == "" {
		utils.Fail(c, "请提供参数 word")
		return
	}

	saved, err := h.wordService.FindUserWordByText(userID, word)
	wordbookSkipped := false
	if err != nil {
		// 查单词本失败不阻断「智能查询」：新词本应走大模型，避免因库结构/网络等问题整页无结果
		wordbookSkipped = true
		log.Printf("smart-lookup: 单词本检查失败，改走大模型: %v", err)
		saved = nil
	}
	if saved != nil {
		ex := saved.Examples
		if len(ex) != 3 {
			ex = []string{"", "", ""}
			if strings.TrimSpace(saved.Example) != "" {
				ex[0] = saved.Example
			}
		}
		utils.Success(c, gin.H{
			"word":            saved.WordText,
			"definition":      saved.Translation,
			"examples":        ex,
			"memory_tip":      saved.Notes,
			"ai_provider":     saved.AiProvider,
			"from_database":   true,
			"phonetic":        saved.Phonetic,
			"part_of_speech":  saved.PartOfSpeech,
		})
		return
	}

	aiOut, err := h.aiService.GetWordStructuredJSON(word, provider)
	if err != nil {
		utils.ServerError(c, "AI 查询失败: "+err.Error())
		return
	}

	utils.Success(c, gin.H{
		"word":               word,
		"definition":         aiOut.Definition,
		"examples":           aiOut.Examples,
		"memory_tip":         aiOut.MemoryTip,
		"ai_provider":        provider,
		"from_database":      false,
		"wordbook_skipped":   wordbookSkipped,
	})
}

// GenerateImageExplanation 通过图片获取单词讲解
func (h *WordHandler) GenerateImageExplanation(c *gin.Context) {
	// 获取上传的图片文件
	file, err := c.FormFile("image")
	if err != nil {
		utils.Fail(c, "请上传图片文件")
		return
	}

	// 打开文件
	src, err := file.Open()
	if err != nil {
		utils.ServerError(c, "文件打开失败: "+err.Error())
		return
	}
	defer src.Close()

	// 读取文件内容
	data, err := io.ReadAll(src)
	if err != nil {
		utils.ServerError(c, "文件读取失败: "+err.Error())
		return
	}

	// 转换为base64
	mimeType := file.Header.Get("Content-Type")
	if mimeType == "" {
		mimeType = "image/jpeg"
	}
	imageBase64 := "data:" + mimeType + ";base64," + base64.StdEncoding.EncodeToString(data)

	// 获取单词和AI提供商
	word := c.PostForm("word")
	provider := c.DefaultPostForm("ai_provider", "qwen")
	if word == "" {
		utils.Fail(c, "请提供单词")
		return
	}

	// 调用AI服务
	explanation, err := h.aiService.GetImageExplanation(imageBase64, word, provider)
	if err != nil {
		utils.ServerError(c, "AI讲解失败: "+err.Error())
		return
	}

	utils.Success(c, gin.H{
		"word":         word,
		"explanation":  explanation,
		"ai_provider":  provider,
	})
}
