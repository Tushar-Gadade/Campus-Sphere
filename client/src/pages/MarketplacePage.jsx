import { useQuery } from '@tanstack/react-query'
import { PlusCircle, Search, SlidersHorizontal } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { categoriesApi, listingsApi } from '../api/endpoints'
import ListingCard from '../components/ListingCard'
import { CardGridSkeleton, EmptyState, ErrorState } from '../components/Skeletons'
import { useDebounce } from '../hooks/useDebounce'

export default function MarketplacePage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const [searchInput, setSearchInput] = useState(() => searchParams.get('q') || '')
  const debouncedSearch = useDebounce(searchInput, 350)

  const category = searchParams.get('category') || ''
  const priceMin = searchParams.get('price_min') || ''
  const priceMax = searchParams.get('price_max') || ''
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
    queryKey: ['listings', { q: searchParams.get('q') || '', category, priceMin, priceMax, sort, page }],
    queryFn: () =>
      listingsApi.list({
        q: searchParams.get('q') || undefined,
        category: category || undefined,
        price_min: priceMin || undefined,
        price_max: priceMax || undefined,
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
          <h1 className='text-2xl font-bold sm:text-3xl'>Campus Marketplace</h1>
          <p className='text-sm text-[var(--muted-foreground)]'>
            Second-hand textbooks, electronics, lab gear, and dorm essentials
          </p>
        </div>
        <Link
          to='/listings/new'
          className='inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90'
        >
          <PlusCircle className='h-4 w-4' />
          Post Listing
        </Link>
      </div>

      {/* Filters bar */}
      <div className='space-y-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-sm'>
        <div className='grid grid-cols-1 gap-3 md:grid-cols-12'>
          <div className='relative md:col-span-5'>
            <Search className='absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]' />
            <input
              type='text'
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder='Search books, calculators, cycles...'
              className='h-10 w-full rounded-md border border-[var(--border)] bg-[var(--background)] pr-3 pl-9 text-sm focus:border-[var(--primary)] focus:outline-none'
            />
          </div>

          <div className='flex items-center gap-2 md:col-span-4'>
            <input
              type='number'
              min={0}
              value={priceMin}
              onChange={(e) => updateParam('price_min', e.target.value)}
              placeholder='Min ₹'
              className='h-10 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm focus:border-[var(--primary)] focus:outline-none'
            />
            <span className='text-xs text-[var(--muted-foreground)]'>–</span>
            <input
              type='number'
              min={0}
              value={priceMax}
              onChange={(e) => updateParam('price_max', e.target.value)}
              placeholder='Max ₹'
              className='h-10 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm focus:border-[var(--primary)] focus:outline-none'
            />
          </div>

          <div className='flex items-center gap-2 md:col-span-3'>
            <SlidersHorizontal className='h-4 w-4 shrink-0 text-[var(--muted-foreground)]' />
            <select
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className='h-10 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm focus:border-[var(--primary)] focus:outline-none'
            >
              <option value='newest'>Newest first</option>
              <option value='popular'>Most popular</option>
              <option value='price_asc'>Price: Low to High</option>
              <option value='price_desc'>Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Category chips */}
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
        <ErrorState message='Could not load marketplace listings.' onRetry={refetch} />
      ) : items.length === 0 ? (
        <EmptyState
          title='No matching listings found'
          description='Try clearing your search or price filters, or be the first to post an item!'
          action={
            <button
              type='button'
              onClick={() => {
                setSearchInput('')
                setSearchParams({})
              }}
              className='rounded-md border border-[var(--border)] px-4 py-2 text-xs font-medium hover:bg-[var(--muted)]'
            >
              Reset filters
            </button>
          }
        />
      ) : (
        <>
          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
            {items.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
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
