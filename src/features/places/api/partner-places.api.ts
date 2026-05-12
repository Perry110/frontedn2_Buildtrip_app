import apiClient from '@/lib/api-client'
import type {
  CreatePlaceRequestDto,
  PartnerPlaceItem,
} from '@/features/places/types/places.types'

function normalizePartnerPlace(input: unknown): PartnerPlaceItem {
  const p = (input ?? {}) as Record<string, unknown>
  return {
    id: String(p.id ?? ''),
    name: String(p.name ?? ''),
    description: typeof p.description === 'string' ? p.description : null,
    address: String(p.address ?? ''),
    lat: Number(p.lat ?? 0),
    lng: Number(p.lng ?? 0),
    category: typeof p.category === 'string' ? p.category : null,
    tags: Array.isArray(p.tags) ? (p.tags as string[]) : [],
    ownerId: typeof p.ownerId === 'string' ? p.ownerId : undefined,
    status:
      p.status === 'pending' || p.status === 'published' || p.status === 'rejected'
        ? p.status
        : 'pending',
    thumbnailUrl: typeof p.thumbnailUrl === 'string' ? p.thumbnailUrl : null,
    imageUrl: typeof p.imageUrl === 'string' ? p.imageUrl : null,
    deletedAt: typeof p.deletedAt === 'string' ? p.deletedAt : null,
    deletedReason: typeof p.deletedReason === 'string' ? p.deletedReason : null,
  }
}

function pickPayload<T>(raw: unknown): T {
  if (raw && typeof raw === 'object' && 'data' in (raw as Record<string, unknown>)) {
    return (raw as { data: T }).data
  }
  return raw as T
}

export const partnerPlacesApi = {
  listMyPlaces: async (): Promise<PartnerPlaceItem[]> => {
    const res = await apiClient.get('/partner/places')
    const payload = pickPayload<unknown>(res.data)
    const items = Array.isArray(payload) ? payload : []
    return items.map(normalizePartnerPlace)
  },

  createPlaceRequest: async (dto: CreatePlaceRequestDto): Promise<void> => {
    await apiClient.post('/partner/places', dto)
  },
}
