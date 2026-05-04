# Docker 部署 WordPress + MySQL

# 1. 启动 MySQL 容器
docker run -d \
  --name mysql-wp \
  -e MYSQL_ROOT_PASSWORD=root123 \
  -e MYSQL_DATABASE=wordpress \
  -e MYSQL_USER=wpuser \
  -e MYSQL_PASSWORD=wp123 \
  -v mysql-data:/var/lib/mysql \
  mysql:5.7

# 2. 启动 WordPress 容器
docker run -d \
  --name wordpress \
  -p 8080:80 \
  --link mysql-wp \
  -e WORDPRESS_DB_HOST=mysql-wp \
  -e WORDPRESS_DB_USER=wpuser \
  -e WORDPRESS_DB_PASSWORD=wp123 \
  -e WORDPRESS_DB_NAME=wordpress \
  wordpress:latest

echo "WordPress 已启动"
echo "访问 http://localhost:8080 完成安装向导"
