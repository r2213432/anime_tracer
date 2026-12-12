# frontend/Dockerfile  (TypeScript compilado con tsc, sin bundler)

# ---- Etapa 1: compilar TypeScript -> JavaScript ----
FROM node:24-alpine AS build
WORKDIR /app
RUN npm install -g pnpm
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY tsconfig.json ./
COPY src ./src
COPY public ./public
RUN pnpm build

# ---- Etapa 2: servir con nginx ----
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/public /usr/share/nginx/html
EXPOSE 80