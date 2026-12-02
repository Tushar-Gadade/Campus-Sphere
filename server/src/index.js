require('dotenv').config()
const http = require('http')
const app = require('./app')
const { initSocket } = require('./socket')

const PORT = process.env.PORT || 3001

const server = http.createServer(app)
const io = initSocket(server)

app.set('io', io)

server.listen(PORT, () => {
  console.log(`[server] Running on http://localhost:${PORT}`)
  console.log(`[server] Health: http://localhost:${PORT}/health`)
  console.log(`[server] API Docs: http://localhost:${PORT}/api-docs`)
  console.log(`[server] NODE_ENV: ${process.env.NODE_ENV || 'development'}`)
})

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('[server] SIGTERM received, shutting down gracefully...')
  server.close(() => process.exit(0))
})
