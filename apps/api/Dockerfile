FROM node:22-alpine

WORKDIR /app

COPY package.json tsconfig.base.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
COPY db/package.json db/package.json
COPY mock-services/package.json mock-services/package.json

RUN npm install

COPY . .

EXPOSE 4000

CMD ["sh", "-c", "npm run db:seed && npm run dev --workspace @intern-lab/api"]
