import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BookOpen, Edit3, PauseCircle, PlayCircle, PlusCircle, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { getErrorMessage } from '../api/axios'
import { servicesApi } from '../api/endpoints'
import { CardGridSkeleton, EmptyState, ErrorState } from '../components/Skeletons'
import { useAuth } from '../hooks/useAuth'

export default function MyServicesPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['services', { providerId: user?.id }],
    queryFn: () => servicesApi.list({ providerId: user.id, limit: 50 }),
    enabled: Boolean(user?.id),
  })

  const togglePauseMutation = useMutation({
    mutationFn: ({ id, paused }) => servicesApi.update(id, { paused }),
    onSuccess: () => {
      toast.success('Service status updated.')
      queryClient.invalidateQueries({ queryKey: ['services'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => servicesApi.remove(id),
    onSuccess: () => {
      toast.success('Service removed.')
      queryClient.invalidateQueries({ queryKey: ['services'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const items = data?.items || []

  return (
    <div className='space-y-6'>
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1 className='text-2xl font-bold'>My Services</h1>
          <p className='text-sm text-[var(--muted-foreground)]'>
            Manage the sessions and tutoring services you offer
          </p>
        </div>
        <Link
          to='/services/new'
          className='inline-flex items-center gap-2 rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90'
        >
          <PlusCircle className='h-4 w-4' />
          New Service
        </Link>
      </div>

      {isLoading ? (
        <CardGridSkeleton count={4} />
      ) : isError ? (
        <ErrorState message='Could not load your services.' onRetry={refetch} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title='No services offered yet'
          description='Share your skills with classmates — set your availability and start receiving bookings.'
          action={
            <Link
              to='/services/new'
              className='rounded-md bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-white'
            >
              Offer a Service
            </Link>
          }
        />
      ) : (
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
          {items.map((svc) => (
            <div
              key={svc.id}
              className='flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-sm'
            >
              <div>
                <div className='flex items-start justify-between gap-2'>
                  <Link
                    to={`/services/${svc.id}`}
                    className='line-clamp-1 text-base font-bold hover:text-[var(--primary)]'
                  >
                    {svc.title}
                  </Link>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      svc.paused
                        ? 'bg-amber-500/15 text-amber-600'
                        : 'bg-emerald-500/15 text-emerald-600'
                    }`}
                  >
                    {svc.paused ? 'Paused' : 'Active'}
                  </span>
                </div>
                <p className='mt-1 text-sm font-bold text-[var(--primary)]'>
                  {svc.isFree ? 'Free' : `₹${Number(svc.price).toLocaleString()}`}
                </p>
                <p className='mt-1 line-clamp-2 text-xs text-[var(--muted-foreground)]'>
                  {svc.description}
                </p>
              </div>

              <div className='mt-4 flex flex-wrap gap-2 border-t border-[var(--border)] pt-3'>
                <Link
                  to={`/services/${svc.id}/edit`}
                  className='flex flex-1 items-center justify-center gap-1 rounded-md border border-[var(--border)] py-1.5 text-xs font-medium hover:bg-[var(--muted)]'
                >
                  <Edit3 className='h-3.5 w-3.5' />
                  Edit
                </Link>
                <button
                  type='button'
                  onClick={() => togglePauseMutation.mutate({ id: svc.id, paused: !svc.paused })}
                  className='flex flex-1 items-center justify-center gap-1 rounded-md border border-[var(--border)] py-1.5 text-xs font-medium hover:bg-[var(--muted)]'
                >
                  {svc.paused ? (
                    <>
                      <PlayCircle className='h-3.5 w-3.5' /> Resume
                    </>
                  ) : (
                    <>
                      <PauseCircle className='h-3.5 w-3.5' /> Pause
                    </>
                  )}
                </button>
                <button
                  type='button'
                  onClick={() => {
                    if (window.confirm(`Remove "${svc.title}"?`)) {
                      deleteMutation.mutate(svc.id)
                    }
                  }}
                  className='flex items-center justify-center rounded-md bg-red-500/10 px-3 py-1.5 text-xs font-medium text-[var(--destructive)] hover:bg-red-500/20'
                >
                  <Trash2 className='h-3.5 w-3.5' />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
