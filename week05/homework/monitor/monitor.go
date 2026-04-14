package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"sync"
	"time"
)

// protocol:协议
// timeout:超时时间
// port:端口
// retry_count:"失败重试次数"
// check_content:检查响应里是否包含这个文字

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

// 一个新的结构体，记录整个Targets数组，元素就是上一个结构体的元素
type Config struct {
	Targets []Target `json:"targets"`
}

// 新增：结果结构体，统一收集，收集每个探测任务的结果
// 并发探测（好几个任务同时跑），必须打包成一个结构体 → 放进通道
type ProbeResult struct {
	Name    string
	Result  string
	Err     error
	Latency time.Duration // 新增：记录耗时，用于报表
}

func main() {

	//命令行参数
	configFile := flag.String("config", "config.json", "配置文件路径")
	globalTimeout := flag.Int("timeout", 3, "全局超时秒数")
	verbose := flag.Bool("v", false, "详细模式")
	flag.Parse()

	fmt.Println("配置文件:", *configFile)
	fmt.Println("全局超时:", *globalTimeout, "秒")
	fmt.Println("详细模式:", *verbose)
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

	// 全局超时覆盖（命令行 --timeout 生效）
	for i := range config.Targets {
		config.Targets[i].Timeout = *globalTimeout * 1000
	}

	fmt.Println("===== 服务监控结果 =====")
	// // 遍历所有目标
	// for _, target := range config.Targets {
	// 	fmt.Printf("%s → ", target.Name)
	// 	result, err := checkTarget(target)
	// 	if err != nil {
	// 		fmt.Println("Fail")
	// 	} else {
	// 		fmt.Println(result)
	// 	}
	// }

	//并发的核心

	var wg sync.WaitGroup
	resultChan := make(chan ProbeResult, len(config.Targets))

	//循环启动协程
	for _, target := range config.Targets {
		wg.Add(1)
		go func(t Target) {
			defer wg.Done()

			time.Sleep(1 * time.Second) // 模拟耗时
			start := time.Now()
			result, err := checkTarget(t)
			//发送结果到channel
			resultChan <- ProbeResult{
				Name:    t.Name,
				Result:  result,
				Err:     err,
				Latency: time.Since(start),
			}

		}(target)
	}

	//等待所有的协程完成后关闭channel
	go func() {
		wg.Wait()
		close(resultChan)
	}()

	// 统一收集结果，打印
	var results []ProbeResult
	for res := range resultChan {
		results = append(results, res)
		if res.Err != nil {
			fmt.Printf("%s → Fail (耗时: %v)\n", res.Name, res.Latency)
		} else {
			fmt.Printf("%s → %s (耗时: %v)\n", res.Name, res.Result, res.Latency)
		}
	}

	//结果统计报表，智能分析
	fmt.Println("\n===== 性能分析报表 =====")
	total := len(results)
	success := 0

	//最大耗时，最小耗时，总耗时
	var maxLatency, minLatency, totalLatency time.Duration
	minLatency = 1 << 60 // 初始化为最大值（一个超级大的数字）

	// 统计数据
	for _, res := range results {
		if res.Err == nil {
			success++
			totalLatency += res.Latency
			if res.Latency > maxLatency {
				maxLatency = res.Latency
			}
			if res.Latency < minLatency {
				minLatency = res.Latency
			}
		}
	}

	// 打印统计
	fmt.Printf("总目标数: %d\n", total)
	fmt.Printf("成功数: %d | 失败数: %d | 成功率: %.2f%%\n", success, total-success, float64(success)/float64(total)*100)
	if success > 0 {
		fmt.Printf("平均响应时间: %v | 最大: %v | 最小: %v\n", totalLatency/time.Duration(success), maxLatency, minLatency)
	}

	fmt.Println("\n===== 全部探测完成 =====")
}

// 检查单个目标，支持重试
func checkTarget(t Target) (string, error) {
	timeout := time.Millisecond * time.Duration(t.Timeout)
	// 重试循环
	for i := 0; i <= t.RetryCount; i++ {
		var res string
		var err error

		switch t.Protocol {
		case "http":
			res, err = checkHTTP(t.Address, timeout, t.CheckContent)
		case "tcp":
			res, err = checkTCP(t.Address, t.Port, timeout)
		default:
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

	// 	NewRequest：创建一个 “请求对象”，准备访问网页
	// "GET"：获取内容（最常用）
	// url：要访问的地址
	// nil：没有附带数据
	req, _ := http.NewRequest("GET", url, nil)

	// 模拟浏览器UA，解决403问题
	req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")

	// 	Do(req) = 提交申请表 → 访问网址
	// resp：服务器返回的结果（状态码、内容…）
	// err：是否失败
	resp, err := client.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	// 内容校验逻辑
	if checkContent != "" {

		// 把网页的所有文字、代码全部读出来。
		body, err := io.ReadAll(resp.Body)
		if err != nil {
			return "", err
		}
		if contains(string(body), checkContent) {
			// 就去网页里找有没有 Go
			return fmt.Sprintf("Contains \"%s\"", checkContent), nil
		}
		return "", fmt.Errorf("内容不包含%s", checkContent)
	}

	// 状态码校验
	if resp.StatusCode >= 200 && resp.StatusCode < 300 {
		return resp.Status, nil
	}
	return "", fmt.Errorf("%s", resp.Status)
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
