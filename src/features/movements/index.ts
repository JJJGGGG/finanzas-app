// Public API. Everything outside this feature imports from here (pure code may import model.ts).
export { ALLOWED_CATEGORIES, type Movement, type MovementType, type NewMovement } from './model';
export type { MovementService } from './service';
export { useMovements, useRecordMovement } from './hooks';
export { MovementList } from './components/movement-list';
export { MovementsView } from './components/movements-view';

// For src/container.ts only
export { createMovementRepository } from './repository';
export { createMovementService } from './service';
