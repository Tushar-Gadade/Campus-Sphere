const prisma = require('../lib/prisma')
const { createError } = require('../middleware/errorHandler')

const chatInclude = {
  participants: {
    include: {
      user: {
        select: {
          id: true,
          email: true,
          profile: { select: { name: true, avatarUrl: true, department: true } },
        },
      },
    },
  },
  messages: {
    orderBy: { createdAt: 'desc' },
    take: 1,
    include: {
      sender: {
        select: {
          id: true,
          profile: { select: { name: true, avatarUrl: true } },
        },
      },
    },
  },
}

async function findOrCreateChat(req, res, next) {
  try {
    const { recipientId, listingId, serviceId } = req.body

    if (recipientId === req.user.id) {
      return next(createError(400, 'VALIDATION_ERROR', 'You cannot start a chat with yourself.'))
    }

    const recipient = await prisma.user.findUnique({ where: { id: recipientId } })
    if (!recipient) {
      return next(createError(404, 'NOT_FOUND', 'Recipient user not found.'))
    }

    if (listingId) {
      const listing = await prisma.listing.findUnique({ where: { id: listingId } })
      if (listing && listing.sellerId !== req.user.id) {
        await prisma.listing.update({
          where: { id: listingId },
          data: { interestCount: { increment: 1 } },
        })
      }
    }

    const existing = await prisma.chat.findFirst({
      where: {
        AND: [
          { participants: { some: { userId: req.user.id } } },
          { participants: { some: { userId: recipientId } } },
        ],
      },
      include: chatInclude,
    })

    if (existing) {
      return res.json({ success: true, data: existing })
    }

    const chat = await prisma.chat.create({
      data: {
        listingId: listingId || null,
        serviceId: serviceId || null,
        participants: {
          create: [{ userId: req.user.id }, { userId: recipientId }],
        },
      },
      include: chatInclude,
    })

    return res.status(201).json({ success: true, data: chat })
  } catch (err) {
    return next(err)
  }
}

async function listMyChats(req, res, next) {
  try {
    const chats = await prisma.chat.findMany({
      where: {
        participants: { some: { userId: req.user.id } },
      },
      include: chatInclude,
      orderBy: { updatedAt: 'desc' },
    })

    return res.json({ success: true, data: chats })
  } catch (err) {
    return next(err)
  }
}

async function getChatMessages(req, res, next) {
  try {
    const { id } = req.params
    const page = Math.max(1, parseInt(req.query.page, 10) || 1)
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50))
    const skip = (page - 1) * limit

    const participant = await prisma.chatParticipant.findUnique({
      where: { chatId_userId: { chatId: id, userId: req.user.id } },
    })

    if (!participant) {
      return next(createError(403, 'FORBIDDEN', 'You are not a participant in this chat.'))
    }

    const [messagesDesc, total] = await Promise.all([
      prisma.message.findMany({
        where: { chatId: id },
        include: {
          sender: {
            select: {
              id: true,
              profile: { select: { name: true, avatarUrl: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.message.count({ where: { chatId: id } }),
    ])

    return res.json({
      success: true,
      data: {
        items: messagesDesc.reverse(),
        total,
        page,
        limit,
        hasMore: skip + messagesDesc.length < total,
      },
    })
  } catch (err) {
    return next(err)
  }
}

module.exports = { findOrCreateChat, listMyChats, getChatMessages }
