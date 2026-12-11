import { failure, Result } from "@/core/result/Result";
import {
  StoreVaultCredentialCommand,
  VaultCredentialEntity,
} from "@/features/vault/domain/entities/VaultCredentialEntity";
import { VaultError } from "@/features/vault/domain/errors/VaultError";
import { VaultRepository } from "@/features/vault/domain/repositories/VaultRepository";
import { StoreVaultCredentialUseCase } from "@/features/vault/domain/usecases/StoreVaultCredentialUseCase";

export class StoreVaultCredentialUseCaseImpl implements StoreVaultCredentialUseCase {
  constructor(private readonly repository: VaultRepository) {}

  async execute(
    command: StoreVaultCredentialCommand,
  ): Promise<Result<VaultCredentialEntity>> {
    if (!command.name.trim()) {
      return failure(new VaultError("Credential name is required"));
    }
    if (command.plaintextSecret.trim().length < 8) {
      return failure(new VaultError("Secret value must be at least 8 characters"));
    }
    return this.repository.storeCredential(command);
  }
}
