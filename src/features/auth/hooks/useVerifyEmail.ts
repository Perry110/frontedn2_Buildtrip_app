import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { authApi } from '@/features/auth/api/auth.api'
import type { VerifyEmailDto } from '@/features/auth/types/auth.types'

export function useVerifyEmail() {
  const navigate = useNavigate()

  return useMutation({
    mutationFn: (dto: VerifyEmailDto) => authApi.verifyEmail(dto),
    onSuccess: () => {
      navigate('/login?verified=true')
    },
  })
}
