import { useQuery } from '@tanstack/react-query'
import { PlusCircle, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { categoriesApi, servicesApi } from '../api/endpoints'
import ServiceCard from '../components/ServiceCard'
import { CardGridSkeleton, EmptyState, ErrorState } from '../components/Skeletons'
import { useDebounce } from '../hooks/useDebounce'

export default function ServicesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [searchInput, setSearchInput] = useState(() => searchParams.get('q') || '')
  const debouncedSearch = useDebounce(searchInput, 350)

  const category = searchParams.get('category') || ''
  const free = searchParams.get('free') || ''
  const sort = searchParams.get('sort') || 'newest'
  const page = Number(searchParams.get('page')) || 1

  useEffect(() => {
    const currentQ = searchParams.get('q') || ''
    if (debouncedSearch !== currentQ) {
      const next = new URLSearchParams(searchParams)
      if (debouncedSearch.trim()) next.set('q', debouncedSearch.trim())
      else next.delete('q')
      next.set('page', '1')
      setSearchParams(next, { replace: true })
    }
  }, [debouncedSearch, searchParams, setSearchParams])

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.set('page', '1')
    setSearchParams(next)
  }

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.list,
  })

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['services', { q: searchParams.get('q') || '', category, free, sort, page }],
    queryFn: () =>
      servicesApi.list({
        q: searchParams.get('q') || undefined,
        category: category || undefined,
        free: free || undefined,
        sort,
        page,
        limit: 12,
      }),
  })

  const items = data?.items || []
  const totalPages = data?.totalPages || 1

  return (
    <div className='space-y-6'>
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1 className='text-2xl font-bold sm:text-3xl'>Campus Services</h1>
          <p className='text-sm text-[var(--muted-foreground)]'>
            Book tutoring, resume reviews, lab help, and music lessons from peers
          </p>
        </div>
        <Link
          to='/services/new'
          className='inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90'
        >
          <PlusCircle className='h-4 w-4' />
          Offer a Service
        </Link>
      </div>

      {/* Filters */}
      <div className='space-y-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-sm'>
        <div className='grid grid-cols-1 gap-3 md:grid-cols-12'>
          <div className='relative md:col-span-6'>
            <Search className='absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]' />
            <input
              type='text'
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder='Search Python tutoring, guitar, resume review...'
              className='h-10 w-full rounded-md border border-[var(--border)] bg-[var(--background)] pr-3 pl-9 text-sm focus:border-[var(--primary)] focus:outline-none'
            />
          </div>

          <div className='md:col-span-3'>
            <select
              value={free}
              onChange={(e) => updateParam('free', e.target.value)}
              className='h-10 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm focus:border-[var(--primary)] focus:outline-none'
            >
              <option value=''>All Pricing</option>
              <option value='true'>Free only</option>
              <option value='false'>Paid only</option>
            </select>
          </div>

          <div className='md:col-span-3'>
            <select
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className='h-10 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm focus:border-[var(--primary)] focus:outline-none'
            >
              <option value='newest'>Newest</option>
              <option value='popular'>Most booked</option>
              <option value='price_asc'>Price: Low to High</option>
              <option value='price_desc'>Price: High to Low</option>
            </select>
          </div>
        </div>

        <div className='flex flex-wrap gap-2 pt-1'>
          <button
            type='button'
            onClick={() => updateParam('category', '')}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              !category
                ? 'bg-[var(--primary)] text-white'
                : 'bg-[var(--secondary)] text-[var(--secondary-foreground)] hover:opacity-80'
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type='button'
              onClick={() => updateParam('category', cat.slug === category ? '' : cat.slug)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                category === cat.slug
                  ? 'bg-[var(--primary)] text-white'
                  : 'bg-[var(--secondary)] text-[var(--secondary-foreground)] hover:opacity-80'
              }`}
            >
              {cat.icon} {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {isLoading ? (
        <CardGridSkeleton count={8} />
      ) : isError ? (
        <ErrorState message='Could not load services.' onRetry={refetch} />
      ) : items.length === 0 ? (
        <EmptyState
          title='No services match your filters'
          description='Try another category or pricing filter, or offer a skill yourself!'
          action={
            <button
              type='button'
              onClick={() => {
                setSearchInput('')
                setSearchParams({})
              }}
              className='rounded-md border border-[var(--border)] px-4 py-2 text-xs font-medium'
            >
              Reset filters
            </button>
          }
        />
      ) : (
        <>
          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
            {items.map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className='flex items-center justify-center gap-2 pt-4'>
              <button
                type='button'
                disabled={page <= 1}
                onClick={() => updateParam('page', String(page - 1))}
                className='rounded-md border border-[var(--border)] px-3 py-1.5 text-xs font-medium disabled:opacity-40'
              >
                Previous
              </button>
              <span className='text-xs text-[var(--muted-foreground)]'>
                Page {page} of {totalPages}
              </span>
              <button
                type='button'
                disabled={page >= totalPages}
                onClick={() => updateParam('page', String(page + 1))}
                className='rounded-md border border-[var(--border)] px-3 py-1.5 text-xs font-medium disabled:opacity-40'
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
