FROM node:22

WORKDIR /app

RUN npm install -g pnpm

COPY package*.json ./

RUN pnpm install

COPY . .

# generate prisma types
RUN pnpm dlx prisma generate

EXPOSE 8000
EXPOSE 5555

CMD ["pnpm", "run", "start:dev"]
