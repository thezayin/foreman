export interface AppEnvConfig {
  readonly gatewayBaseUrl: string;
  readonly controlPlaneBaseUrl: string;
  readonly dataResidencyRegion: string;
  readonly defaultTenantId: string;
}

export function getAppEnvConfig(): AppEnvConfig {
  return {
    gatewayBaseUrl: process.env.NEXT_PUBLIC_GATEWAY_URL ?? "http://localhost:8080",
    controlPlaneBaseUrl:
      process.env.NEXT_PUBLIC_CONTROL_PLANE_URL ?? "http://localhost:8000",
    dataResidencyRegion: process.env.NEXT_PUBLIC_DATA_RESIDENCY_REGION ?? "eu-west-2",
    defaultTenantId:
      process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID ??
      "00000000-0000-0000-0000-000000000001",
  };
}
