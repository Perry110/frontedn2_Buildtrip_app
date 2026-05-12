import apiClient from '@/lib/api-client'
import type {
  ForgotPasswordDto,
  LoginDto,
  LoginResponse,
  RefreshResponse,
  RegisterDto,
  RegisterResponse,
  ResendVerificationDto,
  ResetPasswordDto,
  VerifyEmailDto,
} from '@/features/auth/types/auth.types'

const unwrap = <T>(res: { data: { data: T } }): T => res.data.data

export const authApi = {
  login: async (dto: LoginDto): Promise<LoginResponse> =>
    unwrap(await apiClient.post('/auth/login', dto)),

  register: async (dto: RegisterDto): Promise<RegisterResponse> =>
    unwrap(await apiClient.post('/auth/register', dto)),

  logout: async (refreshToken: string): Promise<void> => {
    await apiClient.post('/auth/logout', { refreshToken })
  },

  refresh: async (refreshToken: string): Promise<RefreshResponse> =>
    unwrap(await apiClient.post('/auth/refresh', { refreshToken })),

  forgotPassword: async (dto: ForgotPasswordDto): Promise<void> => {
    await apiClient.post('/auth/forgot-password', dto)
  },

  resetPassword: async (dto: ResetPasswordDto): Promise<void> => {
    await apiClient.post('/auth/reset-password', dto)
  },

  verifyEmail: async (dto: VerifyEmailDto): Promise<void> => {
    await apiClient.post('/auth/verify-email', dto)
  },

  resendVerification: async (dto: ResendVerificationDto): Promise<void> => {
    await apiClient.post('/auth/resend-verification', dto)
  },

  getMe: async () => unwrap(await apiClient.get('/auth/me')),
}
