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

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { registerMovement, useGastos } from './movement-repository';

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
    expect((await client.execute('SELECT COUNT(*) AS n FROM movements')).rows[0].n).toBe(0);
  });

  it('ignores extra fields such as a model-provided id', async () => {
    const [row] = await registerMovement({ ...expense, id: 999 });
    expect(row.id).not.toBe(999);
  });
});

describe('useGastos', () => {
  function renderGastos() {
    // No gc timer, so Jest can exit after the run
    const queryClient = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity, retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    return renderHook(() => useGastos(), { wrapper });
  }

  it('returns [] until the first load resolves', async () => {
    await registerMovement(expense);

    const { result } = await renderGastos();
    expect(result.current).toEqual([]);
    await waitFor(() => expect(result.current).toHaveLength(1));
  });

  // Names are inserted in reverse alphabetical order, so a sort by name would fail this.
  it('lists movements newest date first, and by insertion order within a date', async () => {
    await registerMovement({ ...expense, name: 'Antiguo', date: '2026-11-20' });
    await registerMovement({ ...expense, name: 'Zeta', date: '2026-11-25' });
    await registerMovement({ ...expense, name: 'Alfa', date: '2026-11-25' });

    const { result } = await renderGastos();
    await waitFor(() => expect(result.current).toHaveLength(3));
    expect(result.current.map((m) => m.name)).toEqual(['Zeta', 'Alfa', 'Antiguo']);
  });
});
