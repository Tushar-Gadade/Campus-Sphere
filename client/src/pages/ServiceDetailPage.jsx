import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  Loader2,
  MessageSquare,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { getErrorMessage } from '../api/axios'
import { bookingsApi, chatsApi, servicesApi } from '../api/endpoints'
import { EmptyState, ErrorState } from '../components/Skeletons'
import StarRating from '../components/StarRating'
import { useAuth } from '../hooks/useAuth'

export default function ServiceDetailPage() {
  const { id } = useParams()
  const { user, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [selectedSlot, setSelectedSlot] = useState(null)
  const [message, setMessage] = useState('')
  const [bookedSuccess, setBookedSuccess] = useState(false)

  const {
    data: service,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['service', id],
    queryFn: () => servicesApi.get(id),
  })

  const bookMutation = useMutation({
    mutationFn: () =>
      bookingsApi.create({
        serviceId: service.id,
        slotId: selectedSlot.id,
        message: message.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success('Booking request sent!')
      setBookedSuccess(true)
      queryClient.invalidateQueries({ queryKey: ['service', id] })
      queryClient.invalidateQueries({ queryKey: ['bookings'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const chatMutation = useMutation({
    mutationFn: () =>
      chatsApi.findOrCreate({
        recipientId: service.provider.id,
        serviceId: service.id,
      }),
    onSuccess: (chat) => navigate(`/chat?chatId=${chat.id}`),
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  if (isLoading) {
    return <div className='mx-auto h-96 max-w-4xl animate-pulse rounded-xl bg-[var(--muted)]' />
  }

  if (isError || !service) {
    return <ErrorState message='Could not load service details.' onRetry={refetch} />
  }

  const isOwner = user?.id === service.providerId
  const providerProfile = service.provider?.profile || {}
  const slots = service.availabilitySlots || []

  const openBookModal = (slot) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/services/${id}` } })
      return
    }
    setBookedSuccess(false)
    setMessage('')
    setSelectedSlot(slot)
  }

  const formatSlotDate = (iso) => {
    const d = String(iso).split('T')[0]
    return format(new Date(`${d}T12:00:00`), 'EEE, MMM d, yyyy')
  }

  return (
    <div className='mx-auto max-w-4xl space-y-6'>
      <Link
        to='/services'
        className='inline-flex items-center gap-1.5 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
      >
        <ArrowLeft className='h-4 w-4' />
        Back to Services
      </Link>

      <div className='grid grid-cols-1 gap-6 lg:grid-cols-12'>
        {/* Service Info */}
        <div className='space-y-6 lg:col-span-7'>
          <div className='rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm'>
            <div className='flex flex-wrap items-center justify-between gap-2'>
              {service.category && (
                <span className='rounded-full bg-[var(--secondary)] px-3 py-1 text-xs font-medium'>
                  {service.category.icon} {service.category.name}
                </span>
              )}
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  service.isFree
                    ? 'bg-emerald-500/15 text-emerald-600'
                    : 'bg-[var(--primary)]/10 text-[var(--primary)]'
                }`}
              >
                {service.isFree ? 'Free' : `₹${Number(service.price).toLocaleString()} / session`}
              </span>
            </div>

            <h1 className='mt-4 text-2xl font-bold sm:text-3xl'>{service.title}</h1>
            <p className='mt-3 whitespace-pre-line text-sm leading-relaxed text-[var(--foreground)]'>
              {service.description}
            </p>

            {isOwner && (
              <div className='mt-5 border-t border-[var(--border)] pt-4'>
                <Link
                  to={`/services/${service.id}/edit`}
                  className='inline-flex items-center gap-2 rounded-md border border-[var(--border)] px-4 py-2 text-xs font-semibold hover:bg-[var(--muted)]'
                >
                  <Edit3 className='h-4 w-4' />
                  Edit Service &amp; Slots
                </Link>
              </div>
            )}
          </div>

          {/* Open Slots */}
          <div className='space-y-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm'>
            <h2 className='text-lg font-bold'>Available Time Slots ({slots.length})</h2>
            {slots.length === 0 ? (
              <EmptyState
                icon={Calendar}
                title='No open slots right now'
                description='Message the provider to ask when new slots will open.'
              />
            ) : (
              <div className='space-y-2.5'>
                {slots.map((slot) => (
                  <div
                    key={slot.id}
                    className='flex flex-col justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--background)] p-3.5 sm:flex-row sm:items-center'
                  >
                    <div className='space-y-0.5'>
                      <p className='flex items-center gap-2 text-sm font-semibold'>
                        <Calendar className='h-4 w-4 text-[var(--primary)]' />
                        {formatSlotDate(slot.date)}
                      </p>
                      <p className='flex items-center gap-2 text-xs text-[var(--muted-foreground)]'>
                        <Clock className='h-3.5 w-3.5' />
                        {slot.startTime} – {slot.endTime}
                      </p>
                    </div>
                    {!isOwner && (
                      <button
                        type='button'
                        onClick={() => openBookModal(slot)}
                        className='rounded-md bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90'
                      >
                        Book Slot
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Provider Sidebar */}
        <div className='space-y-4 lg:col-span-5'>
          <div className='rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-sm'>
            <h2 className='text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]'>
              Offered By
            </h2>
            <Link to={`/profile/${service.provider.id}`} className='mt-3 flex items-center gap-3'>
              {providerProfile.avatarUrl ? (
                <img
                  src={providerProfile.avatarUrl}
                  alt={providerProfile.name}
                  className='h-12 w-12 rounded-full object-cover'
                />
              ) : (
                <div className='flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent)]/15 text-base font-bold text-[var(--accent)]'>
                  {(providerProfile.name || 'S')[0].toUpperCase()}
                </div>
              )}
              <div>
                <p className='text-sm font-bold hover:text-[var(--primary)]'>
                  {providerProfile.name || 'Student Provider'}
                </p>
                <p className='text-xs text-[var(--muted-foreground)]'>
                  {providerProfile.department || 'Campus Member'}
                </p>
                <div className='mt-1'>
                  <StarRating
                    value={providerProfile.averageRating || 0}
                    showCount
                    count={providerProfile.ratingCount || 0}
                  />
                </div>
              </div>
            </Link>

            {!isOwner && (
              <button
                type='button'
                onClick={() => {
                  if (!isAuthenticated) {
                    navigate('/login', { state: { from: `/services/${id}` } })
                    return
                  }
                  chatMutation.mutate()
                }}
                disabled={chatMutation.isPending}
                className='mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--border)] py-2.5 text-xs font-semibold hover:bg-[var(--muted)]'
              >
                <MessageSquare className='h-4 w-4' />
                Message Provider
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Booking Request Modal */}
      {selectedSlot && (
        <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm'>
          <div className='w-full max-w-md rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-2xl'>
            <div className='flex items-center justify-between'>
              <h2 className='text-lg font-bold'>
                {bookedSuccess ? 'Booking Requested!' : 'Confirm Booking Request'}
              </h2>
              <button
                type='button'
                onClick={() => setSelectedSlot(null)}
                className='rounded-md p-1 text-[var(--muted-foreground)] hover:bg-[var(--muted)]'
              >
                <X className='h-5 w-5' />
              </button>
            </div>

            {bookedSuccess ? (
              <div className='mt-4 space-y-4 text-center'>
                <CheckCircle2 className='mx-auto h-12 w-12 text-[var(--success)]' />
                <p className='text-sm text-[var(--muted-foreground)]'>
                  Your request for <strong>{service.title}</strong> on{' '}
                  <strong>{formatSlotDate(selectedSlot.date)}</strong> ({selectedSlot.startTime}–
                  {selectedSlot.endTime}) has been sent to the provider.
                </p>
                <div className='flex gap-2'>
                  <button
                    type='button'
                    onClick={() => setSelectedSlot(null)}
                    className='flex-1 rounded-md border border-[var(--border)] py-2 text-xs font-semibold'
                  >
                    Close
                  </button>
                  <Link
                    to='/bookings?tab=sent'
                    className='flex-1 rounded-md bg-[var(--primary)] py-2 text-center text-xs font-semibold text-white'
                  >
                    View My Bookings
                  </Link>
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  bookMutation.mutate()
                }}
                className='mt-4 space-y-4'
              >
                <div className='rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 text-xs'>
                  <p className='font-semibold text-[var(--foreground)]'>{service.title}</p>
                  <p className='mt-1 text-[var(--muted-foreground)]'>
                    {formatSlotDate(selectedSlot.date)} · {selectedSlot.startTime} –{' '}
                    {selectedSlot.endTime}
                  </p>
                </div>

                <div>
                  <label className='mb-1.5 block text-xs font-semibold'>
                    Message to provider (optional)
                  </label>
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder='Share what topics or help you are looking for...'
                    className='w-full rounded-md border border-[var(--border)] bg-[var(--background)] p-2.5 text-sm focus:border-[var(--primary)] focus:outline-none'
                  />
                </div>

                <div className='flex justify-end gap-2'>
                  <button
                    type='button'
                    onClick={() => setSelectedSlot(null)}
                    className='rounded-md border border-[var(--border)] px-4 py-2 text-xs font-medium'
                  >
                    Cancel
                  </button>
                  <button
                    type='submit'
                    disabled={bookMutation.isPending}
                    className='inline-flex items-center gap-2 rounded-md bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60'
                  >
                    {bookMutation.isPending && <Loader2 className='h-3.5 w-3.5 animate-spin' />}
                    Send Request
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
