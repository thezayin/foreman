export interface DependencyStatusEntity {
  readonly name: string;
  readonly healthy: boolean;
  readonly latencyMs: number;
  readonly detail: string;
}

export interface SystemHealthEntity {
  readonly serviceKey: "gateway" | "control-plane";
  readonly serviceName: string;
  readonly status: "healthy" | "degraded" | "unreachable";
  readonly region: string;
  readonly dependencies: readonly DependencyStatusEntity[];
  readonly checkedAt: string;
}
