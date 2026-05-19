export const env = {
  API_BASE_URL:
    (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ||
    'http://localhost:5002/api/v1',
  MAPBOX_ACCESS_TOKEN: (import.meta.env.VITE_MAPBOX_ACCESS_TOKEN as string | undefined) ?? '',
  /** Base URL including `/api/v1` — ml-model-service (Docker: port 8001) */
  RERANK_API_BASE_URL:
    (import.meta.env.VITE_RERANK_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ??
    'http://localhost:8001/api/v1',
} as const
