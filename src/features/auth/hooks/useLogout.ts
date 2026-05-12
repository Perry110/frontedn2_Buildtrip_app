import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { authApi } from '@/features/auth/api/auth.api'
import { useAuthStore } from '@/features/auth/store/auth.store'

export function useLogout() {
  const navigate = useNavigate()
  const { refreshToken, clearAuth } = useAuthStore()

  return useMutation({
    mutationFn: () => authApi.logout(refreshToken ?? ''),
    onSettled: () => {
      clearAuth()
      navigate('/login', { replace: true })
    },
  })
}
