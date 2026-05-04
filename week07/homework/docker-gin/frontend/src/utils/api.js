import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 30000
})

// 请求拦截器 - 添加 Token
api.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  error => {
    return Promise.reject(error)
  }
)

// 响应拦截器 - 处理错误
api.interceptors.response.use(
  response => {
    const res = response.data
    if (res.code !== 200) {
      // Token 过期
      if (res.code === 401) {
        localStorage.removeItem('token')
        window.location.href = '/login'
      }
      return Promise.reject(new Error(res.message || '请求失败'))
    }
    return res
  },
  error => {
    if (error.response) {
      if (error.response.status === 401) {
        localStorage.removeItem('token')
        window.location.href = '/login'
      }
      const data = error.response.data
      const msg = data && (data.message || data.msg)
      if (msg) {
        return Promise.reject(new Error(msg))
      }
    }
    return Promise.reject(error)
  }
)

// 认证相关 API
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data)
}

// 用户相关 API
export const userAPI = {
  getInfo: () => api.get('/user/info'),
  updateInfo: (data) => api.put('/user/info', data),
  changePassword: (data) => api.post('/user/change-password', data)
}

// 单词相关 API
export const wordAPI = {
  getWords: () => api.get('/words'),
  getWordsPage: (params) => api.get('/words/page', { params }),
  smartLookup: (word, aiProvider = 'qwen') =>
    api.get('/words/smart-lookup', { params: { word, ai_provider: aiProvider }, timeout: 120000 }),
  getWord: (id) => api.get(`/words/${id}`),
  createWord: (data) => api.post('/words', data),
  updateWord: (id, data) => api.put(`/words/${id}`, data),
  deleteWord: (id) => api.delete(`/words/${id}`),
  searchWords: (keyword) => api.get('/words/search', { params: { keyword } }),
  addWord: (word) => api.post('/words', { word_text: word })
}

export default api
