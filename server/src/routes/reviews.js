const router = require('express').Router()
const { z } = require('zod')
const { createReview, getReviewsForUser } = require('../controllers/reviewController')
const { verifyToken } = require('../middleware/auth')
const { validate } = require('../lib/validate')

const createReviewSchema = z.object({
  bookingId: z.string().min(1, 'bookingId is required.'),
  stars: z.coerce.number().int().min(1, 'Minimum rating is 1 star.').max(5, 'Maximum rating is 5 stars.'),
  comment: z.string().trim().max(1000).optional(),
})

router.post('/', verifyToken, validate(createReviewSchema), createReview)
router.get('/:userId', getReviewsForUser)

module.exports = router
