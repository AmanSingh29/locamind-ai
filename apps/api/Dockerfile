FROM node:24-slim

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY prisma ./prisma
COPY prisma.config.ts ./
RUN DATABASE_URL="postgres://localhost:5432/localmind" npx prisma generate

COPY . .

EXPOSE 4000

CMD ["sh", "-c", "npx prisma generate && npm run dev"]
