# ---- build SPA ----
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .

# VITE_* вшиваются в бандл на этапе сборки, поэтому они — build args
ARG VITE_API_BASE_URL
ARG VITE_TELEGRAM_APP_LINK
ARG VITE_DEMO_MODE=false
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_TELEGRAM_APP_LINK=$VITE_TELEGRAM_APP_LINK \
    VITE_DEMO_MODE=$VITE_DEMO_MODE
RUN npm run build

# ---- Caddy: раздаёт статику, проксирует /api на бэкенд, сам получает HTTPS ----
FROM caddy:2-alpine
COPY --from=build /app/dist /srv
COPY Caddyfile /etc/caddy/Caddyfile
