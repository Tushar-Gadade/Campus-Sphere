const router = require('express').Router()
const { z } = require('zod')
const {
  createBooking,
  updateBookingStatus,
  listBookings,
} = require('../controllers/bookingController')
const { verifyToken } = require('../middleware/auth')
const { validate } = require('../lib/validate')

const createBookingSchema = z.object({
  serviceId: z.string().min(1, 'serviceId is required.'),
  slotId: z.string().min(1, 'slotId is required.'),
  message: z.string().trim().max(500).optional(),
})

const updateStatusSchema = z.object({
  status: z.enum(['ACCEPTED', 'REJECTED', 'COMPLETED', 'CANCELLED']),
})

router.get('/', verifyToken, listBookings)
router.post('/', verifyToken, validate(createBookingSchema), createBooking)
router.patch('/:id/status', verifyToken, validate(updateStatusSchema), updateBookingStatus)

module.exports = router
