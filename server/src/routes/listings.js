const router = require('express').Router()
const { z } = require('zod')
const {
  listListings,
  getListing,
  createListing,
  updateListing,
  deleteListing,
  incrementInterest,
} = require('../controllers/listingController')
const { verifyToken, optionalAuth } = require('../middleware/auth')
const { validate } = require('../lib/validate')

const imageUrlSchema = z
  .string()
  .trim()
  .refine((val) => /^https?:\/\//i.test(val), 'Image must be a valid URL.')

const createListingSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(120),
  description: z.string().trim().min(10, 'Description must be at least 10 characters.').max(2000),
  price: z.coerce.number().min(0, 'Price cannot be negative.').max(1000000),
  categoryId: z.string().min(1, 'Category is required.'),
  condition: z.enum(['NEW', 'LIKE_NEW', 'GOOD', 'FAIR', 'POOR']).optional(),
  images: z.array(imageUrlSchema).max(4, 'Maximum 4 images allowed.').optional(),
})

const updateListingSchema = createListingSchema.partial().extend({
  status: z.enum(['ACTIVE', 'SOLD', 'PAUSED']).optional(),
})

router.get('/', optionalAuth, listListings)
router.get('/:id', getListing)
router.post('/', verifyToken, validate(createListingSchema), createListing)
router.put('/:id', verifyToken, validate(updateListingSchema), updateListing)
router.delete('/:id', verifyToken, deleteListing)
router.post('/:id/interest', verifyToken, incrementInterest)

module.exports = router
