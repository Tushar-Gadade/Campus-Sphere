import { AlertCircle, Inbox, RotateCw } from 'lucide-react'

export function CardSkeleton() {
  return (
    <div className='overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--card)] shadow-sm'>
      <div className='h-44 animate-pulse bg-[var(--muted)]' />
      <div className='space-y-3 p-4'>
        <div className='h-4 w-3/4 animate-pulse rounded bg-[var(--muted)]' />
        <div className='h-3 w-1/2 animate-pulse rounded bg-[var(--muted)]' />
        <div className='flex items-center justify-between pt-2'>
          <div className='h-5 w-16 animate-pulse rounded bg-[var(--muted)]' />
          <div className='h-6 w-6 animate-pulse rounded-full bg-[var(--muted)]' />
        </div>
      </div>
    </div>
  )
}

export function CardGridSkeleton({ count = 4 }) {
  return (
    <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  )
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className='flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border)] bg-[var(--card)] px-6 py-12 text-center'>
      <div className='mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--muted)] text-[var(--muted-foreground)]'>
        <Icon className='h-6 w-6' />
      </div>
      <h3 className='text-base font-semibold text-[var(--foreground)]'>{title}</h3>
      {description && (
        <p className='mt-1 max-w-sm text-sm text-[var(--muted-foreground)]'>{description}</p>
      )}
      {action && <div className='mt-4'>{action}</div>}
    </div>
  )
}

export function ErrorState({ message = 'Could not load data.', onRetry }) {
  return (
    <div className='flex flex-col items-center justify-center rounded-xl border border-red-500/30 bg-red-500/5 px-6 py-10 text-center'>
      <AlertCircle className='mb-2 h-8 w-8 text-[var(--destructive)]' />
      <p className='text-sm font-medium text-[var(--foreground)]'>{message}</p>
      {onRetry && (
        <button
          type='button'
          onClick={onRetry}
          className='mt-4 inline-flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--card)] px-3.5 py-2 text-xs font-medium hover:bg-[var(--muted)]'
        >
          <RotateCw className='h-3.5 w-3.5' />
          Retry
        </button>
      )}
    </div>
  )
}
