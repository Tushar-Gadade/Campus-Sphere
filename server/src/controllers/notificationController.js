const prisma = require('../lib/prisma')
const { createError } = require('../middleware/errorHandler')

async function listNotifications(req, res, next) {
  try {
    const [items, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.notification.count({
        where: { userId: req.user.id, read: false },
      }),
    ])

    return res.json({
      success: true,
      data: { items, unreadCount },
    })
  } catch (err) {
    return next(err)
  }
}

async function markAsRead(req, res, next) {
  try {
    const existing = await prisma.notification.findUnique({ where: { id: req.params.id } })
    if (!existing) {
      return next(createError(404, 'NOT_FOUND', 'Notification not found.'))
    }
    if (existing.userId !== req.user.id) {
      return next(createError(403, 'FORBIDDEN', 'Cannot update another user notification.'))
    }

    const updated = await prisma.notification.update({
      where: { id: existing.id },
      data: { read: true },
    })

    return res.json({ success: true, data: updated })
  } catch (err) {
    return next(err)
  }
}

async function markAllRead(req, res, next) {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user.id, read: false },
      data: { read: true },
    })
    return res.json({ success: true, data: { updated: true } })
  } catch (err) {
    return next(err)
  }
}

module.exports = { listNotifications, markAsRead, markAllRead }
