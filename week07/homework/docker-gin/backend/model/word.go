package model

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"encoding/base64"
	"encoding/json"
	"errors"
	"io"
	"strings"
	"time"

	"gorm.io/gorm"
)

// Word 单词表（加密存储）- 软删除
type Word struct {
	ID          uint           `gorm:"primaryKey" json:"id"`
	UserID      uint           `gorm:"not null;uniqueIndex:uq_words_user_wordfp" json:"user_id"` // 与 word_fp 组成联合唯一
	WordFP      *string        `gorm:"column:word_fp;size:64;uniqueIndex:uq_words_user_wordfp" json:"-"` // 去重指纹；NULL 表示历史行
	WordText    string         `gorm:"size:100;not null" json:"word_text"`      // 单词原文（加密）
	Translation string         `gorm:"size:500" json:"translation"`   // 翻译（加密）
	Phonetic    string         `gorm:"size:100" json:"phonetic"`       // 音标
	PartOfSpeech string        `gorm:"size:20" json:"part_of_speech"` // 词性
	Example     string         `gorm:"size:4000" json:"example"`      // 例句 JSON 数组或原文（加密）
	Notes       string         `gorm:"size:1000" json:"notes"`        // 笔记（加密）
	AiProvider  string         `gorm:"size:32" json:"ai_provider"`   // AI 来源（明文）
	CreatedAt   time.Time      `json:"created_at"`
	UpdatedAt   time.Time      `json:"updated_at"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"` // 软删除
}

func (Word) TableName() string {
	return "words"
}

// 加密密钥（AES-256 须恰好 32 字节；原字符串少 1 字节会导致 crypto/aes: invalid key size）
var AESKey = []byte("word-learning-2024-key-123456789")

// EncryptWord 加密单词内容
func EncryptWord(plaintext string) (string, error) {
	if plaintext == "" {
		return "", nil
	}
	block, err := aes.NewCipher(AESKey)
	if err != nil {
		return "", err
	}
	ciphertext := make([]byte, aes.BlockSize+len(plaintext))
	iv := ciphertext[:aes.BlockSize]
	if _, err := io.ReadFull(rand.Reader, iv); err != nil {
		return "", err
	}
	stream := cipher.NewCFBEncrypter(block, iv)
	stream.XORKeyStream(ciphertext[aes.BlockSize:], []byte(plaintext))
	return base64.StdEncoding.EncodeToString(ciphertext), nil
}

// DecryptWord 解密单词内容
func DecryptWord(ciphertextStr string) (string, error) {
	if ciphertextStr == "" {
		return "", nil
	}
	ciphertext, err := base64.StdEncoding.DecodeString(ciphertextStr)
	if err != nil {
		return "", err
	}
	if len(ciphertext) < aes.BlockSize {
		return "", errors.New("ciphertext too short")
	}
	block, err := aes.NewCipher(AESKey)
	if err != nil {
		return "", err
	}
	iv := ciphertext[:aes.BlockSize]
	ciphertext = ciphertext[aes.BlockSize:]
	stream := cipher.NewCFBDecrypter(block, iv)
	stream.XORKeyStream(ciphertext, ciphertext)
	return string(ciphertext), nil
}

// EncryptFields 加密 Word 结构体的敏感字段
func (w *Word) EncryptFields() error {
	var err error
	w.WordText, err = EncryptWord(w.WordText)
	if err != nil {
		return err
	}
	w.Translation, err = EncryptWord(w.Translation)
	if err != nil {
		return err
	}
	w.Example, err = EncryptWord(w.Example)
	if err != nil {
		return err
	}
	w.Notes, err = EncryptWord(w.Notes)
	if err != nil {
		return err
	}
	return nil
}

// DecryptFields 解密 Word 结构体的敏感字段
func (w *Word) DecryptFields() error {
	var err error
	w.WordText, err = DecryptWord(w.WordText)
	if err != nil {
		return err
	}
	w.Translation, err = DecryptWord(w.Translation)
	if err != nil {
		return err
	}
	w.Example, err = DecryptWord(w.Example)
	if err != nil {
		return err
	}
	w.Notes, err = DecryptWord(w.Notes)
	if err != nil {
		return err
	}
	return nil
}

// WordWithPlainText 用于返回给前端的结构体（明文）
type WordWithPlainText struct {
	ID           uint      `json:"id"`
	UserID       uint      `json:"user_id"`
	WordText     string    `json:"word_text"`
	Translation  string    `json:"translation"`
	Phonetic     string    `json:"phonetic"`
	PartOfSpeech string    `json:"part_of_speech"`
	Example      string    `json:"example"`
	Examples     []string  `json:"examples,omitempty"`     // 由 Example 解密后解析的 3 条例句
	Notes        string    `json:"notes"`
	AiProvider   string    `json:"ai_provider,omitempty"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

// ToJSON 将加密的 Word 转换为明文 JSON（解密在副本上进行，避免破坏 ORM 缓存中的密文）
func (w *Word) ToJSON() (*WordWithPlainText, error) {
	wCopy := *w
	if err := wCopy.DecryptFields(); err != nil {
		return nil, err
	}
	out := &WordWithPlainText{
		ID:           wCopy.ID,
		UserID:       wCopy.UserID,
		WordText:     wCopy.WordText,
		Translation:  wCopy.Translation,
		Phonetic:     wCopy.Phonetic,
		PartOfSpeech: wCopy.PartOfSpeech,
		Example:      wCopy.Example,
		Notes:        wCopy.Notes,
		AiProvider:   w.AiProvider,
		CreatedAt:    wCopy.CreatedAt,
		UpdatedAt:    wCopy.UpdatedAt,
	}
	var ex []string
	if json.Unmarshal([]byte(strings.TrimSpace(wCopy.Example)), &ex) == nil && len(ex) == 3 {
		out.Examples = ex
	}
	return out, nil
}

// WordsToJSON 将加密的 Word 列表转换为明文 JSON 列表
func WordsToJSON(words []Word) ([]WordWithPlainText, error) {
	result := make([]WordWithPlainText, 0, len(words))
	for _, w := range words {
		plain, err := w.ToJSON()
		if err != nil {
			return nil, err
		}
		result = append(result, *plain)
	}
	return result, nil
}

// MarshalJSON 实现自定义 JSON 序列化
func (w Word) MarshalJSON() ([]byte, error) {
	plain, err := w.ToJSON()
	if err != nil {
		return nil, err
	}
	return json.Marshal(plain)
}
