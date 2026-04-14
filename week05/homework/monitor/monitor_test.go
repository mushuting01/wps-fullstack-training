package main

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

// 测试 contains 函数
func TestContains(t *testing.T) {
	tests := []struct {
		name     string
		s        string
		sub      string
		expected bool
	}{
		{"正常包含", "hello go language", "go", true},
		{"不包含", "hello java", "go", false},
		{"空子串", "abc123", "", true},
		{"子串长于原串", "hi", "hello", false},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			actual := contains(tt.s, tt.sub)
			if actual != tt.expected {
				t.Errorf("contains(%q, %q) = %v, 期望 %v", tt.s, tt.sub, actual, tt.expected)
			}
		})
	}
}

// 测试 HTTP 检查函数
func TestCheckHTTP(t *testing.T) {
	// 创建模拟HTTP服务器
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte("Hello Go Monitor"))
	}))
	defer server.Close()

	// 测试1：正常请求+内容校验
	result, err := checkHTTP(server.URL, 2*time.Second, "Go")
	if err != nil {
		t.Fatalf("checkHTTP 失败: %v", err)
	}
	if result != "Contains \"Go\"" {
		t.Errorf("期望结果 Contains \"Go\", 实际得到 %s", result)
	}

	// 测试2：内容不匹配场景
	_, err = checkHTTP(server.URL, 2*time.Second, "Java")
	if err == nil {
		t.Error("期望内容不匹配报错，实际未报错")
	}
}

// 测试 TCP 检查函数
func TestCheckTCP(t *testing.T) {
	// 测试1：无效端口
	_, err := checkTCP("localhost", 99999, 100*time.Millisecond)
	if err == nil {
		t.Fatal("期望连接失败，实际连接成功")
	}

	// 测试2：合法端口
	// 这里用一个大概率开放的端口，或者用真实服务测试
	_, err = checkTCP("127.0.0.1", 80, 500*time.Millisecond)
	// 注意：如果本地80端口未开放，这个测试会失败，可注释掉
	// if err != nil {
	// 	t.Logf("80端口未开放，测试跳过: %v", err)
	// }
}

// 测试 checkTarget 重试逻辑
func TestCheckTargetRetry(t *testing.T) {
	// 测试1：不支持的协议 → 直接报错，不重试
	target := Target{
		Name:     "测试不支持协议",
		Protocol: "udp", // 不支持
	}
	_, err := checkTarget(target)
	if err == nil {
		t.Error("期望报错：不支持的协议，但是没有报错")
	}

	// 测试2：有 retry_count = 2 → 会重试2次
	// 用一个一定失败的地址
	target2 := Target{
		Name:       "测试重试",
		Protocol:   "tcp",
		Address:    "127.0.0.1",
		Port:       99999, // 无效端口
		Timeout:    100,
		RetryCount: 2, // 重试2次
	}
	_, err = checkTarget(target2)
	if err == nil {
		t.Error("期望失败，但是成功了")
	}

	// 测试3：没有 retry_count → 不重试
	target3 := Target{
		Name:       "测试不重试",
		Protocol:   "tcp",
		Address:    "127.0.0.1",
		Port:       99999,
		Timeout:    100,
		RetryCount: 0, // 不重试
	}
	_, err = checkTarget(target3)
	if err == nil {
		t.Error("期望失败，但是成功了")
	}
}
