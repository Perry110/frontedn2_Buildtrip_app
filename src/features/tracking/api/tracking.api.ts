import { env } from '@/config/env'
import type { TrackingPostPayload } from '@/features/tracking/types/tracking.types'

/** Fire-and-forget behavior tracking (no auth header required on public endpoint). */
export function trackBehavior(payload: TrackingPostPayload): void {
  const base = env.API_BASE_URL
  if (!base) return

  void fetch(`${base}/tracking`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => {
    /* non-blocking */
  })
}

export function createOrganicTraceId(prefix = 'organic'): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`
}
