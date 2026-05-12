import axios from 'axios'
import { env } from '@/config/env'
import { useAuthStore } from '@/features/auth/store/auth.store'

const apiClient = axios.create({
  baseURL: env.API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
})

// Attach access token on every request
apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Handle 401: refresh → retry; on failure clear auth and redirect to login
apiClient.interceptors.response.use(
  (response) => response,
  async (error: import('axios').AxiosError) => {
    const originalRequest = error.config as import('axios').InternalAxiosRequestConfig & {
      _retry?: boolean
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true
      const { refreshToken, updateTokens, clearAuth } = useAuthStore.getState()

      if (refreshToken) {
        try {
          const res = await axios.post(`${env.API_BASE_URL}/auth/refresh`, { refreshToken })
          const data = res.data.data as { accessToken: string; refreshToken: string }
          updateTokens(data.accessToken, data.refreshToken)
          originalRequest.headers.Authorization = `Bearer ${data.accessToken}`
          return apiClient(originalRequest)
        } catch {
          clearAuth()
          window.location.href = '/login'
        }
      } else {
        clearAuth()
        window.location.href = '/login'
      }
    }

    return Promise.reject(error)
  },
)

export default apiClient
