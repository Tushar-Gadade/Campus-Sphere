const prisma = require('../lib/prisma')
const { createError } = require('../middleware/errorHandler')
const { notify } = require('../lib/notify')

const bookingInclude = {
  slot: true,
  review: true,
  requester: {
    select: {
      id: true,
      email: true,
      profile: {
        select: { name: true, avatarUrl: true, department: true, year: true },
      },
    },
  },
  service: {
    include: {
      category: true,
      provider: {
        select: {
          id: true,
          email: true,
          profile: {
            select: {
              name: true,
              avatarUrl: true,
              department: true,
              averageRating: true,
            },
          },
        },
      },
    },
  },
}

async function createBooking(req, res, next) {
  try {
    const { serviceId, slotId, message } = req.body

    const result = await prisma.$transaction(async (tx) => {
      const service = await tx.service.findUnique({ where: { id: serviceId } })
      if (!service || service.removed) {
        throw createError(404, 'NOT_FOUND', 'Service not found.')
      }

      if (service.paused) {
        throw createError(400, 'VALIDATION_ERROR', 'This service is currently paused.')
      }

      if (service.providerId === req.user.id) {
        throw createError(400, 'VALIDATION_ERROR', 'You cannot book your own service.')
      }

      // Atomic conditional update prevents race conditions on concurrent requests
      const lockResult = await tx.availabilitySlot.updateMany({
        where: { id: slotId, serviceId, isBooked: false },
        data: { isBooked: true },
      })

      if (lockResult.count === 0) {
        const slot = await tx.availabilitySlot.findUnique({ where: { id: slotId } })
        if (!slot || slot.serviceId !== serviceId) {
          throw createError(404, 'NOT_FOUND', 'Availability slot not found.')
        }
        throw createError(409, 'CONFLICT', 'This time slot has already been booked.')
      }

      const booking = await tx.booking.create({
        data: {
          requesterId: req.user.id,
          serviceId,
          slotId,
          message: message ? message.trim() : null,
          status: 'PENDING',
        },
        include: bookingInclude,
      })

      await tx.service.update({
        where: { id: serviceId },
        data: { bookingCount: { increment: 1 } },
      })

      return booking
    })

    const requesterName = result.requester?.profile?.name || 'A student'
    await notify(
      result.service.providerId,
      'NEW_BOOKING',
      `${requesterName} requested a booking for "${result.service.title}".`,
      '/bookings?tab=received'
    )

    return res.status(201).json({ success: true, data: result })
  } catch (err) {
    return next(err)
  }
}

async function updateBookingStatus(req, res, next) {
  try {
    const { id } = req.params
    const { status } = req.body

    const existing = await prisma.booking.findUnique({
      where: { id },
      include: { service: true, slot: true },
    })

    if (!existing) {
      return next(createError(404, 'NOT_FOUND', 'Booking not found.'))
    }

    const isProvider = existing.service.providerId === req.user.id
    const isRequester = existing.requesterId === req.user.id

    if (status === 'ACCEPTED' || status === 'REJECTED') {
      if (!isProvider) {
        return next(createError(403, 'FORBIDDEN', 'Only the service provider can accept or reject bookings.'))
      }
      if (existing.status !== 'PENDING') {
        return next(createError(400, 'VALIDATION_ERROR', `Cannot ${status.toLowerCase()} a booking that is ${existing.status}.`))
      }
    } else if (status === 'COMPLETED') {
      if (!isProvider) {
        return next(createError(403, 'FORBIDDEN', 'Only the service provider can mark a booking completed.'))
      }
      if (existing.status !== 'ACCEPTED') {
        return next(createError(400, 'VALIDATION_ERROR', 'Only an accepted booking can be marked as completed.'))
      }
    } else if (status === 'CANCELLED') {
      if (!isRequester) {
        return next(createError(403, 'FORBIDDEN', 'Only the requester can cancel this booking.'))
      }
      if (existing.status !== 'PENDING') {
        return next(createError(400, 'VALIDATION_ERROR', 'Only pending bookings can be cancelled.'))
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.update({
        where: { id },
        data: { status },
        include: bookingInclude,
      })

      if (status === 'REJECTED' || status === 'CANCELLED') {
        await tx.availabilitySlot.update({
          where: { id: existing.slotId },
          data: { isBooked: false },
        })
      }

      return booking
    })

    if (status === 'ACCEPTED') {
      await notify(
        existing.requesterId,
        'BOOKING_ACCEPTED',
        `Your booking for "${existing.service.title}" was accepted!`,
        '/bookings?tab=sent'
      )
    } else if (status === 'REJECTED') {
      await notify(
        existing.requesterId,
        'BOOKING_REJECTED',
        `Your booking for "${existing.service.title}" was declined.`,
        '/bookings?tab=sent'
      )
    } else if (status === 'COMPLETED') {
      await notify(
        existing.requesterId,
        'BOOKING_COMPLETED',
        `Your session for "${existing.service.title}" is marked complete. Leave a review!`,
        '/bookings?tab=sent'
      )
    } else if (status === 'CANCELLED') {
      await notify(
        existing.service.providerId,
        'BOOKING_CANCELLED',
        `A booking request for "${existing.service.title}" was cancelled.`,
        '/bookings?tab=received'
      )
    }

    return res.json({ success: true, data: updated })
  } catch (err) {
    return next(err)
  }
}

async function listBookings(req, res, next) {
  try {
    const role = req.query.role === 'received' ? 'received' : 'sent'

    const where =
      role === 'received'
        ? { service: { providerId: req.user.id } }
        : { requesterId: req.user.id }

    const bookings = await prisma.booking.findMany({
      where,
      include: bookingInclude,
      orderBy: { createdAt: 'desc' },
    })

    return res.json({ success: true, data: bookings })
  } catch (err) {
    return next(err)
  }
}

module.exports = { createBooking, updateBookingStatus, listBookings }
