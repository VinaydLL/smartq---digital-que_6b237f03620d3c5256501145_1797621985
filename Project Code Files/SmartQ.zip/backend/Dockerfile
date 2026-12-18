FROM node:20-alpine

WORKDIR /app

COPY backend/package*.json ./backend/
RUN cd backend && npm ci --omit=dev

COPY backend ./backend
COPY queue_vision.db ./queue_vision.db

WORKDIR /app/backend

EXPOSE 8000

CMD ["node", "src/server.js"]
