FROM node:lts-slim AS client
WORKDIR /app
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

FROM node:lts-slim AS server
WORKDIR /app
COPY server/package*.json ./
RUN npm ci
COPY server/ ./
RUN npm run build && npm prune --omit=dev

FROM node:lts-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=server /app/package.json ./
COPY --from=server /app/node_modules ./node_modules
COPY --from=server /app/dist ./dist
COPY --from=client /app/dist ./public
USER node
EXPOSE 4000
CMD ["node", "dist/index.js"]
