# Biofit — imagem única: compila o site Angular e a API, e a API serve os dois.
FROM node:22-bookworm-slim

# OpenSSL é exigido pelo motor do Prisma.
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# ---- Frontend (Angular) ----
COPY frontend/package*.json frontend/
RUN cd frontend && npm install --include=dev --no-audit --no-fund
COPY frontend/ frontend/
RUN cd frontend && npm run build

# ---- Backend (Express + Prisma) ----
COPY backend/package*.json backend/
RUN cd backend && npm install --include=dev --no-audit --no-fund
COPY backend/ backend/
RUN cd backend && npx prisma generate && npm run build

# O node_modules do frontend não é mais necessário depois do build.
RUN rm -rf frontend/node_modules frontend/.angular

ENV NODE_ENV=production
WORKDIR /app/backend
EXPOSE 3000

# Aplica as migrations, cria o administrador e os planos (só o que faltar) e inicia a API.
CMD ["npm", "run", "start:prod"]
