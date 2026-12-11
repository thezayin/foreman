export interface VaultCredentialEntity {
  readonly id: string;
  readonly tenantId: string;
  readonly name: string;
  readonly provider: string;
  readonly upstreamBaseUrl: string;
  readonly authHeaderName: string;
  readonly authScheme: string;
  readonly keyVersion: number;
  readonly createdAt: string;
}

export interface StoreVaultCredentialCommand {
  readonly name: string;
  readonly provider: string;
  readonly plaintextSecret: string;
  readonly upstreamBaseUrl: string;
  readonly authHeaderName: string;
  readonly authScheme: string;
}
