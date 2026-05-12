import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/features/auth/store/auth.store'

/** Wraps routes that require admin role. Redirects to / if not admin. */
export function AdminGuard() {
  const user = useAuthStore((s) => s.user)

  if (!user || user.role !== 'admin') {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}
