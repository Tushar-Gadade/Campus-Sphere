const router = require('express').Router()
const { z } = require('zod')
const {
  listServices,
  getService,
  createService,
  updateService,
  deleteService,
} = require('../controllers/serviceController')
const { verifyToken, optionalAuth } = require('../middleware/auth')
const { validate } = require('../lib/validate')

const slotSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}/, 'Date must be YYYY-MM-DD.'),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Start time must be HH:MM.'),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, 'End time must be HH:MM.'),
})

const createServiceSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(120),
  description: z.string().trim().min(10, 'Description must be at least 10 characters.').max(2000),
  categoryId: z.string().min(1, 'Category is required.'),
  isFree: z.boolean().optional(),
  price: z.coerce.number().min(0, 'Price cannot be negative.').max(1000000).optional(),
  availabilitySlots: z.array(slotSchema).min(1, 'Add at least one availability slot.').max(30),
})

const updateServiceSchema = z.object({
  title: z.string().trim().min(3).max(120).optional(),
  description: z.string().trim().min(10).max(2000).optional(),
  categoryId: z.string().min(1).optional(),
  isFree: z.boolean().optional(),
  price: z.coerce.number().min(0).max(1000000).optional(),
  paused: z.boolean().optional(),
  availabilitySlots: z.array(slotSchema).max(30).optional(),
})

router.get('/', optionalAuth, listServices)
router.get('/:id', optionalAuth, getService)
router.post('/', verifyToken, validate(createServiceSchema), createService)
router.put('/:id', verifyToken, validate(updateServiceSchema), updateService)
router.delete('/:id', verifyToken, deleteService)

module.exports = router
