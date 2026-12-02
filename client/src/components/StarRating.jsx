import { Star } from 'lucide-react'

export default function StarRating({
  value = 0,
  onChange = null,
  size = 'sm',
  showCount = false,
  count = 0,
}) {
  const iconSize = size === 'lg' ? 'h-5 w-5' : size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5'
  const interactive = typeof onChange === 'function'

  return (
    <div className='inline-flex items-center gap-1'>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(value)
        return (
          <button
            key={star}
            type='button'
            disabled={!interactive}
            onClick={() => interactive && onChange(star)}
            aria-label={`Rate ${star} stars`}
            className={`${interactive ? 'cursor-pointer transition-transform hover:scale-110' : 'cursor-default'} focus:outline-none`}
          >
            <Star
              className={`${iconSize} ${
                filled
                  ? 'fill-amber-400 text-amber-400'
                  : 'fill-transparent text-[var(--muted-foreground)]'
              }`}
            />
          </button>
        )
      })}
      {showCount && (
        <span className='ml-1 text-xs font-medium text-[var(--muted-foreground)]'>
          {value > 0 ? Number(value).toFixed(1) : 'New'}
          {count > 0 ? ` (${count})` : ''}
        </span>
      )}
    </div>
  )
}
