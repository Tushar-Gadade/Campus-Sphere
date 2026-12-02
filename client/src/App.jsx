import { Route, Routes } from 'react-router-dom'
import AdminRoute from './components/AdminRoute'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import AdminDashboardPage from './pages/AdminDashboardPage'
import BookingsPage from './pages/BookingsPage'
import ChatPage from './pages/ChatPage'
import HomePage from './pages/HomePage'
import ListingDetailPage from './pages/ListingDetailPage'
import ListingFormPage from './pages/ListingFormPage'
import LoginPage from './pages/LoginPage'
import MarketplacePage from './pages/MarketplacePage'
import MyListingsPage from './pages/MyListingsPage'
import MyServicesPage from './pages/MyServicesPage'
import NotFoundPage from './pages/NotFoundPage'
import NotificationsPage from './pages/NotificationsPage'
import ProfilePage from './pages/ProfilePage'
import RegisterPage from './pages/RegisterPage'
import ServiceDetailPage from './pages/ServiceDetailPage'
import ServiceFormPage from './pages/ServiceFormPage'
import ServicesPage from './pages/ServicesPage'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Public routes */}
        <Route path='/' element={<HomePage />} />
        <Route path='/login' element={<LoginPage />} />
        <Route path='/register' element={<RegisterPage />} />
        <Route path='/marketplace' element={<MarketplacePage />} />
        <Route path='/listings/:id' element={<ListingDetailPage />} />
        <Route path='/services' element={<ServicesPage />} />
        <Route path='/services/:id' element={<ServiceDetailPage />} />
        <Route path='/profile/:id' element={<ProfilePage />} />

        {/* Authenticated student routes */}
        <Route element={<ProtectedRoute />}>
          <Route path='/profile' element={<ProfilePage />} />
          <Route path='/listings/new' element={<ListingFormPage />} />
          <Route path='/listings/:id/edit' element={<ListingFormPage />} />
          <Route path='/my-listings' element={<MyListingsPage />} />
          <Route path='/services/new' element={<ServiceFormPage />} />
          <Route path='/services/:id/edit' element={<ServiceFormPage />} />
          <Route path='/my-services' element={<MyServicesPage />} />
          <Route path='/bookings' element={<BookingsPage />} />
          <Route path='/chat' element={<ChatPage />} />
          <Route path='/notifications' element={<NotificationsPage />} />
        </Route>

        {/* Admin-only routes */}
        <Route element={<AdminRoute />}>
          <Route path='/admin' element={<AdminDashboardPage />} />
        </Route>

        <Route path='*' element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
