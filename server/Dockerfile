# ─── Server Dockerfile ─────────────────────────────────
FROM node:20-alpine

WORKDIR /app

# Install deps first (cacheable layer)
COPY package.json package-lock.json ./
RUN npm ci --production

# Copy source
COPY . .

EXPOSE 5001

CMD ["node", "index.js"]
