FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN npm install --global pnpm@10.27.0 && pnpm install --frozen-lockfile --ignore-scripts
COPY tsconfig.json build.mjs ./
COPY src ./src
COPY assets ./assets
RUN pnpm run build

FROM nginx:stable-alpine
COPY web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/ /usr/share/nginx/html/
EXPOSE 8080
