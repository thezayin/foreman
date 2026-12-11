import { Result } from "@/core/result/Result";
import { VaultCredentialEntity } from "@/features/vault/domain/entities/VaultCredentialEntity";
import { VaultRepository } from "@/features/vault/domain/repositories/VaultRepository";
import { ListVaultCredentialsUseCase } from "@/features/vault/domain/usecases/ListVaultCredentialsUseCase";

export class ListVaultCredentialsUseCaseImpl implements ListVaultCredentialsUseCase {
  constructor(private readonly repository: VaultRepository) {}

  async execute(): Promise<Result<readonly VaultCredentialEntity[]>> {
    return this.repository.listCredentials();
  }
}
