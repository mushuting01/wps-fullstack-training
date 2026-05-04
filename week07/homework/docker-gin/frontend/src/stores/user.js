import { defineStore } from 'pinia'
import { ref } from 'vue'
import { authAPI, userAPI } from '../utils/api'

export const useUserStore = defineStore('user', () => {
  const token = ref(localStorage.getItem('token') || '')
  const userInfo = ref(null)

  const setToken = (newToken) => {
    token.value = newToken
    localStorage.setItem('token', newToken)
  }

  const setUserInfo = (info) => {
    userInfo.value = info
  }

  const login = async (username, password) => {
    const res = await authAPI.login({ username, password })
    setToken(res.data.token)
    setUserInfo(res.data.user)
    return res
  }

  const register = async (data) => {
    return await authAPI.register(data)
  }

  const fetchUserInfo = async () => {
    if (!token.value) return null
    try {
      const res = await userAPI.getInfo()
      setUserInfo(res.data)
      return res.data
    } catch (error) {
      logout()
      return null
    }
  }

  const logout = () => {
    token.value = ''
    userInfo.value = null
    localStorage.removeItem('token')
  }

  return {
    token,
    userInfo,
    setToken,
    setUserInfo,
    login,
    register,
    fetchUserInfo,
    logout
  }
})
