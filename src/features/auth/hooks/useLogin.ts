import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { authApi } from '@/features/auth/api/auth.api'
import { useAuthStore } from '@/features/auth/store/auth.store'
import type { LoginDto } from '@/features/auth/types/auth.types'

export function useLogin() {
  const navigate = useNavigate()
  const setAuth = useAuthStore((s) => s.setAuth)

  return useMutation({
    mutationFn: (dto: LoginDto) => authApi.login(dto),
    onSuccess: (data) => {
      setAuth(data.user, data.accessToken, data.refreshToken)
      if (data.user.role === 'admin') {
        navigate('/admin/dashboard')
        return
      }
      navigate('/')
    },
  })
}
