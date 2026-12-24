# Etapa 1: compilar Angular. Construye la pantalla
FROM node:24-slim AS frontend
WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Etapa 2: la app final. Tiene lo necesario para correr la API y servir la pantalla
FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production
COPY api/package*.json ./
RUN npm ci --omit=dev
COPY api/index.js ./
COPY --from=frontend /app/dist/frontend/browser ./public
CMD ["node", "index.js"]