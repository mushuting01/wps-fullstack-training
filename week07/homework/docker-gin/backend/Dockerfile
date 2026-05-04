# 多阶段构建，运行阶段仅保留二进制与 CA 证书，镜像尽量精简
FROM golang:1.21-alpine AS builder

WORKDIR /app
RUN apk add --no-cache git

COPY go.mod go.sum ./
RUN go env -w GOPROXY=https://goproxy.cn,direct && go mod download

COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o word-learning .

FROM alpine:3.19
WORKDIR /app
RUN apk add --no-cache ca-certificates tzdata && rm -rf /var/cache/apk/*

COPY --from=builder /app/word-learning .

EXPOSE 8080
CMD ["./word-learning"]
