const prisma = require('./prisma')

/**
 * Create an in-app notification for a user.
 * Silently logs on error so notification delivery never breaks primary business flows.
 */
async function notify(userId, type, text, link = null) {
  try {
    if (!userId || !type || !text) return null
    return await prisma.notification.create({
      data: {
        userId,
        type,
        text,
        link,
      },
    })
  } catch (err) {
    console.error('[notify] Failed to create notification:', err.message)
    return null
  }
}

module.exports = { notify }
