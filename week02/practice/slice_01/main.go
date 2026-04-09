package main

import "fmt"

func main() {

	var slice1 = []int{1, 2, 3, 4, 5, 6, 7, 8, 9, 10}
	fmt.Println("初始切片为：", slice1)

	subSlice := slice1[2:7]

	fmt.Println("第三到七的元素分别为：", subSlice)

	slice1 = append(slice1, 11, 12, 13)
	fmt.Println("添加后的切片为：", slice1)

	slice1 = append(slice1[:4], slice1[5:]...)
	fmt.Println("删除第五个元素后：", slice1)

	for i := range slice1 {
		slice1[i] = slice1[i] * 2
	}
	fmt.Println("元素乘以2后：", slice1)

	fmt.Println("最终切片内容:", slice1)
	fmt.Println("切片容量:", cap(slice1))

}
