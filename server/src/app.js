const cors = require('cors')
const express = require('express')
const helmet = require('helmet')
const compression = require('compression')
const swaggerUi = require('swagger-ui-express')
const { errorHandler } = require('./middleware/errorHandler')
const { openApiSpec } = require('./docs/openapi')
const healthRouter = require('./routes/health')

const app = express()

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean)

// ── Security & performance middleware ────────────────────────────────
app.use(helmet())
app.use(compression())
app.use(
  cors({
    origin(origin, callback) {
      // Allow server-to-server / curl (no Origin header) or configured client origins
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true)
      }
      return callback(new Error('CORS origin not allowed'))
    },
    credentials: true,
  })
)
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true }))

// ── Routes ───────────────────────────────────────────────────────────
app.use('/health', healthRouter)
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec))

app.use('/api/auth', require('./routes/auth'))
app.use('/api/users', require('./routes/users'))
app.use('/api/categories', require('./routes/categories'))
app.use('/api/upload', require('./routes/upload'))
app.use('/api/listings', require('./routes/listings'))
app.use('/api/services', require('./routes/services'))
app.use('/api/bookings', require('./routes/bookings'))
app.use('/api/chats', require('./routes/chats'))
app.use('/api/notifications', require('./routes/notifications'))
app.use('/api/reviews', require('./routes/reviews'))
app.use('/api/discover', require('./routes/discover'))
app.use('/api/admin', require('./routes/admin'))

// ── 404 handler ──────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    status: 404,
    message: `Route ${req.method} ${req.path} not found.`,
    error: { code: 'NOT_FOUND', message: `Route ${req.method} ${req.path} not found.` },
  })
})

// ── Central error handler (must be last) ────────────────────────────
app.use(errorHandler)

module.exports = app
