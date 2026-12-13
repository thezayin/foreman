import { ForemanRole } from "@/core/auth/sessionStore";

export interface TenantUserEntity {
  readonly id: string;
  readonly tenantId: string;
  readonly email: string;
  readonly fullName: string;
  readonly role: ForemanRole;
  readonly externalAuthId: string | null;
  readonly createdAt: string;
}

export interface CreateTenantUserCommand {
  readonly email: string;
  readonly fullName: string;
  readonly role: ForemanRole;
  readonly externalAuthId?: string;
  readonly password?: string;
}

export interface VerifiedPrincipalEntity {
  readonly userId: string;
  readonly tenantId: string;
  readonly email: string;
  readonly role: ForemanRole;
  readonly authMethod: string;
}

export interface KmsStatusEntity {
  readonly tenantId: string;
  readonly kmsProvider: string;
  readonly envelopeAlgorithm: string;
  readonly tenantAadBinding: string;
}

export interface DevTokenEntity {
  readonly accessToken: string;
  readonly tokenType: string;
  readonly expiresIn: number;
  readonly role: ForemanRole;
  readonly tenantId: string;
  readonly email: string;
}
