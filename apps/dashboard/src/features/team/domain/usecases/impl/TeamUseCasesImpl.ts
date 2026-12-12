import { ForemanRole } from "@/core/auth/sessionStore";
import { failure, Result, success } from "@/core/result/Result";
import {
  CreateTenantUserCommand,
  DevTokenEntity,
  KmsStatusEntity,
  TenantUserEntity,
  VerifiedPrincipalEntity,
} from "@/features/team/domain/entities/TeamEntities";
import { TeamRepository } from "@/features/team/domain/repositories/TeamRepository";
import {
  CreateTenantUserUseCase,
  DeleteTenantUserUseCase,
  LoadTeamContextUseCase,
  MintDevTokenUseCase,
  UpdateTenantUserRoleUseCase,
} from "@/features/team/domain/usecases/TeamUseCases";

export class LoadTeamContextUseCaseImpl implements LoadTeamContextUseCase {
  constructor(private readonly repository: TeamRepository) {}

  async execute(): Promise<
    Result<{
      readonly principal: VerifiedPrincipalEntity;
      readonly kms: KmsStatusEntity;
      readonly users: readonly TenantUserEntity[];
    }>
  > {
    const [principalRes, kmsRes, usersRes] = await Promise.all([
      this.repository.getCurrentPrincipal(),
      this.repository.getKmsStatus(),
      this.repository.listUsers(),
    ]);
    if (!principalRes.ok) {
      return failure(principalRes.error);
    }
    if (!kmsRes.ok) {
      return failure(kmsRes.error);
    }
    if (!usersRes.ok) {
      return failure(usersRes.error);
    }
    return success({
      principal: principalRes.value,
      kms: kmsRes.value,
      users: usersRes.value,
    });
  }
}

export class CreateTenantUserUseCaseImpl implements CreateTenantUserUseCase {
  constructor(private readonly repository: TeamRepository) {}

  execute(command: CreateTenantUserCommand): Promise<Result<TenantUserEntity>> {
    return this.repository.createUser(command);
  }
}

export class UpdateTenantUserRoleUseCaseImpl implements UpdateTenantUserRoleUseCase {
  constructor(private readonly repository: TeamRepository) {}

  execute(userId: string, role: ForemanRole): Promise<Result<TenantUserEntity>> {
    return this.repository.updateUserRole(userId, role);
  }
}

export class DeleteTenantUserUseCaseImpl implements DeleteTenantUserUseCase {
  constructor(private readonly repository: TeamRepository) {}

  execute(userId: string): Promise<Result<void>> {
    return this.repository.deleteUser(userId);
  }
}

export class MintDevTokenUseCaseImpl implements MintDevTokenUseCase {
  constructor(private readonly repository: TeamRepository) {}

  execute(tenantId: string, email: string, role: ForemanRole): Promise<Result<DevTokenEntity>> {
    return this.repository.mintDevToken(tenantId, email, role);
  }
}
