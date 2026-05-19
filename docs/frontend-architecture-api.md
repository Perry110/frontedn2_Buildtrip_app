# Frontend2 (Vite) — Kiến trúc & tích hợp API

Tài liệu tổng quan **kiến trúc ứng dụng** và **cách gọi API** của `frontend2/vite-project`, căn chỉnh với backend **NestJS `backend2`** (`/api/...`) và service gợi ý **`ai_rerank_service`**.

---

## 1. Công nghệ & entry

| Thành phần | Công nghệ |
|------------|-----------|
| Runtime / build | Vite, React 18, TypeScript |
| Routing | `react-router-dom` (`createBrowserRouter`) |
| Server state | TanStack Query (`@tanstack/react-query`) |
| HTTP (backend chính) | Axios instance `apiClient` (`src/lib/api-client.ts`) |
| Auth persistence | Zustand + `persist` (`src/features/auth/store/auth.store.ts`) |
| Gợi ý địa điểm | `fetch` trực tiếp tới `RERANK_API_BASE_URL` (`src/features/trips/api/recommend.api.ts`) |
| Bản đồ | Mapbox GL (token `VITE_MAPBOX_ACCESS_TOKEN` qua `src/config/env.ts`) |

**Entry:** `src/main.tsx` → `App.tsx` → `AppProviders` + `RouterProvider`.

---

## 2. Cấu trúc thư mục (theo feature)

```
src/
├── app/
│   ├── router.tsx          # Định nghĩa route, AuthGuard, AdminGuard
│   ├── providers.tsx       # QueryClientProvider
│   └── routes/             # Trang theo URL (thin containers)
├── config/
│   └── env.ts              # Biến môi trường Vite
├── lib/
│   ├── api-client.ts       # Axios + Bearer + refresh 401
│   └── query-client.ts     # Default options React Query
├── components/             # Layout, UI dùng chung, guards
└── features/               # Theo nghiệp vụ
    ├── auth/               # api, hooks, store, types
    ├── users/
    ├── places/
    ├── trips/
    ├── notifications/
    └── admin/
```

**Quy ước:** Mỗi feature thường có `api/*.ts` (gọi HTTP), `types/*.ts`, `hooks/*.ts`, và component/route nằm dưới `app/routes` hoặc `features/*/components`.

---

## 3. Biến môi trường (`src/config/env.ts`)

| Biến | Mô tả | Mặc định (dev) |
|------|--------|----------------|
| `VITE_API_BASE_URL` | Base URL backend2 (đã gồm `/api`) | `http://localhost:5002/api` |
| `VITE_MAPBOX_ACCESS_TOKEN` | Token Mapbox (chỉ client public token phù hợp) | `''` |
| `VITE_RERANK_API_BASE_URL` | Base tới reranker, **kèm** `/api/v1` | `http://localhost:8001/api/v1` |

**Lưu ý:** Không commit file `.env` chứa secret; dùng `.env.example` làm mẫu.

---

## 4. Lớp HTTP: `apiClient` vs `fetch`

### 4.1 Axios `apiClient` (backend2)

- **File:** `src/lib/api-client.ts`
- **`baseURL`:** `env.API_BASE_URL`
- **Request:** gắn `Authorization: Bearer <accessToken>` từ `useAuthStore.getState()`.
- **Response 401:** một lần retry sau khi `POST /auth/refresh` với `refreshToken`; thành công thì `updateTokens` và gọi lại request; thất bại thì `clearAuth` và `window.location.href = '/login'`.

Mọi module sau dùng chung `apiClient` (trừ rerank):

- `authApi`, `usersApi`, `placesApi`, `partnerPlacesApi`, `tripsApi`, `notificationsApi`, `adminApi`

### 4.2 `fetch` — Rerank / recommend

- **File:** `src/features/trips/api/recommend.api.ts`
- **URL:** `{RERANK_API_BASE_URL}/recommend` (POST JSON)
- **Lý do tách:** service Python/FastAPI thường chạy host/port khác backend2; không đi qua interceptor refresh của Axios (endpoint không dùng JWT backend2 theo thiết kế hiện tại).

---

## 5. Chuẩn hóa payload response

Backend2 dùng global interceptor có thể bọc `{ data: ... }`; frontend xử lý linh hoạt:

- **`authApi` / `usersApi`:** `unwrap` lấy `res.data.data`.
- **`placesApi` / `notificationsApi`:** `pickPayload` — nếu có key `data` thì lấy `data`, không thì dùng body gốc.
- **`tripsApi` / `adminApi`:** thường dùng `(res.data as { data?: unknown }).data ?? res.data` rồi normalize.

Các hàm `normalizeTrip`, `normalizePlaceItem`, v.v. nằm trong từng file `*.api.ts` để UI nhận type ổn định.

---

## 6. Routing & bảo vệ route (`src/app/router.tsx`)

| Nhóm | Path ví dụ | Guard |
|------|------------|--------|
| Public | `/`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email` | Không |
| Public profile | `/users/:username` | Không |
| Đã đăng nhập | `/account/*`, `/trips`, `/trips/:id`, `/places`, `/places/:id`, `/my-places` | `AuthGuard` |
| Admin | `/admin/dashboard`, `/admin/users`, `/admin/places`, `/admin/reviews`, `/admin/activity-logs` | `AuthGuard` → `AdminGuard` (`user.role === 'admin'`) |

`AuthGuard` / `AdminGuard` implement tại `src/components/guards/`.

---

## 7. Bản đồ ánh xạ Feature → API (backend2)

Các path dưới đây là **relative** so với `API_BASE_URL` (đã là `/api`).

### Auth — `src/features/auth/api/auth.api.ts`

| Client method | HTTP |
|---------------|------|
| `login`, `register`, `logout`, `refresh`, `forgotPassword`, `resetPassword`, `verifyEmail`, `resendVerification`, `getMe` | `/auth/*` tương ứng |

### Users & account — `src/features/users/api/users.api.ts`

| Client method | HTTP |
|---------------|------|
| `getMyProfile`, `updateProfile`, `changePassword` | `GET/PUT /account/profile`, `PUT /account/update`, `POST /account/password` |
| `getPublicUserById`, `getPublicUserByUsername` | `GET /users/public/...` |
| `admin*` | `GET/POST/PATCH/DELETE /users...` |

### Places (catalog + review) — `src/features/places/api/places.api.ts`

| Client method | HTTP |
|---------------|------|
| `search`, `nearby`, `categories`, `destinations`, `getById` | `GET /places`, `/places/nearby`, `/places/categories`, `/places/destinations`, `/places/:id` |
| `listReviews`, `createOrUpdateMyReview`, `updateMyReviewById`, `deleteMyReviewById` | `GET/POST /places/:id/reviews`, `PATCH/DELETE /reviews/:reviewId` |

### Partner places — `src/features/places/api/partner-places.api.ts`

| Client method | HTTP |
|---------------|------|
| `listMyPlaces`, `createPlaceRequest` | `GET/POST /partner/places` |

*(Backend còn PATCH/submit/delete/restore partner; UI có thể mở rộng sau.)*

### Trips — `src/features/trips/api/trips.api.ts`

| Client method | HTTP |
|---------------|------|
| `listMine`, `getById`, `getItineraryView`, `create`, `deleteTrip` | `GET/POST/DELETE /trips`, `GET .../itinerary-view` |
| `addDay`, `deleteDay`, `addItem`, `deleteItem`, `updateItem`, `rescheduleItem` | `POST/DELETE/PATCH` days & items |
| `rebuildRouteOverview` | `POST /trips/:id/route-overview/rebuild` |

### Notifications — `src/features/notifications/api/notifications.api.ts`

| Client method | HTTP |
|---------------|------|
| `list`, `markAsRead`, `listPreferences`, `updatePreference` | `GET/PATCH /notifications`, `GET/PUT /notifications/preferences/...` |

### Admin — `src/features/admin/api/admin.api.ts`

| Client method | HTTP |
|---------------|------|
| Places moderation | `GET /admin/places`, `GET .../requests/pending`, `PATCH .../approve|reject|restore`, `PATCH/DELETE /admin/places/:id` |
| Reviews moderation | `GET /admin/reviews`, `DELETE`, `PATCH .../restore` |

### Recommend — `src/features/trips/api/recommend.api.ts`

| Function | HTTP |
|----------|------|
| `postRecommend` | `POST {RERANK_API_BASE_URL}/recommend` |

**Trang Admin Activity logs** (`app/routes/admin/activity-logs.tsx`) tái sử dụng `notificationsApi.list` (feed in-app), không phải API “activity log” riêng.

---

## 8. Auth state & data fetching

- **Zustand:** `user`, `accessToken`, `refreshToken`, `isAuthenticated`; persist key `buildtrip-auth`.
- **React Query:** `queryClient` (`src/lib/query-client.ts`): `staleTime` 5 phút, `refetchOnWindowFocus: false`, mutation không retry.
- **Hooks:** theo feature, ví dụ `useTrips`, `useLogin`, `usePlaceSearch`, `useAdminPlaces`, … gói `useQuery` / `useMutation` quanh các `*Api` ở trên.

---

## 9. Liên quan tài liệu backend

Chi tiết contract REST backend2: **`backend2/docs/backend-api-reference.md`**.

---

## 10. Mở rộng / lưu ý khi phát triển

1. Thêm endpoint mới: ưu tiên bổ sung method trong `features/<domain>/api/*.ts`, rồi hook + route.
2. Nếu response shape backend đổi, cập nhật `normalize*` / `pickPayload` / `unwrap` tương ứng.
3. Endpoint cần cookie hoặc header đặc biệt: mở rộng interceptor trong `api-client.ts`.
4. Rerank service: CORS phải cho phép origin Vite dev; body/request type: `src/features/trips/types/recommend.types.ts`.

---

*Tài liệu phản ánh mã nguồn tại `frontend2/vite-project/src`. Cập nhật khi thêm module API hoặc đổi env.*
