package main

import "fmt"

func main() {

	str := "abc123abc1122337535541hgfdsa"

	countMap := make(map[rune]int)

	for _, char := range str {
		countMap[char]++
	}

	// 打印每个字符的次数
	fmt.Println("字符出现次数：", countMap)

	// 3. 找出出现次数最多的字符
	maxCount := 0
	maxChar := ' '

	for char, count := range countMap {
		if count > maxCount {
			maxCount = count
			maxChar = char
		}
	}

	// 打印结果
	fmt.Printf("出现次数最多的字符是：%c，出现了 %d 次\n", maxChar, maxCount)
}
