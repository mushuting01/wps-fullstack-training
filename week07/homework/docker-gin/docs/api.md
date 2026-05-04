# API 接口文档

## 认证接口

### 用户注册
- **URL**: `POST /api/auth/register`
- **参数**:
  ```json
  {
    "username": "string",
    "password": "string",
    "email": "string",
    "nickname": "string"
  }
  ```
- **响应**:
  ```json
  {
    "code": 200,
    "message": "注册成功",
    "data": {
      "user_id": 1
    }
  }
  ```

### 用户登录
- **URL**: `POST /api/auth/login`
- **参数**:
  ```json
  {
    "username": "string",
    "password": "string"
  }
  ```
- **响应**:
  ```json
  {
    "code": 200,
    "message": "登录成功",
    "data": {
      "token": "jwt_token_here",
      "expires_at": "2024-01-01T00:00:00Z"
    }
  }
  ```

---

## 用户接口（需认证）

### 获取用户信息
- **URL**: `GET /api/user/info`
- **Headers**: `Authorization: Bearer <token>`
- **响应**:
  ```json
  {
    "code": 200,
    "data": {
      "id": 1,
      "username": "user1",
      "email": "user@example.com",
      "nickname": "用户昵称",
      "created_at": "2024-01-01T00:00:00Z"
    }
  }
  ```

### 更新用户信息
- **URL**: `PUT /api/user/info`
- **Headers**: `Authorization: Bearer <token>`
- **参数**:
  ```json
  {
    "email": "new@example.com",
    "nickname": "新昵称"
  }
  ```

### 修改密码
- **URL**: `POST /api/user/change-password`
- **Headers**: `Authorization: Bearer <token>`
- **参数**:
  ```json
  {
    "old_password": "old123",
    "new_password": "new123"
  }
  ```

---

## 单词接口（需认证）

### 创建单词
- **URL**: `POST /api/words`
- **Headers**: `Authorization: Bearer <token>`
- **参数**:
  ```json
  {
    "word": "hello",
    "translation": "你好",
    "phonetic": "/həˈloʊ/",
    "part_of_speech": "interjection",
    "example": "Hello, how are you?",
    "notes": "打招呼用语"
  }
  ```
- **响应**:
  ```json
  {
    "code": 200,
    "message": "创建成功",
    "data": {
      "id": 1
    }
  }
  ```

### 获取所有单词
- **URL**: `GET /api/words`
- **Headers**: `Authorization: Bearer <token>`
- **响应**:
  ```json
  {
    "code": 200,
    "data": [
      {
        "id": 1,
        "word": "hello",
        "translation": "你好",
        "phonetic": "/həˈloʊ/",
        "part_of_speech": "interjection",
        "example": "Hello, how are you?",
        "notes": "打招呼用语",
        "created_at": "2024-01-01T00:00:00Z"
      }
    ]
  }
  ```

### 分页获取单词
- **URL**: `GET /api/words/page?page=1&page_size=10`
- **Headers**: `Authorization: Bearer <token>`
- **响应**:
  ```json
  {
    "code": 200,
    "data": {
      "list": [...],
      "total": 100,
      "page": 1,
      "page_size": 10
    }
  }
  ```

### 获取单个单词
- **URL**: `GET /api/words/:id`
- **Headers**: `Authorization: Bearer <token>`

### 更新单词
- **URL**: `PUT /api/words/:id`
- **Headers**: `Authorization: Bearer <token>`

### 删除单词（软删除）
- **URL**: `DELETE /api/words/:id`
- **Headers**: `Authorization: Bearer <token>`

### 搜索单词
- **URL**: `GET /api/words/search?keyword=hello`
- **Headers**: `Authorization: Bearer <token>`

---

## AI / 智能查询（需认证）

### 智能查询单词（释义 + 3 条例句 + 记忆技巧；已保存则读库）
- **URL**: `GET /api/words/smart-lookup?word=hello&ai_provider=qwen`
- **Headers**: `Authorization: Bearer <token>`
- **说明**: `ai_provider` 取 `qwen` 或 `deepseek`。若该用户单词本已有该词，返回 `from_database: true`，不调用大模型。
- **响应字段示例**:
  - `word`, `definition`, `examples`（长度 3）, `memory_tip`, `ai_provider`, `from_database`

### 图片讲解（可选）
- **URL**: `POST /api/ai/image-explanation`（`multipart/form-data`：图片 + `word`、`ai_provider`）

---

## 错误码

| 错误码 | 说明 |
|--------|------|
| 200 | 成功 |
| 400 | 请求参数错误 |
| 401 | 未认证或token无效 |
| 403 | 无权限 |
| 404 | 资源不存在 |
| 500 | 服务器内部错误 |
