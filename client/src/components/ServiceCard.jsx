import { Calendar } from 'lucide-react'
import { Link } from 'react-router-dom'
import StarRating from './StarRating'

export default function ServiceCard({ service }) {
  const providerName = service.provider?.profile?.name || 'Student'
  const providerAvatar = service.provider?.profile?.avatarUrl
  const rating = service.provider?.profile?.averageRating || 0
  const ratingCount = service.provider?.profile?.ratingCount || 0
  const openSlots = service._count?.availabilitySlots

  return (
    <Link
      to={`/services/${service.id}`}
      className='group flex flex-col justify-between rounded-lg border border-[var(--border)] bg-[var(--card)] p-4 shadow-sm transition-all duration-200 hover:border-[var(--primary)]/40 hover:shadow-md'
    >
      <div>
        <div className='flex items-start justify-between gap-2'>
          {service.category && (
            <span className='inline-flex items-center gap-1 rounded-full bg-[var(--secondary)] px-2.5 py-0.5 text-xs font-medium text-[var(--secondary-foreground)]'>
              {service.category.icon} {service.category.name}
            </span>
          )}
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              service.isFree
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                : 'bg-[var(--primary)]/10 text-[var(--primary)]'
            }`}
          >
            {service.isFree ? 'Free' : `₹${Number(service.price).toLocaleString()}`}
          </span>
        </div>

        <h3 className='mt-3 line-clamp-1 text-base font-semibold text-[var(--foreground)] group-hover:text-[var(--primary)]'>
          {service.title}
        </h3>
        <p className='mt-1 line-clamp-2 text-xs text-[var(--muted-foreground)]'>
          {service.description}
        </p>
      </div>

      <div className='mt-4 space-y-2.5 border-t border-[var(--border)] pt-3'>
        <div className='flex items-center justify-between'>
          <div className='flex items-center gap-2'>
            {providerAvatar ? (
              <img
                src={providerAvatar}
                alt={providerName}
                className='h-6 w-6 rounded-full object-cover'
              />
            ) : (
              <span className='flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent)]/15 text-[10px] font-bold text-[var(--accent)]'>
                {providerName[0].toUpperCase()}
              </span>
            )}
            <span className='max-w-[110px] truncate text-xs font-medium text-[var(--foreground)]'>
              {providerName}
            </span>
          </div>
          <StarRating value={rating} showCount count={ratingCount} />
        </div>

        {openSlots !== undefined && (
          <div className='flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]'>
            <Calendar className='h-3.5 w-3.5' />
            <span>
              {openSlots} open {openSlots === 1 ? 'slot' : 'slots'}
            </span>
          </div>
        )}
      </div>
    </Link>
  )
}
