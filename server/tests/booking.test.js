import { createRequire } from 'module'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createInMemoryDb } from './helpers/inMemoryDb.js'

const require = createRequire(import.meta.url)

process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-for-vitest'

const prisma = require('../src/lib/prisma')
const request = require('supertest')

const useRealDb = process.env.USE_REAL_DB === 'true'
let inMemDb
let app

beforeAll(async () => {
  if (!useRealDb) {
    inMemDb = createInMemoryDb()
    Object.assign(prisma, inMemDb)
  }
  app = require('../src/app')
})

beforeEach(async () => {
  if (!useRealDb) {
    inMemDb.reset()
  } else {
    await prisma.notification.deleteMany()
    await prisma.review.deleteMany()
    await prisma.booking.deleteMany()
    await prisma.availabilitySlot.deleteMany()
    await prisma.service.deleteMany()
    await prisma.user.deleteMany()
  }
})

async function registerStudent(name, email) {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'Password123',
  })
  return res.body.data
}

describe('Booking Lifecycle & Slot Lock (#64)', () => {
  it('locks slot on booking, rejects double-booking with 409, and enforces provider-only accept', async () => {
    const provider = await registerStudent('Provider One', 'provider@campus.edu')
    const requester1 = await registerStudent('Requester One', 'req1@campus.edu')
    const requester2 = await registerStudent('Requester Two', 'req2@campus.edu')

    // Ensure at least one category exists
    let categories = (await request(app).get('/api/categories')).body.data
    if (!categories.length && useRealDb) {
      await prisma.category.create({ data: { name: 'Tutoring', slug: 'tutoring', icon: '🎓' } })
      categories = (await request(app).get('/api/categories')).body.data
    }
    const categoryId = categories[0].id

    // Provider creates a service with 1 slot
    const svcRes = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${provider.token}`)
      .send({
        title: 'DSA Mock Interview',
        description: '45-minute live coding mock interview with feedback.',
        categoryId,
        isFree: false,
        price: 100,
        availabilitySlots: [{ date: '2026-12-20', startTime: '15:00', endTime: '16:00' }],
      })

    expect(svcRes.status).toBe(201)
    const service = svcRes.body.data
    const slotId = service.availabilitySlots[0].id

    // Self-booking must be blocked
    const selfBook = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ serviceId: service.id, slotId, message: 'Self' })
    expect(selfBook.status).toBe(400)

    // Requester 1 books the slot -> 201 PENDING
    const book1 = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${requester1.token}`)
      .send({ serviceId: service.id, slotId, message: 'Need help with graphs' })
    expect(book1.status).toBe(201)
    expect(book1.body.data.status).toBe('PENDING')
    const bookingId = book1.body.data.id

    // Requester 2 tries to book the same slot -> 409 CONFLICT
    const book2 = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${requester2.token}`)
      .send({ serviceId: service.id, slotId, message: 'Me too!' })
    expect(book2.status).toBe(409)

    // Requester cannot accept their own booking -> 403 FORBIDDEN
    const badAccept = await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${requester1.token}`)
      .send({ status: 'ACCEPTED' })
    expect(badAccept.status).toBe(403)

    // Provider accepts -> 200 ACCEPTED
    const acceptRes = await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ status: 'ACCEPTED' })
    expect(acceptRes.status).toBe(200)
    expect(acceptRes.body.data.status).toBe('ACCEPTED')

    // Provider marks complete -> 200 COMPLETED
    const completeRes = await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ status: 'COMPLETED' })
    expect(completeRes.status).toBe(200)
    expect(completeRes.body.data.status).toBe('COMPLETED')
  })

  it('frees the slot again when requester cancels a PENDING booking', async () => {
    const provider = await registerStudent('Provider Two', 'prov2@campus.edu')
    const requester = await registerStudent('Requester Three', 'req3@campus.edu')
    const categories = (await request(app).get('/api/categories')).body.data

    const svcRes = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${provider.token}`)
      .send({
        title: 'Resume Clinic',
        description: 'Detailed resume feedback for internship applications.',
        categoryId: categories[0].id,
        isFree: true,
        availabilitySlots: [{ date: '2026-12-21', startTime: '11:00', endTime: '11:30' }],
      })

    const service = svcRes.body.data
    const slotId = service.availabilitySlots[0].id

    const bookRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${requester.token}`)
      .send({ serviceId: service.id, slotId })
    expect(bookRes.status).toBe(201)

    const cancelRes = await request(app)
      .patch(`/api/bookings/${bookRes.body.data.id}/status`)
      .set('Authorization', `Bearer ${requester.token}`)
      .send({ status: 'CANCELLED' })
    expect(cancelRes.status).toBe(200)
    expect(cancelRes.body.data.status).toBe('CANCELLED')

    // Slot should now be free to book again
    const rebookRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${requester.token}`)
      .send({ serviceId: service.id, slotId })
    expect(rebookRes.status).toBe(201)
  })
})
