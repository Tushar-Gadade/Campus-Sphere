const { Server } = require('socket.io')
const jwt = require('jsonwebtoken')
const prisma = require('../lib/prisma')
const { getJwtSecret } = require('../middleware/auth')
const { notify } = require('../lib/notify')

function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true,
    },
  })

  // Authenticate every socket connection via JWT in handshake
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '')

      if (!token) {
        return next(new Error('UNAUTHORIZED: Token missing'))
      }

      const decoded = jwt.verify(token, getJwtSecret())
      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        select: {
          id: true,
          role: true,
          suspended: true,
          profile: { select: { name: true, avatarUrl: true } },
        },
      })

      if (!user || user.suspended) {
        return next(new Error('UNAUTHORIZED: Invalid or suspended account'))
      }

      socket.user = {
        id: user.id,
        role: user.role,
        name: user.profile?.name || 'Student',
        avatarUrl: user.profile?.avatarUrl || null,
      }
      return next()
    } catch {
      return next(new Error('UNAUTHORIZED: Invalid token'))
    }
  })

  io.on('connection', (socket) => {
    socket.join(`user:${socket.user.id}`)

    socket.on('join_room', async (chatId, ack) => {
      try {
        if (!chatId) return
        const participant = await prisma.chatParticipant.findUnique({
          where: { chatId_userId: { chatId, userId: socket.user.id } },
        })
        if (!participant) {
          if (typeof ack === 'function') ack({ ok: false, error: 'Forbidden' })
          return
        }
        await socket.join(chatId)
        if (typeof ack === 'function') ack({ ok: true })
      } catch (err) {
        if (typeof ack === 'function') ack({ ok: false, error: err.message })
      }
    })

    socket.on('send_message', async ({ chatId, content, type = 'TEXT' }, ack) => {
      try {
        if (!chatId || !content || !content.trim()) return

        const participant = await prisma.chatParticipant.findUnique({
          where: { chatId_userId: { chatId, userId: socket.user.id } },
        })
        if (!participant) {
          if (typeof ack === 'function') ack({ ok: false, error: 'Forbidden' })
          return
        }

        const [message] = await prisma.$transaction([
          prisma.message.create({
            data: {
              chatId,
              senderId: socket.user.id,
              content: content.trim(),
              type: type === 'IMAGE' ? 'IMAGE' : 'TEXT',
            },
            include: {
              sender: {
                select: {
                  id: true,
                  profile: { select: { name: true, avatarUrl: true } },
                },
              },
            },
          }),
          prisma.chat.update({
            where: { id: chatId },
            data: { updatedAt: new Date() },
          }),
        ])

        io.to(chatId).emit('receive_message', message)

        // Notify other participants
        const others = await prisma.chatParticipant.findMany({
          where: { chatId, userId: { not: socket.user.id } },
          select: { userId: true },
        })

        for (const other of others) {
          io.to(`user:${other.userId}`).emit('chat_updated', { chatId, message })
          await notify(
            other.userId,
            'NEW_MESSAGE',
            `New message from ${socket.user.name}`,
            `/chat?chatId=${chatId}`
          )
        }

        if (typeof ack === 'function') ack({ ok: true, data: message })
      } catch (err) {
        if (typeof ack === 'function') ack({ ok: false, error: err.message })
      }
    })

    socket.on('typing_start', ({ chatId }) => {
      if (!chatId) return
      socket.to(chatId).emit('typing_start', {
        chatId,
        userId: socket.user.id,
        name: socket.user.name,
      })
    })

    socket.on('typing_stop', ({ chatId }) => {
      if (!chatId) return
      socket.to(chatId).emit('typing_stop', {
        chatId,
        userId: socket.user.id,
      })
    })
  })

  return io
}

module.exports = { initSocket }
