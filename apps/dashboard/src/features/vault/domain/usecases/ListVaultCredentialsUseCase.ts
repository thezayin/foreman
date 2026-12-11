import { Result } from "@/core/result/Result";
import { VaultCredentialEntity } from "@/features/vault/domain/entities/VaultCredentialEntity";

export interface ListVaultCredentialsUseCase {
  execute(): Promise<Result<readonly VaultCredentialEntity[]>>;
}
