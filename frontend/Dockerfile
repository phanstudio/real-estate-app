FROM node:22-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install --no-audit --no-fund --fetch-retries=5 --maxsockets=4

COPY . .

EXPOSE 5173

CMD ["npm", "run", "dev", "--", "--host"]
