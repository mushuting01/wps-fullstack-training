package main

import (
	"encoding/json"
	"fmt"
)

type Person struct {
	Name string `json:"name"`

	Age int `json:"age"`

	Email string `json:"email"`
}

func main() {

	jsonStr := `{"name":"Jane Smith","age":25,"email":"janesmith@example.com"}`

	var p Person

	//反序列化
	err := json.Unmarshal([]byte(jsonStr), &p)
	if err != nil {
		fmt.Println("反序列化失败：", err)
		return

	}

	fmt.Println("反序列化结果:")
	fmt.Println("姓名：", p.Name)
	fmt.Println("年龄：", p.Age)
	fmt.Println("邮箱：", p.Email)

	newJson, err := json.MarshalIndent(p, "", "  ")

	if err != nil {
		fmt.Println("序列化失败：", err)
		return
	}

	fmt.Println("\n再次序列化后的 JSON:")
	fmt.Println(string(newJson))

}
