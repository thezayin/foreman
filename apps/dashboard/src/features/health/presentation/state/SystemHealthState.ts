import { SystemHealthEntity } from "@/features/health/domain/entities/SystemHealthEntity";

export interface SystemHealthState {
  readonly isLoading: boolean;
  readonly services: readonly SystemHealthEntity[];
  readonly lastUpdatedAt: string | null;
}

export const initialSystemHealthState: SystemHealthState = {
  isLoading: true,
  services: [],
  lastUpdatedAt: null,
};
