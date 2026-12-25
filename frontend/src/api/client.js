import axios from 'axios'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'

export const TOKEN_STORAGE_KEYS = {
  access: 'fitgenius_access_token',
  refresh: 'fitgenius_refresh_token',
}

export function getStoredTokens() {
  return {
    access: localStorage.getItem(TOKEN_STORAGE_KEYS.access),
    refresh: localStorage.getItem(TOKEN_STORAGE_KEYS.refresh),
  }
}

export function setStoredTokens({ access, refresh }) {
  if (access) localStorage.setItem(TOKEN_STORAGE_KEYS.access, access)
  if (refresh) localStorage.setItem(TOKEN_STORAGE_KEYS.refresh, refresh)
}

export function clearStoredTokens() {
  localStorage.removeItem(TOKEN_STORAGE_KEYS.access)
  localStorage.removeItem(TOKEN_STORAGE_KEYS.refresh)
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
})

// Listener hook so AuthContext can react cleanly when refresh fails
let onAuthExpired = null
export function registerAuthExpiredHandler(handler) {
  onAuthExpired = handler
}

apiClient.interceptors.request.use((config) => {
  const { access } = getStoredTokens()
  if (access && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${access}`
  }
  // Let browser/Axios set multipart boundary automatically for FormData uploads
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type']
  } else if (!config.headers['Content-Type']) {
    config.headers['Content-Type'] = 'application/json'
  }
  return config
})

// Queued silent token refresh so concurrent 401s trigger only one refresh request
let isRefreshing = false
let failedQueue = []

function flushQueue(error, newAccessToken = null) {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error)
    } else {
      resolve(newAccessToken)
    }
  })
  failedQueue = []
}

const AUTH_ENDPOINTS = [
  '/auth/login/',
  '/auth/register/',
  '/auth/token/refresh/',
  '/auth/forgot-password/',
  '/auth/reset-password/',
]

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    const status = error.response?.status
    const isAuthEndpoint = AUTH_ENDPOINTS.some((path) =>
      originalRequest?.url?.includes(path)
    )

    if (status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      const { refresh } = getStoredTokens()
      if (!refresh) {
        clearStoredTokens()
        if (onAuthExpired) onAuthExpired()
        return Promise.reject(error)
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        })
          .then((newToken) => {
            originalRequest.headers.Authorization = `Bearer ${newToken}`
            return apiClient(originalRequest)
          })
          .catch((queueErr) => Promise.reject(queueErr))
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        const res = await axios.post(`${API_BASE_URL}/auth/token/refresh/`, {
          refresh,
        })
        const { access: newAccess, refresh: newRefresh } = res.data
        setStoredTokens({ access: newAccess, refresh: newRefresh || refresh })
        flushQueue(null, newAccess)
        originalRequest.headers.Authorization = `Bearer ${newAccess}`
        return apiClient(originalRequest)
      } catch (refreshError) {
        flushQueue(refreshError, null)
        clearStoredTokens()
        if (onAuthExpired) onAuthExpired()
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)

export default apiClient
