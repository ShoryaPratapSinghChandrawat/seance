# syntax=docker/dockerfile:1
# SÉANCE — single Node host: serves the built frontend (dist/) and /api together.
# Works on Railway, Render, Fly.io, or any container host. `npm start` is the CMD.

# ---- Build stage: install everything, type-check, build the frontend ----
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
# The postinstall hook runs scripts/sync-ruffle.mjs during npm ci, so scripts/
# must be present before the install (fixes Railway MODULE_NOT_FOUND build error).
COPY scripts ./scripts
# postinstall self-hosts Ruffle from the locked dependency (no network/CDN).
RUN npm ci
COPY . .
RUN npm run build

# ---- Run stage: production deps only + the built artifacts ----
FROM node:22-slim AS run
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
# tsx is a runtime dependency; skip postinstall (dist/ already contains Ruffle).
RUN npm ci --omit=dev --ignore-scripts
COPY --from=build /app/dist ./dist
COPY --from=build /app/server ./server
COPY --from=build /app/src ./src
COPY --from=build /app/tsconfig.json ./tsconfig.json

# The server reads PORT and HOST from the environment (Railway/Render set PORT).
ENV HOST=0.0.0.0
ENV PORT=8787
EXPOSE 8787

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8787)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["npm", "start"]
