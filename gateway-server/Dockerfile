FROM oven/bun:1

WORKDIR /app

COPY package.json bun.lockb* ./
RUN bun install --frozen-lockfile

COPY . .

RUN mkdir -p /app/config /app/logs

EXPOSE 3000

CMD ["bun", "run", "gateway.ts"]