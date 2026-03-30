import axios from 'axios';
import { message } from 'antd';

const request = axios.create({
  baseURL: 'http://localhost:3000/api',
  timeout: 5000
});

request.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

request.interceptors.response.use(
  res => {
    const { data } = res;
    if (data.code !== 0) {
      message.error(data.msg || '请求失败');
      return Promise.reject(data.msg);
    }
    return data.data;
  },
  err => {
    message.error(err.response?.data?.msg || '网络异常');
    return Promise.reject(err);
  }
);

export default request;