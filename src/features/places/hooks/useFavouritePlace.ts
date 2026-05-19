import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { favouritesApi } from '@/features/places/api/favourites.api'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { createOrganicTraceId, trackBehavior } from '@/features/tracking/api/tracking.api'
import { BehaviorActionType } from '@/features/tracking/types/tracking.types'

export const FAVOURITE_IDS_QUERY_KEY = ['favourites', 'ids'] as const
export const FAVOURITE_LIST_QUERY_KEY = ['favourites', 'list'] as const

export function useFavouritePlaceIds() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  return useQuery({
    queryKey: FAVOURITE_IDS_QUERY_KEY,
    queryFn: () => favouritesApi.listIds(),
    enabled: isAuthenticated,
    staleTime: 30_000,
  })
}

export function useFavouritePlace(placeId: string) {
  const queryClient = useQueryClient()
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const idsQuery = useFavouritePlaceIds()

  const favouritedFromIds =
    idsQuery.data !== undefined ? idsQuery.data.includes(placeId) : undefined

  const statusQuery = useQuery({
    queryKey: ['favourites', 'status', placeId],
    queryFn: () => favouritesApi.getStatus(placeId),
    enabled: isAuthenticated && favouritedFromIds === undefined,
    staleTime: 30_000,
  })

  const isFavourited = favouritedFromIds ?? statusQuery.data?.favourited ?? false

  const toggleMutation = useMutation({
    mutationFn: async (next: boolean) => {
      if (next) {
        try {
          await favouritesApi.add(placeId)
        } catch (err) {
          const status = (err as { response?: { status?: number } })?.response?.status
          if (status !== 409) throw err
        }
      } else {
        await favouritesApi.remove(placeId)
      }
    },
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey: FAVOURITE_IDS_QUERY_KEY })
      const previousIds = queryClient.getQueryData<string[]>(FAVOURITE_IDS_QUERY_KEY) ?? []
      const nextIds = next
        ? [...new Set([...previousIds, placeId])]
        : previousIds.filter((id) => id !== placeId)
      queryClient.setQueryData(FAVOURITE_IDS_QUERY_KEY, nextIds)
      queryClient.setQueryData(['favourites', 'status', placeId], { favourited: next })
      return { previousIds }
    },
    onError: (_err, _next, context) => {
      if (context?.previousIds) {
        queryClient.setQueryData(FAVOURITE_IDS_QUERY_KEY, context.previousIds)
      }
    },
    onSuccess: (_data, next) => {
      const userId = useAuthStore.getState().user?.id
      if (!userId) return
      trackBehavior({
        jobType: 'LOG_ACTION',
        trace_id: createOrganicTraceId('favourite'),
        user_id: userId,
        place_id: placeId,
        action_type: next ? BehaviorActionType.FAVOURITE : BehaviorActionType.UNFAVOURITE,
        event_source: 'detail_page',
      })
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: FAVOURITE_IDS_QUERY_KEY })
      void queryClient.invalidateQueries({ queryKey: FAVOURITE_LIST_QUERY_KEY })
      void queryClient.invalidateQueries({ queryKey: ['favourites', 'status', placeId] })
    },
  })

  return {
    isFavourited,
    isLoading: idsQuery.isLoading || statusQuery.isLoading,
    isPending: toggleMutation.isPending,
    toggle: () => toggleMutation.mutate(!isFavourited),
  }
}
