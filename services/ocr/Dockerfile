FROM node:20-alpine AS base
WORKDIR /app

COPY package.json package-lock.json* ./
COPY apps ./apps
COPY services ./services
COPY packages ./packages

RUN npm install

WORKDIR /app/services/ocr
RUN npm run build

EXPOSE 8090
CMD ["npm", "run", "start"]

