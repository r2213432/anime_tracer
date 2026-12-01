FROM node:24-alpine
WORKDIR /app
RUN npm install -g pnpm
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --prod
# Solo se copia lo necesario. NO usar "COPY . .": si en tu máquina existe
# node_modules (p. ej. instalado en Windows), pisaría el que se acaba de
# instalar aquí y Node no encontraría los paquetes.
COPY src ./src
COPY openapi.yaml ./
USER node
EXPOSE 3000
CMD ["node", "src/app.js"]