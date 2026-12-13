# ---------- Release Board container image (multi-stage) ----------

# Stage 1: build. Has npm, installs dependencies.
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev


# Stage 2: runtime. Only what is needed to RUN the app.
FROM node:22-alpine

# Remove package managers. The app never runs npm, npx, yarn or corepack in
# production, and they bring their own vulnerable dependencies
# (e.g. CVE-2026-137199 in cross-spawn, bundled inside npm).
# Less software in the image = smaller attack surface.
RUN rm -rf /usr/local/lib/node_modules/npm \
           /usr/local/lib/node_modules/corepack \
           /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
           /opt/yarn-* /usr/local/bin/yarn /usr/local/bin/yarnpkg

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

# Take the installed app files from the build stage (package files + node_modules if any).
COPY --from=build /app ./
COPY src ./src
COPY public ./public

# Don't run as root inside the container.
USER node

EXPOSE 3000

# Docker marks the container "unhealthy" if /health stops answering (busybox wget, no npm needed).
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:3000/health || exit 1

CMD ["node", "src/server.js"]
