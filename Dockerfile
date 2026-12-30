FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY web/package.json web/
RUN npm ci
COPY . .
RUN npm run typecheck && npm run build

FROM node:24-bookworm-slim
RUN apt-get update \
  && apt-get install -y --no-install-recommends ffmpeg \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production
ENV MEDIA_ROOT=/media
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY web/package.json web/
RUN npm ci --omit=dev --workspace server
COPY server/ server/
COPY --from=build /app/web/dist web/dist
# A new named volume inherits this ownership, so the app can write to it.
RUN mkdir -p /data /media && chown node:node /data /media
USER node
EXPOSE 3000
CMD ["node", "server/index.ts"]
