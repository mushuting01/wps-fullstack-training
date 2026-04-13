package main

import "testing"

// 测试阶梯电价
func TestCalcStepPrice(t *testing.T) {
	tests := []struct {
		name  string
		usage float64
		want  float64
	}{
		{"100度一档", 100, 50},
		{"200度一档上限", 200, 100},
		{"300度二档", 300, 180},
		{"400度二档上限", 400, 260},
		{"450度三档", 450, 320},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := calcStepPrice(tt.usage)
			if got != tt.want {
				t.Errorf("calcStepPrice(%v) = %v, want %v", tt.usage, got, tt.want)
			}
		})
	}
}

// 测试峰谷因子
func TestCalcRateFactor(t *testing.T) {
	tests := []struct {
		name string
		hour int
		want float64
	}{
		{"7点谷电", 7, 0.8},
		{"8点峰电", 8, 1.1},
		{"14点峰电", 14, 1.1},
		{"22点谷电", 22, 0.8},
		{"23点谷电", 23, 0.8},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := calcRateFactor(tt.hour)
			if got != tt.want {
				t.Errorf("calcRateFactor(%v) = %v, want %v", tt.hour, got, tt.want)
			}
		})
	}
}

// 报错校验
func TestCheckInput(t *testing.T) {
	tests := []struct {
		name    string
		usage   float64
		hour    int
		wantErr bool // 是否期望报错
	}{
		{"正常输入", 100, 12, false},
		{"用电量负数", -10, 12, true},
		{"小时负数", 100, -1, true},
		{"小时超过23", 100, 24, true},
		{"小时等于24", 100, 24, true},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			err := checkInput(tt.usage, tt.hour)
			// 判断是否和预期一致
			if (err != nil) != tt.wantErr {
				t.Errorf("checkInput() error = %v, wantErr %v", err, tt.wantErr)
			}
		})
	}
}
