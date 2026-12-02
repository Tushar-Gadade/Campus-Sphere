import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className='mt-auto border-t border-[var(--border)] bg-[var(--card)] py-8'>
      <div className='mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-sm text-[var(--muted-foreground)] sm:flex-row sm:px-6'>
        <p className='font-medium text-[var(--foreground)]'>
          CampusSphere <span className='font-normal text-[var(--muted-foreground)]'>— Peer Marketplace &amp; Services</span>
        </p>
        <div className='flex items-center gap-5'>
          <Link to='/marketplace' className='hover:text-[var(--foreground)]'>
            Marketplace
          </Link>
          <Link to='/services' className='hover:text-[var(--foreground)]'>
            Services
          </Link>
          <Link to='/login' className='hover:text-[var(--foreground)]'>
            Account
          </Link>
        </div>
      </div>
    </footer>
  )
}
