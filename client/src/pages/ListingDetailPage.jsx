import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Edit3,
  MessageSquare,
  Tag,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { getErrorMessage } from '../api/axios'
import { chatsApi, listingsApi } from '../api/endpoints'
import { ErrorState } from '../components/Skeletons'
import StarRating from '../components/StarRating'
import { useAuth } from '../hooks/useAuth'

export default function ListingDetailPage() {
  const { id } = useParams()
  const { user, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [activeIdx, setActiveIdx] = useState(0)

  const {
    data: listing,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['listing', id],
    queryFn: () => listingsApi.get(id),
  })

  const contactMutation = useMutation({
    mutationFn: () =>
      chatsApi.findOrCreate({
        recipientId: listing.seller.id,
        listingId: listing.id,
      }),
    onSuccess: (chat) => {
      navigate(`/chat?chatId=${chat.id}`)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const deleteMutation = useMutation({
    mutationFn: () => listingsApi.remove(id),
    onSuccess: () => {
      toast.success('Listing deleted.')
      queryClient.invalidateQueries({ queryKey: ['listings'] })
      navigate('/my-listings')
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  if (isLoading) {
    return <div className='mx-auto h-96 max-w-5xl animate-pulse rounded-xl bg-[var(--muted)]' />
  }

  if (isError || !listing) {
    return <ErrorState message='Could not load this listing.' onRetry={refetch} />
  }

  const images = listing.images || []
  const isOwner = user?.id === listing.sellerId
  const sellerProfile = listing.seller?.profile || {}

  const handleContact = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/listings/${id}` } })
      return
    }
    contactMutation.mutate()
  }

  const handleDelete = () => {
    if (window.confirm('Are you sure you want to delete this listing?')) {
      deleteMutation.mutate()
    }
  }

  return (
    <div className='mx-auto max-w-5xl space-y-6'>
      <Link
        to='/marketplace'
        className='inline-flex items-center gap-1.5 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
      >
        <ArrowLeft className='h-4 w-4' />
        Back to Marketplace
      </Link>

      <div className='grid grid-cols-1 gap-8 lg:grid-cols-12'>
        {/* Image Carousel */}
        <div className='space-y-3 lg:col-span-7'>
          <div className='relative aspect-[4/3] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--muted)]'>
            {images.length > 0 ? (
              <img
                src={images[activeIdx]?.url}
                alt={listing.title}
                className='h-full w-full object-cover'
              />
            ) : (
              <div className='flex h-full w-full flex-col items-center justify-center text-[var(--muted-foreground)]'>
                <Tag className='mb-2 h-10 w-10 opacity-40' />
                <span className='text-sm'>No images provided</span>
              </div>
            )}

            {images.length > 1 && (
              <>
                <button
                  type='button'
                  onClick={() => setActiveIdx((i) => (i === 0 ? images.length - 1 : i - 1))}
                  aria-label='Previous image'
                  className='absolute top-1/2 left-3 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white hover:bg-black/80'
                >
                  <ChevronLeft className='h-4 w-4' />
                </button>
                <button
                  type='button'
                  onClick={() => setActiveIdx((i) => (i === images.length - 1 ? 0 : i + 1))}
                  aria-label='Next image'
                  className='absolute top-1/2 right-3 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white hover:bg-black/80'
                >
                  <ChevronRight className='h-4 w-4' />
                </button>
              </>
            )}
          </div>

          {images.length > 1 && (
            <div className='flex gap-2 overflow-x-auto'>
              {images.map((img, idx) => (
                <button
                  key={img.id || idx}
                  type='button'
                  onClick={() => setActiveIdx(idx)}
                  className={`h-16 w-20 shrink-0 overflow-hidden rounded-md border-2 ${
                    activeIdx === idx ? 'border-[var(--primary)]' : 'border-transparent opacity-70'
                  }`}
                >
                  <img src={img.url} alt='' className='h-full w-full object-cover' />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & Seller Card */}
        <div className='space-y-6 lg:col-span-5'>
          <div className='rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm'>
            <div className='flex flex-wrap items-center gap-2'>
              {listing.category && (
                <span className='rounded-full bg-[var(--secondary)] px-3 py-1 text-xs font-medium'>
                  {listing.category.icon} {listing.category.name}
                </span>
              )}
              <span className='rounded-full bg-[var(--muted)] px-3 py-1 text-xs font-medium'>
                {listing.condition?.replace('_', ' ')}
              </span>
              {listing.status !== 'ACTIVE' && (
                <span className='rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-600'>
                  {listing.status}
                </span>
              )}
            </div>

            <h1 className='mt-3 text-2xl font-bold'>{listing.title}</h1>
            <p className='mt-2 text-3xl font-extrabold text-[var(--primary)]'>
              ₹{Number(listing.price).toLocaleString()}
            </p>
            <p className='mt-1 text-xs text-[var(--muted-foreground)]'>
              Posted {format(new Date(listing.createdAt), 'MMM d, yyyy')}
            </p>

            <div className='mt-5 border-t border-[var(--border)] pt-4'>
              <h2 className='text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]'>
                Description
              </h2>
              <p className='mt-2 whitespace-pre-line text-sm leading-relaxed'>
                {listing.description}
              </p>
            </div>

            <div className='mt-6 flex flex-col gap-2'>
              {isOwner ? (
                <div className='flex gap-2'>
                  <Link
                    to={`/listings/${listing.id}/edit`}
                    className='flex flex-1 items-center justify-center gap-2 rounded-lg border border-[var(--border)] py-2.5 text-sm font-semibold hover:bg-[var(--muted)]'
                  >
                    <Edit3 className='h-4 w-4' />
                    Edit
                  </Link>
                  <button
                    type='button'
                    onClick={handleDelete}
                    disabled={deleteMutation.isPending}
                    className='flex flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--destructive)] py-2.5 text-sm font-semibold text-white hover:opacity-90'
                  >
                    <Trash2 className='h-4 w-4' />
                    Delete
                  </button>
                </div>
              ) : (
                <button
                  type='button'
                  onClick={handleContact}
                  disabled={contactMutation.isPending}
                  className='flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--primary)] py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60'
                >
                  <MessageSquare className='h-4 w-4' />
                  {contactMutation.isPending ? 'Opening chat...' : 'Contact Seller'}
                </button>
              )}
            </div>
          </div>

          {/* Seller Card */}
          <Link
            to={`/profile/${listing.seller.id}`}
            className='flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 transition-colors hover:border-[var(--primary)]/50'
          >
            <div className='flex items-center gap-3'>
              {sellerProfile.avatarUrl ? (
                <img
                  src={sellerProfile.avatarUrl}
                  alt={sellerProfile.name}
                  className='h-12 w-12 rounded-full object-cover'
                />
              ) : (
                <div className='flex h-12 w-12 items-center justify-center rounded-full bg-[var(--primary)]/15 text-base font-bold text-[var(--primary)]'>
                  {(sellerProfile.name || 'S')[0].toUpperCase()}
                </div>
              )}
              <div>
                <p className='text-sm font-bold'>{sellerProfile.name || 'Student Seller'}</p>
                <p className='text-xs text-[var(--muted-foreground)]'>
                  {sellerProfile.department || 'Campus Member'}
                  {sellerProfile.year ? ` · Year ${sellerProfile.year}` : ''}
                </p>
                <div className='mt-1'>
                  <StarRating
                    value={sellerProfile.averageRating || 0}
                    showCount
                    count={sellerProfile.ratingCount || 0}
                  />
                </div>
              </div>
            </div>
            <span className='text-xs font-semibold text-[var(--primary)]'>View profile →</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
