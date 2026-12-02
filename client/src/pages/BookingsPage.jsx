import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { Calendar, Check, Clock, MessageSquare, X } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { getErrorMessage } from '../api/axios'
import { bookingsApi, chatsApi } from '../api/endpoints'
import BookingStatusBadge from '../components/BookingStatusBadge'
import ReviewForm from '../components/ReviewForm'
import { EmptyState, ErrorState } from '../components/Skeletons'
import StarRating from '../components/StarRating'

export default function BookingsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = searchParams.get('tab') === 'received' ? 'received' : 'sent'
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const {
    data: bookings = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['bookings', tab],
    queryFn: () => bookingsApi.list(tab),
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => bookingsApi.updateStatus(id, status),
    onSuccess: (_, vars) => {
      toast.success(`Booking ${vars.status.toLowerCase()}.`)
      queryClient.invalidateQueries({ queryKey: ['bookings'] })
      queryClient.invalidateQueries({ queryKey: ['service'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const chatMutation = useMutation({
    mutationFn: ({ recipientId, serviceId }) =>
      chatsApi.findOrCreate({ recipientId, serviceId }),
    onSuccess: (chat) => navigate(`/chat?chatId=${chat.id}`),
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const formatSlotDate = (iso) => {
    const d = String(iso).split('T')[0]
    return format(new Date(`${d}T12:00:00`), 'EEE, MMM d, yyyy')
  }

  return (
    <div className='mx-auto max-w-4xl space-y-6'>
      <div>
        <h1 className='text-2xl font-bold sm:text-3xl'>Bookings</h1>
        <p className='text-sm text-[var(--muted-foreground)]'>
          Track sessions you requested and bookings received for your services
        </p>
      </div>

      {/* Tabs */}
      <div className='inline-flex rounded-lg border border-[var(--border)] bg-[var(--card)] p-1'>
        <button
          type='button'
          onClick={() => setSearchParams({ tab: 'sent' })}
          className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors ${
            tab === 'sent'
              ? 'bg-[var(--primary)] text-white'
              : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
          }`}
        >
          Sent Requests
        </button>
        <button
          type='button'
          onClick={() => setSearchParams({ tab: 'received' })}
          className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors ${
            tab === 'received'
              ? 'bg-[var(--primary)] text-white'
              : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
          }`}
        >
          Received Requests
        </button>
      </div>

      {isLoading ? (
        <div className='space-y-3'>
          {[1, 2, 3].map((n) => (
            <div key={n} className='h-32 animate-pulse rounded-xl bg-[var(--muted)]' />
          ))}
        </div>
      ) : isError ? (
        <ErrorState message='Could not load bookings.' onRetry={refetch} />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title={tab === 'sent' ? 'No bookings sent yet' : 'No bookings received yet'}
          description={
            tab === 'sent'
              ? 'Explore campus services and book a slot to get started.'
              : 'When students book your services, their requests will appear here.'
          }
          action={
            tab === 'sent' ? (
              <Link
                to='/services'
                className='rounded-md bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-white'
              >
                Browse Services
              </Link>
            ) : null
          }
        />
      ) : (
        <div className='space-y-4'>
          {bookings.map((b) => {
            const otherUser = tab === 'sent' ? b.service.provider : b.requester
            const otherName = otherUser?.profile?.name || 'Student'

            return (
              <div
                key={b.id}
                className='rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-sm'
              >
                <div className='flex flex-col justify-between gap-4 sm:flex-row sm:items-start'>
                  <div className='space-y-1.5'>
                    <div className='flex flex-wrap items-center gap-2'>
                      <Link
                        to={`/services/${b.serviceId}`}
                        className='text-base font-bold hover:text-[var(--primary)]'
                      >
                        {b.service.title}
                      </Link>
                      <BookingStatusBadge status={b.status} />
                    </div>

                    <p className='text-xs text-[var(--muted-foreground)]'>
                      {tab === 'sent' ? 'Provider: ' : 'Requested by: '}
                      <Link
                        to={`/profile/${otherUser.id}`}
                        className='font-semibold text-[var(--foreground)] hover:underline'
                      >
                        {otherName}
                      </Link>
                    </p>

                    {b.slot && (
                      <div className='flex flex-wrap items-center gap-4 pt-1 text-xs text-[var(--muted-foreground)]'>
                        <span className='inline-flex items-center gap-1'>
                          <Calendar className='h-3.5 w-3.5 text-[var(--primary)]' />
                          {formatSlotDate(b.slot.date)}
                        </span>
                        <span className='inline-flex items-center gap-1'>
                          <Clock className='h-3.5 w-3.5 text-[var(--primary)]' />
                          {b.slot.startTime} – {b.slot.endTime}
                        </span>
                      </div>
                    )}

                    {b.message && (
                      <p className='mt-2 rounded-md bg-[var(--background)] px-3 py-2 text-xs text-[var(--foreground)]'>
                        “{b.message}”
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className='flex flex-wrap gap-2'>
                    <button
                      type='button'
                      onClick={() =>
                        chatMutation.mutate({
                          recipientId: otherUser.id,
                          serviceId: b.serviceId,
                        })
                      }
                      className='inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--muted)]'
                    >
                      <MessageSquare className='h-3.5 w-3.5' />
                      Chat
                    </button>

                    {tab === 'received' && b.status === 'PENDING' && (
                      <>
                        <button
                          type='button'
                          disabled={statusMutation.isPending}
                          onClick={() => statusMutation.mutate({ id: b.id, status: 'ACCEPTED' })}
                          className='inline-flex items-center gap-1 rounded-md bg-[var(--success)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90'
                        >
                          <Check className='h-3.5 w-3.5' />
                          Accept
                        </button>
                        <button
                          type='button'
                          disabled={statusMutation.isPending}
                          onClick={() => statusMutation.mutate({ id: b.id, status: 'REJECTED' })}
                          className='inline-flex items-center gap-1 rounded-md bg-[var(--destructive)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90'
                        >
                          <X className='h-3.5 w-3.5' />
                          Reject
                        </button>
                      </>
                    )}

                    {tab === 'received' && b.status === 'ACCEPTED' && (
                      <button
                        type='button'
                        disabled={statusMutation.isPending}
                        onClick={() => statusMutation.mutate({ id: b.id, status: 'COMPLETED' })}
                        className='inline-flex items-center gap-1 rounded-md bg-[var(--primary)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90'
                      >
                        <Check className='h-3.5 w-3.5' />
                        Mark Complete
                      </button>
                    )}

                    {tab === 'sent' && b.status === 'PENDING' && (
                      <button
                        type='button'
                        disabled={statusMutation.isPending}
                        onClick={() => statusMutation.mutate({ id: b.id, status: 'CANCELLED' })}
                        className='inline-flex items-center gap-1 rounded-md border border-[var(--destructive)] px-3 py-1.5 text-xs font-semibold text-[var(--destructive)] hover:bg-red-500/10'
                      >
                        Cancel Request
                      </button>
                    )}
                  </div>
                </div>

                {/* Review section for completed sent bookings */}
                {tab === 'sent' && b.status === 'COMPLETED' && !b.review && (
                  <ReviewForm bookingId={b.id} />
                )}

                {b.review && (
                  <div className='mt-3 flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-xs'>
                    <div>
                      <span className='font-semibold'>Review submitted: </span>
                      <span className='text-[var(--muted-foreground)]'>
                        {b.review.comment || 'No comment'}
                      </span>
                    </div>
                    <StarRating value={b.review.stars} size='sm' />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
