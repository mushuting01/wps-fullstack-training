package main

import (
	"fmt"
	"log"

	"github.com/joho/godotenv"
	appapi "word-learning/api"
	"word-learning/config"
	"word-learning/middleware"
	"word-learning/model"

	"github.com/gin-gonic/gin"
)

func main() {
	// 加载 .env 文件（仅在非 Docker 环境生效）
	if err := godotenv.Load(); err != nil {
		log.Println("未找到 .env 文件或加载失败，将使用系统环境变量")
	}

	// 初始化配置
	config.InitConfig()

	// 初始化数据库
	if err := model.InitDB(); err != nil {
		log.Fatalf("数据库初始化失败: %v", err)
	}
	defer model.CloseDB()

	// 初始化 Gin（跨域不在后端处理：开发环境用 Vite proxy，生产环境用 Nginx 同源反代）
	r := gin.Default()

	// 初始化处理器
	userHandler := appapi.NewUserHandler()
	wordHandler := appapi.NewWordHandler()

	// 公开路由
	pub := r.Group("/api")
	{
		pub.POST("/auth/register", userHandler.Register)
		pub.POST("/auth/login", userHandler.Login)
	}

	// 需要认证的路由
	auth := r.Group("/api")
	auth.Use(middleware.AuthMiddleware())
	{
		// 用户相关
		auth.GET("/user/info", userHandler.GetUserInfo)
		auth.PUT("/user/info", userHandler.UpdateUserInfo)
		auth.POST("/user/change-password", userHandler.ChangePassword)

		// 单词本 CRUD（固定路径须注册在 /words/:id 之前，避免被当成 id）
		auth.POST("/words", wordHandler.CreateWord)
		auth.GET("/words", wordHandler.GetWords)
		auth.GET("/words/page", wordHandler.GetWordsWithPage)
		auth.GET("/words/smart-lookup", wordHandler.SmartLookupWord)
		auth.GET("/words/search", wordHandler.SearchWords)
		auth.GET("/words/:id", wordHandler.GetWord)
		auth.PUT("/words/:id", wordHandler.UpdateWord)
		auth.DELETE("/words/:id", wordHandler.DeleteWord)

		// 图片讲解（可选）
		auth.POST("/ai/image-explanation", wordHandler.GenerateImageExplanation)
	}

	// 健康检查
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok"})
	})

	// 启动服务
	addr := fmt.Sprintf(":%s", config.AppConfig.ServerPort)
	log.Printf("单词学习系统启动成功，监听地址: %s", addr)
	if err := r.Run(addr); err != nil {
		log.Fatalf("服务启动失败: %v", err)
	}
}
