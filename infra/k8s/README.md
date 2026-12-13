# Foreman Kubernetes Production Deployment (`infra/k8s`)

These manifests deploy Foreman's stateless services onto a Kubernetes cluster backed by managed PostgreSQL 16 (with Row-Level Security) and managed Redis 7.

## Manifest Layout

| File | Resource | Purpose |
| :--- | :--- | :--- |
| `00-namespace.yaml` | `Namespace` | Isolates Foreman workloads inside `foreman-system`. |
| `01-configmap.yaml` | `ConfigMap` | Sets `APP_ENV=production`, `ALLOW_DEV_HEADER_AUTH=false`, region, KMS provider, and bootstrap admin email. |
| `02-secret.example.yaml` | `Secret` template | Template for PostgreSQL DSNs, Redis URL, `LOCAL_VAULT_MASTER_KEY`, `JWT_HS256_SECRET`, and `BOOTSTRAP_ADMIN_PASSWORD`. |
| `03-migration-job.yaml` | `Job` | Applies `infra/migrations/*.sql` idempotently before rolling out API pods. |
| `04-gateway.yaml` | `Deployment`, `Service`, `HPA` | Runs the Go Data Plane Proxy (`:8080`) with non-root read-only rootfs and CPU autoscaling (2-10 replicas). |
| `05-control-plane.yaml` | `Deployment`, `Service` | Runs the FastAPI Control Plane (`:8000`) with bundled OPA binary and JWT/RBAC enforcement. |
| `06-dashboard.yaml` | `Deployment`, `Service` | Runs the Next.js Governance Console (`:3000`). Bake `NEXT_PUBLIC_GATEWAY_URL` and `NEXT_PUBLIC_CONTROL_PLANE_URL` at image build time. |
| `07-ingress.yaml` | `Ingress` | Routes TLS traffic across `console.`, `api.`, and `gateway.` hosts. |
| `kustomization.yaml` | `Kustomization` | Applies core resources together via `kubectl apply -k infra/k8s`. |

## Cluster Deployment Sequence

1. **Create namespace and secrets:**
```zsh
kubectl apply -f infra/k8s/00-namespace.yaml
cp infra/k8s/02-secret.example.yaml /tmp/foreman-secret.yaml
# Edit /tmp/foreman-secret.yaml with production secrets, then apply:
kubectl apply -f /tmp/foreman-secret.yaml && rm -f /tmp/foreman-secret.yaml
```

2. **Package SQL migrations and run the migration job:**
```zsh
kubectl -n foreman-system create configmap foreman-migrations \
  --from-file=infra/migrations \
  --dry-run=client -o yaml | kubectl apply -f -
kubectl apply -f infra/k8s/03-migration-job.yaml
kubectl -n foreman-system wait --for=condition=complete job/foreman-db-migrate --timeout=120s
```

3. **Deploy Gateway, Control Plane, Dashboard, and Ingress:**
```zsh
kubectl apply -k infra/k8s
kubectl -n foreman-system rollout status deployment/foreman-gateway
kubectl -n foreman-system rollout status deployment/foreman-control-plane
kubectl -n foreman-system rollout status deployment/foreman-dashboard
```
