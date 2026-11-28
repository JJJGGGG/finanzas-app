/**
 * @jest-environment node
 */
import type { Db } from '@/db/types';
import { createTestDb } from '@/test/testDb';
import type { NewMovement } from './model';
import { createMovementRepository, type MovementRepository } from './repository';

const expense: NewMovement = { name: 'Almuerzo', amount: 4500, type: 'expense', category: 'Comida', date: '2026-11-25' };

let db: Db;
let repository: MovementRepository;

beforeEach(async () => {
  db = await createTestDb();
  repository = createMovementRepository(db);
});

describe('insert', () => {
  it('saves the movement and returns it with an id', async () => {
    const saved = await repository.insert(expense);
    expect(saved).toEqual({ id: expect.any(Number), ...expense });
    expect(await repository.list()).toEqual([saved]);
  });

  it('ignores extra fields such as a model-provided id', async () => {
    const saved = await repository.insert({ ...expense, id: 999 } as NewMovement);
    expect(saved.id).not.toBe(999);
  });
});

describe('list', () => {
  it('returns [] when there are no movements', async () => {
    expect(await repository.list()).toEqual([]);
  });

  // Names are inserted in reverse alphabetical order, so a sort by name would fail this.
  it('lists movements newest date first, and by insertion order within a date', async () => {
    await repository.insert({ ...expense, name: 'Antiguo', date: '2026-11-20' });
    await repository.insert({ ...expense, name: 'Zeta', date: '2026-11-25' });
    await repository.insert({ ...expense, name: 'Alfa', date: '2026-11-25' });

    expect((await repository.list()).map((m) => m.name)).toEqual(['Zeta', 'Alfa', 'Antiguo']);
  });
});
