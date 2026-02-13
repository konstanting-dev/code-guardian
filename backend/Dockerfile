FROM node:alpine AS builder

WORKDIR /app

RUN apk --no-cache add git curl && \
    curl -sfL https://raw.githubusercontent.com/aquasecurity/trivy/main/contrib/install.sh | sh -s -- -b /usr/local/bin

COPY package*.json ./
RUN npm i

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

EXPOSE 3001

CMD ["npm", "start"]
