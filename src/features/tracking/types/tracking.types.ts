/** Mirrors backend `tracking-action-type.ts` */
export const BehaviorActionType = {
  IMPRESSION: 0,
  VIEW_DETAIL: 1,
  ADD_TO_TRIP: 2,
  DWELL_CARD: 3,
  DWELL_DETAIL: 4,
  FAVOURITE: 5,
  REVIEW_HIGH: 6,
  REVIEW_LOW: 7,
  SKIP: -1,
  UNFAVOURITE: -2,
  REMOVE_FROM_TRIP: -3,
} as const

export type BehaviorActionTypeCode =
  (typeof BehaviorActionType)[keyof typeof BehaviorActionType]

export type TrackingEventSource =
  | 'discover'
  | 'search'
  | 'detail_page'
  | 'trip_detail'
  | 'home'
  | 'favourite_list'

export type TrackingJobType = 'LOG_IMPRESSIONS' | 'LOG_ACTION'

export interface PlaceImpressionItem {
  place_id: string
  position_rank: number
  anchor_place_id?: string | null
  itinerary_step: number
  feat_bpr: number
  feat_dist: number
  feat_tag_sim: number
  feat_pop: number
}

export interface TrackingPostPayload {
  jobType: TrackingJobType
  trace_id: string
  user_id: string
  event_source?: TrackingEventSource
  places?: PlaceImpressionItem[]
  place_id?: string
  action_type?: BehaviorActionTypeCode
  dwell_ms?: number
  rating_value?: number
}
