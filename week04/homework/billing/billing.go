package main

import (
	"fmt"
	"math"
	"time"
)

// -------------------------- 常量定义--------------------------
const (
	Version       = "1.0.0" // 计费规则版本号
	PriceTier1    = 0.5     // 第一档单价 0~200度
	PriceTier2    = 0.8     // 第二档单价 201~400度
	PriceTier3    = 1.2     // 第三档单价 401度以上
	Tier1Max      = 200     // 第一档上限
	Tier2Max      = 400     // 第二档上限
	PeakStart     = 8       // 峰电开始
	PeakEnd       = 22      // 峰电结束
	PeakFactor    = 1.1     // 峰电上浮10%
	OffPeakFactor = 0.8     // 谷电下浮20%
)

// -------------------------- 初始化函数--------------------------
func init() {
	fmt.Println("===== 电费计费引擎初始化 =====")
	fmt.Printf("计费规则版本：%s\n", Version)
	fmt.Printf("系统初始化时间：%s\n", time.Now().Format("2006-01-02 15:04:05"))
	fmt.Println("================================")
}

// -------------------------- 阶梯电费计算 --------------------------
func calcStepPrice(usage float64) float64 {
	var total float64

	if usage <= 0 {
		return 0
	}

	if usage <= Tier1Max {
		total = usage * PriceTier1
	} else if usage <= Tier2Max {
		total = Tier1Max*PriceTier1 + (usage-Tier1Max)*PriceTier2
	} else {
		total = Tier1Max*PriceTier1 + (Tier2Max-Tier1Max)*PriceTier2 + (usage-Tier2Max)*PriceTier3
	}

	// 保留两位小数，保证金额精度
	return math.Round(total*100) / 100
}

// -------------------------- 峰谷因子计算 --------------------------
func calcRateFactor(hour int) float64 {
	if hour >= PeakStart && hour < PeakEnd {
		return PeakFactor
	}
	return OffPeakFactor
}

// -------------------------- 格式化输出账单 --------------------------
func formatOutput(usage float64, hour int, finalPrice float64) {
	fmt.Println("\n--- 账单明细 ---")
	fmt.Printf("当前用电：%.2f 度\n", usage)
	fmt.Printf("当前时段：%02d:00 点\n", hour)
	fmt.Printf("最终电费：%.2f 元\n", finalPrice)
	fmt.Println("----------------")
}

// -------------------------- 输入校验 --------------------------
func checkInput(usage float64, hour int) error {
	// 用电量不能为负数
	if usage < 0 {
		return fmt.Errorf("输入错误：用电量不能为负数")
	}
	// 小时必须在 0~23 之间
	if hour < 0 || hour > 23 {
		return fmt.Errorf("输入错误：小时必须在 0~23 之间")
	}
	return nil
}

// -------------------------- 主函数 --------------------------
func main() {
	// 1. 用户输入
	var usage float64
	var hour int

	fmt.Print("\n请输入用电量（度）：")
	fmt.Scan(&usage)
	fmt.Print("请输入用电小时（0~23）：")
	fmt.Scan(&hour)

	err := checkInput(usage, hour)
	if err != nil {
		fmt.Println("程序退出：", err)
		return // 直接退出，不继续计算
	}

	// 2. 计算基础电费
	basePrice := calcStepPrice(usage)

	// 3. 计算峰谷因子
	factor := calcRateFactor(hour)

	// 4. 最终电费
	finalPrice := math.Round(basePrice*factor*100) / 100

	// 5. 输出账单
	formatOutput(usage, hour, finalPrice)
}
