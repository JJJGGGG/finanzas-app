import type { Db } from './db/types';
import { createMovementRepository, createMovementService } from './features/movements';

/** Composition root: each feature adds its repository and service here. */
export function createServices(db: Db) {
  return {
    movements: createMovementService({ movements: createMovementRepository(db) }),
  };
}

export type Services = ReturnType<typeof createServices>;
