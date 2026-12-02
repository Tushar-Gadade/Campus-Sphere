import axios from 'axios'
import api from './axios'

const unwrap = (res) => res.data.data

export const authApi = {
  register: (payload) => api.post('/auth/register', payload).then(unwrap),
  login: (payload) => api.post('/auth/login', payload).then(unwrap),
  me: () => api.get('/auth/me').then(unwrap),
}

export const usersApi = {
  getProfile: (id) => api.get(`/users/${id}`).then(unwrap),
  updateProfile: (id, payload) => api.put(`/users/${id}`, payload).then(unwrap),
}

export const categoriesApi = {
  list: () => api.get('/categories').then(unwrap),
}

export const discoverApi = {
  get: () => api.get('/discover').then(unwrap),
}

export const listingsApi = {
  list: (params) => api.get('/listings', { params }).then(unwrap),
  get: (id) => api.get(`/listings/${id}`).then(unwrap),
  create: (payload) => api.post('/listings', payload).then(unwrap),
  update: (id, payload) => api.put(`/listings/${id}`, payload).then(unwrap),
  remove: (id) => api.delete(`/listings/${id}`).then(unwrap),
  incrementInterest: (id) => api.post(`/listings/${id}/interest`).then(unwrap),
}

export const servicesApi = {
  list: (params) => api.get('/services', { params }).then(unwrap),
  get: (id, params) => api.get(`/services/${id}`, { params }).then(unwrap),
  create: (payload) => api.post('/services', payload).then(unwrap),
  update: (id, payload) => api.put(`/services/${id}`, payload).then(unwrap),
  remove: (id) => api.delete(`/services/${id}`).then(unwrap),
}

export const bookingsApi = {
  list: (role = 'sent') => api.get('/bookings', { params: { role } }).then(unwrap),
  create: (payload) => api.post('/bookings', payload).then(unwrap),
  updateStatus: (id, status) => api.patch(`/bookings/${id}/status`, { status }).then(unwrap),
}

export const chatsApi = {
  findOrCreate: (payload) => api.post('/chats', payload).then(unwrap),
  list: () => api.get('/chats').then(unwrap),
  getMessages: (chatId, params) => api.get(`/chats/${chatId}/messages`, { params }).then(unwrap),
}

export const notificationsApi = {
  list: () => api.get('/notifications').then(unwrap),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then(unwrap),
  markAllRead: () => api.patch('/notifications/read-all').then(unwrap),
}

export const reviewsApi = {
  create: (payload) => api.post('/reviews', payload).then(unwrap),
  listForUser: (userId) => api.get(`/reviews/${userId}`).then(unwrap),
}

export const adminApi = {
  stats: () => api.get('/admin/stats').then(unwrap),
  users: () => api.get('/admin/users').then(unwrap),
  listings: () => api.get('/admin/listings').then(unwrap),
  services: () => api.get('/admin/services').then(unwrap),
  toggleSuspend: (id, suspended, note) =>
    api.patch(`/admin/users/${id}`, { suspended, note }).then(unwrap),
  removeListing: (id, note) => api.patch(`/admin/listings/${id}`, { note }).then(unwrap),
  removeService: (id, note) => api.patch(`/admin/services/${id}`, { note }).then(unwrap),
}

export const uploadApi = {
  sign: () => api.post('/upload/sign').then(unwrap),
  async uploadFile(file, onProgress) {
    const signData = await api.post('/upload/sign').then(unwrap)
    const formData = new FormData()
    formData.append('file', file)
    formData.append('api_key', signData.apiKey)
    formData.append('timestamp', signData.timestamp)
    formData.append('signature', signData.signature)
    formData.append('folder', signData.folder)

    const uploadUrl = `https://api.cloudinary.com/v1_1/${signData.cloudName}/image/upload`
    const response = await axios.post(uploadUrl, formData, {
      onUploadProgress: (evt) => {
        if (onProgress && evt.total) {
          onProgress(Math.round((evt.loaded * 100) / evt.total))
        }
      },
    })
    return response.data.secure_url
  },
}
