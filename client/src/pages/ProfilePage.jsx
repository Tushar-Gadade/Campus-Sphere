import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { BookOpen, Edit3, GraduationCap, MessageSquare, ShoppingBag, X } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { getErrorMessage } from '../api/axios'
import { chatsApi, reviewsApi, usersApi } from '../api/endpoints'
import AvatarUpload from '../components/AvatarUpload'
import { EmptyState, ErrorState } from '../components/Skeletons'
import StarRating from '../components/StarRating'
import { useAuth } from '../hooks/useAuth'

function EditProfileForm({ profileUserId, initialProfile, isOwner, onCancel, onSaved }) {
  const queryClient = useQueryClient()
  const { refreshUser } = useAuth()

  const [form, setForm] = useState({
    name: initialProfile?.name || '',
    department: initialProfile?.department || '',
    year: initialProfile?.year ? String(initialProfile.year) : '',
    bio: initialProfile?.bio || '',
    skillsText: (initialProfile?.skills || []).join(', '),
    avatarUrl: initialProfile?.avatarUrl || '',
  })

  const updateMutation = useMutation({
    mutationFn: () =>
      usersApi.updateProfile(profileUserId, {
        name: form.name,
        department: form.department || null,
        year: form.year ? Number(form.year) : null,
        bio: form.bio || null,
        skills: form.skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        avatarUrl: form.avatarUrl || null,
      }),
    onSuccess: async () => {
      toast.success('Profile updated!')
      await queryClient.invalidateQueries({ queryKey: ['profile', profileUserId] })
      if (isOwner) await refreshUser()
      onSaved()
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        updateMutation.mutate()
      }}
      className='space-y-4 rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm'
    >
      <h2 className='text-lg font-bold'>Edit Profile</h2>

      <AvatarUpload
        value={form.avatarUrl}
        name={form.name}
        onUploaded={(url) => setForm((f) => ({ ...f, avatarUrl: url }))}
      />

      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
        <div>
          <label className='mb-1 block text-xs font-semibold'>Full Name</label>
          <input
            type='text'
            required
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            className='h-10 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm'
          />
        </div>
        <div>
          <label className='mb-1 block text-xs font-semibold'>Department</label>
          <input
            type='text'
            value={form.department}
            onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
            placeholder='e.g. Computer Science'
            className='h-10 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm'
          />
        </div>
        <div>
          <label className='mb-1 block text-xs font-semibold'>Year (1–6)</label>
          <input
            type='number'
            min={1}
            max={6}
            value={form.year}
            onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}
            className='h-10 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm'
          />
        </div>
        <div>
          <label className='mb-1 block text-xs font-semibold'>Avatar URL (optional)</label>
          <input
            type='url'
            value={form.avatarUrl}
            onChange={(e) => setForm((f) => ({ ...f, avatarUrl: e.target.value }))}
            placeholder='https://...'
            className='h-10 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm'
          />
        </div>
      </div>

      <div>
        <label className='mb-1 block text-xs font-semibold'>Skills (comma-separated)</label>
        <input
          type='text'
          value={form.skillsText}
          onChange={(e) => setForm((f) => ({ ...f, skillsText: e.target.value }))}
          placeholder='React, Python, Calculus'
          className='h-10 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm'
        />
      </div>

      <div>
        <label className='mb-1 block text-xs font-semibold'>Bio</label>
        <textarea
          rows={3}
          value={form.bio}
          onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
          placeholder='Tell classmates what you study or offer...'
          className='w-full rounded-md border border-[var(--border)] bg-[var(--background)] p-3 text-sm'
        />
      </div>

      <div className='flex justify-end gap-2'>
        <button
          type='button'
          onClick={onCancel}
          className='rounded-md border border-[var(--border)] px-4 py-2 text-xs font-medium'
        >
          Cancel
        </button>
        <button
          type='submit'
          disabled={updateMutation.isPending}
          className='rounded-md bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60'
        >
          {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </form>
  )
}

export default function ProfilePage() {
  const { id } = useParams()
  const { user: currentUser, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const profileUserId = id || currentUser?.id
  const isOwner = Boolean(currentUser && profileUserId === currentUser.id)
  const [editing, setEditing] = useState(false)

  const {
    data: profileData,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['profile', profileUserId],
    queryFn: () => usersApi.getProfile(profileUserId),
    enabled: Boolean(profileUserId),
  })

  const { data: reviews = [] } = useQuery({
    queryKey: ['reviews', profileUserId],
    queryFn: () => reviewsApi.listForUser(profileUserId),
    enabled: Boolean(profileUserId),
  })

  const messageMutation = useMutation({
    mutationFn: () => chatsApi.findOrCreate({ recipientId: profileUserId }),
    onSuccess: (chat) => navigate(`/chat?chatId=${chat.id}`),
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  if (isLoading) {
    return (
      <div className='mx-auto max-w-4xl space-y-6'>
        <div className='h-48 animate-pulse rounded-xl bg-[var(--muted)]' />
        <div className='h-36 animate-pulse rounded-xl bg-[var(--muted)]' />
      </div>
    )
  }

  if (isError || !profileData) {
    return <ErrorState message='Could not load user profile.' onRetry={refetch} />
  }

  const p = profileData.profile || {}

  return (
    <div className='mx-auto max-w-4xl space-y-6'>
      {/* Profile Header Card */}
      <div className='rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm'>
        <div className='flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between'>
          <div className='flex flex-col items-start gap-4 sm:flex-row sm:items-center'>
            {p.avatarUrl ? (
              <img
                src={p.avatarUrl}
                alt={p.name}
                className='h-20 w-20 rounded-full border-2 border-[var(--border)] object-cover'
              />
            ) : (
              <div className='flex h-20 w-20 items-center justify-center rounded-full bg-[var(--primary)]/15 text-2xl font-bold text-[var(--primary)]'>
                {(p.name || 'S')[0].toUpperCase()}
              </div>
            )}

            <div className='space-y-1.5'>
              <div className='flex flex-wrap items-center gap-2'>
                <h1 className='text-2xl font-bold'>{p.name || 'Student'}</h1>
                <span className='rounded-full bg-[var(--secondary)] px-2.5 py-0.5 text-xs font-medium text-[var(--secondary-foreground)]'>
                  {profileData.role}
                </span>
              </div>

              {(p.department || p.year) && (
                <p className='flex items-center gap-1.5 text-sm text-[var(--muted-foreground)]'>
                  <GraduationCap className='h-4 w-4' />
                  <span>
                    {p.department || 'Campus Member'}
                    {p.year ? ` · Year ${p.year}` : ''}
                  </span>
                </p>
              )}

              <div className='flex flex-wrap items-center gap-4 pt-1'>
                <StarRating
                  value={p.averageRating || 0}
                  showCount
                  count={p.ratingCount || 0}
                  size='md'
                />
                <span className='flex items-center gap-1 text-xs text-[var(--muted-foreground)]'>
                  <ShoppingBag className='h-3.5 w-3.5' />
                  {profileData.stats?.activeListings || 0} listings
                </span>
                <span className='flex items-center gap-1 text-xs text-[var(--muted-foreground)]'>
                  <BookOpen className='h-3.5 w-3.5' />
                  {profileData.stats?.activeServices || 0} services
                </span>
              </div>
            </div>
          </div>

          <div className='flex gap-2'>
            {isOwner ? (
              <button
                type='button'
                onClick={() => setEditing((e) => !e)}
                className='inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--background)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--muted)]'
              >
                {editing ? <X className='h-4 w-4' /> : <Edit3 className='h-4 w-4' />}
                {editing ? 'Cancel' : 'Edit Profile'}
              </button>
            ) : (
              isAuthenticated && (
                <button
                  type='button'
                  onClick={() => messageMutation.mutate()}
                  disabled={messageMutation.isPending}
                  className='inline-flex items-center gap-1.5 rounded-md bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90'
                >
                  <MessageSquare className='h-4 w-4' />
                  Message
                </button>
              )
            )}
          </div>
        </div>

        {p.bio && <p className='mt-4 text-sm text-[var(--foreground)]'>{p.bio}</p>}

        {p.skills?.length > 0 && (
          <div className='mt-4 flex flex-wrap gap-2'>
            {p.skills.map((skill) => (
              <span
                key={skill}
                className='rounded-full bg-[var(--primary)]/10 px-3 py-1 text-xs font-medium text-[var(--primary)]'
              >
                {skill}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Edit Profile Form */}
      {isOwner && editing && (
        <EditProfileForm
          key={profileData.id}
          profileUserId={profileUserId}
          initialProfile={p}
          isOwner={isOwner}
          onCancel={() => setEditing(false)}
          onSaved={() => setEditing(false)}
        />
      )}

      {/* Reviews Section */}
      <section className='space-y-4'>
        <h2 className='text-lg font-bold'>Reviews ({reviews.length})</h2>
        {reviews.length === 0 ? (
          <EmptyState
            title='No reviews yet'
            description='Completed service bookings can be reviewed by students.'
          />
        ) : (
          <div className='space-y-3'>
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className='rounded-lg border border-[var(--border)] bg-[var(--card)] p-4'
              >
                <div className='flex items-center justify-between gap-2'>
                  <div className='flex items-center gap-2'>
                    <span className='text-sm font-semibold'>
                      {rev.reviewer?.profile?.name || 'Student'}
                    </span>
                    {rev.booking?.service?.title && (
                      <span className='text-xs text-[var(--muted-foreground)]'>
                        · {rev.booking.service.title}
                      </span>
                    )}
                  </div>
                  <StarRating value={rev.stars} size='sm' />
                </div>
                {rev.comment && <p className='mt-2 text-sm text-[var(--foreground)]'>{rev.comment}</p>}
                <p className='mt-2 text-xs text-[var(--muted-foreground)]'>
                  {format(new Date(rev.createdAt), 'MMM d, yyyy')}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
