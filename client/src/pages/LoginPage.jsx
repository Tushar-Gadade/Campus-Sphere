import { useMutation } from '@tanstack/react-query'
import { Loader2, LogIn } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { getErrorMessage, getValidationDetails } from '../api/axios'
import { authApi } from '../api/endpoints'
import { useAuth } from '../hooks/useAuth'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = location.state?.from || '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  const mutation = useMutation({
    mutationFn: () => authApi.login({ email, password }),
    onSuccess: (data) => {
      login(data.token, data.user)
      toast.success(`Welcome back, ${data.user.profile?.name || 'Student'}!`)
      navigate(redirectTo, { replace: true })
    },
    onError: (err) => {
      setFieldErrors(getValidationDetails(err))
      toast.error(getErrorMessage(err, 'Login failed.'))
    },
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    setFieldErrors({})
    mutation.mutate()
  }

  return (
    <div className='mx-auto flex min-h-[70vh] max-w-md items-center justify-center'>
      <div className='w-full rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm sm:p-8'>
        <div className='mb-6 text-center'>
          <div className='mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--primary)]/10 text-[var(--primary)]'>
            <LogIn className='h-5 w-5' />
          </div>
          <h1 className='text-2xl font-bold'>Welcome back</h1>
          <p className='mt-1 text-sm text-[var(--muted-foreground)]'>
            Sign in to your CampusSphere account
          </p>
        </div>

        <form onSubmit={handleSubmit} className='space-y-4'>
          <div>
            <label className='mb-1.5 block text-xs font-semibold'>Email</label>
            <input
              type='email'
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder='you@campus.edu'
              className='h-10 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm focus:border-[var(--primary)] focus:outline-none'
            />
            {fieldErrors.email && (
              <p className='mt-1 text-xs text-[var(--destructive)]'>{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label className='mb-1.5 block text-xs font-semibold'>Password</label>
            <input
              type='password'
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder='••••••••'
              className='h-10 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm focus:border-[var(--primary)] focus:outline-none'
            />
            {fieldErrors.password && (
              <p className='mt-1 text-xs text-[var(--destructive)]'>{fieldErrors.password}</p>
            )}
          </div>

          <button
            type='submit'
            disabled={mutation.isPending}
            className='flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[var(--primary)] text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60'
          >
            {mutation.isPending && <Loader2 className='h-4 w-4 animate-spin' />}
            {mutation.isPending ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className='mt-5 text-center text-xs text-[var(--muted-foreground)]'>
          New to CampusSphere?{' '}
          <Link to='/register' className='font-semibold text-[var(--primary)] hover:underline'>
            Create an account
          </Link>
        </p>
      </div>
    </div>
  )
}
