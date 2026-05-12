import apiClient from '@/lib/api-client'
import type {
  AdminCreateUserDto,
  AdminForcePasswordDto,
  AdminUpdateUserDto,
  AdminUsersListData,
  AdminUsersQuery,
  ChangePasswordDto,
  PublicUserCard,
  UpdateProfileDto,
  UserProfile,
} from '@/features/users/types/users.types'

const unwrap = <T>(res: { data: { data: T } }): T => res.data.data

export const usersApi = {
  // ─── Self-service account ──────────────────────────────────────────────────

  getMyProfile: async (): Promise<UserProfile> =>
    unwrap(await apiClient.get('/account/profile')),

  updateProfile: async (dto: UpdateProfileDto): Promise<UserProfile> =>
    unwrap(await apiClient.put('/account/update', dto)),

  changePassword: async (dto: ChangePasswordDto): Promise<void> => {
    await apiClient.post('/account/password', dto)
  },

  // ─── Public profiles ───────────────────────────────────────────────────────

  getPublicUserById: async (id: string): Promise<PublicUserCard> =>
    unwrap(await apiClient.get(`/users/public/${id}`)),

  getPublicUserByUsername: async (username: string): Promise<PublicUserCard> =>
    unwrap(await apiClient.get(`/users/public/by-username/${username}`)),

  // ─── Admin ─────────────────────────────────────────────────────────────────

  adminListUsers: async (query: AdminUsersQuery): Promise<AdminUsersListData> =>
    unwrap(await apiClient.get('/users', { params: query })),

  adminGetUserById: async (id: string): Promise<UserProfile> =>
    unwrap(await apiClient.get(`/users/${id}`)),

  adminGetUserByUsername: async (username: string): Promise<UserProfile> =>
    unwrap(await apiClient.get(`/users/by-username/${username}`)),

  adminCreateUser: async (dto: AdminCreateUserDto): Promise<UserProfile> =>
    unwrap(await apiClient.post('/users', dto)),

  adminUpdateUser: async (id: string, dto: AdminUpdateUserDto): Promise<UserProfile> =>
    unwrap(await apiClient.patch(`/users/${id}`, dto)),

  adminForcePassword: async (id: string, dto: AdminForcePasswordDto): Promise<void> => {
    await apiClient.post(`/users/${id}/password`, dto)
  },

  adminDeleteUser: async (id: string): Promise<void> => {
    await apiClient.delete(`/users/${id}`)
  },
}
