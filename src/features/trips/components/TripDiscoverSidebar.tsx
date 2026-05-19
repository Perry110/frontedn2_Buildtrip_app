import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { env } from '@/config/env'
import { placesApi } from '@/features/places/api/places.api'
import type { PlaceListItem } from '@/features/places/types/places.types'
import { postRecommend } from '@/features/trips/api/recommend.api'
import { placeMatchesTripDestination } from '@/features/trips/utils/place-destination'
import { useTrackBehavior } from '@/features/tracking/hooks/useTrackBehavior'
import { BehaviorActionType } from '@/features/tracking/types/tracking.types'

type DiscoverChip = 'all' | 'hotels' | 'dining' | 'art' | 'cocktails'

const CHIPS: { id: DiscoverChip; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'hotels', label: 'Hotels' },
  { id: 'dining', label: 'Dining' },
  { id: 'art', label: 'Art & history' },
  { id: 'cocktails', label: 'Cocktails' },
]

const BATCH_SIZE = 10
const DISCOVER_RADIUS_KM = 10
const DESTINATION_SEARCH_LIMIT_MAX = 50
const DESTINATION_SEARCH_MAX_PAGES = 5

function chipDisplayLabel(label: string): string {
  return label.toUpperCase()
}

function matchesChip(place: PlaceListItem, chip: DiscoverChip): boolean {
  if (chip === 'all') return true
  const n = `${place.name} ${place.categoryName ?? ''} ${place.address}`.toLowerCase()
  switch (chip) {
    case 'hotels':
      return /\b(hotel|stay|resort|lodge|hostel)\b/i.test(n)
    case 'dining':
      return /\b(restaurant|cafe|dining|bistro|food|kitchen)\b/i.test(n)
    case 'art':
      return /\b(museum|gallery|history|heritage|monument|cathedral|palace|art)\b/i.test(n)
    case 'cocktails':
      return /\b(bar|pub|cocktail|wine|lounge)\b/i.test(n)
    default:
      return true
  }
}

function ratingLabel(p: PlaceListItem): string {
  const r = p.communityRating.averageRating ?? p.seedRating.averageRating
  if (r == null || !Number.isFinite(r)) return '—'
  return r.toFixed(1)
}

function neighborhoodLabel(p: PlaceListItem): string {
  const raw = p.address?.trim()
  if (!raw) return (p.categoryName ?? '').toUpperCase() || '—'
  const first = raw.split(',')[0]?.trim() ?? raw
  return first.length > 42 ? `${first.slice(0, 40)}…` : first.toUpperCase()
}

export interface TripDiscoverSidebarProps {
  open: boolean
  onClose: () => void
  tripTitle: string
  targetDayId: string
  selectedDayId: string
  onSelectedDayId: (dayId: string) => void
  dayOptions: { id: string; label: string }[]
  tripDestinationId: string | null
  /** Copy for the compact anchor info card (no manual picker). */
  anchorSummary: string
  anchorPlacePayload: { place_id: string; lat: number; lng: number } | null
  tripFallbackLatLng: { lat: number; lng: number }
  /** False when itinerary has no stops yet — UI hint only; queries still run using fallback coords. */
  tripHasItemStops: boolean
  itineraryPlaceIds: Set<string>
  onSuggestAdd: (placeId: string) => void
  suggestAddPending: boolean
}

export function TripDiscoverSidebar({
  open,
  onClose,
  tripTitle,
  targetDayId,
  selectedDayId,
  onSelectedDayId,
  dayOptions,
  tripDestinationId,
  anchorSummary,
  anchorPlacePayload,
  tripFallbackLatLng,
  tripHasItemStops,
  itineraryPlaceIds,
  onSuggestAdd,
  suggestAddPending,
}: TripDiscoverSidebarProps) {
  const user = useAuthStore((s) => s.user)
  const userId = user?.id ?? 'guest'
  const { trackAction, trackImpressions } = useTrackBehavior('discover')

  const [searchQuery, setSearchQuery] = useState('')
  const [chip, setChip] = useState<DiscoverChip>('all')
  const [recommendBatch, setRecommendBatch] = useState(0)

  const refCoords = useMemo(() => {
    if (
      anchorPlacePayload &&
      Number.isFinite(anchorPlacePayload.lat) &&
      Number.isFinite(anchorPlacePayload.lng)
    ) {
      return { lat: anchorPlacePayload.lat, lng: anchorPlacePayload.lng }
    }
    return tripFallbackLatLng
  }, [anchorPlacePayload, tripFallbackLatLng])

  useEffect(() => {
    if (!open) return
    setRecommendBatch(0)
  }, [open, tripDestinationId])
  useEffect(() => {
    setRecommendBatch(0)
  }, [chip, searchQuery, selectedDayId, anchorPlacePayload?.place_id])

  const searchTrimmed = searchQuery.trim()

  const hasCatalogAnchor =
    Boolean(tripDestinationId) ||
    (Number.isFinite(refCoords.lat) &&
      Number.isFinite(refCoords.lng) &&
      !(refCoords.lat === 0 && refCoords.lng === 0))

  const destinationQuery = useQuery({
    queryKey: [
      'places',
      'search',
      'discover-sidebar',
      tripDestinationId ?? 'catalog-wide',
      searchTrimmed,
      refCoords.lat,
      refCoords.lng,
    ],
    queryFn: async () => {
      const q = searchTrimmed || undefined
      const base = {
        q,
        sort: 'rating_desc' as const,
        limit: DESTINATION_SEARCH_LIMIT_MAX,
        ...(tripDestinationId ? { destinationId: tripDestinationId } : {}),
      }
      const first = await placesApi.search({
        ...base,
        page: 1,
      })
      const rawPages = Number.isFinite(first.total)
        ? Math.ceil(first.total / DESTINATION_SEARCH_LIMIT_MAX)
        : 1
      const totalPages = Math.min(Math.max(rawPages, 1), DESTINATION_SEARCH_MAX_PAGES)
      if (totalPages <= 1) return first.items

      const rest = await Promise.allSettled(
        Array.from({ length: totalPages - 1 }).map((_, idx) =>
          placesApi.search({
            ...base,
            page: idx + 2,
          }),
        ),
      )
      const restItems = rest
        .filter((r): r is PromiseFulfilledResult<Awaited<ReturnType<typeof placesApi.search>>> => r.status === 'fulfilled')
        .flatMap((r) => r.value.items)
      return [...first.items, ...restItems]
    },
    enabled: open && hasCatalogAnchor,
    staleTime: 30_000,
  })

  const baseCandidates = useMemo(() => {
    const rows = destinationQuery.data ?? []
    const anchorId = anchorPlacePayload?.place_id
    return rows.filter((p) => {
      if (itineraryPlaceIds.has(p.id)) return false
      if (anchorId && p.id === anchorId) return false
      if (!placeMatchesTripDestination(p.destination?.id, tripDestinationId)) return false
      return true
    })
  }, [destinationQuery.data, itineraryPlaceIds, anchorPlacePayload?.place_id, tripDestinationId])

  const activeCandidates = useMemo(
    () => baseCandidates.filter((p) => matchesChip(p, chip)),
    [baseCandidates, chip],
  )

  const candidateIds = useMemo(
    () => activeCandidates.map((p) => p.id).filter(Boolean),
    [activeCandidates],
  )
  const recommendLimit = useMemo(
    () => Math.min(BATCH_SIZE * (1 + recommendBatch), candidateIds.length, 1000),
    [recommendBatch, candidateIds.length],
  )
  const canLoadMore = recommendLimit < candidateIds.length

  const fallbackCoords = refCoords

  const rerankEnabled =
    open &&
    Boolean(env.RERANK_API_BASE_URL) &&
    candidateIds.length > 0 &&
    Number.isFinite(refCoords.lat) &&
    Number.isFinite(refCoords.lng)

  const recommendQuery = useQuery({
    queryKey: [
      'rerank',
      'recommend',
      userId,
      candidateIds.join('|'),
      anchorPlacePayload?.place_id ?? '',
      anchorPlacePayload?.lat ?? '',
      anchorPlacePayload?.lng ?? '',
      fallbackCoords.lat,
      fallbackCoords.lng,
      DISCOVER_RADIUS_KM,
      recommendLimit,
    ],
    queryFn: () =>
      postRecommend({
        user_id: userId,
        anchor_place: anchorPlacePayload,
        fallback_lat: fallbackCoords.lat,
        fallback_lng: fallbackCoords.lng,
        candidate_place_ids: candidateIds,
        user_tag_scores: {},
        // Candidates are already pre-filtered by destinationId.
        // Keep reranker from hard-dropping all rows when metadata coords differ.
        max_distance_km: null,
        limit: Math.max(recommendLimit, 1),
      }),
    enabled: rerankEnabled,
    staleTime: 30_000,
  })

  const placeById = useMemo(() => {
    const m = new Map<string, PlaceListItem>()
    for (const p of activeCandidates) m.set(p.id, p)
    return m
  }, [activeCandidates])

  const rankedPlaces = useMemo(() => {
    const results = recommendQuery.data?.results ?? []
    const ordered: PlaceListItem[] = []
    for (const r of results) {
      const place = placeById.get(r.place_id)
      if (place) ordered.push(place)
    }
    return ordered
  }, [recommendQuery.data?.results, placeById])

  const recommendTraceId = recommendQuery.data?.trace_id

  useEffect(() => {
    if (!recommendTraceId || !recommendQuery.data?.results?.length) return
    trackImpressions(
      recommendTraceId,
      recommendQuery.data.results.map((r, index) => ({
        place_id: r.place_id,
        position_rank: index + 1,
        anchor_place_id: anchorPlacePayload?.place_id ?? null,
        itinerary_step: dayOptions.findIndex((d) => d.id === selectedDayId) + 1 || 1,
        feat_bpr: r.feat_bpr,
        feat_dist: r.feat_dist,
        feat_tag_sim: r.feat_tag_sim,
        feat_pop: r.feat_pop,
      })),
      'discover',
    )
  }, [
    recommendTraceId,
    recommendQuery.data?.results,
    trackImpressions,
    anchorPlacePayload?.place_id,
    selectedDayId,
    dayOptions,
  ])

  const filteredRows = useMemo(() => {
    return rankedPlaces
  }, [rankedPlaces])

  const heading = tripTitle.trim() || 'Trip'
  const anchorCoordsLine =
    anchorPlacePayload &&
    Number.isFinite(anchorPlacePayload.lat) &&
    Number.isFinite(anchorPlacePayload.lng)
      ? `${anchorPlacePayload.lat.toFixed(5)}, ${anchorPlacePayload.lng.toFixed(5)}`
      : `${refCoords.lat.toFixed(5)}, ${refCoords.lng.toFixed(5)}${
          tripHasItemStops ? ' (trip centroid)' : ' (default map center)'
        }`

  return (
    <>
      <div className="shrink-0 pt-24 px-6 pb-4 border-b border-outline-variant flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-headline-md text-primary uppercase tracking-[0.12em] leading-tight">
            Discover · {heading.length > 32 ? `${heading.slice(0, 30)}…` : heading}
          </h3>
          <p className="text-[10px] uppercase tracking-[0.14em] text-on-surface-variant mt-1">
            Within {DISCOVER_RADIUS_KM} km of your anchor
          </p>
        </div>
        <button
          type="button"
          className="material-symbols-outlined shrink-0 text-on-surface-variant hover:text-primary"
          aria-label="Close discover panel"
          onClick={onClose}
        >
          close
        </button>
      </div>

      <div className="p-6 space-y-5 overflow-y-auto flex-1 min-h-0">
        {!env.RERANK_API_BASE_URL ? (
          <p className="text-xs text-error border border-error/40 bg-error-container/30 px-3 py-2 rounded-lg">
            Set <code className="font-mono text-[10px]">VITE_RERANK_API_BASE_URL</code> (e.g.{' '}
            <code className="font-mono text-[10px]">http://localhost:8001/api/v1</code>) to load ranked
            places.
          </p>
        ) : null}

        {!tripHasItemStops ? (
          <p className="text-xs text-on-surface-variant border border-outline-variant rounded-xl px-4 py-3 bg-surface-container-low leading-relaxed">
            No stops yet — suggestions still load using popularity and distance from the{' '}
            <span className="font-semibold text-primary">default map center</span>. Add places to your trip to rank
            around your real route.
          </p>
        ) : null}

        <div className="relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-xl">
            search
          </span>
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full border border-outline-variant rounded-xl pl-11 pr-4 py-3 text-sm bg-surface-container-lowest placeholder:text-on-surface-variant/70"
            placeholder="Search by name or neighborhood..."
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {CHIPS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setChip(c.id)}
              className={`shrink-0 px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-[0.14em] border transition-colors ${
                chip === c.id
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-container-lowest border-outline-variant text-on-surface-variant hover:bg-surface-container-high'
              }`}
            >
              {chipDisplayLabel(c.label)}
            </button>
          ))}
        </div>

        <label className="block space-y-1.5">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-on-surface-variant">
            Trip day
          </span>
          <select
            value={selectedDayId}
            onChange={(e) => onSelectedDayId(e.target.value)}
            className="w-full border border-outline-variant rounded-xl px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] bg-surface-container-lowest"
          >
            {dayOptions.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </select>
        </label>

        <div className="rounded-xl border border-outline-variant bg-surface-container-low px-4 py-3 space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-on-surface-variant">
            Distance anchor
          </p>
          <p className="text-xs text-primary leading-snug">{anchorSummary}</p>
          <p className="text-[10px] font-mono text-on-surface-variant break-all opacity-80">
            {anchorCoordsLine}
          </p>
        </div>

        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-on-surface-variant mb-3">
            Selected for your itinerary
          </p>

          {!hasCatalogAnchor ? (
            <p className="text-sm text-on-surface-variant">
              Add a trip destination or ensure the map has a valid anchor so we can load place candidates.
            </p>
          ) : (
            <>
              {!tripDestinationId ? (
                <p className="text-[11px] text-on-surface-variant border border-outline-variant/60 rounded-lg px-3 py-2 bg-surface-container-low mb-3">
                  No destination on this trip — showing top-rated places across the catalog. Set a destination in trip
                  settings to narrow by region.
                </p>
              ) : (
                <p className="text-[11px] text-on-surface-variant border border-outline-variant/60 rounded-lg px-3 py-2 bg-surface-container-low mb-3">
                  Chỉ hiển thị địa điểm thuộc destination của chuyến đi này.
                </p>
              )}
              {destinationQuery.isLoading ? (
                <p className="text-sm text-on-surface-variant">Loading place candidates…</p>
              ) : destinationQuery.isError ? (
                <p className="text-sm text-error">Could not load place candidates.</p>
              ) : recommendQuery.isError ? (
                <p className="text-sm text-error">
                  {(recommendQuery.error as Error)?.message ?? 'Recommend service unavailable.'}
                </p>
              ) : recommendQuery.isFetching && !recommendQuery.data ? (
                <p className="text-sm text-on-surface-variant">Ranking suggestions…</p>
              ) : filteredRows.length === 0 ? (
                <p className="text-sm text-on-surface-variant">
                  {candidateIds.length === 0
                    ? `No candidates in this list — try More options, search, or widen filters.`
                    : 'No matches — adjust search or filters.'}
                </p>
              ) : (
                <ul className="space-y-4">
                  {filteredRows.map((place) => (
                    <li
                      key={place.id}
                      className="flex gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-3"
                    >
                      <div className="w-20 h-20 shrink-0 rounded-lg bg-surface-container-high overflow-hidden border border-outline-variant/60">
                        {place.thumbnailUrl ? (
                          <img src={place.thumbnailUrl} alt="" className="size-full object-cover" />
                        ) : (
                          <div className="size-full flex items-center justify-center material-symbols-outlined text-on-surface-variant/50">
                            image
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1 flex flex-col gap-2">
                        <div>
                          <p className="text-headline-sm font-bold text-primary uppercase tracking-[0.06em] leading-tight line-clamp-2">
                            {place.name}
                          </p>
                          <p className="text-[11px] text-on-surface-variant mt-1">
                            ★ {ratingLabel(place)} · {neighborhoodLabel(place)}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2 mt-auto">
                          <Link
                            to={`/places/${place.id}`}
                            onClick={() =>
                              trackAction(place.id, BehaviorActionType.VIEW_DETAIL, {
                                traceId: recommendTraceId,
                                eventSource: 'discover',
                              })
                            }
                            className="inline-flex items-center justify-center px-3 py-2 rounded-lg border border-outline-variant text-[10px] font-bold uppercase tracking-[0.12em] text-primary hover:bg-surface-container-high transition-colors"
                          >
                            View details
                          </Link>
                          <button
                            type="button"
                            disabled={!targetDayId || suggestAddPending}
                            onClick={() => {
                              trackAction(place.id, BehaviorActionType.ADD_TO_TRIP, {
                                traceId: recommendTraceId,
                                eventSource: 'discover',
                              })
                              onSuggestAdd(place.id)
                            }}
                            className="inline-flex items-center justify-center px-3 py-2 rounded-lg bg-primary text-on-primary text-[10px] font-bold uppercase tracking-[0.12em] hover:bg-primary/90 disabled:opacity-50 transition-colors"
                          >
                            + Add
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>

        <button
          type="button"
          disabled={
            destinationQuery.isFetching ||
            recommendQuery.isFetching ||
            !Number.isFinite(refCoords.lat) ||
            !Number.isFinite(refCoords.lng) ||
            !canLoadMore
          }
          onClick={() => setRecommendBatch((n) => n + 1)}
          className="w-full py-4 rounded-xl bg-primary text-on-primary text-[11px] font-bold uppercase tracking-[0.18em] hover:bg-primary/90 disabled:opacity-45 transition-colors shadow-lg"
        >
          {destinationQuery.isFetching || recommendQuery.isFetching ? 'Loading…' : 'More options'}
        </button>
        <p className="text-[10px] text-center text-on-surface-variant -mt-3 uppercase tracking-[0.12em]">
          Adds next {BATCH_SIZE} ranked places
          {tripDestinationId ? ' (this destination)' : ' (catalog-wide)'}
        </p>
      </div>
    </>
  )
}
