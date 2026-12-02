import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BookOpen, CalendarCheck, ShieldAlert, ShoppingBag, Trash2, Users } from 'lucide-react'
import { toast } from 'sonner'
import { getErrorMessage } from '../api/axios'
import { adminApi } from '../api/endpoints'
import { ErrorState } from '../components/Skeletons'

export default function AdminDashboardPage() {
  const queryClient = useQueryClient()

  const { data: stats, isError: statsError, refetch } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: adminApi.stats,
  })

  const { data: users = [] } = useQuery({
    queryKey: ['admin-users'],
    queryFn: adminApi.users,
  })

  const { data: listings = [] } = useQuery({
    queryKey: ['admin-listings'],
    queryFn: adminApi.listings,
  })

  const { data: services = [] } = useQuery({
    queryKey: ['admin-services'],
    queryFn: adminApi.services,
  })

  const suspendMutation = useMutation({
    mutationFn: ({ id, suspended }) => adminApi.toggleSuspend(id, suspended),
    onSuccess: () => {
      toast.success('User status updated.')
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const removeListingMutation = useMutation({
    mutationFn: (id) => adminApi.removeListing(id, 'Removed by admin'),
    onSuccess: () => {
      toast.success('Listing removed.')
      queryClient.invalidateQueries({ queryKey: ['admin-listings'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const removeServiceMutation = useMutation({
    mutationFn: (id) => adminApi.removeService(id, 'Removed by admin'),
    onSuccess: () => {
      toast.success('Service removed.')
      queryClient.invalidateQueries({ queryKey: ['admin-services'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  if (statsError) {
    return <ErrorState message='Could not load admin dashboard.' onRetry={refetch} />
  }

  const statCards = [
    { label: 'Total Users', value: stats?.users ?? '—', icon: Users },
    { label: 'Active Listings', value: stats?.listings ?? '—', icon: ShoppingBag },
    { label: 'Active Services', value: stats?.services ?? '—', icon: BookOpen },
    { label: 'Total Bookings', value: stats?.bookings ?? '—', icon: CalendarCheck },
  ]

  return (
    <div className='space-y-8'>
      <div>
        <h1 className='text-2xl font-bold sm:text-3xl'>Admin Moderation Dashboard</h1>
        <p className='text-sm text-[var(--muted-foreground)]'>
          Monitor platform metrics, manage student accounts, and moderate content
        </p>
      </div>

      {/* Stat Cards */}
      <div className='grid grid-cols-2 gap-4 lg:grid-cols-4'>
        {statCards.map((card) => (
          <div
            key={card.label}
            className='rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-sm'
          >
            <div className='flex items-center justify-between text-[var(--muted-foreground)]'>
              <span className='text-xs font-semibold'>{card.label}</span>
              <card.icon className='h-4 w-4 text-[var(--primary)]' />
            </div>
            <p className='mt-2 text-2xl font-extrabold sm:text-3xl'>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Users Table */}
      <section className='space-y-3'>
        <h2 className='text-lg font-bold'>Users ({users.length})</h2>
        <div className='overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--card)] shadow-sm'>
          <table className='w-full min-w-[640px] text-left text-sm'>
            <thead className='border-b border-[var(--border)] bg-[var(--background)] text-xs uppercase text-[var(--muted-foreground)]'>
              <tr>
                <th className='px-4 py-3'>Name</th>
                <th className='px-4 py-3'>Email</th>
                <th className='px-4 py-3'>Role</th>
                <th className='px-4 py-3'>Status</th>
                <th className='px-4 py-3 text-right'>Action</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-[var(--border)]'>
              {users.map((u) => (
                <tr key={u.id}>
                  <td className='px-4 py-3 font-medium'>{u.profile?.name || '—'}</td>
                  <td className='px-4 py-3 text-xs text-[var(--muted-foreground)]'>{u.email}</td>
                  <td className='px-4 py-3 text-xs font-semibold'>{u.role}</td>
                  <td className='px-4 py-3'>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        u.suspended
                          ? 'bg-red-500/15 text-[var(--destructive)]'
                          : 'bg-emerald-500/15 text-emerald-600'
                      }`}
                    >
                      {u.suspended ? 'Suspended' : 'Active'}
                    </span>
                  </td>
                  <td className='px-4 py-3 text-right'>
                    {u.role !== 'ADMIN' && (
                      <button
                        type='button'
                        onClick={() =>
                          suspendMutation.mutate({ id: u.id, suspended: !u.suspended })
                        }
                        className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold ${
                          u.suspended
                            ? 'bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/25'
                            : 'bg-red-500/10 text-[var(--destructive)] hover:bg-red-500/20'
                        }`}
                      >
                        <ShieldAlert className='h-3.5 w-3.5' />
                        {u.suspended ? 'Unsuspend' : 'Suspend'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Listings Moderation */}
      <section className='space-y-3'>
        <h2 className='text-lg font-bold'>Listings ({listings.length})</h2>
        <div className='overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--card)] shadow-sm'>
          <table className='w-full min-w-[600px] text-left text-sm'>
            <thead className='border-b border-[var(--border)] bg-[var(--background)] text-xs uppercase text-[var(--muted-foreground)]'>
              <tr>
                <th className='px-4 py-3'>Title</th>
                <th className='px-4 py-3'>Seller</th>
                <th className='px-4 py-3'>Price</th>
                <th className='px-4 py-3'>Status</th>
                <th className='px-4 py-3 text-right'>Action</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-[var(--border)]'>
              {listings.map((item) => (
                <tr key={item.id}>
                  <td className='px-4 py-3 font-medium'>{item.title}</td>
                  <td className='px-4 py-3 text-xs text-[var(--muted-foreground)]'>
                    {item.seller?.profile?.name || item.seller?.email}
                  </td>
                  <td className='px-4 py-3'>₹{item.price}</td>
                  <td className='px-4 py-3 text-xs'>{item.status}</td>
                  <td className='px-4 py-3 text-right'>
                    <button
                      type='button'
                      onClick={() => {
                        if (window.confirm(`Remove listing "${item.title}"?`)) {
                          removeListingMutation.mutate(item.id)
                        }
                      }}
                      className='inline-flex items-center gap-1 rounded-md bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-[var(--destructive)] hover:bg-red-500/20'
                    >
                      <Trash2 className='h-3.5 w-3.5' />
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Services Moderation */}
      <section className='space-y-3'>
        <h2 className='text-lg font-bold'>Services ({services.length})</h2>
        <div className='overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--card)] shadow-sm'>
          <table className='w-full min-w-[600px] text-left text-sm'>
            <thead className='border-b border-[var(--border)] bg-[var(--background)] text-xs uppercase text-[var(--muted-foreground)]'>
              <tr>
                <th className='px-4 py-3'>Title</th>
                <th className='px-4 py-3'>Provider</th>
                <th className='px-4 py-3'>Price</th>
                <th className='px-4 py-3 text-right'>Action</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-[var(--border)]'>
              {services.map((svc) => (
                <tr key={svc.id}>
                  <td className='px-4 py-3 font-medium'>{svc.title}</td>
                  <td className='px-4 py-3 text-xs text-[var(--muted-foreground)]'>
                    {svc.provider?.profile?.name || svc.provider?.email}
                  </td>
                  <td className='px-4 py-3'>{svc.isFree ? 'Free' : `₹${svc.price}`}</td>
                  <td className='px-4 py-3 text-right'>
                    <button
                      type='button'
                      onClick={() => {
                        if (window.confirm(`Remove service "${svc.title}"?`)) {
                          removeServiceMutation.mutate(svc.id)
                        }
                      }}
                      className='inline-flex items-center gap-1 rounded-md bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-[var(--destructive)] hover:bg-red-500/20'
                    >
                      <Trash2 className='h-3.5 w-3.5' />
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
