const prisma = require('../lib/prisma')

async function getDiscover(req, res, next) {
  try {
    const listingInclude = {
      category: true,
      images: { orderBy: { order: 'asc' }, take: 1 },
      seller: {
        select: {
          id: true,
          profile: { select: { name: true, avatarUrl: true, averageRating: true } },
        },
      },
    }

    const serviceInclude = {
      category: true,
      provider: {
        select: {
          id: true,
          profile: {
            select: { name: true, avatarUrl: true, averageRating: true, ratingCount: true },
          },
        },
      },
      _count: { select: { availabilitySlots: { where: { isBooked: false } } } },
    }

    const [trendingListings, suggestedServices, newestListings, newestServices] =
      await Promise.all([
        prisma.listing.findMany({
          where: { status: 'ACTIVE' },
          include: listingInclude,
          orderBy: [{ interestCount: 'desc' }, { createdAt: 'desc' }],
          take: 8,
        }),
        prisma.service.findMany({
          where: { removed: false, paused: false },
          include: serviceInclude,
          orderBy: [{ bookingCount: 'desc' }, { createdAt: 'desc' }],
          take: 8,
        }),
        prisma.listing.findMany({
          where: { status: 'ACTIVE' },
          include: listingInclude,
          orderBy: { createdAt: 'desc' },
          take: 8,
        }),
        prisma.service.findMany({
          where: { removed: false, paused: false },
          include: serviceInclude,
          orderBy: { createdAt: 'desc' },
          take: 8,
        }),
      ])

    return res.json({
      success: true,
      data: {
        trendingListings,
        suggestedServices,
        newestListings,
        newestServices,
      },
    })
  } catch (err) {
    return next(err)
  }
}

module.exports = { getDiscover }
