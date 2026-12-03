FROM node:20-alpine

RUN apk add --no-cache unzip
WORKDIR /workspace

COPY BilletPro.zip /tmp/BilletPro.zip

RUN unzip -q /tmp/BilletPro.zip -d /workspace

WORKDIR /workspace/BilletPro-Backend

ENV NODE_ENV=production

RUN npm install
RUN npx prisma generate
RUN npm run build

EXPOSE 8080

CMD ["sh", "-c", "npx prisma migrate deploy && npm start"]
