/**
 * @jest-environment node
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { ZodError } from 'zod';

// Real SQLite (libsql in memory) instead of expo-sqlite, with the app's own migration.
jest.mock('@/db/client', () => {
  const { createClient } = require('@libsql/client');
  const { drizzle } = require('drizzle-orm/libsql');
  const client = createClient({ url: ':memory:' });
  return { db: drizzle(client), __client: client };
});

import { getLastMovement, registerMovement } from './movement-repository';

const client = jest.requireMock('@/db/client').__client;

beforeAll(async () => {
  const sql = readFileSync(join(__dirname, '../../../drizzle/0000_modern_speed_demon.sql'), 'utf8');
  await client.executeMultiple(sql);
});

beforeEach(async () => {
  await client.execute('DELETE FROM movements');
});

const expense = { name: 'Almuerzo', amount: -4500, category: 'Comida', date: '2026-11-25' };

describe('registerMovement', () => {
  it('inserts a valid movement and returns it with an id', async () => {
    const [row] = await registerMovement(expense);
    expect(row).toEqual({ id: expect.any(Number), ...expense });
  });

  it('normalizes a dotted string amount', async () => {
    const [row] = await registerMovement({ ...expense, amount: '-4.500' });
    expect(row.amount).toBe(-4500);
  });

  it('throws a ZodError and writes nothing on invalid input', async () => {
    await expect(registerMovement({ ...expense, category: 'Nada' })).rejects.toBeInstanceOf(ZodError);
    expect(await getLastMovement()).toBeUndefined();
  });

  it('ignores extra fields such as a model-provided id', async () => {
    const [row] = await registerMovement({ ...expense, id: 999 });
    expect(row.id).not.toBe(999);
  });
});

describe('getLastMovement', () => {
  it('returns undefined on an empty table', async () => {
    expect(await getLastMovement()).toBeUndefined();
  });

  it('returns the most recently inserted movement', async () => {
    await registerMovement(expense);
    await registerMovement({ ...expense, name: 'Farmacia', category: 'Salud' });
    expect(await getLastMovement()).toMatchObject({ name: 'Farmacia' });
  });
});
