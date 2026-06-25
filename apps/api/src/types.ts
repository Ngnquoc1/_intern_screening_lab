import type { createRepository } from "@intern-lab/db";
import type { SessionUser } from "@intern-lab/shared";

export type AppRepository = ReturnType<typeof createRepository>;

export interface AppServices {
  repo: AppRepository;
  currentUser?: SessionUser;
}
