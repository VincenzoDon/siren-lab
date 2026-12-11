# Siren Lab MCP server — container image (optional; most hosts below do not need it).
# Build: docker build -t siren-lab-mcp .   Run: docker run -p 3000:3000 siren-lab-mcp
FROM node:22-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY server.mjs ./
COPY data ./data
ENV PORT=3000
EXPOSE 3000
CMD ["node", "server.mjs"]
