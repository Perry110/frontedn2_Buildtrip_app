import apiClient from '@/lib/api-client'
import type {
  NotificationItem,
  NotificationPreference,
  PaginatedNotifications,
} from '@/features/notifications/types/notifications.types'

function pickPayload<T>(raw: unknown): T {
  if (raw && typeof raw === 'object' && 'data' in (raw as Record<string, unknown>)) {
    return (raw as { data: T }).data
  }
  return raw as T
}

export const notificationsApi = {
  list: async (params?: {
    page?: number
    limit?: number
    isRead?: boolean
  }): Promise<PaginatedNotifications> => {
    const res = await apiClient.get('/notifications', { params })
    const payload = pickPayload<PaginatedNotifications>(res.data)
    return {
      items: payload.items ?? [],
      total: Number(payload.total ?? 0),
      page: Number(payload.page ?? params?.page ?? 1),
      limit: Number(payload.limit ?? params?.limit ?? 20),
    }
  },

  markAsRead: async (id: string): Promise<void> => {
    await apiClient.patch(`/notifications/${id}/read`)
  },

  listPreferences: async (): Promise<NotificationPreference[]> => {
    const res = await apiClient.get('/notifications/preferences')
    return pickPayload<NotificationPreference[]>(res.data)
  },

  updatePreference: async (
    type: string,
    dto: { emailEnabled?: boolean; inAppEnabled?: boolean },
  ): Promise<NotificationPreference> => {
    const res = await apiClient.put(`/notifications/preferences/${type}`, dto)
    return pickPayload<NotificationPreference>(res.data)
  },
}
