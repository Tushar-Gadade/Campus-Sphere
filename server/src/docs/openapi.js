const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'CampusSphere API',
    version: '1.0.0',
    description:
      'REST API for CampusSphere — campus peer marketplace, services booking, real-time chat, reviews, and moderation.',
  },
  servers: [{ url: '/', description: 'Current server' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  paths: {
    '/health': {
      get: {
        summary: 'Health check',
        tags: ['System'],
        responses: { 200: { description: 'Server is healthy' } },
      },
    },
    '/api/auth/register': {
      post: {
        summary: 'Register a new student account',
        tags: ['Auth'],
        responses: { 201: { description: 'Registered with JWT' }, 409: { description: 'Email exists' } },
      },
    },
    '/api/auth/login': {
      post: {
        summary: 'Log in and receive JWT',
        tags: ['Auth'],
        responses: { 200: { description: 'Authenticated' }, 401: { description: 'Invalid credentials' } },
      },
    },
    '/api/auth/me': {
      get: {
        summary: 'Get authenticated user profile',
        tags: ['Auth'],
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Current user' }, 401: { description: 'Unauthorized' } },
      },
    },
    '/api/users/{id}': {
      get: {
        summary: 'Get public user profile and stats',
        tags: ['Users'],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'User profile' }, 404: { description: 'Not found' } },
      },
      put: {
        summary: 'Update own profile',
        tags: ['Users'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Updated profile' }, 403: { description: 'Forbidden' } },
      },
    },
    '/api/categories': {
      get: {
        summary: 'List all categories',
        tags: ['Categories'],
        responses: { 200: { description: 'Array of categories' } },
      },
    },
    '/api/discover': {
      get: {
        summary: 'Trending & newest listings and services',
        tags: ['Discover'],
        responses: { 200: { description: 'Discover sections payload' } },
      },
    },
    '/api/upload/sign': {
      post: {
        summary: 'Generate Cloudinary upload signature',
        tags: ['Upload'],
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Signature + timestamp' } },
      },
    },
    '/api/listings': {
      get: {
        summary: 'List/filter marketplace listings',
        tags: ['Listings'],
        responses: { 200: { description: 'Paginated listings' } },
      },
      post: {
        summary: 'Create a marketplace listing',
        tags: ['Listings'],
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Created listing' } },
      },
    },
    '/api/listings/{id}': {
      get: {
        summary: 'Get listing detail',
        tags: ['Listings'],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Listing detail' } },
      },
      put: {
        summary: 'Update own listing',
        tags: ['Listings'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Updated listing' } },
      },
      delete: {
        summary: 'Delete own listing',
        tags: ['Listings'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Deleted listing' } },
      },
    },
    '/api/services': {
      get: {
        summary: 'List/filter campus services',
        tags: ['Services'],
        responses: { 200: { description: 'Paginated services' } },
      },
      post: {
        summary: 'Create a service with availability slots',
        tags: ['Services'],
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Created service' } },
      },
    },
    '/api/services/{id}': {
      get: {
        summary: 'Get service detail and available slots',
        tags: ['Services'],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Service detail' } },
      },
      put: {
        summary: 'Update own service',
        tags: ['Services'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Updated service' } },
      },
      delete: {
        summary: 'Delete/remove own service',
        tags: ['Services'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Removed service' } },
      },
    },
    '/api/bookings': {
      get: {
        summary: 'List sent or received bookings',
        tags: ['Bookings'],
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Bookings array' } },
      },
      post: {
        summary: 'Book a service slot (atomic transaction)',
        tags: ['Bookings'],
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Created booking' }, 409: { description: 'Slot taken' } },
      },
    },
    '/api/bookings/{id}/status': {
      patch: {
        summary: 'Accept, reject, complete, or cancel a booking',
        tags: ['Bookings'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Updated booking' } },
      },
    },
    '/api/chats': {
      get: {
        summary: 'List user chat conversations',
        tags: ['Chat'],
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Chats list' } },
      },
      post: {
        summary: 'Find or create a 1:1 chat',
        tags: ['Chat'],
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Existing or new chat' } },
      },
    },
    '/api/chats/{id}/messages': {
      get: {
        summary: 'Get paginated messages for a chat',
        tags: ['Chat'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Message history' } },
      },
    },
    '/api/notifications': {
      get: {
        summary: 'Get user notifications and unread count',
        tags: ['Notifications'],
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Notifications list' } },
      },
    },
    '/api/notifications/{id}/read': {
      patch: {
        summary: 'Mark notification as read',
        tags: ['Notifications'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Updated notification' } },
      },
    },
    '/api/reviews': {
      post: {
        summary: 'Submit review for a completed booking',
        tags: ['Reviews'],
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Created review' } },
      },
    },
    '/api/reviews/{userId}': {
      get: {
        summary: 'List reviews received by a user',
        tags: ['Reviews'],
        parameters: [{ name: 'userId', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Reviews list' } },
      },
    },
    '/api/admin/stats': {
      get: {
        summary: 'Admin platform counts',
        tags: ['Admin'],
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Stats' }, 403: { description: 'Admin only' } },
      },
    },
  },
}

module.exports = { openApiSpec }
