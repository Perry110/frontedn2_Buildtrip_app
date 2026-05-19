import apiClient from '@/lib/api-client'
import type {
  FavouriteStatus,
  PaginatedFavouritePlaces,
} from '@/features/places/types/favourites.types'

function pickPayload<T>(raw: unknown): T {
  if (raw && typeof raw === 'object' && 'data' in (raw as Record<string, unknown>)) {
    return (raw as { data: T }).data
  }
  return raw as T
}

export const favouritesApi = {
  listIds: async (): Promise<string[]> => {
    const res = await apiClient.get('/account/favourite-place-ids')
    const payload = pickPayload<string[] | { placeIds?: string[] }>(res.data)
    if (Array.isArray(payload)) return payload
    if (payload && Array.isArray(payload.placeIds)) return payload.placeIds
    return []
  },

  list: async (page = 1, limit = 20): Promise<PaginatedFavouritePlaces> => {
    const res = await apiClient.get('/account/favourite-places', { params: { page, limit } })
    return pickPayload<PaginatedFavouritePlaces>(res.data)
  },

  getStatus: async (placeId: string): Promise<FavouriteStatus> => {
    const res = await apiClient.get(`/places/${placeId}/favourite`)
    const payload = pickPayload<FavouriteStatus | boolean>(res.data)
    if (typeof payload === 'boolean') return { favourited: payload }
    return payload
  },

  add: async (placeId: string): Promise<void> => {
    await apiClient.post(`/places/${placeId}/favourite`)
  },

  remove: async (placeId: string): Promise<void> => {
    await apiClient.delete(`/places/${placeId}/favourite`)
  },
}
