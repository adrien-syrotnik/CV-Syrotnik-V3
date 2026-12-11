# syntax=docker/dockerfile:1
### Stage 1: build the static site ###
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Public-content guard (em dash only here: the forbidden-name list stays outside the repo),
# type check, build.
RUN npm run build

### Stage 2: static server, non-root, port 8080 ###
FROM nginxinc/nginx-unprivileged:alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY docker/redirects.conf /etc/nginx/snippets/redirects.conf
COPY docker/game-headers.conf /etc/nginx/snippets/game-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget -qO /dev/null http://127.0.0.1:8080/healthz || exit 1
