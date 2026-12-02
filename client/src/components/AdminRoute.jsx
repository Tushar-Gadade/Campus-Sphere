import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export default function AdminRoute() {
  const { isAuthenticated, isAdmin, loading } = useAuth()

  if (loading) {
    return (
      <div className='flex min-h-[60vh] items-center justify-center'>
        <div className='h-8 w-8 animate-spin rounded-full border-4 border-[var(--primary)] border-t-transparent' />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to='/login' replace />
  }

  if (!isAdmin) {
    return <Navigate to='/' replace />
  }

  return <Outlet />
}
