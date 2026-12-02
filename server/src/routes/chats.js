const router = require('express').Router()
const { z } = require('zod')
const { findOrCreateChat, listMyChats, getChatMessages } = require('../controllers/chatController')
const { verifyToken } = require('../middleware/auth')
const { validate } = require('../lib/validate')

const createChatSchema = z.object({
  recipientId: z.string().min(1, 'recipientId is required.'),
  listingId: z.string().optional(),
  serviceId: z.string().optional(),
})

router.post('/', verifyToken, validate(createChatSchema), findOrCreateChat)
router.get('/', verifyToken, listMyChats)
router.get('/:id/messages', verifyToken, getChatMessages)

module.exports = router
