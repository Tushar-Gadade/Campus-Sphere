import { useMutation } from '@tanstack/react-query'
import { Loader2, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { getErrorMessage, getValidationDetails } from '../api/axios'
import { authApi } from '../api/endpoints'
import { useAuth } from '../hooks/useAuth'

export default function RegisterPage() {
  const { login } = useAuth()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  const mutation = useMutation({
    mutationFn: () => authApi.register({ name, email, password }),
    onSuccess: (data) => {
      login(data.token, data.user)
      toast.success('Account created! Welcome to CampusSphere.')
      navigate('/', { replace: true })
    },
    onError: (err) => {
      setFieldErrors(getValidationDetails(err))
      toast.error(getErrorMessage(err, 'Registration failed.'))
    },
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    const errs = {}
    if (name.trim().length < 2) errs.name = 'Name must be at least 2 characters.'
    if (password.length < 8) errs.password = 'Password must be at least 8 characters.'
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs)
      return
    }
    setFieldErrors({})
    mutation.mutate()
  }

  return (
    <div className='mx-auto flex min-h-[70vh] max-w-md items-center justify-center'>
      <div className='w-full rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm sm:p-8'>
        <div className='mb-6 text-center'>
          <div className='mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--primary)]/10 text-[var(--primary)]'>
            <UserPlus className='h-5 w-5' />
          </div>
          <h1 className='text-2xl font-bold'>Create your account</h1>
          <p className='mt-1 text-sm text-[var(--muted-foreground)]'>
            Join the CampusSphere student exchange
          </p>
        </div>

        <form onSubmit={handleSubmit} className='space-y-4'>
          <div>
            <label className='mb-1.5 block text-xs font-semibold'>Full Name</label>
            <input
              type='text'
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder='Alex Rivera'
              className='h-10 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm focus:border-[var(--primary)] focus:outline-none'
            />
            {fieldErrors.name && (
              <p className='mt-1 text-xs text-[var(--destructive)]'>{fieldErrors.name}</p>
            )}
          </div>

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
            <label className='mb-1.5 block text-xs font-semibold'>Password (min 8 chars)</label>
            <input
              type='password'
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder='At least 8 characters'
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
            {mutation.isPending ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className='mt-5 text-center text-xs text-[var(--muted-foreground)]'>
          Already have an account?{' '}
          <Link to='/login' className='font-semibold text-[var(--primary)] hover:underline'>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
