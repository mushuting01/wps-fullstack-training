package config

import (
	"os"
)

type Config struct {
	DBHost      string
	DBPort      string
	DBUser      string
	DBPassword  string
	DBName      string
	JWTSecret   string
	AIURL       string
	AIKey       string
	DeepSeekURL string
	DeepSeekKey string
	ServerPort  string
	RedisAddr   string
	RedisPassword string
}

func LoadConfig() *Config {
	return &Config{
		DBHost:       getEnv("DB_HOST", "localhost"),
		DBPort:       getEnv("DB_PORT", "3306"),
		DBUser:       getEnv("DB_USER", "root"),
		DBPassword:   getEnv("DB_PASSWORD", ""),
		DBName:       getEnv("DB_NAME", "word_learning"),
		JWTSecret:    getEnv("JWT_SECRET", "word-learning-secret-key-2024"),
		AIURL:        getEnv("AI_URL", "https://dashscope.aliyuncs.com/compatible-mode/v1"),
		AIKey:        getEnv("AI_KEY", ""),
		DeepSeekURL:  getEnv("DEEPSEEK_URL", "https://dashscope.aliyuncs.com/compatible-mode/v1"),
		DeepSeekKey:  getEnv("DEEPSEEK_API_KEY", ""),
		ServerPort:   getEnv("SERVER_PORT", "8080"),
		RedisAddr:    getEnv("REDIS_ADDR", "localhost:6379"),
		RedisPassword: getEnv("REDIS_PASSWORD", ""),
	}
}

func getEnv(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}

var AppConfig *Config

func InitConfig() {
	AppConfig = LoadConfig()
}
