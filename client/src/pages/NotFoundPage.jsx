import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className='flex min-h-[60vh] flex-col items-center justify-center text-center'>
      <h1 className='text-5xl font-extrabold text-[var(--primary)]'>404</h1>
      <p className='mt-2 text-base font-medium'>Page not found</p>
      <p className='mt-1 text-sm text-[var(--muted-foreground)]'>
        The page you requested does not exist.
      </p>
      <Link
        to='/'
        className='mt-6 rounded-md bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-white'
      >
        Back to Home
      </Link>
    </div>
  )
}
