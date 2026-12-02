// Health check route
const router = require('express').Router()

// GET /health
router.get('/', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

module.exports = router
