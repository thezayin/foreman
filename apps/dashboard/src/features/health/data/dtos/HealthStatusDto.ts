export interface DependencyStatusDto {
  readonly name: string;
  readonly healthy: boolean;
  readonly latency_ms: number;
  readonly detail: string;
}

export interface HealthResponseDto {
  readonly service: string;
  readonly status: string;
  readonly region: string;
  readonly dependencies: readonly DependencyStatusDto[];
  readonly checked_at: string;
}
