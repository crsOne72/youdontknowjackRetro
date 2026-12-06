FROM node:22-alpine
WORKDIR /app
COPY --chown=node:node package*.json index.html icon.svg manifest.webmanifest ./
COPY --chown=node:node game ./game
RUN node game/build.js
USER node
ENV PORT=5173
EXPOSE 5173
CMD ["node","game/server.js"]
