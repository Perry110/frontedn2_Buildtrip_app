import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { authApi } from '@/features/auth/api/auth.api'
import type { ResetPasswordDto } from '@/features/auth/types/auth.types'

export function useResetPassword() {
  const navigate = useNavigate()

  return useMutation({
    mutationFn: (dto: ResetPasswordDto) => authApi.resetPassword(dto),
    onSuccess: () => {
      navigate('/login?reset=success')
    },
  })
}
