import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PublicSiteLayout } from '@/components/layouts/PublicSiteLayout'
import { Alert } from '@/components/ui/Alert'
import { favouritesApi } from '@/features/places/api/favourites.api'
import type { FavouritePlaceEntry } from '@/features/places/types/favourites.types'
import {
  FAVOURITE_IDS_QUERY_KEY,
  FAVOURITE_LIST_QUERY_KEY,
} from '@/features/places/hooks/useFavouritePlace'
import { SharePlaceButton } from '@/features/places/components/SharePlaceButton'

const PLACE_IMAGE_FALLBACK =
  'https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?w=900&q=80'

export default function FavouritePlacesRoute() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const limit = 12

  const favouritesQuery = useQuery({
    queryKey: [...FAVOURITE_LIST_QUERY_KEY, page, limit],
    queryFn: () => favouritesApi.list(page, limit),
  })

  const removeMutation = useMutation({
    mutationFn: (placeId: string) => favouritesApi.remove(placeId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: FAVOURITE_LIST_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: FAVOURITE_IDS_QUERY_KEY }),
      ])
    },
  })

  const data = favouritesQuery.data
  const canPrev = (data?.page ?? 1) > 1
  const canNext = data ? data.page * data.limit < data.total : false

  return (
    <PublicSiteLayout showConcierge>
      <div className="space-y-0 pt-24 min-h-screen">
        <section className="h-56 bg-primary text-on-media flex items-end">
          <div className="max-w-screen-xl mx-auto w-full px-gutter pb-10">
            <h1 className="text-4xl font-extrabold tracking-tight uppercase">Favourite Places</h1>
            <p className="mt-2 text-on-media/80 text-sm">
              Places you saved. Remove from list anytime — this only unfavourites, not delete the
              place.
            </p>
          </div>
        </section>

        <section className="max-w-screen-xl mx-auto px-gutter py-10 space-y-6">
        {favouritesQuery.isError && (
          <Alert
            variant="error"
            message={
              (favouritesQuery.error as { response?: { data?: { message?: string } } })?.response
                ?.data?.message ??
              (favouritesQuery.error as Error)?.message ??
              'Failed to load favourite places.'
            }
          />
        )}

          {favouritesQuery.isLoading && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-64 bg-surface-container-lowest border border-outline-variant rounded-2xl animate-pulse"
                />
              ))}
            </div>
          )}

          {!favouritesQuery.isLoading && data && data.items.length === 0 && (
            <div className="text-center py-16 text-on-surface-variant">
              <span className="material-symbols-outlined text-5xl text-outline-variant block mb-3">
                favorite_border
              </span>
              <p className="mb-4">No favourite places yet.</p>
              <Link
                to="/places"
                className="inline-block px-6 py-3 bg-primary text-on-primary font-label-caps text-[10px] tracking-widest uppercase rounded-lg"
              >
                Explore places
              </Link>
            </div>
          )}

          {data && data.items.length > 0 && (
            <>
              <p className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-[0.15em]">
                {data.total} saved place{data.total !== 1 ? 's' : ''}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {data.items.map((entry) => (
                  <FavouritePlaceCard
                    key={entry.favouriteId}
                    entry={entry}
                    navigate={navigate}
                    removeMutation={removeMutation}
                  />
                ))}
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-outline-variant">
                <p className="text-sm text-on-surface-variant">
                  Page {data.page} · {data.total} total
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={!canPrev}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-4 py-2 border border-outline-variant text-sm disabled:opacity-40 hover:border-primary"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={!canNext}
                    onClick={() => setPage((p) => p + 1)}
                    className="px-4 py-2 border border-outline-variant text-sm disabled:opacity-40 hover:border-primary"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </PublicSiteLayout>
  )
}

function FavouritePlaceCard({
  entry,
  navigate,
  removeMutation,
}: {
  entry: FavouritePlaceEntry
  navigate: (path: string) => void
  removeMutation: {
    mutate: (placeId: string) => void
    isPending: boolean
    variables?: string
  }
}) {
  const place = entry.place
  const rating = place.communityRating.averageRating ?? place.seedRating.averageRating

  return (
    <article className="bg-surface-container-lowest border border-outline-variant rounded-2xl overflow-hidden flex flex-col">
      <button
        type="button"
        onClick={() => navigate(`/places/${place.id}`)}
        className="relative aspect-[16/10] bg-surface-container-low text-left w-full"
      >
        {place.thumbnailUrl ? (
          <img
            src={place.thumbnailUrl}
            alt={place.name}
            className="w-full h-full object-cover"
            loading="lazy"
            onError={(e) => {
              const img = e.currentTarget
              if (img.src !== PLACE_IMAGE_FALLBACK) img.src = PLACE_IMAGE_FALLBACK
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-outline-variant">
            <span className="material-symbols-outlined text-4xl">image</span>
          </div>
        )}
      </button>

      <div className="p-4 flex flex-col gap-3 flex-1">
        <div>
          <h2 className="font-headline-md text-lg text-on-surface line-clamp-1">{place.name}</h2>
          <p className="text-sm text-on-surface-variant line-clamp-1 mt-1">{place.address}</p>
          {rating != null && (
            <p className="text-xs text-on-surface-variant mt-1 flex items-center gap-1">
              <span
                className="material-symbols-outlined text-amber-500 text-[14px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                star
              </span>
              {rating.toFixed(1)}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2 mt-auto pt-2">
          <button
            type="button"
            onClick={() => navigate(`/places/${place.id}`)}
            className="flex-1 min-w-[100px] py-2 border border-outline-variant hover:border-primary text-primary font-label-caps text-[10px] tracking-widest uppercase rounded-xl"
          >
            View
          </button>
          <SharePlaceButton
            placeId={place.id}
            placeName={place.name}
            className="flex-1 min-w-[100px] py-2 border border-outline-variant text-primary font-label-caps text-[10px] tracking-widest uppercase rounded-xl justify-center"
          />
          <button
            type="button"
            disabled={removeMutation.isPending && removeMutation.variables === place.id}
            onClick={() => removeMutation.mutate(place.id)}
            className="flex-1 min-w-[100px] py-2 border border-error/40 text-error hover:bg-error-container font-label-caps text-[10px] tracking-widest uppercase rounded-xl disabled:opacity-50"
          >
            Remove
          </button>
        </div>
      </div>
    </article>
  )
}
