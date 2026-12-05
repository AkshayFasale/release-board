# ---------- Release Board container image ----------
# Small official Node image (Alpine Linux).
FROM node:22-alpine

# Build info passed in by Jenkins with --build-arg, baked into the image.
ARG BUILD_NUMBER=dev
ARG GIT_COMMIT=unknown
ARG BUILD_TIME="not set"

ENV NODE_ENV=production \
    PORT=3000 \
    BUILD_NUMBER=${BUILD_NUMBER} \
    GIT_COMMIT=${GIT_COMMIT} \
    BUILD_TIME=${BUILD_TIME}

WORKDIR /app

# Copy package files first so Docker can cache the install layer.
COPY package*.json ./
RUN npm ci --omit=dev

# Then copy the application code.
COPY src ./src
COPY public ./public

# Don't run as root inside the container.
USER node

EXPOSE 3000

# Docker marks the container "unhealthy" if /health stops answering.
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:3000/health || exit 1

CMD ["node", "src/server.js"]
