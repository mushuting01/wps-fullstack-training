package main

import (
	"encoding/json"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"time"
)

// 完整结构体，匹配所有JSON字段
type Target struct {
	Name         string `json:"name"`
	Address      string `json:"address"`
	Protocol     string `json:"protocol"`
	Timeout      int    `json:"timeout"`
	Port         int    `json:"port"`
	RetryCount   int    `json:"retry_count"`
	CheckContent string `json:"check_content,omitempty"`
}

type Config struct {
	Targets []Target `json:"targets"`
}

func main() {
	// 读取配置文件
	file, err := os.ReadFile("config.json")
	if err != nil {
		fmt.Println("读取配置失败:", err)
		return
	}

	// 解析JSON
	var config Config
	if err := json.Unmarshal(file, &config); err != nil {
		fmt.Println("解析JSON失败:", err)
		return
	}

	fmt.Println("===== 服务监控结果 =====")
	// 遍历所有目标
	for _, target := range config.Targets {
		fmt.Printf("%s → ", target.Name)
		result, err := checkTarget(target)
		if err != nil {
			fmt.Println("Fail")
		} else {
			fmt.Println(result)
		}
	}
}

// 检查单个目标，支持重试
func checkTarget(t Target) (string, error) {
	timeout := time.Millisecond * time.Duration(t.Timeout)
	// 重试循环
	for i := 0; i <= t.RetryCount; i++ {
		var res string
		var err error

		if t.Protocol == "http" {
			res, err = checkHTTP(t.Address, timeout, t.CheckContent)
		} else if t.Protocol == "tcp" {
			res, err = checkTCP(t.Address, t.Port, timeout)
		} else {
			return "", fmt.Errorf("不支持的协议")
		}

		if err == nil {
			return res, nil
		}
		// 重试提示
		if i < t.RetryCount {
			fmt.Printf("(第%d次重试) ", i+1)
		}
	}
	return "", fmt.Errorf("重试失败")
}

// HTTP检查，支持UA、内容校验
func checkHTTP(url string, timeout time.Duration, checkContent string) (string, error) {
	client := http.Client{Timeout: timeout}
	req, _ := http.NewRequest("GET", url, nil)
	// 模拟浏览器UA，解决403问题
	req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")

	resp, err := client.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	// 内容校验逻辑
	if checkContent != "" {
		body, err := io.ReadAll(resp.Body)
		if err != nil {
			return "", err
		}
		if contains(string(body), checkContent) {
			return fmt.Sprintf("Contains \"%s\"", checkContent), nil
		}
		return "", fmt.Errorf("内容不包含%s", checkContent)
	}

	// 状态码校验
	if resp.StatusCode >= 200 && resp.StatusCode < 300 {
		return resp.Status, nil
	}
	return "", fmt.Errorf(resp.Status)
}

// TCP端口检查
func checkTCP(host string, port int, timeout time.Duration) (string, error) {
	addr := fmt.Sprintf("%s:%d", host, port)
	conn, err := net.DialTimeout("tcp", addr, timeout)
	if err != nil {
		return "", err
	}
	conn.Close()
	return "Connected", nil
}

// 字符串包含判断
func contains(s, sub string) bool {
	if len(sub) == 0 {
		return true
	}
	if len(s) < len(sub) {
		return false
	}
	for i := 0; i <= len(s)-len(sub); i++ {
		if s[i:i+len(sub)] == sub {
			return true
		}
	}
	return false
}
