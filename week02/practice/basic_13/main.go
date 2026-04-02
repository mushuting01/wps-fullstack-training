package main

import (
	"fmt"
	"strconv"
)

func Divide(a, b float64) float64 {
	if b == 0 {
		panic("除数不能为0")
	}
	return a / b
}

func SafeDivide(a, b float64) (result float64, errMsg string) {
	defer func() {
		if err := recover(); err != nil {
			errMsg = err.(string)
		}
	}()

	result = Divide(a, b)
	return // 直接返回命名返回值，defer的修改会生效
}

func main() {
	var a1, b1 string

	fmt.Print("请输入被除数：")
	fmt.Scan(&a1)

	fmt.Print("请输入除数：")
	fmt.Scan(&b1)

	a, _ := strconv.ParseFloat(a1, 64)
	b, _ := strconv.ParseFloat(b1, 64)

	result, errMsg := SafeDivide(a, b)

	if errMsg != "" {
		fmt.Println("错误：", errMsg)
	} else {
		fmt.Printf("%.2f / %.2f = %.2f\n", a, b, result)
	}
}
