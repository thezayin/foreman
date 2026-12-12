import { ForemanRole } from "@/core/auth/sessionStore";

export interface TenantUserDto {
  readonly id: string;
  readonly tenant_id: string;
  readonly email: string;
  readonly full_name: string;
  readonly role: ForemanRole;
  readonly external_auth_id?: string | null;
  readonly created_at: string;
}

export interface PrincipalDto {
  readonly user_id: string;
  readonly tenant_id: string;
  readonly email: string;
  readonly role: ForemanRole;
  readonly auth_method: string;
}

export interface KmsStatusDto {
  readonly tenant_id: string;
  readonly kms_provider: string;
  readonly envelope_algorithm: string;
  readonly tenant_aad_binding: string;
}

export interface DevTokenDto {
  readonly access_token: string;
  readonly token_type: string;
  readonly expires_in: number;
  readonly role: ForemanRole;
  readonly tenant_id: string;
  readonly email: string;
}
