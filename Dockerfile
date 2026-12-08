# ENIgma — image de l'application VOLONTAIREMENT VULNÉRABLE (usage local uniquement)
FROM node:24-slim

ENV NODE_ENV=development
WORKDIR /app

# Rechargement automatique pendant les ateliers (hors dépendances du projet)
RUN npm install -g nodemon@3.1.14 --no-audit --no-fund && npm cache clean --force \
    && chown node:node /app

USER node

COPY --chown=node:node app/package.json app/package-lock.json ./
RUN npm ci --no-audit --no-fund && npm cache clean --force

COPY --chown=node:node app/ ./

EXPOSE 3000
CMD ["nodemon", "--legacy-watch", "--ext", "js,ejs,json", "serveur.js"]
