import { Result } from "@/core/result/Result";
import {
  StoreVaultCredentialCommand,
  VaultCredentialEntity,
} from "@/features/vault/domain/entities/VaultCredentialEntity";

export interface StoreVaultCredentialUseCase {
  execute(command: StoreVaultCredentialCommand): Promise<Result<VaultCredentialEntity>>;
}
