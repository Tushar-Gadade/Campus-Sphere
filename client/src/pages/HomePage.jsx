import { useQuery } from '@tanstack/react-query'
import { ArrowRight, BookOpen, ShoppingBag, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { categoriesApi, discoverApi } from '../api/endpoints'
import ListingCard from '../components/ListingCard'
import ServiceCard from '../components/ServiceCard'
import { CardGridSkeleton, EmptyState, ErrorState } from '../components/Skeletons'

export default function HomePage() {
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.list,
  })

  const {
    data: discover,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['discover'],
    queryFn: discoverApi.get,
  })

  return (
    <div className='space-y-10'>
      {/* Hero */}
      <section className='relative overflow-hidden rounded-2xl border border-[var(--border)] bg-gradient-to-br from-[var(--primary)] via-blue-600 to-[var(--accent)] px-6 py-12 text-white shadow-sm sm:px-10 sm:py-16'>
        <div className='relative z-10 max-w-2xl space-y-4'>
          <span className='inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm'>
            <Sparkles className='h-3.5 w-3.5' />
            Campus Peer Exchange
          </span>
          <h1 className='text-3xl font-extrabold tracking-tight sm:text-5xl'>
            Buy, sell &amp; learn with students on your campus.
          </h1>
          <p className='text-sm text-blue-100 sm:text-base'>
            Trade textbooks and lab gear, book peer tutoring slots, and chat directly with verified
            classmates — all in one hub.
          </p>
          <div className='flex flex-wrap gap-3 pt-2'>
            <Link
              to='/marketplace'
              className='inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 shadow-sm hover:bg-blue-50'
            >
              <ShoppingBag className='h-4 w-4' />
              Browse Marketplace
            </Link>
            <Link
              to='/services'
              className='inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm hover:bg-white/20'
            >
              <BookOpen className='h-4 w-4' />
              Explore Services
            </Link>
          </div>
        </div>
      </section>

      {/* Category Chips */}
      {categories.length > 0 && (
        <section className='space-y-3'>
          <h2 className='text-lg font-bold'>Browse by Category</h2>
          <div className='flex flex-wrap gap-2'>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/marketplace?category=${cat.slug}`}
                className='inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-1.5 text-xs font-medium text-[var(--foreground)] transition-colors hover:border-[var(--primary)] hover:text-[var(--primary)]'
              >
                <span>{cat.icon}</span>
                <span>{cat.name}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {isError ? (
        <ErrorState message='Could not load discovery feed.' onRetry={refetch} />
      ) : (
        <>
          {/* Trending Listings */}
          <section className='space-y-4'>
            <div className='flex items-center justify-between'>
              <div>
                <h2 className='text-xl font-bold'>Trending Listings</h2>
                <p className='text-xs text-[var(--muted-foreground)]'>
                  Most inquired items across campus right now
                </p>
              </div>
              <Link
                to='/marketplace?sort=popular'
                className='inline-flex items-center gap-1 text-sm font-medium text-[var(--primary)] hover:underline'
              >
                View all <ArrowRight className='h-4 w-4' />
              </Link>
            </div>

            {isLoading ? (
              <CardGridSkeleton count={4} />
            ) : discover?.trendingListings?.length ? (
              <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
                {discover.trendingListings.map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>
            ) : (
              <EmptyState
                title='No listings yet'
                description='Be the first to list a textbook or gadget for sale!'
                action={
                  <Link
                    to='/listings/new'
                    className='rounded-md bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-white'
                  >
                    Post a Listing
                  </Link>
                }
              />
            )}
          </section>

          {/* Suggested Services */}
          <section className='space-y-4'>
            <div className='flex items-center justify-between'>
              <div>
                <h2 className='text-xl font-bold'>Suggested Services</h2>
                <p className='text-xs text-[var(--muted-foreground)]'>
                  Popular tutoring, reviews, and peer sessions
                </p>
              </div>
              <Link
                to='/services?sort=popular'
                className='inline-flex items-center gap-1 text-sm font-medium text-[var(--primary)] hover:underline'
              >
                View all <ArrowRight className='h-4 w-4' />
              </Link>
            </div>

            {isLoading ? (
              <CardGridSkeleton count={4} />
            ) : discover?.suggestedServices?.length ? (
              <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
                {discover.suggestedServices.map((svc) => (
                  <ServiceCard key={svc.id} service={svc} />
                ))}
              </div>
            ) : (
              <EmptyState
                title='No services offered yet'
                description='Share your skills — offer tutoring, design help, or music lessons.'
                action={
                  <Link
                    to='/services/new'
                    className='rounded-md bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-white'
                  >
                    Offer a Service
                  </Link>
                }
              />
            )}
          </section>

          {/* New Arrivals */}
          <section className='space-y-4'>
            <div className='flex items-center justify-between'>
              <h2 className='text-xl font-bold'>New Arrivals</h2>
              <Link
                to='/marketplace'
                className='inline-flex items-center gap-1 text-sm font-medium text-[var(--primary)] hover:underline'
              >
                See marketplace <ArrowRight className='h-4 w-4' />
              </Link>
            </div>
            {isLoading ? (
              <CardGridSkeleton count={4} />
            ) : discover?.newestListings?.length ? (
              <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
                {discover.newestListings.slice(0, 4).map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>
            ) : null}
          </section>
        </>
      )}
    </div>
  )
}
