# frontend/Dockerfile  (TypeScript compilado con tsc, sin bundler)

# ---- Etapa 1: compilar TypeScript -> JavaScript ----
FROM node:24-alpine AS build
WORKDIR /app
RUN npm install -g pnpm
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY tsconfig.json ./
COPY src ./src
RUN pnpm build

# ---- Etapa 2: servir con nginx ----
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
# index.html, css, imágenes...
COPY public /usr/share/nginx/html
# el JavaScript compilado
COPY --from=build /app/public/js /usr/share/nginx/html/js
EXPOSE 80