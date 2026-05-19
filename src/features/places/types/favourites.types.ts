import type { PlaceListItem } from '@/features/places/types/places.types'

export interface FavouritePlaceEntry {
  favouriteId: string
  favouritedAt: string
  place: PlaceListItem
}

export interface PaginatedFavouritePlaces {
  items: FavouritePlaceEntry[]
  total: number
  page: number
  limit: number
}

export interface FavouriteStatus {
  favourited: boolean
}
