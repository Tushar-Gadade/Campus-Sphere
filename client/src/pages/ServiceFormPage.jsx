import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Loader2, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { getErrorMessage, getValidationDetails } from '../api/axios'
import { categoriesApi, servicesApi } from '../api/endpoints'

function defaultNextDay() {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return d.toISOString().split('T')[0]
}

function ServiceFormInner({ id, isEdit, initial, categories }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const defaultCategory =
    (categories.find((c) => c.slug === 'tutoring') || categories[0])?.id || ''

  const [form, setForm] = useState({
    title: initial?.title || '',
    description: initial?.description || '',
    categoryId: initial?.categoryId || defaultCategory,
    isFree: Boolean(initial?.isFree),
    price: initial?.price !== undefined ? String(initial.price) : '',
    paused: Boolean(initial?.paused),
  })

  const initialSlots = (initial?.availabilitySlots || [])
    .filter((s) => !s.isBooked)
    .map((s) => ({
      date: String(s.date).split('T')[0],
      startTime: s.startTime,
      endTime: s.endTime,
    }))

  const [slots, setSlots] = useState(
    initialSlots.length > 0
      ? initialSlots
      : [{ date: defaultNextDay(), startTime: '10:00', endTime: '11:00' }]
  )
  const [errors, setErrors] = useState({})

  const effectiveCategoryId = form.categoryId || defaultCategory

  const mutation = useMutation({
    mutationFn: () => {
      const payload = {
        title: form.title,
        description: form.description,
        categoryId: effectiveCategoryId,
        isFree: form.isFree,
        price: form.isFree ? 0 : Number(form.price || 0),
        availabilitySlots: slots,
        ...(isEdit && { paused: form.paused }),
      }
      return isEdit ? servicesApi.update(id, payload) : servicesApi.create(payload)
    },
    onSuccess: (saved) => {
      toast.success(isEdit ? 'Service updated!' : 'Service published!')
      queryClient.invalidateQueries({ queryKey: ['services'] })
      queryClient.invalidateQueries({ queryKey: ['discover'] })
      navigate(`/services/${saved.id}`)
    },
    onError: (err) => {
      setErrors(getValidationDetails(err))
      toast.error(getErrorMessage(err))
    },
  })

  const addSlotRow = () => {
    setSlots((prev) => [...prev, { date: defaultNextDay(), startTime: '14:00', endTime: '15:00' }])
  }

  const updateSlotRow = (idx, key, val) => {
    setSlots((prev) => prev.map((s, i) => (i === idx ? { ...s, [key]: val } : s)))
  }

  const removeSlotRow = (idx) => {
    setSlots((prev) => prev.filter((_, i) => i !== idx))
  }

  return (
    <div className='rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm'>
      <h1 className='text-2xl font-bold'>{isEdit ? 'Edit Service' : 'Offer a Campus Service'}</h1>
      <p className='mt-1 text-sm text-[var(--muted-foreground)]'>
        Add your tutoring, design, or skill session with open booking slots
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          setErrors({})
          mutation.mutate()
        }}
        className='mt-6 space-y-4'
      >
        <div>
          <label className='mb-1.5 block text-xs font-semibold'>Service Title</label>
          <input
            type='text'
            required
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder='e.g. Python & Data Structures 1-on-1 Tutoring'
            className='h-10 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm focus:border-[var(--primary)] focus:outline-none'
          />
          {errors.title && <p className='mt-1 text-xs text-[var(--destructive)]'>{errors.title}</p>}
        </div>

        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
          <div>
            <label className='mb-1.5 block text-xs font-semibold'>Category</label>
            <select
              value={effectiveCategoryId}
              onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
              className='h-10 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm'
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.icon} {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className='mb-1.5 flex items-center justify-between'>
              <label className='text-xs font-semibold'>Price (₹)</label>
              <label className='inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium'>
                <input
                  type='checkbox'
                  checked={form.isFree}
                  onChange={(e) => setForm((f) => ({ ...f, isFree: e.target.checked }))}
                />
                Offer for Free
              </label>
            </div>
            <input
              type='number'
              min={0}
              disabled={form.isFree}
              required={!form.isFree}
              value={form.isFree ? '0' : form.price}
              onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
              placeholder='150'
              className='h-10 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm disabled:opacity-50'
            />
          </div>
        </div>

        <div>
          <label className='mb-1.5 block text-xs font-semibold'>Description</label>
          <textarea
            required
            rows={4}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder='Explain what you cover, prerequisites, and whether sessions are in-person or online...'
            className='w-full rounded-md border border-[var(--border)] bg-[var(--background)] p-3 text-sm focus:border-[var(--primary)] focus:outline-none'
          />
          {errors.description && (
            <p className='mt-1 text-xs text-[var(--destructive)]'>{errors.description}</p>
          )}
        </div>

        {isEdit && (
          <label className='inline-flex cursor-pointer items-center gap-2 text-xs font-medium'>
            <input
              type='checkbox'
              checked={form.paused}
              onChange={(e) => setForm((f) => ({ ...f, paused: e.target.checked }))}
            />
            Pause this service (hide from public browse)
          </label>
        )}

        {/* Availability Slots Picker */}
        <div className='space-y-3 border-t border-[var(--border)] pt-4'>
          <div className='flex items-center justify-between'>
            <div>
              <h2 className='text-sm font-bold'>Availability Slots</h2>
              <p className='text-xs text-[var(--muted-foreground)]'>
                Students can book any open slot individually
              </p>
            </div>
            <button
              type='button'
              onClick={addSlotRow}
              className='inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--muted)]'
            >
              <Plus className='h-3.5 w-3.5' />
              Add Slot
            </button>
          </div>

          <div className='space-y-2'>
            {slots.map((slot, idx) => (
              <div
                key={idx}
                className='grid grid-cols-1 gap-2 rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 sm:grid-cols-12 sm:items-center'
              >
                <input
                  type='date'
                  required
                  value={slot.date}
                  onChange={(e) => updateSlotRow(idx, 'date', e.target.value)}
                  className='h-9 rounded-md border border-[var(--border)] bg-[var(--card)] px-2 text-xs sm:col-span-5'
                />
                <input
                  type='time'
                  required
                  value={slot.startTime}
                  onChange={(e) => updateSlotRow(idx, 'startTime', e.target.value)}
                  className='h-9 rounded-md border border-[var(--border)] bg-[var(--card)] px-2 text-xs sm:col-span-3'
                />
                <input
                  type='time'
                  required
                  value={slot.endTime}
                  onChange={(e) => updateSlotRow(idx, 'endTime', e.target.value)}
                  className='h-9 rounded-md border border-[var(--border)] bg-[var(--card)] px-2 text-xs sm:col-span-3'
                />
                <button
                  type='button'
                  disabled={slots.length <= 1}
                  onClick={() => removeSlotRow(idx)}
                  aria-label='Remove slot'
                  className='flex h-9 items-center justify-center rounded-md text-[var(--destructive)] hover:bg-red-500/10 disabled:opacity-30 sm:col-span-1'
                >
                  <Trash2 className='h-4 w-4' />
                </button>
              </div>
            ))}
          </div>
        </div>

        <button
          type='submit'
          disabled={mutation.isPending}
          className='flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--primary)] text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60'
        >
          {mutation.isPending && <Loader2 className='h-4 w-4 animate-spin' />}
          {isEdit ? 'Save Changes' : 'Publish Service'}
        </button>
      </form>
    </div>
  )
}

export default function ServiceFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.list,
  })

  const { data: existing, isLoading } = useQuery({
    queryKey: ['service', id, 'edit'],
    queryFn: () => servicesApi.get(id, { includeBooked: true }),
    enabled: isEdit,
  })

  if (isEdit && isLoading) {
    return <div className='mx-auto h-96 max-w-2xl animate-pulse rounded-xl bg-[var(--muted)]' />
  }

  return (
    <div className='mx-auto max-w-2xl space-y-6'>
      <Link
        to={isEdit ? `/services/${id}` : '/services'}
        className='inline-flex items-center gap-1.5 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
      >
        <ArrowLeft className='h-4 w-4' />
        Back
      </Link>

      <ServiceFormInner
        key={existing?.id || 'new'}
        id={id}
        isEdit={isEdit}
        initial={existing}
        categories={categories}
      />
    </div>
  )
}
