@echo off
echo ========================================
echo   WordPress + MySQL Docker 部署
echo ========================================
echo.

echo [1/2] 启动 MySQL 容器...
docker run -d --name mysql-wp -e MYSQL_ROOT_PASSWORD=root123 -e MYSQL_DATABASE=wordpress -e MYSQL_USER=wpuser -e MYSQL_PASSWORD=wp123 -v mysql-data:/var/lib/mysql mysql:5.7

echo.
echo [2/2] 启动 WordPress 容器...
docker run -d --name wordpress -p 8080:80 --link mysql-wp -e WORDPRESS_DB_HOST=mysql-wp -e WORDPRESS_DB_USER=wpuser -e WORDPRESS_DB_PASSWORD=wp123 -e WORDPRESS_DB_NAME=wordpress wordpress:latest

echo.
echo ========================================
echo   部署完成！
echo ========================================
echo.
echo 等待 1-2 分钟让容器启动...
echo 然后访问: http://localhost:8080
echo.
echo 数据库配置:
echo   主机: mysql-wp
echo   用户: wpuser
echo   密码: wp123
echo   数据库: wordpress
echo.
pause
