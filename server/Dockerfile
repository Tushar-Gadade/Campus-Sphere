# ── Stage 1: Dependencies ─────────────────────────────────────────────────
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
# Install production deps only (prisma generate needs devDeps, so include all)
RUN npm ci
COPY prisma ./prisma
RUN npx prisma generate

# ── Stage 2: Runtime ──────────────────────────────────────────────────────
FROM node:20-alpine AS runner
WORKDIR /app

# Run as non-root for security
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/prisma ./prisma
COPY src ./src
COPY package.json ./

# Transfer ownership
RUN chown -R appuser:appgroup /app
USER appuser

EXPOSE 3001

# Run migrations then start the server
CMD ["sh", "-c", "npx prisma migrate deploy && node src/index.js"]
