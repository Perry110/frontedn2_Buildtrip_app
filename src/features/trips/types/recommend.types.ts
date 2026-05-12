/** Matches `ai_rerank_service` /api/v1/recommend JSON (snake_case). */

export interface RecommendAnchorPlacePayload {
  place_id: string
  lat: number
  lng: number
}

export interface RecommendRequestDto {
  user_id: string
  anchor_place: RecommendAnchorPlacePayload | null
  fallback_lat: number
  fallback_lng: number
  candidate_place_ids: string[]
  user_tag_scores: Record<string, number>
  /** Omit or null to skip server-side distance cutoff */
  max_distance_km?: number | null
  limit?: number
  current_tags?: string[] | null
}

export interface RankedPlaceDto {
  place_id: string
  final_score: number
  feat_bpr: number
  feat_dist: number
  feat_tag_sim: number
  feat_pop: number
  noise_delta: number
}

export interface RecommendResponseDto {
  trace_id: string
  results: RankedPlaceDto[]
}
