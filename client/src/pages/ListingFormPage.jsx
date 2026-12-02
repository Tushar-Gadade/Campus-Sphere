import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { getErrorMessage, getValidationDetails } from '../api/axios'
import { categoriesApi, listingsApi } from '../api/endpoints'
import ImageUploader from '../components/ImageUploader'

function ListingFormInner({ id, isEdit, initial, categories }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [form, setForm] = useState({
    title: initial?.title || '',
    description: initial?.description || '',
    price: initial?.price !== undefined ? String(initial.price) : '',
    categoryId: initial?.categoryId || categories[0]?.id || '',
    condition: initial?.condition || 'GOOD',
    status: initial?.status || 'ACTIVE',
    images: (initial?.images || []).map((img) => img.url),
  })
  const [errors, setErrors] = useState({})

  const effectiveCategoryId = form.categoryId || categories[0]?.id || ''

  const mutation = useMutation({
    mutationFn: () => {
      const payload = {
        title: form.title,
        description: form.description,
        price: Number(form.price),
        categoryId: effectiveCategoryId,
        condition: form.condition,
        images: form.images,
        ...(isEdit && { status: form.status }),
      }
      return isEdit ? listingsApi.update(id, payload) : listingsApi.create(payload)
    },
    onSuccess: (saved) => {
      toast.success(isEdit ? 'Listing updated!' : 'Listing posted!')
      queryClient.invalidateQueries({ queryKey: ['listings'] })
      queryClient.invalidateQueries({ queryKey: ['discover'] })
      navigate(`/listings/${saved.id}`)
    },
    onError: (err) => {
      setErrors(getValidationDetails(err))
      toast.error(getErrorMessage(err))
    },
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    setErrors({})
    mutation.mutate()
  }

  return (
    <div className='rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm'>
      <h1 className='text-2xl font-bold'>{isEdit ? 'Edit Listing' : 'Post a New Listing'}</h1>
      <p className='mt-1 text-sm text-[var(--muted-foreground)]'>
        List textbooks, electronics, or dorm gear for fellow students
      </p>

      <form onSubmit={handleSubmit} className='mt-6 space-y-4'>
        <div>
          <label className='mb-1.5 block text-xs font-semibold'>Title</label>
          <input
            type='text'
            required
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder='e.g. Introduction to Algorithms (4th Ed)'
            className='h-10 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm focus:border-[var(--primary)] focus:outline-none'
          />
          {errors.title && <p className='mt-1 text-xs text-[var(--destructive)]'>{errors.title}</p>}
        </div>

        <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
          <div>
            <label className='mb-1.5 block text-xs font-semibold'>Price (₹)</label>
            <input
              type='number'
              required
              min={0}
              step='any'
              value={form.price}
              onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
              placeholder='450'
              className='h-10 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm focus:border-[var(--primary)] focus:outline-none'
            />
            {errors.price && (
              <p className='mt-1 text-xs text-[var(--destructive)]'>{errors.price}</p>
            )}
          </div>

          <div>
            <label className='mb-1.5 block text-xs font-semibold'>Category</label>
            <select
              value={effectiveCategoryId}
              onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
              className='h-10 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm focus:border-[var(--primary)] focus:outline-none'
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.icon} {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className='mb-1.5 block text-xs font-semibold'>Condition</label>
            <select
              value={form.condition}
              onChange={(e) => setForm((f) => ({ ...f, condition: e.target.value }))}
              className='h-10 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm focus:border-[var(--primary)] focus:outline-none'
            >
              <option value='NEW'>New</option>
              <option value='LIKE_NEW'>Like New</option>
              <option value='GOOD'>Good</option>
              <option value='FAIR'>Fair</option>
              <option value='POOR'>Poor</option>
            </select>
          </div>
        </div>

        {isEdit && (
          <div>
            <label className='mb-1.5 block text-xs font-semibold'>Listing Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
              className='h-10 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm'
            >
              <option value='ACTIVE'>Active</option>
              <option value='PAUSED'>Paused</option>
              <option value='SOLD'>Sold</option>
            </select>
          </div>
        )}

        <div>
          <label className='mb-1.5 block text-xs font-semibold'>Description</label>
          <textarea
            required
            rows={4}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder='Describe condition, pickup spot on campus, and any accessories included...'
            className='w-full rounded-md border border-[var(--border)] bg-[var(--background)] p-3 text-sm focus:border-[var(--primary)] focus:outline-none'
          />
          {errors.description && (
            <p className='mt-1 text-xs text-[var(--destructive)]'>{errors.description}</p>
          )}
        </div>

        <div>
          <label className='mb-1.5 block text-xs font-semibold'>Photos (up to 4)</label>
          <ImageUploader
            images={form.images}
            onChange={(imgs) => setForm((f) => ({ ...f, images: imgs }))}
          />
        </div>

        <button
          type='submit'
          disabled={mutation.isPending}
          className='flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--primary)] text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60'
        >
          {mutation.isPending && <Loader2 className='h-4 w-4 animate-spin' />}
          {isEdit ? 'Save Changes' : 'Publish Listing'}
        </button>
      </form>
    </div>
  )
}

export default function ListingFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.list,
  })

  const { data: existing, isLoading } = useQuery({
    queryKey: ['listing', id],
    queryFn: () => listingsApi.get(id),
    enabled: isEdit,
  })

  if (isEdit && isLoading) {
    return <div className='mx-auto h-96 max-w-2xl animate-pulse rounded-xl bg-[var(--muted)]' />
  }

  return (
    <div className='mx-auto max-w-2xl space-y-6'>
      <Link
        to={isEdit ? `/listings/${id}` : '/marketplace'}
        className='inline-flex items-center gap-1.5 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
      >
        <ArrowLeft className='h-4 w-4' />
        Back
      </Link>

      <ListingFormInner
        key={existing?.id || 'new'}
        id={id}
        isEdit={isEdit}
        initial={existing}
        categories={categories}
      />
    </div>
  )
}
