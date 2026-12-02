const prisma = require('../lib/prisma')
const { createError } = require('../middleware/errorHandler')
const { formatUser } = require('./authController')

async function getStats(req, res, next) {
  try {
    const [users, listings, services, bookings] = await Promise.all([
      prisma.user.count(),
      prisma.listing.count({ where: { status: { not: 'REMOVED' } } }),
      prisma.service.count({ where: { removed: false } }),
      prisma.booking.count(),
    ])

    return res.json({
      success: true,
      data: { users, listings, services, bookings },
    })
  } catch (err) {
    return next(err)
  }
}

async function listUsers(req, res, next) {
  try {
    const users = await prisma.user.findMany({
      include: {
        profile: true,
        _count: {
          select: { listings: true, services: true, bookingsGiven: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return res.json({
      success: true,
      data: users.map((u) => ({
        ...formatUser(u),
        _count: u._count,
      })),
    })
  } catch (err) {
    return next(err)
  }
}

async function listAdminListings(req, res, next) {
  try {
    const listings = await prisma.listing.findMany({
      where: { status: { not: 'REMOVED' } },
      include: {
        category: true,
        seller: { select: { id: true, email: true, profile: { select: { name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })

    return res.json({ success: true, data: listings })
  } catch (err) {
    return next(err)
  }
}

async function listAdminServices(req, res, next) {
  try {
    const services = await prisma.service.findMany({
      where: { removed: false },
      include: {
        category: true,
        provider: { select: { id: true, email: true, profile: { select: { name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })

    return res.json({ success: true, data: services })
  } catch (err) {
    return next(err)
  }
}

async function toggleSuspendUser(req, res, next) {
  try {
    const { id } = req.params
    const { suspended, note } = req.body

    if (id === req.user.id) {
      return next(createError(400, 'VALIDATION_ERROR', 'You cannot suspend your own account.'))
    }

    const target = await prisma.user.findUnique({ where: { id } })
    if (!target) {
      return next(createError(404, 'NOT_FOUND', 'User not found.'))
    }

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id },
        data: { suspended: Boolean(suspended) },
        include: { profile: true },
      })

      await tx.adminAction.create({
        data: {
          adminId: req.user.id,
          action: suspended ? 'SUSPEND_USER' : 'UNSUSPEND_USER',
          targetId: id,
          targetType: 'USER',
          note: note || null,
        },
      })

      return user
    })

    return res.json({ success: true, data: formatUser(updated) })
  } catch (err) {
    return next(err)
  }
}

async function removeListing(req, res, next) {
  try {
    const { id } = req.params
    const { note } = req.body || {}

    const target = await prisma.listing.findUnique({ where: { id } })
    if (!target) {
      return next(createError(404, 'NOT_FOUND', 'Listing not found.'))
    }

    const updated = await prisma.$transaction(async (tx) => {
      const listing = await tx.listing.update({
        where: { id },
        data: { status: 'REMOVED' },
      })

      await tx.adminAction.create({
        data: {
          adminId: req.user.id,
          action: 'REMOVE_LISTING',
          targetId: id,
          targetType: 'LISTING',
          note: note || null,
        },
      })

      return listing
    })

    return res.json({ success: true, data: updated })
  } catch (err) {
    return next(err)
  }
}

async function removeService(req, res, next) {
  try {
    const { id } = req.params
    const { note } = req.body || {}

    const target = await prisma.service.findUnique({ where: { id } })
    if (!target) {
      return next(createError(404, 'NOT_FOUND', 'Service not found.'))
    }

    const updated = await prisma.$transaction(async (tx) => {
      const service = await tx.service.update({
        where: { id },
        data: { removed: true, paused: true },
      })

      await tx.adminAction.create({
        data: {
          adminId: req.user.id,
          action: 'REMOVE_SERVICE',
          targetId: id,
          targetType: 'SERVICE',
          note: note || null,
        },
      })

      return service
    })

    return res.json({ success: true, data: updated })
  } catch (err) {
    return next(err)
  }
}

module.exports = {
  getStats,
  listUsers,
  listAdminListings,
  listAdminServices,
  toggleSuspendUser,
  removeListing,
  removeService,
}
