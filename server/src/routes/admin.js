const router = require('express').Router()
const { z } = require('zod')
const {
  getStats,
  listUsers,
  listAdminListings,
  listAdminServices,
  toggleSuspendUser,
  removeListing,
  removeService,
} = require('../controllers/adminController')
const { verifyToken, requireRole } = require('../middleware/auth')
const { validate } = require('../lib/validate')

const suspendSchema = z.object({
  suspended: z.boolean(),
  note: z.string().trim().max(300).optional(),
})

router.use(verifyToken, requireRole('ADMIN'))

router.get('/stats', getStats)
router.get('/users', listUsers)
router.get('/listings', listAdminListings)
router.get('/services', listAdminServices)
router.patch('/users/:id', validate(suspendSchema), toggleSuspendUser)
router.patch('/listings/:id', removeListing)
router.patch('/services/:id', removeService)

module.exports = router
