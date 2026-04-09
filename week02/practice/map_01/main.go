package main

import "fmt"

func main() {
	m := map[string]int{
		"小明": 60,
		"小王": 70,
		"张三": 95,
		"李四": 98,
		"王五": 100,
		"张伟": 88,
	}

	// 打印整个成绩表
	fmt.Println("宿舍6人数学成绩表：", m)

}
