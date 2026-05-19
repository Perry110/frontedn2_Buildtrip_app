import { useCallback } from 'react'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { createOrganicTraceId, trackBehavior } from '@/features/tracking/api/tracking.api'
import type {
  BehaviorActionTypeCode,
  PlaceImpressionItem,
  TrackingEventSource,
} from '@/features/tracking/types/tracking.types'

export function useTrackBehavior(defaultSource: TrackingEventSource = 'discover') {
  const userId = useAuthStore((s) => s.user?.id)

  const trackAction = useCallback(
    (
      placeId: string,
      actionType: BehaviorActionTypeCode,
      options?: {
        traceId?: string
        eventSource?: TrackingEventSource
        dwellMs?: number
        ratingValue?: number
      },
    ) => {
      if (!userId || !placeId) return
      trackBehavior({
        jobType: 'LOG_ACTION',
        trace_id: options?.traceId ?? createOrganicTraceId(options?.eventSource ?? defaultSource),
        user_id: userId,
        place_id: placeId,
        action_type: actionType,
        event_source: options?.eventSource ?? defaultSource,
        dwell_ms: options?.dwellMs,
        rating_value: options?.ratingValue,
      })
    },
    [userId, defaultSource],
  )

  const trackImpressions = useCallback(
    (
      traceId: string,
      places: PlaceImpressionItem[],
      eventSource: TrackingEventSource = defaultSource,
    ) => {
      if (!userId || places.length === 0) return
      trackBehavior({
        jobType: 'LOG_IMPRESSIONS',
        trace_id: traceId,
        user_id: userId,
        event_source: eventSource,
        places,
      })
    },
    [userId, defaultSource],
  )

  return { trackAction, trackImpressions, userId }
}
