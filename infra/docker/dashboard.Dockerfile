FROM node:22-alpine AS builder

WORKDIR /src/apps/dashboard
RUN corepack enable

ARG NEXT_PUBLIC_GATEWAY_URL=http://localhost:8080
ARG NEXT_PUBLIC_CONTROL_PLANE_URL=http://localhost:8000
ARG NEXT_PUBLIC_DATA_RESIDENCY_REGION=eu-west-2
ARG NEXT_PUBLIC_DEFAULT_TENANT_ID=00000000-0000-0000-0000-000000000001

ENV NEXT_PUBLIC_GATEWAY_URL=${NEXT_PUBLIC_GATEWAY_URL}
ENV NEXT_PUBLIC_CONTROL_PLANE_URL=${NEXT_PUBLIC_CONTROL_PLANE_URL}
ENV NEXT_PUBLIC_DATA_RESIDENCY_REGION=${NEXT_PUBLIC_DATA_RESIDENCY_REGION}
ENV NEXT_PUBLIC_DEFAULT_TENANT_ID=${NEXT_PUBLIC_DEFAULT_TENANT_ID}
ENV NEXT_TELEMETRY_DISABLED=1

COPY apps/dashboard/package.json apps/dashboard/pnpm-lock.yaml* ./
RUN pnpm install --frozen-lockfile || pnpm install

COPY apps/dashboard/ ./
RUN mkdir -p public && pnpm build

FROM node:22-alpine

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

COPY --from=builder --chown=nextjs:nodejs /src/apps/dashboard/public ./public
COPY --from=builder --chown=nextjs:nodejs /src/apps/dashboard/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /src/apps/dashboard/.next/static ./.next/static

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=10s --timeout=3s --start-period=8s --retries=5 \
  CMD wget -qO- http://127.0.0.1:3000/ >/dev/null || exit 1

CMD ["node", "server.js"]
