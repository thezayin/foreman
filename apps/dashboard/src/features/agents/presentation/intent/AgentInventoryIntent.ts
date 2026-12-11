import {
  AgentStatus,
  RegisterAgentCommand,
} from "@/features/agents/domain/entities/AgentEntity";
import { StoreVaultCredentialCommand } from "@/features/vault/domain/entities/VaultCredentialEntity";

export type AgentInventoryIntent =
  | { readonly type: "LOAD_INVENTORY" }
  | { readonly type: "STORE_VAULT_CREDENTIAL"; readonly command: StoreVaultCredentialCommand }
  | { readonly type: "REGISTER_AGENT"; readonly command: RegisterAgentCommand }
  | { readonly type: "UPDATE_AGENT_STATUS"; readonly agentId: string; readonly status: AgentStatus }
  | { readonly type: "TRIGGER_KILL_SWITCH"; readonly agentId: string }
  | { readonly type: "DISMISS_MINTED_TOKEN" };
