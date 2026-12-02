const prisma = require('../lib/prisma')
const { createError } = require('../middleware/errorHandler')
const { notify } = require('../lib/notify')

async function createReview(req, res, next) {
  try {
    const { bookingId, stars, comment } = req.body

    const result = await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { service: true, review: true },
      })

      if (!booking) {
        throw createError(404, 'NOT_FOUND', 'Booking not found.')
      }

      if (booking.requesterId !== req.user.id) {
        throw createError(403, 'FORBIDDEN', 'Only the booking requester can leave a review.')
      }

      if (booking.status !== 'COMPLETED') {
        throw createError(400, 'VALIDATION_ERROR', 'Reviews can only be posted for completed bookings.')
      }

      if (booking.review) {
        throw createError(409, 'CONFLICT', 'A review has already been submitted for this booking.')
      }

      const providerId = booking.service.providerId

      const review = await tx.review.create({
        data: {
          bookingId,
          reviewerId: req.user.id,
          providerId,
          stars: Number(stars),
          comment: comment ? comment.trim() : null,
        },
        include: {
          reviewer: {
            select: {
              id: true,
              profile: { select: { name: true, avatarUrl: true } },
            },
          },
          booking: {
            select: {
              id: true,
              service: { select: { id: true, title: true } },
            },
          },
        },
      })

      const aggregate = await tx.review.aggregate({
        where: { providerId },
        _avg: { stars: true },
        _count: { id: true },
      })

      const avg = aggregate._avg.stars ? Number(aggregate._avg.stars.toFixed(2)) : 0
      const count = aggregate._count.id || 0

      await tx.profile.update({
        where: { userId: providerId },
        data: { averageRating: avg, ratingCount: count },
      })

      return { review, providerId, serviceTitle: booking.service.title }
    })

    await notify(
      result.providerId,
      'NEW_REVIEW',
      `You received a ${result.review.stars}-star review for "${result.serviceTitle}".`,
      `/profile/${result.providerId}`
    )

    return res.status(201).json({ success: true, data: result.review })
  } catch (err) {
    return next(err)
  }
}

async function getReviewsForUser(req, res, next) {
  try {
    const { userId } = req.params

    const reviews = await prisma.review.findMany({
      where: { providerId: userId },
      include: {
        reviewer: {
          select: {
            id: true,
            profile: { select: { name: true, avatarUrl: true, department: true } },
          },
        },
        booking: {
          select: {
            id: true,
            service: { select: { id: true, title: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return res.json({ success: true, data: reviews })
  } catch (err) {
    return next(err)
  }
}

module.exports = { createReview, getReviewsForUser }
