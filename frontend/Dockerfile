# --- Étape 1 : build Next.js ---
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# Adresse du backend vue depuis le conteneur front (nom du service Docker Compose)
ARG BACKEND_URL=http://backend:3001
ENV BACKEND_URL=$BACKEND_URL
RUN npm run build

# --- Étape 2 : image finale (mode standalone) ---
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
EXPOSE 3000
CMD ["node", "server.js"]
