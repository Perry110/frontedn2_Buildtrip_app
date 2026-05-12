import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { authApi } from '@/features/auth/api/auth.api'
import type { RegisterDto } from '@/features/auth/types/auth.types'

export function useRegister() {
  const navigate = useNavigate()

  return useMutation({
    mutationFn: (dto: RegisterDto) => authApi.register(dto),
    onSuccess: (_data, variables) => {
      navigate(`/verify-email?email=${encodeURIComponent(variables.email)}`)
    },
  })
}
