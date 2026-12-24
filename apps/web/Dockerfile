# syntax=docker/dockerfile:1.7

FROM node:22-bookworm-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json

RUN npm ci

COPY tsconfig.json ./
COPY packages/shared packages/shared
COPY apps/web apps/web

ARG VITE_API_BASE_URL=
ARG VITE_WEB_URL=
ARG VITE_CONTACT_EMAIL=
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL} \
    VITE_WEB_URL=${VITE_WEB_URL} \
    VITE_CONTACT_EMAIL=${VITE_CONTACT_EMAIL}

RUN npm run build -w @agency/web

FROM nginx:1.27-alpine AS runtime

RUN rm /etc/nginx/conf.d/default.conf

COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=5 \
  CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
