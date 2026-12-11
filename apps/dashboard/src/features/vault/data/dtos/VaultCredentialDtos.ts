export interface CreateVaultCredentialRequestDto {
  readonly name: string;
  readonly provider: string;
  readonly plaintext_secret: string;
  readonly upstream_base_url: string;
  readonly auth_header_name: string;
  readonly auth_scheme: string;
}

export interface VaultCredentialResponseDto {
  readonly id: string;
  readonly tenant_id: string;
  readonly name: string;
  readonly provider: string;
  readonly upstream_base_url: string;
  readonly auth_header_name: string;
  readonly auth_scheme: string;
  readonly key_version: number;
  readonly created_at: string;
}
