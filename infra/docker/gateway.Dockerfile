FROM golang:alpine AS builder

WORKDIR /src/apps/gateway
RUN apk add --no-cache ca-certificates git

COPY apps/gateway/go.mod apps/gateway/go.sum ./
RUN go mod download

COPY apps/gateway/ ./
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/foreman-gateway ./cmd/gateway

FROM alpine:3.21

RUN apk add --no-cache ca-certificates wget \
  && addgroup -S foreman \
  && adduser -S -G foreman foreman

WORKDIR /app
COPY --from=builder /out/foreman-gateway /usr/local/bin/foreman-gateway

USER foreman
EXPOSE 8080

HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=5 \
  CMD wget -qO- http://127.0.0.1:8080/healthz >/dev/null || exit 1

ENTRYPOINT ["/usr/local/bin/foreman-gateway"]
