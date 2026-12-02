const router = require('express').Router()
const {
  listNotifications,
  markAsRead,
  markAllRead,
} = require('../controllers/notificationController')
const { verifyToken } = require('../middleware/auth')

router.get('/', verifyToken, listNotifications)
router.patch('/read-all', verifyToken, markAllRead)
router.patch('/:id/read', verifyToken, markAsRead)

module.exports = router
