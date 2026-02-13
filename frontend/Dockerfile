# Frontend Dockerfile
FROM node:alpine AS base
WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci
RUN npm i -g serve

# Build
COPY . .
RUN npm run build

EXPOSE 50000
CMD [ "serve", "-l", "50000", "-s", "dist" ]
