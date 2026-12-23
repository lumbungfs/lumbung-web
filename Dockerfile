FROM --platform=$BUILDPLATFORM oven/bun:1.3.5-alpine AS bun

FROM --platform=$BUILDPLATFORM node:24-alpine AS build
# Bun only installs. Without Node in the image it would also run Vite, and it crashes there at times.
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
WORKDIR /src
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build

FROM nginxinc/nginx-unprivileged:alpine
LABEL org.opencontainers.image.source=https://github.com/lumbungfs/lumbung-web
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/build /usr/share/nginx/html
