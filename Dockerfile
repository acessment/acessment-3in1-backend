# ---- Builder stage ----
FROM node:20-alpine AS builder

WORKDIR /app

# Install dependencies
COPY package.json package-lock.json ./
RUN npm ci

# Copy source and build
COPY . .
ENV NODE_OPTIONS="--experimental-vm-modules"
RUN npm run build

# ---- Runtime stage (no secrets baked) ----
FROM node:20-alpine AS runtime

WORKDIR /app
ENV NODE_ENV=production

# Create non-root user
RUN addgroup -g 1001 -S nodejs \
    && adduser -S express -u 1001

# Install production dependencies only
COPY --chown=express:nodejs package*.json ./
RUN npm ci --omit=dev

# Copy built artifacts
COPY --from=builder --chown=express:nodejs /app/dist ./dist
# Copy any required runtime assets here (e.g., public/, views/) if applicable
# COPY --chown=express:nodejs public ./public

USER express

EXPOSE 8080

# Provide secrets (e.g., MONGODB_URI, AWS keys, FIREBASE_PRIVATE_KEY, CLIENT_DOMAIN, PORT) at runtime via environment
CMD ["node", "dist/index.js"]