# WordPress + MySQL 部署

## 快速启动

在 CMD 中运行：

```cmd
cd D:\moushuting\week07\practice\02_go_api
start.bat
```

## 或手动运行

### 1. 启动 MySQL
```bash
docker run -d --name mysql-wp -e MYSQL_ROOT_PASSWORD=root123 -e MYSQL_DATABASE=wordpress -e MYSQL_USER=wpuser -e MYSQL_PASSWORD=wp123 -v mysql-data:/var/lib/mysql mysql:5.7
```

### 2. 启动 WordPress
```bash
docker run -d --name wordpress -p 8080:80 --link mysql-wp -e WORDPRESS_DB_HOST=mysql-wp -e WORDPRESS_DB_USER=wpuser -e WORDPRESS_DB_PASSWORD=wp123 -e WORDPRESS_DB_NAME=wordpress wordpress:latest
```

## 验证

1. 等待约 1-2 分钟让容器启动
2. 浏览器访问 http://localhost:8080
3. 完成 WordPress 安装向导

## 数据库配置

| 配置项 | 值 |
|--------|-----|
| 数据库主机 | mysql-wp |
| 数据库名 | wordpress |
| 用户名 | wpuser |
| 密码 | wp123 |

## 清理

```bash
docker stop wordpress mysql-wp
docker rm wordpress mysql-wp
docker volume rm mysql-data
```
