import { Result } from "@/core/result/Result";
import {
  StoreVaultCredentialCommand,
  VaultCredentialEntity,
} from "@/features/vault/domain/entities/VaultCredentialEntity";

export interface VaultRepository {
  listCredentials(): Promise<Result<readonly VaultCredentialEntity[]>>;
  storeCredential(
    command: StoreVaultCredentialCommand,
  ): Promise<Result<VaultCredentialEntity>>;
}
