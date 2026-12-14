FROM node:24-alpine
WORKDIR /app
RUN npm install -g pnpm
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --prod
# Copy only what is needed. Do not use "COPY . .": a local node_modules (e.g.
# installed on Windows) would overwrite the one just installed here and Node
# would not find the packages.
COPY src ./src
COPY openapi.yaml ./
USER node
EXPOSE 3000
CMD ["node", "src/app.js"]