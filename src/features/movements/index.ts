// Public API. Everything outside this feature imports from here (pure code may import model.ts).
export { ALLOWED_CATEGORIES } from './model';
export { useMovements, useRecordMovement } from './hooks';
export { MovementList } from './components/movement-list';

// For src/container.ts only
export { createMovementRepository } from './repository';
export { createMovementService } from './service';
