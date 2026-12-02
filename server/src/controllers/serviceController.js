const prisma = require('../lib/prisma')
const { createError } = require('../middleware/errorHandler')

const serviceInclude = {
  category: true,
  provider: {
    select: {
      id: true,
      email: true,
      profile: {
        select: {
          name: true,
          department: true,
          year: true,
          avatarUrl: true,
          averageRating: true,
          ratingCount: true,
        },
      },
    },
  },
}

function parseSlotDate(dateStr) {
  // Store UTC midnight so PostgreSQL DATE column preserves exact YYYY-MM-DD
  if (dateStr instanceof Date) return dateStr
  const clean = String(dateStr).split('T')[0]
  return new Date(`${clean}T00:00:00.000Z`)
}

async function listServices(req, res, next) {
  try {
    const {
      q,
      category,
      free,
      providerId,
      sort = 'newest',
      page = 1,
      limit = 12,
    } = req.query

    const pageNum = Math.max(1, parseInt(page, 10) || 1)
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12))
    const skip = (pageNum - 1) * limitNum

    const isOwnerView = Boolean(providerId && req.user?.id === providerId)
    const where = {
      removed: false,
      ...(!isOwnerView && { paused: false }),
    }

    if (providerId) {
      where.providerId = providerId
    }

    if (q && q.trim()) {
      where.OR = [
        { title: { contains: q.trim(), mode: 'insensitive' } },
        { description: { contains: q.trim(), mode: 'insensitive' } },
      ]
    }

    if (category && category.trim()) {
      where.category = {
        OR: [{ slug: category.trim() }, { id: category.trim() }],
      }
    }

    if (free === 'true') {
      where.isFree = true
    } else if (free === 'false') {
      where.isFree = false
    }

    let orderBy = { createdAt: 'desc' }
    if (sort === 'popular') orderBy = { bookingCount: 'desc' }
    else if (sort === 'price_asc') orderBy = { price: 'asc' }
    else if (sort === 'price_desc') orderBy = { price: 'desc' }

    const [items, total] = await Promise.all([
      prisma.service.findMany({
        where,
        include: {
          ...serviceInclude,
          _count: {
            select: {
              availabilitySlots: { where: { isBooked: false } },
            },
          },
        },
        orderBy,
        skip,
        take: limitNum,
      }),
      prisma.service.count({ where }),
    ])

    return res.json({
      success: true,
      data: {
        items,
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    })
  } catch (err) {
    return next(err)
  }
}

async function getService(req, res, next) {
  try {
    const includeBooked = req.query.includeBooked === 'true'
    const service = await prisma.service.findUnique({
      where: { id: req.params.id },
      include: {
        ...serviceInclude,
        availabilitySlots: {
          where: includeBooked ? undefined : { isBooked: false },
          orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
        },
      },
    })

    if (!service || service.removed) {
      return next(createError(404, 'NOT_FOUND', 'Service not found.'))
    }

    if (includeBooked && service.providerId !== req.user?.id) {
      service.availabilitySlots = service.availabilitySlots.filter((s) => !s.isBooked)
    }

    return res.json({ success: true, data: service })
  } catch (err) {
    return next(err)
  }
}

async function createService(req, res, next) {
  try {
    const { title, description, categoryId, isFree = false, price = 0, availabilitySlots = [] } =
      req.body

    const category = await prisma.category.findUnique({ where: { id: categoryId } })
    if (!category) {
      return next(createError(400, 'VALIDATION_ERROR', 'Selected category does not exist.'))
    }

    const effectivePrice = isFree ? 0 : Number(price)

    const service = await prisma.$transaction(async (tx) => {
      return tx.service.create({
        data: {
          providerId: req.user.id,
          categoryId,
          title: title.trim(),
          description: description.trim(),
          isFree: Boolean(isFree),
          price: effectivePrice,
          availabilitySlots: {
            create: availabilitySlots.map((slot) => ({
              date: parseSlotDate(slot.date),
              startTime: slot.startTime,
              endTime: slot.endTime,
            })),
          },
        },
        include: {
          ...serviceInclude,
          availabilitySlots: {
            where: { isBooked: false },
            orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
          },
        },
      })
    })

    return res.status(201).json({ success: true, data: service })
  } catch (err) {
    return next(err)
  }
}

async function updateService(req, res, next) {
  try {
    const existing = await prisma.service.findUnique({ where: { id: req.params.id } })
    if (!existing || existing.removed) {
      return next(createError(404, 'NOT_FOUND', 'Service not found.'))
    }

    if (existing.providerId !== req.user.id) {
      return next(createError(403, 'FORBIDDEN', 'Only the provider can update this service.'))
    }

    const { title, description, categoryId, isFree, price, paused, availabilitySlots } = req.body

    if (categoryId) {
      const category = await prisma.category.findUnique({ where: { id: categoryId } })
      if (!category) {
        return next(createError(400, 'VALIDATION_ERROR', 'Selected category does not exist.'))
      }
    }

    const nextIsFree = isFree !== undefined ? Boolean(isFree) : existing.isFree
    const nextPrice = nextIsFree ? 0 : price !== undefined ? Number(price) : existing.price

    const updated = await prisma.$transaction(async (tx) => {
      if (Array.isArray(availabilitySlots)) {
        // Keep already-booked slots intact; replace only unbooked slots
        await tx.availabilitySlot.deleteMany({
          where: { serviceId: existing.id, isBooked: false },
        })
      }

      return tx.service.update({
        where: { id: existing.id },
        data: {
          ...(title !== undefined && { title: title.trim() }),
          ...(description !== undefined && { description: description.trim() }),
          ...(categoryId !== undefined && { categoryId }),
          isFree: nextIsFree,
          price: nextPrice,
          ...(paused !== undefined && { paused: Boolean(paused) }),
          ...(Array.isArray(availabilitySlots) &&
            availabilitySlots.length > 0 && {
              availabilitySlots: {
                create: availabilitySlots.map((slot) => ({
                  date: parseSlotDate(slot.date),
                  startTime: slot.startTime,
                  endTime: slot.endTime,
                })),
              },
            }),
        },
        include: {
          ...serviceInclude,
          availabilitySlots: { orderBy: [{ date: 'asc' }, { startTime: 'asc' }] },
        },
      })
    })

    return res.json({ success: true, data: updated })
  } catch (err) {
    return next(err)
  }
}

async function deleteService(req, res, next) {
  try {
    const existing = await prisma.service.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { bookings: true } } },
    })

    if (!existing || existing.removed) {
      return next(createError(404, 'NOT_FOUND', 'Service not found.'))
    }

    if (existing.providerId !== req.user.id && req.user.role !== 'ADMIN') {
      return next(createError(403, 'FORBIDDEN', 'Only the provider can delete this service.'))
    }

    if (existing._count.bookings > 0) {
      // Soft-remove to preserve historical bookings & reviews
      await prisma.service.update({
        where: { id: existing.id },
        data: { removed: true, paused: true },
      })
    } else {
      await prisma.service.delete({ where: { id: existing.id } })
    }

    return res.json({ success: true, data: { id: existing.id } })
  } catch (err) {
    return next(err)
  }
}

module.exports = { listServices, getService, createService, updateService, deleteService }
