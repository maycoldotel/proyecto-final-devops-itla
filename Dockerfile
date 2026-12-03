# Imagen de producción ligera
FROM node:20-alpine
WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY src ./src
COPY public ./public

RUN mkdir -p /app/data && chown -R node:node /app

ENV PORT=3000
ENV DB_PATH=/app/data/tareas.sqlite
EXPOSE 3000
VOLUME ["/app/data"]

USER node
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost:3000/health || exit 1
CMD ["node", "src/server.js"]