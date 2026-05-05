# Multi-stage Dockerfile for Railway (alternative to Nixpacks)
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
COPY server/package*.json ./server/
COPY client/package*.json ./client/
RUN npm install && npm --prefix server install && npm --prefix client install

COPY . .
RUN npm --prefix client run build
RUN npx --prefix server prisma generate

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app /app
EXPOSE 8080
CMD npx --prefix server prisma migrate deploy && npm --prefix server run start
