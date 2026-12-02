import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { getErrorMessage } from '../api/axios'
import { reviewsApi } from '../api/endpoints'
import StarRating from './StarRating'

export default function ReviewForm({ bookingId, onSuccess }) {
  const queryClient = useQueryClient()
  const [stars, setStars] = useState(5)
  const [comment, setComment] = useState('')

  const mutation = useMutation({
    mutationFn: () => reviewsApi.create({ bookingId, stars, comment }),
    onSuccess: () => {
      toast.success('Review submitted! Thank you for the feedback.')
      queryClient.invalidateQueries({ queryKey: ['bookings'] })
      if (onSuccess) onSuccess()
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    mutation.mutate()
  }

  return (
    <form
      onSubmit={handleSubmit}
      className='mt-3 space-y-3 rounded-lg border border-[var(--border)] bg-[var(--background)] p-3.5'
    >
      <div className='flex items-center justify-between'>
        <span className='text-xs font-semibold text-[var(--foreground)]'>Rate this session</span>
        <StarRating value={stars} onChange={setStars} size='md' />
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={2}
        placeholder='Share how the session went (optional)...'
        className='w-full rounded-md border border-[var(--border)] bg-[var(--card)] p-2 text-xs focus:border-[var(--primary)] focus:outline-none'
      />
      <button
        type='submit'
        disabled={mutation.isPending}
        className='rounded-md bg-[var(--primary)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60'
      >
        {mutation.isPending ? 'Submitting...' : 'Submit Review'}
      </button>
    </form>
  )
}
