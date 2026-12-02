import { createRequire } from 'module'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createInMemoryDb } from './helpers/inMemoryDb.js'

const require = createRequire(import.meta.url)

process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-for-vitest'

const prisma = require('../src/lib/prisma')
const request = require('supertest')
const bcrypt = require('bcrypt')

const useRealDb = process.env.USE_REAL_DB === 'true'
let inMemDb
let app

beforeAll(async () => {
  if (!useRealDb) {
    inMemDb = createInMemoryDb()
    // Patch the singleton Prisma instance used by all CJS controllers & middleware
    Object.assign(prisma, inMemDb)
  }
  app = require('../src/app')
})

beforeEach(async () => {
  if (!useRealDb) {
    inMemDb.reset()
  } else {
    await prisma.adminAction.deleteMany()
    await prisma.notification.deleteMany()
    await prisma.review.deleteMany()
    await prisma.booking.deleteMany()
    await prisma.availabilitySlot.deleteMany()
    await prisma.service.deleteMany()
    await prisma.listingImage.deleteMany()
    await prisma.listing.deleteMany()
    await prisma.user.deleteMany()
  }
})

describe('Auth & RBAC API (#63)', () => {
  it('GET /health returns status ok', async () => {
    const res = await request(app).get('/health')
    expect(res.status).toBe(200)
    expect(res.body.status).toBe('ok')
  })

  it('POST /api/auth/register creates a student user + profile and returns JWT', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Student',
      email: 'alice@campus.edu',
      password: 'Password123',
    })

    expect(res.status).toBe(201)
    expect(res.body.success).toBe(true)
    expect(res.body.data.token).toBeTruthy()
    expect(res.body.data.user.email).toBe('alice@campus.edu')
    expect(res.body.data.user.role).toBe('STUDENT')
    expect(res.body.data.user.profile.name).toBe('Alice Student')
  })

  it('POST /api/auth/register rejects duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'dup@campus.edu',
      password: 'Password123',
    })

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Alice Two',
      email: 'dup@campus.edu',
      password: 'Password123',
    })

    expect(dupRes.status).toBe(409)
    expect(dupRes.body.success).toBe(false)
  })

  it('POST /api/auth/login succeeds with valid credentials and fails 401 with wrong password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Bob Student',
      email: 'bob@campus.edu',
      password: 'Password123',
    })

    const badRes = await request(app).post('/api/auth/login').send({
      email: 'bob@campus.edu',
      password: 'WrongPassword',
    })
    expect(badRes.status).toBe(401)

    const goodRes = await request(app).post('/api/auth/login').send({
      email: 'bob@campus.edu',
      password: 'Password123',
    })
    expect(goodRes.status).toBe(200)
    expect(goodRes.body.data.token).toBeTruthy()
  })

  it('Protected route /api/auth/me returns 401 without token and 200 with Bearer token', async () => {
    const unauth = await request(app).get('/api/auth/me')
    expect(unauth.status).toBe(401)

    const reg = await request(app).post('/api/auth/register').send({
      name: 'Carol',
      email: 'carol@campus.edu',
      password: 'Password123',
    })
    const token = reg.body.data.token

    const authed = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
    expect(authed.status).toBe(200)
    expect(authed.body.data.email).toBe('carol@campus.edu')
  })

  it('Admin route /api/admin/stats returns 403 for STUDENT and 200 for ADMIN', async () => {
    const studentReg = await request(app).post('/api/auth/register').send({
      name: 'Dave Student',
      email: 'dave@campus.edu',
      password: 'Password123',
    })

    const studentRes = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${studentReg.body.data.token}`)
    expect(studentRes.status).toBe(403)

    const adminHash = await bcrypt.hash('AdminPass123', 10)
    await prisma.user.create({
      data: {
        email: 'admin@campus.edu',
        password: adminHash,
        role: 'ADMIN',
        profile: { create: { name: 'Admin User' } },
      },
    })

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@campus.edu',
      password: 'AdminPass123',
    })

    const adminRes = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminLogin.body.data.token}`)
    expect(adminRes.status).toBe(200)
    expect(adminRes.body.data.users).toBeGreaterThanOrEqual(2)
  })
})
