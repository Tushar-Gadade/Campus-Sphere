/**
 * Stateful in-memory Prisma adapter for running Express + Supertest suites
 * when USE_REAL_DB !== 'true' (e.g., offline local environments without Postgres).
 * Mirrors Prisma operations including $transaction and atomic slot locking.
 */
let idCounter = 1
const nextId = (prefix) => `${prefix}_${idCounter++}`

export function createInMemoryDb() {
  const store = {
    users: [],
    profiles: [],
    categories: [
      { id: 'cat_books', name: 'Books', slug: 'books', icon: '📚' },
      { id: 'cat_tutoring', name: 'Tutoring', slug: 'tutoring', icon: '🎓' },
    ],
    listings: [],
    listingImages: [],
    services: [],
    slots: [],
    bookings: [],
    chats: [],
    chatParticipants: [],
    messages: [],
    reviews: [],
    notifications: [],
    adminActions: [],
  }

  function reset() {
    idCounter = 1
    store.users = []
    store.profiles = []
    store.listings = []
    store.listingImages = []
    store.services = []
    store.slots = []
    store.bookings = []
    store.chats = []
    store.chatParticipants = []
    store.messages = []
    store.reviews = []
    store.notifications = []
    store.adminActions = []
  }

  const attachUserRelations = (user, include) => {
    if (!user) return null
    const out = { ...user }
    if (include?.profile) {
      out.profile = store.profiles.find((p) => p.userId === user.id) || null
    }
    if (include?._count) {
      out._count = {
        listings: store.listings.filter((l) => l.sellerId === user.id && l.status === 'ACTIVE').length,
        services: store.services.filter((s) => s.providerId === user.id && !s.removed && !s.paused).length,
      }
    }
    return out
  }

  const attachBookingRelations = (booking, include) => {
    if (!booking) return null
    const out = { ...booking }
    if (include?.slot) {
      out.slot = store.slots.find((s) => s.id === booking.slotId) || null
    }
    if (include?.review) {
      out.review = store.reviews.find((r) => r.bookingId === booking.id) || null
    }
    if (include?.requester) {
      const u = store.users.find((x) => x.id === booking.requesterId)
      out.requester = u
        ? { id: u.id, email: u.email, profile: store.profiles.find((p) => p.userId === u.id) || null }
        : null
    }
    if (include?.service) {
      const svc = store.services.find((s) => s.id === booking.serviceId)
      if (svc) {
        const prov = store.users.find((x) => x.id === svc.providerId)
        out.service = {
          ...svc,
          category: store.categories.find((c) => c.id === svc.categoryId) || null,
          provider: prov
            ? { id: prov.id, email: prov.email, profile: store.profiles.find((p) => p.userId === prov.id) || null }
            : null,
        }
      }
    }
    return out
  }

  const db = {
    reset,
    store,
    $transaction: async (fnOrArray) => {
      if (typeof fnOrArray === 'function') return fnOrArray(db)
      return Promise.all(fnOrArray)
    },
    $disconnect: async () => {},

    user: {
      findUnique: async ({ where, include, select }) => {
        const found = store.users.find(
          (u) => (where.id && u.id === where.id) || (where.email && u.email === where.email)
        )
        if (!found) return null
        if (select) {
          const picked = {}
          for (const k of Object.keys(select)) {
            if (select[k]) picked[k] = found[k]
          }
          if (select.profile) {
            picked.profile = store.profiles.find((p) => p.userId === found.id) || null
          }
          return picked
        }
        return attachUserRelations(found, include)
      },
      findMany: async ({ include } = {}) => {
        return store.users.map((u) => attachUserRelations(u, include))
      },
      create: async ({ data, include }) => {
        const now = new Date()
        const user = {
          id: data.id || nextId('usr'),
          email: data.email,
          password: data.password,
          role: data.role || 'STUDENT',
          suspended: Boolean(data.suspended),
          createdAt: now,
          updatedAt: now,
        }
        store.users.push(user)
        if (data.profile?.create) {
          const pData = data.profile.create
          store.profiles.push({
            id: nextId('prof'),
            userId: user.id,
            name: pData.name,
            department: pData.department || null,
            year: pData.year || null,
            bio: pData.bio || null,
            avatarUrl: pData.avatarUrl || null,
            skills: pData.skills || [],
            averageRating: 0,
            ratingCount: 0,
            createdAt: now,
            updatedAt: now,
          })
        }
        return attachUserRelations(user, include)
      },
      update: async ({ where, data, include }) => {
        const user = store.users.find((u) => u.id === where.id)
        if (!user) throw Object.assign(new Error('Not found'), { code: 'P2025' })
        if (data.suspended !== undefined) user.suspended = data.suspended
        if (data.profile?.update) {
          const p = store.profiles.find((x) => x.userId === user.id)
          if (p) Object.assign(p, data.profile.update, { updatedAt: new Date() })
        }
        return attachUserRelations(user, include)
      },
      count: async () => store.users.length,
    },

    profile: {
      update: async ({ where, data }) => {
        const p = store.profiles.find((x) => x.userId === where.userId)
        if (!p) throw Object.assign(new Error('Not found'), { code: 'P2025' })
        Object.assign(p, data, { updatedAt: new Date() })
        return p
      },
    },

    category: {
      findMany: async () => [...store.categories],
      findUnique: async ({ where }) =>
        store.categories.find(
          (c) => (where.id && c.id === where.id) || (where.slug && c.slug === where.slug)
        ) || null,
    },

    service: {
      findUnique: async ({ where }) =>
        store.services.find((s) => s.id === where.id) || null,
      create: async ({ data, include }) => {
        const now = new Date()
        const svc = {
          id: data.id || nextId('svc'),
          providerId: data.providerId,
          categoryId: data.categoryId,
          title: data.title,
          description: data.description,
          isFree: Boolean(data.isFree),
          price: data.price || 0,
          bookingCount: 0,
          paused: false,
          removed: false,
          createdAt: now,
          updatedAt: now,
        }
        store.services.push(svc)
        const createdSlots = (data.availabilitySlots?.create || []).map((sl) => {
          const slot = {
            id: nextId('slot'),
            serviceId: svc.id,
            date: sl.date,
            startTime: sl.startTime,
            endTime: sl.endTime,
            isBooked: false,
          }
          store.slots.push(slot)
          return slot
        })
        return include
          ? {
              ...svc,
              category: store.categories.find((c) => c.id === svc.categoryId) || null,
              availabilitySlots: createdSlots,
            }
          : svc
      },
      update: async ({ where, data }) => {
        const svc = store.services.find((s) => s.id === where.id)
        if (!svc) throw Object.assign(new Error('Not found'), { code: 'P2025' })
        if (data.bookingCount?.increment) svc.bookingCount += data.bookingCount.increment
        if (data.paused !== undefined) svc.paused = data.paused
        if (data.removed !== undefined) svc.removed = data.removed
        return svc
      },
      count: async () => store.services.filter((s) => !s.removed).length,
    },

    availabilitySlot: {
      findUnique: async ({ where }) => store.slots.find((s) => s.id === where.id) || null,
      updateMany: async ({ where, data }) => {
        let count = 0
        for (const s of store.slots) {
          if (
            (where.id === undefined || s.id === where.id) &&
            (where.serviceId === undefined || s.serviceId === where.serviceId) &&
            (where.isBooked === undefined || s.isBooked === where.isBooked)
          ) {
            Object.assign(s, data)
            count++
          }
        }
        return { count }
      },
      update: async ({ where, data }) => {
        const s = store.slots.find((x) => x.id === where.id)
        if (!s) throw Object.assign(new Error('Not found'), { code: 'P2025' })
        Object.assign(s, data)
        return s
      },
    },

    booking: {
      findUnique: async ({ where, include }) => {
        const b = store.bookings.find((x) => x.id === where.id)
        return attachBookingRelations(b, include)
      },
      findMany: async ({ where, include }) => {
        return store.bookings
          .filter((b) => {
            if (where?.requesterId && b.requesterId !== where.requesterId) return false
            if (where?.service?.providerId) {
              const svc = store.services.find((s) => s.id === b.serviceId)
              if (!svc || svc.providerId !== where.service.providerId) return false
            }
            return true
          })
          .map((b) => attachBookingRelations(b, include))
      },
      create: async ({ data, include }) => {
        const now = new Date()
        const b = {
          id: nextId('bkg'),
          requesterId: data.requesterId,
          serviceId: data.serviceId,
          slotId: data.slotId,
          message: data.message || null,
          status: data.status || 'PENDING',
          createdAt: now,
          updatedAt: now,
        }
        store.bookings.push(b)
        return attachBookingRelations(b, include)
      },
      update: async ({ where, data, include }) => {
        const b = store.bookings.find((x) => x.id === where.id)
        if (!b) throw Object.assign(new Error('Not found'), { code: 'P2025' })
        Object.assign(b, data, { updatedAt: new Date() })
        return attachBookingRelations(b, include)
      },
      count: async () => store.bookings.length,
    },

    listing: {
      findMany: async () => [],
      findUnique: async () => null,
      count: async () => store.listings.filter((l) => l.status !== 'REMOVED').length,
    },

    review: {
      create: async ({ data }) => {
        const r = { id: nextId('rev'), ...data, createdAt: new Date() }
        store.reviews.push(r)
        return r
      },
      aggregate: async ({ where }) => {
        const list = store.reviews.filter((r) => r.providerId === where.providerId)
        const sum = list.reduce((acc, r) => acc + r.stars, 0)
        return { _avg: { stars: list.length ? sum / list.length : 0 }, _count: { id: list.length } }
      },
    },

    notification: {
      create: async ({ data }) => {
        const n = { id: nextId('ntf'), read: false, ...data, createdAt: new Date() }
        store.notifications.push(n)
        return n
      },
      findMany: async ({ where }) => store.notifications.filter((n) => n.userId === where.userId),
      count: async ({ where }) =>
        store.notifications.filter((n) => n.userId === where.userId && n.read === where.read).length,
    },

    adminAction: {
      create: async ({ data }) => {
        const a = { id: nextId('adm'), ...data, performedAt: new Date() }
        store.adminActions.push(a)
        return a
      },
    },
  }

  return db
}
