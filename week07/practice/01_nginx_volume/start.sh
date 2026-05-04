#!/bin/bash
# Nginx 容器与本地目录映射

docker run -d \
  --name nginx-test \
  -p 8080:80 \
  -v "$(pwd)/index.html:/usr/share/nginx/html/index.html:ro" \
  nginx:alpine

echo "Nginx 容器已启动"
echo "访问 http://localhost:8080 查看页面"
