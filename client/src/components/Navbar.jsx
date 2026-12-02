import { useQuery } from '@tanstack/react-query'
import {
  Bell,
  BookOpen,
  CalendarCheck,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  PlusCircle,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { notificationsApi } from '../api/endpoints'
import { useAuth } from '../hooks/useAuth'

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, darkMode, toggleTheme, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  const { data: notifData } = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationsApi.list,
    enabled: isAuthenticated,
    refetchInterval: 30000,
  })

  const unreadCount = notifData?.unreadCount || 0

  const handleLogout = () => {
    logout()
    setMenuOpen(false)
    setMobileOpen(false)
    navigate('/')
  }

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[var(--primary)]/10 text-[var(--primary)]'
        : 'text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]'
    }`

  return (
    <header className='sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--card)]/95 backdrop-blur-sm'>
      <div className='mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6'>
        {/* Brand */}
        <Link to='/' className='flex items-center gap-2 font-bold text-[var(--foreground)]'>
          <span className='flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--primary)] text-white shadow-sm'>
            <Sparkles className='h-5 w-5' />
          </span>
          <span className='text-lg tracking-tight'>CampusSphere</span>
        </Link>

        {/* Desktop Nav */}
        <nav className='hidden items-center gap-1 md:flex'>
          <NavLink to='/marketplace' className={navLinkClass}>
            <ShoppingBag className='h-4 w-4' />
            Marketplace
          </NavLink>
          <NavLink to='/services' className={navLinkClass}>
            <BookOpen className='h-4 w-4' />
            Services
          </NavLink>
          {isAuthenticated && (
            <>
              <NavLink to='/bookings' className={navLinkClass}>
                <CalendarCheck className='h-4 w-4' />
                Bookings
              </NavLink>
              <NavLink to='/chat' className={navLinkClass}>
                <MessageSquare className='h-4 w-4' />
                Chat
              </NavLink>
            </>
          )}
          {isAdmin && (
            <NavLink to='/admin' className={navLinkClass}>
              <ShieldCheck className='h-4 w-4' />
              Admin
            </NavLink>
          )}
        </nav>

        {/* Desktop Right Actions */}
        <div className='hidden items-center gap-2 md:flex'>
          <button
            type='button'
            onClick={toggleTheme}
            aria-label='Toggle theme'
            className='rounded-md p-2 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]'
          >
            {darkMode ? <Sun className='h-4 w-4' /> : <Moon className='h-4 w-4' />}
          </button>

          {isAuthenticated ? (
            <>
              <Link
                to='/listings/new'
                className='inline-flex items-center gap-1.5 rounded-md bg-[var(--primary)] px-3 py-2 text-xs font-semibold text-white hover:opacity-90'
              >
                <PlusCircle className='h-3.5 w-3.5' />
                Sell / Offer
              </Link>

              <Link
                to='/notifications'
                aria-label='Notifications'
                className='relative rounded-md p-2 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]'
              >
                <Bell className='h-5 w-5' />
                {unreadCount > 0 && (
                  <span className='absolute top-1 right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--destructive)] px-1 text-[10px] font-bold text-white'>
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>

              {/* Profile dropdown */}
              <div className='relative'>
                <button
                  type='button'
                  onClick={() => setMenuOpen((o) => !o)}
                  className='flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--background)] py-1 pr-3 pl-1 text-sm font-medium hover:bg-[var(--muted)]'
                >
                  {user?.profile?.avatarUrl ? (
                    <img
                      src={user.profile.avatarUrl}
                      alt={user.profile.name}
                      className='h-7 w-7 rounded-full object-cover'
                    />
                  ) : (
                    <span className='flex h-7 w-7 items-center justify-center rounded-full bg-[var(--primary)]/15 text-xs font-bold text-[var(--primary)]'>
                      {(user?.profile?.name || user?.email || 'U')[0].toUpperCase()}
                    </span>
                  )}
                  <span className='max-w-[110px] truncate'>
                    {user?.profile?.name || 'Account'}
                  </span>
                </button>

                {menuOpen && (
                  <div
                    className='absolute right-0 mt-2 w-52 rounded-lg border border-[var(--border)] bg-[var(--card)] p-1.5 shadow-lg'
                    onMouseLeave={() => setMenuOpen(false)}
                  >
                    <Link
                      to={`/profile/${user.id}`}
                      onClick={() => setMenuOpen(false)}
                      className='flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-[var(--muted)]'
                    >
                      <User className='h-4 w-4' />
                      My Profile
                    </Link>
                    <Link
                      to='/my-listings'
                      onClick={() => setMenuOpen(false)}
                      className='flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-[var(--muted)]'
                    >
                      <ShoppingBag className='h-4 w-4' />
                      My Listings
                    </Link>
                    <Link
                      to='/my-services'
                      onClick={() => setMenuOpen(false)}
                      className='flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-[var(--muted)]'
                    >
                      <BookOpen className='h-4 w-4' />
                      My Services
                    </Link>
                    <Link
                      to='/services/new'
                      onClick={() => setMenuOpen(false)}
                      className='flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-[var(--muted)]'
                    >
                      <PlusCircle className='h-4 w-4' />
                      Offer a Service
                    </Link>
                    <div className='my-1 border-t border-[var(--border)]' />
                    <button
                      type='button'
                      onClick={handleLogout}
                      className='flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-[var(--destructive)] hover:bg-red-500/10'
                    >
                      <LogOut className='h-4 w-4' />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className='flex items-center gap-2'>
              <Link
                to='/login'
                className='rounded-md px-3.5 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--muted)]'
              >
                Login
              </Link>
              <Link
                to='/register'
                className='rounded-md bg-[var(--primary)] px-3.5 py-2 text-sm font-semibold text-white hover:opacity-90'
              >
                Register
              </Link>
            </div>
          )}
        </div>

        {/* Mobile controls */}
        <div className='flex items-center gap-1 md:hidden'>
          <button
            type='button'
            onClick={toggleTheme}
            aria-label='Toggle theme'
            className='rounded-md p-2 text-[var(--muted-foreground)]'
          >
            {darkMode ? <Sun className='h-5 w-5' /> : <Moon className='h-5 w-5' />}
          </button>
          {isAuthenticated && (
            <Link
              to='/notifications'
              aria-label='Notifications'
              className='relative rounded-md p-2 text-[var(--muted-foreground)]'
            >
              <Bell className='h-5 w-5' />
              {unreadCount > 0 && (
                <span className='absolute top-1 right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--destructive)] px-1 text-[10px] font-bold text-white'>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>
          )}
          <button
            type='button'
            onClick={() => setMobileOpen((o) => !o)}
            aria-label='Open menu'
            className='rounded-md p-2 text-[var(--foreground)]'
          >
            {mobileOpen ? <X className='h-6 w-6' /> : <Menu className='h-6 w-6' />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className='border-t border-[var(--border)] bg-[var(--card)] px-4 py-3 md:hidden'>
          <div className='flex flex-col gap-1'>
            <NavLink to='/marketplace' className={navLinkClass} onClick={() => setMobileOpen(false)}>
              <ShoppingBag className='h-4 w-4' />
              Marketplace
            </NavLink>
            <NavLink to='/services' className={navLinkClass} onClick={() => setMobileOpen(false)}>
              <BookOpen className='h-4 w-4' />
              Services
            </NavLink>

            {isAuthenticated ? (
              <>
                <NavLink to='/bookings' className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  <CalendarCheck className='h-4 w-4' />
                  Bookings
                </NavLink>
                <NavLink to='/chat' className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  <MessageSquare className='h-4 w-4' />
                  Chat
                </NavLink>
                <NavLink
                  to={`/profile/${user.id}`}
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  <User className='h-4 w-4' />
                  My Profile
                </NavLink>
                <NavLink
                  to='/my-listings'
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  My Listings
                </NavLink>
                <NavLink
                  to='/my-services'
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  My Services
                </NavLink>
                <NavLink
                  to='/listings/new'
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  + Post Listing
                </NavLink>
                <NavLink
                  to='/services/new'
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  + Offer Service
                </NavLink>
                {isAdmin && (
                  <NavLink to='/admin' className={navLinkClass} onClick={() => setMobileOpen(false)}>
                    <ShieldCheck className='h-4 w-4' />
                    Admin Dashboard
                  </NavLink>
                )}
                <button
                  type='button'
                  onClick={handleLogout}
                  className='mt-2 flex items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-medium text-[var(--destructive)] hover:bg-red-500/10'
                >
                  <LogOut className='h-4 w-4' />
                  Logout
                </button>
              </>
            ) : (
              <div className='mt-2 flex gap-2'>
                <Link
                  to='/login'
                  onClick={() => setMobileOpen(false)}
                  className='flex-1 rounded-md border border-[var(--border)] py-2 text-center text-sm font-medium'
                >
                  Login
                </Link>
                <Link
                  to='/register'
                  onClick={() => setMobileOpen(false)}
                  className='flex-1 rounded-md bg-[var(--primary)] py-2 text-center text-sm font-semibold text-white'
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
