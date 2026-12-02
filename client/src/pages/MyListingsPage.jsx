import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Edit3, PlusCircle, ShoppingBag, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { getErrorMessage } from '../api/axios'
import { listingsApi } from '../api/endpoints'
import { CardGridSkeleton, EmptyState, ErrorState } from '../components/Skeletons'
import { useAuth } from '../hooks/useAuth'

export default function MyListingsPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['listings', { sellerId: user?.id }],
    queryFn: () => listingsApi.list({ sellerId: user.id, limit: 50 }),
    enabled: Boolean(user?.id),
  })

  const deleteMutation = useMutation({
    mutationFn: (listingId) => listingsApi.remove(listingId),
    onSuccess: () => {
      toast.success('Listing deleted.')
      queryClient.invalidateQueries({ queryKey: ['listings'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const items = data?.items || []

  return (
    <div className='space-y-6'>
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1 className='text-2xl font-bold'>My Listings</h1>
          <p className='text-sm text-[var(--muted-foreground)]'>
            Manage items you have posted to the campus marketplace
          </p>
        </div>
        <Link
          to='/listings/new'
          className='inline-flex items-center gap-2 rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90'
        >
          <PlusCircle className='h-4 w-4' />
          New Listing
        </Link>
      </div>

      {isLoading ? (
        <CardGridSkeleton count={4} />
      ) : isError ? (
        <ErrorState message='Could not load your listings.' onRetry={refetch} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title='You have not posted any listings yet'
          description='Got spare books, lab coats, or electronics? Post them in under a minute.'
          action={
            <Link
              to='/listings/new'
              className='rounded-md bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-white'
            >
              Create First Listing
            </Link>
          }
        />
      ) : (
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
          {items.map((item) => (
            <div
              key={item.id}
              className='flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-sm'
            >
              <div>
                <div className='flex items-start justify-between gap-2'>
                  <Link
                    to={`/listings/${item.id}`}
                    className='line-clamp-1 text-base font-bold hover:text-[var(--primary)]'
                  >
                    {item.title}
                  </Link>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      item.status === 'ACTIVE'
                        ? 'bg-emerald-500/15 text-emerald-600'
                        : 'bg-amber-500/15 text-amber-600'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <p className='mt-1 text-lg font-bold text-[var(--primary)]'>
                  ₹{Number(item.price).toLocaleString()}
                </p>
                <p className='mt-1 line-clamp-2 text-xs text-[var(--muted-foreground)]'>
                  {item.description}
                </p>
              </div>

              <div className='mt-4 flex gap-2 border-t border-[var(--border)] pt-3'>
                <Link
                  to={`/listings/${item.id}/edit`}
                  className='flex flex-1 items-center justify-center gap-1.5 rounded-md border border-[var(--border)] py-1.5 text-xs font-medium hover:bg-[var(--muted)]'
                >
                  <Edit3 className='h-3.5 w-3.5' />
                  Edit
                </Link>
                <button
                  type='button'
                  onClick={() => {
                    if (window.confirm(`Delete "${item.title}"?`)) {
                      deleteMutation.mutate(item.id)
                    }
                  }}
                  disabled={deleteMutation.isPending}
                  className='flex flex-1 items-center justify-center gap-1.5 rounded-md bg-red-500/10 py-1.5 text-xs font-medium text-[var(--destructive)] hover:bg-red-500/20'
                >
                  <Trash2 className='h-3.5 w-3.5' />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
