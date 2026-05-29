import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || '/api'

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
})

// ─── Response interceptor: normalize error messages ───────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const detail = error?.response?.data?.detail
    if (typeof detail === 'string') {
      error.message = detail
    } else if (Array.isArray(detail)) {
      error.message = detail.map((e) => e.msg).join(', ')
    } else {
      error.message = 'An unexpected error occurred. Please try again.'
    }
    return Promise.reject(error)
  }
)

// ─── Products ──────────────────────────────────────────────────────────────
export const getProducts = () => api.get('/products').then((r) => r.data)
export const getProduct = (id) => api.get(`/products/${id}`).then((r) => r.data)
export const createProduct = (data) => api.post('/products', data).then((r) => r.data)
export const updateProduct = (id, data) => api.put(`/products/${id}`, data).then((r) => r.data)
export const deleteProduct = (id) => api.delete(`/products/${id}`).then((r) => r.data)

// ─── Customers ─────────────────────────────────────────────────────────────
export const getCustomers = () => api.get('/customers').then((r) => r.data)
export const getCustomer = (id) => api.get(`/customers/${id}`).then((r) => r.data)
export const createCustomer = (data) => api.post('/customers', data).then((r) => r.data)
export const deleteCustomer = (id) => api.delete(`/customers/${id}`).then((r) => r.data)

// ─── Orders ────────────────────────────────────────────────────────────────
export const getOrders = () => api.get('/orders').then((r) => r.data)
export const getOrder = (id) => api.get(`/orders/${id}`).then((r) => r.data)
export const createOrder = (data) => api.post('/orders', data).then((r) => r.data)
export const deleteOrder = (id) => api.delete(`/orders/${id}`).then((r) => r.data)

// ─── Dashboard ─────────────────────────────────────────────────────────────
export const getDashboard = () => api.get('/dashboard').then((r) => r.data)
