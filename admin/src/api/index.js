import axios from 'axios'
import { ElMessage } from 'element-plus'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000
})

// 请求拦截器
api.interceptors.request.use(
  config => {
    const token = localStorage.getItem('admin_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  error => Promise.reject(error)
)

// 响应拦截器
api.interceptors.response.use(
  res => {
    if (res.data.code === 0) {
      return res.data
    } else {
      ElMessage.error(res.data.message || '请求失败')
      return Promise.reject(res.data.message)
    }
  },
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('admin_token')
      window.location.href = '/login'
    }
    ElMessage.error(err.response?.data?.message || '网络错误')
    return Promise.reject(err)
  }
)

// 会议相关
export const conferenceApi = {
  list: (params) => api.get('/admin/conferences', { params }),
  create: (data) => api.post('/admin/conferences', data),
  update: (id, data) => api.put(`/admin/conferences/${id}`, data),
  delete: (id) => api.delete(`/admin/conferences/${id}`),
  detail: (id) => api.get(`/admin/conferences/${id}`)
}

// 报名相关
export const registrationApi = {
  list: (params) => api.get('/admin/registrations', { params }),
  update: (id, data) => api.put(`/admin/registrations/${id}`, data),
  export: (params) => api.get('/admin/registrations/export', { params, responseType: 'blob' })
}

// 订单相关
export const orderApi = {
  list: (params) => api.get('/admin/orders', { params }),
  refund: (id, data) => api.post(`/admin/orders/${id}/refund`, data)
}

// 统计相关
export const statsApi = {
  dashboard: () => api.get('/admin/stats/dashboard'),
  conferenceRank: () => api.get('/admin/conference-rank')
}

// 登录
export const authApi = {
  login: (data) => api.post('/admin/login', data)
}

export default api
