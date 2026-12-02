import { Tag } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function ListingCard({ listing }) {
  const thumb = listing.images?.[0]?.url
  const sellerName = listing.seller?.profile?.name || 'Student'
  const sellerAvatar = listing.seller?.profile?.avatarUrl

  return (
    <Link
      to={`/listings/${listing.id}`}
      className='group flex flex-col overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--card)] shadow-sm transition-all duration-200 hover:border-[var(--primary)]/40 hover:shadow-md'
    >
      <div className='relative aspect-[4/3] overflow-hidden bg-[var(--muted)]'>
        {thumb ? (
          <img
            src={thumb}
            alt={listing.title}
            className='h-full w-full object-cover transition-transform duration-300 group-hover:scale-105'
          />
        ) : (
          <div className='flex h-full w-full flex-col items-center justify-center text-[var(--muted-foreground)]'>
            <Tag className='mb-1 h-8 w-8 opacity-40' />
            <span className='text-xs'>No photo</span>
          </div>
        )}
        {listing.category && (
          <span className='absolute top-2.5 left-2.5 rounded-full bg-black/65 px-2.5 py-0.5 text-xs font-medium text-white backdrop-blur-sm'>
            {listing.category.icon} {listing.category.name}
          </span>
        )}
        {listing.status !== 'ACTIVE' && (
          <span className='absolute top-2.5 right-2.5 rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-semibold text-white'>
            {listing.status}
          </span>
        )}
      </div>

      <div className='flex flex-1 flex-col justify-between p-4'>
        <div>
          <h3 className='line-clamp-1 text-base font-semibold text-[var(--foreground)] group-hover:text-[var(--primary)]'>
            {listing.title}
          </h3>
          <p className='mt-1 line-clamp-2 text-xs text-[var(--muted-foreground)]'>
            {listing.description}
          </p>
        </div>

        <div className='mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3'>
          <span className='text-base font-bold text-[var(--primary)]'>
            ₹{Number(listing.price).toLocaleString()}
          </span>
          <div className='flex items-center gap-1.5'>
            {sellerAvatar ? (
              <img src={sellerAvatar} alt={sellerName} className='h-6 w-6 rounded-full object-cover' />
            ) : (
              <span className='flex h-6 w-6 items-center justify-center rounded-full bg-[var(--primary)]/15 text-[10px] font-bold text-[var(--primary)]'>
                {sellerName[0].toUpperCase()}
              </span>
            )}
            <span className='max-w-[90px] truncate text-xs text-[var(--muted-foreground)]'>
              {sellerName}
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}
