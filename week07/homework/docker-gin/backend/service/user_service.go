package service

import (
	"errors"
	"log"

	"word-learning/model"
	"word-learning/utils"

	"gorm.io/gorm"
)

type UserService struct{}

// GetUserService 获取用户服务实例
var UserServiceApp = &UserService{}

// Register 用户注册
func (s *UserService) Register(username, password, email, nickname string) (*model.User, error) {
	// 检查用户名是否已存在
	var existingUser model.User
	if err := model.DB.Where("username = ?", username).First(&existingUser).Error; err == nil {
		log.Printf("注册失败: 用户名已存在 - %s", username)
		return nil, errors.New("用户名已存在")
	}

	// 检查邮箱是否已存在
	if email != "" {
		if err := model.DB.Where("email = ?", email).First(&existingUser).Error; err == nil {
			log.Printf("注册失败: 邮箱已被使用 - %s", email)
			return nil, errors.New("邮箱已被使用")
		}
	}

	// 加密密码
	hashedPassword, err := utils.BcryptHash(password)
	if err != nil {
		log.Printf("注册失败: 密码加密错误 - %v", err)
		return nil, err
	}

	// 创建用户
	var emailPtr *string
	if email != "" {
		emailPtr = &email
	}
	user := &model.User{
		Username: username,
		Password: hashedPassword,
		Email:    emailPtr,
		Nickname: nickname,
	}

	if err := model.DB.Create(user).Error; err != nil {
		log.Printf("注册失败: 数据库创建用户错误 - %v", err)
		return nil, err
	}

	return user, nil
}

// Login 用户登录
func (s *UserService) Login(username, password string) (*model.User, error) {
	var user model.User
	if err := model.DB.Where("username = ?", username).First(&user).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("用户名或密码错误")
		}
		return nil, err
	}

	// 验证密码
	if !utils.BcryptCheck(password, user.Password) {
		return nil, errors.New("用户名或密码错误")
	}

	return &user, nil
}

// GetUserByID 根据ID获取用户
func (s *UserService) GetUserByID(id uint) (*model.User, error) {
	var user model.User
	if err := model.DB.First(&user, id).Error; err != nil {
		return nil, err
	}
	return &user, nil
}

// UpdateUser 更新用户信息
func (s *UserService) UpdateUser(id uint, nickname, email string) error {
	updates := map[string]interface{}{}
	if nickname != "" {
		updates["nickname"] = nickname
	}
	// 如果 email 为空字符串，设置为 NULL；否则设置为提供的值
	if email != "" {
		updates["email"] = email
	} else {
		updates["email"] = nil
	}
	return model.DB.Model(&model.User{}).Where("id = ?", id).Updates(updates).Error
}

// ChangePassword 修改密码
func (s *UserService) ChangePassword(id uint, oldPassword, newPassword string) error {
	var user model.User
	if err := model.DB.First(&user, id).Error; err != nil {
		return err
	}

	// 验证旧密码
	if !utils.BcryptCheck(oldPassword, user.Password) {
		return errors.New("原密码错误")
	}

	// 加密新密码
	hashedPassword, err := utils.BcryptHash(newPassword)
	if err != nil {
		return err
	}

	return model.DB.Model(&user).Update("password", hashedPassword).Error
}
