import { Navigate } from 'react-router-dom'
import { useAuthStore } from '@/features/auth/store/auth.store'

export default function IndexRoute() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  return isAuthenticated
    ? <Navigate to="/trips" replace />
    : <Navigate to="/login" replace />
}
