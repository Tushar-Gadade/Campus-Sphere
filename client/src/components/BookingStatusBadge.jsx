const STATUS_STYLES = {
  PENDING: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  ACCEPTED: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
  COMPLETED: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  REJECTED: 'bg-red-500/15 text-red-600 dark:text-red-400',
  CANCELLED: 'bg-slate-500/15 text-slate-600 dark:text-slate-400',
}

export default function BookingStatusBadge({ status }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.PENDING
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${style}`}>
      {status}
    </span>
  )
}
