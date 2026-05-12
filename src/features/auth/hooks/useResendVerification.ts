import { useMutation } from '@tanstack/react-query'
import { authApi } from '@/features/auth/api/auth.api'
import type { ResendVerificationDto } from '@/features/auth/types/auth.types'

export function useResendVerification() {
  return useMutation({
    mutationFn: (dto: ResendVerificationDto) => authApi.resendVerification(dto),
  })
}
