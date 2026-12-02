import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { formatDistanceToNow } from 'date-fns'
import { Bell, CheckCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { getErrorMessage } from '../api/axios'
import { notificationsApi } from '../api/endpoints'
import { EmptyState, ErrorState } from '../components/Skeletons'

export default function NotificationsPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationsApi.list,
  })

  const markReadMutation = useMutation({
    mutationFn: (id) => notificationsApi.markRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const markAllMutation = useMutation({
    mutationFn: notificationsApi.markAllRead,
    onSuccess: () => {
      toast.success('All notifications marked as read.')
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const items = data?.items || []
  const unreadCount = data?.unreadCount || 0

  const handleClick = (notif) => {
    if (!notif.read) {
      markReadMutation.mutate(notif.id)
    }
    if (notif.link) {
      navigate(notif.link)
    }
  }

  return (
    <div className='mx-auto max-w-3xl space-y-6'>
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1 className='text-2xl font-bold'>Notifications</h1>
          <p className='text-sm text-[var(--muted-foreground)]'>
            {unreadCount > 0 ? `${unreadCount} unread` : 'You are all caught up'}
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type='button'
            onClick={() => markAllMutation.mutate()}
            disabled={markAllMutation.isPending}
            className='inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--card)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--muted)]'
          >
            <CheckCheck className='h-4 w-4 text-[var(--primary)]' />
            Mark all as read
          </button>
        )}
      </div>

      {isLoading ? (
        <div className='space-y-3'>
          {[1, 2, 3].map((n) => (
            <div key={n} className='h-16 animate-pulse rounded-xl bg-[var(--muted)]' />
          ))}
        </div>
      ) : isError ? (
        <ErrorState message='Could not load notifications.' onRetry={refetch} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title='No notifications yet'
          description='Booking updates, messages, and reviews will appear here.'
        />
      ) : (
        <div className='space-y-2'>
          {items.map((n) => (
            <button
              key={n.id}
              type='button'
              onClick={() => handleClick(n)}
              className={`flex w-full items-start justify-between gap-4 rounded-xl border p-4 text-left transition-colors ${
                n.read
                  ? 'border-[var(--border)] bg-[var(--card)]'
                  : 'border-[var(--primary)]/40 bg-[var(--primary)]/5'
              } hover:bg-[var(--muted)]`}
            >
              <div className='flex items-start gap-3'>
                <span
                  className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                    n.read ? 'bg-transparent' : 'bg-[var(--primary)]'
                  }`}
                />
                <div>
                  <p className={`text-sm ${n.read ? 'font-normal' : 'font-semibold'}`}>{n.text}</p>
                  <p className='mt-1 text-xs text-[var(--muted-foreground)]'>
                    {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
