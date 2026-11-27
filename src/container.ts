import type { Db } from './db/types';

/** Composition root: each feature adds its repository and service here. */
export function createServices(db: Db) {
  return {};
}

export type Services = ReturnType<typeof createServices>;
