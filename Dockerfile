# Dockerfile para el backend (contexto de build: esta carpeta, la raíz del proyecto).
#   docker build -t buscar-boxeadores-amateur-backend .
#   docker run -p 3000:3000 -e MOD_TOKEN=tu-clave -v $(pwd)/backend/data:/app/backend/data buscar-boxeadores-amateur-backend
FROM node:24-alpine
WORKDIR /app
COPY backend/package.json backend/package-lock.json ./backend/
RUN cd backend && npm ci --omit=dev
COPY backend/server.js ./backend/
COPY web ./web
RUN mkdir -p backend/data
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "backend/server.js"]
