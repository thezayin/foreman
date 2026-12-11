import {
  AgentEntity,
  MintedAgentEntity,
} from "@/features/agents/domain/entities/AgentEntity";
import { VaultCredentialEntity } from "@/features/vault/domain/entities/VaultCredentialEntity";

export interface AgentInventoryState {
  readonly isLoading: boolean;
  readonly isSubmitting: boolean;
  readonly agents: readonly AgentEntity[];
  readonly credentials: readonly VaultCredentialEntity[];
  readonly newlyMintedAgent: MintedAgentEntity | null;
  readonly errorBanner: string | null;
}

export const initialAgentInventoryState: AgentInventoryState = {
  isLoading: true,
  isSubmitting: false,
  agents: [],
  credentials: [],
  newlyMintedAgent: null,
  errorBanner: null,
};
