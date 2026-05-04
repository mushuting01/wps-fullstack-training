package model

import (
	"time"

	"gorm.io/gorm"
)

// User 用户表（明文存储）- 软删除
type User struct {
	ID        uint           `gorm:"primaryKey" json:"id"`
	Username  string         `gorm:"size:50;uniqueIndex;not null" json:"username"`
	Password  string         `gorm:"size:255;not null" json:"-"`
	Email     string         `gorm:"size:100;uniqueIndex" json:"email"`
	Nickname  string         `gorm:"size:50" json:"nickname"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"` // 软删除
}

func (User) TableName() string {
	return "users"
}
