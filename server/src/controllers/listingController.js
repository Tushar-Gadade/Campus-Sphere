const prisma = require('../lib/prisma')
const { createError } = require('../middleware/errorHandler')

const listingInclude = {
  category: true,
  images: { orderBy: { order: 'asc' } },
  seller: {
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

async function listListings(req, res, next) {
  try {
    const {
      q,
      category,
      price_min: priceMin,
      price_max: priceMax,
      sort = 'newest',
      page = 1,
      limit = 12,
      sellerId,
    } = req.query

    const pageNum = Math.max(1, parseInt(page, 10) || 1)
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12))
    const skip = (pageNum - 1) * limitNum

    const where = {
      status: sellerId && req.user?.id === sellerId ? { not: 'REMOVED' } : 'ACTIVE',
    }

    if (sellerId) {
      where.sellerId = sellerId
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

    if (priceMin !== undefined && priceMin !== '' || priceMax !== undefined && priceMax !== '') {
      where.price = {}
      if (priceMin !== undefined && priceMin !== '' && !Number.isNaN(Number(priceMin))) {
        where.price.gte = Number(priceMin)
      }
      if (priceMax !== undefined && priceMax !== '' && !Number.isNaN(Number(priceMax))) {
        where.price.lte = Number(priceMax)
      }
    }

    let orderBy = { createdAt: 'desc' }
    if (sort === 'price_asc') orderBy = { price: 'asc' }
    else if (sort === 'price_desc') orderBy = { price: 'desc' }
    else if (sort === 'popular') orderBy = { interestCount: 'desc' }

    const [items, total] = await Promise.all([
      prisma.listing.findMany({
        where,
        include: listingInclude,
        orderBy,
        skip,
        take: limitNum,
      }),
      prisma.listing.count({ where }),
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

async function getListing(req, res, next) {
  try {
    const listing = await prisma.listing.findUnique({
      where: { id: req.params.id },
      include: listingInclude,
    })

    if (!listing || listing.status === 'REMOVED') {
      return next(createError(404, 'NOT_FOUND', 'Listing not found.'))
    }

    return res.json({ success: true, data: listing })
  } catch (err) {
    return next(err)
  }
}

async function createListing(req, res, next) {
  try {
    const { title, description, price, categoryId, condition, images = [] } = req.body

    const category = await prisma.category.findUnique({ where: { id: categoryId } })
    if (!category) {
      return next(createError(400, 'VALIDATION_ERROR', 'Selected category does not exist.'))
    }

    const listing = await prisma.listing.create({
      data: {
        sellerId: req.user.id,
        categoryId,
        title: title.trim(),
        description: description.trim(),
        price: Number(price),
        condition: condition || 'GOOD',
        images: {
          create: images.slice(0, 4).map((url, idx) => ({ url, order: idx })),
        },
      },
      include: listingInclude,
    })

    return res.status(201).json({ success: true, data: listing })
  } catch (err) {
    return next(err)
  }
}

async function updateListing(req, res, next) {
  try {
    const existing = await prisma.listing.findUnique({ where: { id: req.params.id } })
    if (!existing || existing.status === 'REMOVED') {
      return next(createError(404, 'NOT_FOUND', 'Listing not found.'))
    }

    if (existing.sellerId !== req.user.id) {
      return next(createError(403, 'FORBIDDEN', 'Only the seller can update this listing.'))
    }

    const { title, description, price, categoryId, condition, status, images } = req.body

    if (categoryId) {
      const category = await prisma.category.findUnique({ where: { id: categoryId } })
      if (!category) {
        return next(createError(400, 'VALIDATION_ERROR', 'Selected category does not exist.'))
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (images !== undefined) {
        await tx.listingImage.deleteMany({ where: { listingId: existing.id } })
      }

      return tx.listing.update({
        where: { id: existing.id },
        data: {
          ...(title !== undefined && { title: title.trim() }),
          ...(description !== undefined && { description: description.trim() }),
          ...(price !== undefined && { price: Number(price) }),
          ...(categoryId !== undefined && { categoryId }),
          ...(condition !== undefined && { condition }),
          ...(status !== undefined && { status }),
          ...(images !== undefined && {
            images: {
              create: images.slice(0, 4).map((url, idx) => ({ url, order: idx })),
            },
          }),
        },
        include: listingInclude,
      })
    })

    return res.json({ success: true, data: updated })
  } catch (err) {
    return next(err)
  }
}

async function deleteListing(req, res, next) {
  try {
    const existing = await prisma.listing.findUnique({ where: { id: req.params.id } })
    if (!existing || existing.status === 'REMOVED') {
      return next(createError(404, 'NOT_FOUND', 'Listing not found.'))
    }

    if (existing.sellerId !== req.user.id && req.user.role !== 'ADMIN') {
      return next(createError(403, 'FORBIDDEN', 'Only the seller can delete this listing.'))
    }

    await prisma.listing.delete({ where: { id: existing.id } })
    return res.json({ success: true, data: { id: existing.id } })
  } catch (err) {
    return next(err)
  }
}

async function incrementInterest(req, res, next) {
  try {
    const existing = await prisma.listing.findUnique({ where: { id: req.params.id } })
    if (!existing || existing.status === 'REMOVED') {
      return next(createError(404, 'NOT_FOUND', 'Listing not found.'))
    }

    const updated = await prisma.listing.update({
      where: { id: existing.id },
      data: { interestCount: { increment: 1 } },
      select: { id: true, interestCount: true },
    })

    return res.json({ success: true, data: updated })
  } catch (err) {
    return next(err)
  }
}

module.exports = {
  listListings,
  getListing,
  createListing,
  updateListing,
  deleteListing,
  incrementInterest,
}
