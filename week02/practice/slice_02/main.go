package main

import "fmt"

func main() {
	// 定义两个切片
	slice1 := []int{1, 2, 3, 4}
	slice2 := []int{3, 4, 5, 6}

	// 1. 拼接两个切片
	combinedSlice := append(slice1, slice2...)
	fmt.Println("拼接后的切片:", combinedSlice)

	// 2. 去重
	uniqueSlice := make([]int, 0)
	seen := make(map[int]bool) // 用map记录已存在的元素

	for _, v := range combinedSlice {
		if !seen[v] {
			seen[v] = true
			uniqueSlice = append(uniqueSlice, v)
		}
	}

	// 3. 打印去重后的切片
	fmt.Println("去重后的切片:", uniqueSlice)
}
