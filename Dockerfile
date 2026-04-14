FROM node:20-bullseye-slim AS builder
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libcairo2-dev \
    libpango1.0-dev \
    libjpeg-dev \
    libgif-dev \
    librsvg2-dev \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package*.json ./
COPY tsconfig.json ./
# --ignore-scripts skips `prepare` (which runs `tsc` before `src` exists) and native install hooks
RUN npm ci --ignore-scripts
COPY src ./src
COPY migrations ./migrations
COPY database ./database
COPY config ./config
# Compile / fetch native addons (canvas, bcrypt, etc.) now that toolchain + sources are present
RUN npm rebuild
RUN npm run build
RUN npm prune --omit=dev

FROM node:20-bullseye-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production

RUN apt-get update && apt-get install -y --no-install-recommends \
    libcairo2 \
    libpango-1.0-0 \
    libjpeg62-turbo \
    libgif7 \
    librsvg2-2 \
    fonts-dejavu-core \
    fontconfig \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/config ./config
COPY --from=builder /app/migrations ./migrations
COPY --from=builder /app/database ./database

CMD ["node", "dist/index.js"]
