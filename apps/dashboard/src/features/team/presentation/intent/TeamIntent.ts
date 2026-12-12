import { ForemanRole } from "@/core/auth/sessionStore";
import { CreateTenantUserCommand } from "@/features/team/domain/entities/TeamEntities";

export type TeamIntent =
  | { readonly type: "LOAD_TEAM_CONTEXT" }
  | { readonly type: "CREATE_USER"; readonly command: CreateTenantUserCommand }
  | { readonly type: "UPDATE_USER_ROLE"; readonly userId: string; readonly role: ForemanRole }
  | { readonly type: "DELETE_USER"; readonly userId: string }
  | {
      readonly type: "MINT_AND_ACTIVATE_JWT";
      readonly email: string;
      readonly role: ForemanRole;
    }
  | { readonly type: "CLEAR_JWT_SESSION" };
