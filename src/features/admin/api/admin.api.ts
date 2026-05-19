import apiClient from '@/lib/api-client'
import type { AdminPlace, AdminReview, AdminReviewsResponse } from '@/features/admin/types/admin.types'

function pickArray(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>
    if (Array.isArray(obj.items)) return obj.items
    if (Array.isArray(obj.list)) return obj.list
    if (Array.isArray(obj.data)) return obj.data
  }
  return []
}

function normalizePlace(input: unknown): AdminPlace {
  const p = (input ?? {}) as Record<string, unknown>
  return {
    id: String(p.id ?? ''),
    name: String(p.name ?? p.title ?? 'Unnamed place'),
    description: typeof p.description === 'string' ? p.description : null,
    status: String(p.status ?? 'unknown'),
    address: typeof p.address === 'string' ? p.address : undefined,
    lat: typeof p.lat === 'number' ? p.lat : Number(p.lat ?? 0),
    lng: typeof p.lng === 'number' ? p.lng : Number(p.lng ?? 0),
    city: typeof p.city === 'string' ? p.city : undefined,
    country: typeof p.country === 'string' ? p.country : undefined,
    category: typeof p.category === 'string' ? p.category : undefined,
    categoryName: typeof p.categoryName === 'string' ? p.categoryName : undefined,
    tags: Array.isArray(p.tags) ? (p.tags as string[]) : undefined,
    thumbnailUrl: typeof p.thumbnailUrl === 'string' ? p.thumbnailUrl : null,
    imageUrl: typeof p.imageUrl === 'string' ? p.imageUrl : null,
    deletedAt:
      typeof p.deletedAt === 'string'
        ? p.deletedAt
        : p.deletedAt instanceof Date
          ? p.deletedAt.toISOString()
          : null,
    deletedReason:
      typeof p.deletedReason === 'string'
        ? p.deletedReason
        : typeof p.rejectionReason === 'string'
          ? p.rejectionReason
          : null,
    createdAt: typeof p.createdAt === 'string' ? p.createdAt : undefined,
    updatedAt: typeof p.updatedAt === 'string' ? p.updatedAt : undefined,
    ...p,
  }
}

function normalizeReview(input: unknown): AdminReview {
  const r = (input ?? {}) as Record<string, unknown>
  const deletedAt =
    typeof r.deletedAt === 'string'
      ? r.deletedAt
      : r.deletedAt instanceof Date
        ? r.deletedAt.toISOString()
        : null

  return {
    id: String(r.id ?? ''),
    placeId: String(r.placeId ?? ''),
    placeName: typeof r.placeName === 'string' ? r.placeName : '-',
    userId: String(r.userId ?? ''),
    authorName: typeof r.authorName === 'string' ? r.authorName : 'unknown',
    rating: Number(r.rating ?? 0),
    comment: typeof r.comment === 'string' ? r.comment : null,
    status: deletedAt ? 'deleted' : 'active',
    createdAt: String(r.createdAt ?? ''),
    updatedAt: String(r.updatedAt ?? ''),
    deletedAt,
  }
}

export const adminApi = {
  listPlaces: async (status?: string): Promise<AdminPlace[]> => {
    const res = await apiClient.get('/admin/places', { params: { status } })
    const payload = (res.data as { data?: unknown }).data ?? res.data
    return pickArray(payload).map(normalizePlace)
  },
  listPendingPlaces: async (): Promise<AdminPlace[]> => {
    const res = await apiClient.get('/admin/places/requests/pending')
    const payload = (res.data as { data?: unknown }).data ?? res.data
    return pickArray(payload).map(normalizePlace)
  },
  approvePlace: async (id: string): Promise<void> => {
    await apiClient.patch(`/admin/places/${id}/approve`, {})
  },
  rejectPlace: async (id: string, reason: string): Promise<void> => {
    await apiClient.patch(`/admin/places/${id}/reject`, { reason })
  },
  updatePlace: async (
    id: string,
    dto: {
      name?: string
      description?: string
      address?: string
      category?: string
      thumbnailUrl?: string
      imageUrl?: string
    },
  ): Promise<void> => {
    await apiClient.patch(`/admin/places/${id}`, dto)
  },
  deletePlace: async (id: string, reason: string): Promise<void> => {
    await apiClient.delete(`/admin/places/${id}`, { data: { reason } })
  },
  restorePlace: async (id: string): Promise<void> => {
    await apiClient.patch(`/admin/places/${id}/restore`, {})
  },
  listReviews: async (params: {
    page: number
    limit: number
    q?: string
    rating?: number
    status?: 'all' | 'active' | 'deleted'
  }): Promise<AdminReviewsResponse> => {
    const res = await apiClient.get('/admin/reviews', { params })
    const payload = (res.data as { data?: unknown }).data ?? res.data
    const data = payload as {
      items?: unknown[]
      total?: number
      page?: number
      limit?: number
    }
    const items = Array.isArray(data.items) ? data.items.map(normalizeReview) : []
    return {
      items,
      total: Number(data.total ?? items.length),
      page: Number(data.page ?? params.page),
      limit: Number(data.limit ?? params.limit),
    }
  },
  softDeleteReview: async (reviewId: string): Promise<void> => {
    await apiClient.delete(`/admin/reviews/${reviewId}`)
  },
  restoreReview: async (reviewId: string): Promise<void> => {
    await apiClient.patch(`/admin/reviews/${reviewId}/restore`, {})
  },
}
