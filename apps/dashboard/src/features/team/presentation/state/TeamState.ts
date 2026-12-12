import {
  KmsStatusEntity,
  TenantUserEntity,
  VerifiedPrincipalEntity,
} from "@/features/team/domain/entities/TeamEntities";

export interface TeamState {
  readonly isLoading: boolean;
  readonly isCreatingUser: boolean;
  readonly isMintingToken: boolean;
  readonly busyUserId: string | null;
  readonly principal: VerifiedPrincipalEntity | null;
  readonly kms: KmsStatusEntity | null;
  readonly users: readonly TenantUserEntity[];
  readonly errorBanner: string | null;
}

export const initialTeamState: TeamState = {
  isLoading: false,
  isCreatingUser: false,
  isMintingToken: false,
  busyUserId: null,
  principal: null,
  kms: null,
  users: [],
  errorBanner: null,
};
