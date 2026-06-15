# Build Stage
FROM node:24-alpine AS builder
RUN apk update && apk upgrade --no-cache

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Production Stage
FROM node:24-alpine AS runner
RUN apk update && apk upgrade --no-cache

WORKDIR /app

ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --only=production

COPY --from=builder /app/dist ./dist

# Copy env.example for documentation
COPY .env.example ./.env.example

EXPOSE 5005

CMD ["node", "dist/server.js"]
