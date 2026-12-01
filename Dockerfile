FROM node:20-alpine

WORKDIR /app

# Install production deps first (better layer caching)
COPY package*.json ./
RUN npm ci --omit=dev

# Copy only runtime source
COPY src/ ./src/

# Writable dirs for uploads (multer) + file serving
RUN mkdir -p /app/data/uploads && chown -R node:node /app

USER node

EXPOSE 3001

ENV NODE_ENV=production \
    PORT=3001 \
    DATA_DIR=/app/data \
    UPLOAD_DIR=/app/data/uploads

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT:-3001}/health || exit 1

CMD ["node", "src/server.js"]
