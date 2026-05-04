package service

import (
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"strings"

	"word-learning/model"

	"gorm.io/gorm"
)

func wordFingerprint(userID uint, plain string) string {
	n := strings.ToLower(strings.TrimSpace(plain))
	sum := sha256.Sum256([]byte(fmt.Sprintf("%d|%s", userID, n)))
	return hex.EncodeToString(sum[:])
}

func isDuplicateKey(err error) bool {
	if err == nil {
		return false
	}
	s := strings.ToLower(err.Error())
	return strings.Contains(s, "duplicate") || strings.Contains(s, "1062") || strings.Contains(s, "unique")
}

// isMySQLUnknownColumn 1054：常见为旧库尚未执行 docs/upgrade_word_fp.sql，无 word_fp 列
func isMySQLUnknownColumn(err error) bool {
	if err == nil {
		return false
	}
	s := strings.ToLower(err.Error())
	return strings.Contains(s, "1054") || strings.Contains(s, "unknown column")
}

type WordService struct{}

var WordServiceApp = &WordService{}

// CreateWord 创建单词（自动加密）
func (s *WordService) CreateWord(userID uint, word *model.Word) error {
	word.UserID = userID
	fp := wordFingerprint(userID, word.WordText)
	word.WordFP = &fp

	if err := word.EncryptFields(); err != nil {
		return err
	}

	if err := model.DB.Create(word).Error; err != nil {
		if isDuplicateKey(err) {
			return errors.New("该单词已在单词本中")
		}
		return err
	}
	return nil
}

// findUserWordDecryptMatch 逐条解密比对明文；skipNonNilFP 为 true 时跳过已写入 word_fp 的行（指纹路径已排除）
func (s *WordService) findUserWordDecryptMatch(userID uint, norm string, skipNonNilFP bool, omitWordFPColumn bool) (*model.WordWithPlainText, error) {
	q := model.DB.Where("user_id = ?", userID)
	if omitWordFPColumn {
		q = q.Omit("WordFP")
	}
	var words []model.Word
	if err := q.Find(&words).Error; err != nil {
		if omitWordFPColumn || !isMySQLUnknownColumn(err) {
			return nil, err
		}
		// SELECT 列表仍引用不存在的 word_fp 时，改为不扫描该列
		return s.findUserWordDecryptMatch(userID, norm, skipNonNilFP, true)
	}
	lower := strings.ToLower(norm)
	for _, row := range words {
		if skipNonNilFP && row.WordFP != nil && *row.WordFP != "" {
			continue
		}
		plain, err := row.ToJSON()
		if err != nil {
			continue
		}
		if strings.ToLower(strings.TrimSpace(plain.WordText)) == lower {
			return plain, nil
		}
	}
	return nil, nil
}

// FindUserWordByText 按明文单词查找当前用户是否已保存（大小写不敏感）
func (s *WordService) FindUserWordByText(userID uint, word string) (*model.WordWithPlainText, error) {
	norm := strings.TrimSpace(word)
	if norm == "" {
		return nil, nil
	}
	fpStr := wordFingerprint(userID, norm)
	var w model.Word
	err := model.DB.Where("user_id = ? AND word_fp = ?", userID, fpStr).First(&w).Error
	if err == nil {
		return w.ToJSON()
	}
	if !errors.Is(err, gorm.ErrRecordNotFound) {
		if isMySQLUnknownColumn(err) {
			// 旧库无 word_fp：WHERE 已报错，直接全量解密比对且不读 word_fp 列
			return s.findUserWordDecryptMatch(userID, norm, false, true)
		}
		return nil, err
	}

	// 兼容 word_fp 为 NULL 的历史数据：逐条解密比对（有列则跳过非空 fp 行）
	return s.findUserWordDecryptMatch(userID, norm, true, false)
}

// GetWordByID 获取单词（自动解密）
func (s *WordService) GetWordByID(userID, wordID uint) (*model.WordWithPlainText, error) {
	var word model.Word
	err := model.DB.Where("id = ? AND user_id = ?", wordID, userID).First(&word).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("单词不存在")
		}
		return nil, err
	}

	// 解密并返回
	return word.ToJSON()
}

// GetWordsByUserID 获取用户所有单词（自动解密）
func (s *WordService) GetWordsByUserID(userID uint) ([]model.WordWithPlainText, error) {
	var words []model.Word
	err := model.DB.Where("user_id = ?", userID).Order("created_at DESC").Find(&words).Error
	if err != nil {
		return nil, err
	}

	// 转换为明文
	return model.WordsToJSON(words)
}

// GetWordsByUserIDWithPage 分页获取用户单词
func (s *WordService) GetWordsByUserIDWithPage(userID uint, page, pageSize int) ([]model.WordWithPlainText, int64, error) {
	var words []model.Word
	var total int64

	// 查询总数
	model.DB.Model(&model.Word{}).Where("user_id = ?", userID).Count(&total)

	// 分页查询
	offset := (page - 1) * pageSize
	err := model.DB.Where("user_id = ?", userID).
		Order("created_at DESC").
		Limit(pageSize).
		Offset(offset).
		Find(&words).Error

	if err != nil {
		return nil, 0, err
	}

	// 转换为明文
	plainWords, err := model.WordsToJSON(words)
	if err != nil {
		return nil, 0, err
	}

	return plainWords, total, nil
}

// UpdateWord 更新单词（自动重新加密）
func (s *WordService) UpdateWord(userID, wordID uint, word *model.Word) error {
	// 检查单词是否属于该用户
	var existingWord model.Word
	if err := model.DB.Where("id = ? AND user_id = ?", wordID, userID).First(&existingWord).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return errors.New("单词不存在")
		}
		return err
	}

	fpVal := wordFingerprint(userID, strings.TrimSpace(word.WordText))
	word.WordFP = &fpVal

	if err := word.EncryptFields(); err != nil {
		return err
	}

	updates := map[string]interface{}{
		"word_text":      word.WordText,
		"word_fp":        fpVal,
		"translation":    word.Translation,
		"phonetic":       word.Phonetic,
		"part_of_speech": word.PartOfSpeech,
		"example":        word.Example,
		"notes":          word.Notes,
		"ai_provider":    word.AiProvider,
	}

	return model.DB.Model(&model.Word{}).Where("id = ? AND user_id = ?", wordID, userID).Updates(updates).Error
}

// DeleteWord 删除单词（软删除）
func (s *WordService) DeleteWord(userID, wordID uint) error {
	result := model.DB.Where("id = ? AND user_id = ?", wordID, userID).Delete(&model.Word{})
	if result.Error != nil {
		return result.Error
	}
	if result.RowsAffected == 0 {
		return errors.New("单词不存在")
	}
	return nil
}

// SearchWords 搜索单词
func (s *WordService) SearchWords(userID uint, keyword string) ([]model.WordWithPlainText, error) {
	// 先查询所有该用户的单词（加密）
	var words []model.Word
	err := model.DB.Where("user_id = ?", userID).Find(&words).Error
	if err != nil {
		return nil, err
	}

	// 在内存中解密并搜索（因为加密后无法直接搜索）
	var results []model.WordWithPlainText
	for _, word := range words {
		plain, err := word.ToJSON()
		if err != nil {
			continue
		}
		// 简单匹配
		if contains(plain.WordText, keyword) || contains(plain.Translation, keyword) {
			results = append(results, *plain)
		}
	}

	return results, nil
}

func contains(s, substr string) bool {
	return len(s) >= len(substr) && (s == substr || len(s) > 0 && containsHelper(s, substr))
}

func containsHelper(s, substr string) bool {
	for i := 0; i <= len(s)-len(substr); i++ {
		if s[i:i+len(substr)] == substr {
			return true
		}
	}
	return false
}
