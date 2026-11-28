import { type Movement, parseNewMovement } from './model';
import type { MovementRepository } from './repository';

type Deps = { movements: MovementRepository };

export function createMovementService({ movements }: Deps) {
  return {
    /** Every movement, newest date first. */
    list: (): Promise<Movement[]> => movements.list(),

    /**
     * Saves a movement from user or agent input. Rejects with a ZodError, and saves nothing, when a field is invalid
     * (async, so it rejects instead of throwing synchronously).
     */
    record: async (input: unknown): Promise<Movement> => movements.insert(parseNewMovement(input)),
  };
}

export type MovementService = ReturnType<typeof createMovementService>;
