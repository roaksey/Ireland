import axios from 'axios'
import { API } from './endpoints'

export const http = axios.create({
  baseURL: API.baseURL,
  withCredentials: false,
})

http.interceptors.request.use(cfg => {
  const token = localStorage.getItem('token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})
