import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/',
  timeout: 10000,
})

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('adminToken')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('adminToken')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export const getMonitor = () => api.get('/gateway/monitor')

export const getMetrics = () => api.get('/gateway/metrics')

export const getConfig = () => api.get('/gateway/admin/config')

export const reloadConfig = () => api.post('/gateway/admin/reload')

export const getLogs = () => api.get('/gateway/logs')

export const healthCheck = () => api.get('/gateway/health')

export default api