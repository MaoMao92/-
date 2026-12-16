FROM node:20-alpine AS frontend-builder
WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci --legacy-peer-deps
COPY frontend/ ./
RUN npm run build

FROM node:20-alpine
WORKDIR /app

# 后端
COPY backend/package*.json ./
RUN npm ci --omit=dev --legacy-peer-deps
COPY backend/ ./

# 前端构建产物（由 Nginx 托管，但我们这里也拷贝一份供备用方案）
COPY --from=frontend-builder /app/dist ./public

# SQLite 数据库持久化目录
RUN mkdir -p data uploads

# 环境变量（容器内默认值）
ENV PORT=3000
ENV NODE_ENV=production
ENV SITE_URL=http://localhost
ENV JWT_SECRET=please_change_me_in_production

EXPOSE 3000
CMD ["node", "server.js"]
