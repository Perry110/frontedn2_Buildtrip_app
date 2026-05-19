import { env } from '@/config/env'
import type { RecommendRequestDto, RecommendResponseDto } from '@/features/trips/types/recommend.types'

export async function postRecommend(body: RecommendRequestDto): Promise<RecommendResponseDto> {
  const base = env.RERANK_API_BASE_URL
  if (!base) {
    throw new Error('Missing VITE_RERANK_API_BASE_URL (must include /api/v1)')
  }
  let res: Response
  try {
    res = await fetch(`${base}/recommend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    if (msg === 'Failed to fetch' || msg.includes('NetworkError')) {
      throw new Error(
        `Cannot reach rerank service at ${base}/recommend. Start ml-model-service (docker compose up -d ml-model-service) and confirm VITE_RERANK_API_BASE_URL.`,
      )
    }
    throw err
  }
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(text || `Recommend failed (${res.status})`)
  }
  return res.json() as Promise<RecommendResponseDto>
}
