import { type Movement, parseNewMovement } from './model';
import type { MovementRepository } from './repository';

type Deps = { movements: MovementRepository };

export function createMovementService({ movements }: Deps) {
  return {
    /** Every movement, newest date first. */
    list: (): Promise<Movement[]> => movements.list(),

    /** Saves a movement from user or agent input. Throws a ZodError, and saves nothing, when a field is invalid. */
    async record(input: unknown): Promise<Movement> {
      return movements.insert(parseNewMovement(input));
    },
  };
}

export type MovementService = ReturnType<typeof createMovementService>;
