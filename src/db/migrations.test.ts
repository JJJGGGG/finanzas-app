/**
 * @jest-environment node
 */
import { createClient } from '@libsql/client';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const statements = (file: string) =>
  readFileSync(resolve(__dirname, '../../drizzle', file), 'utf8').split('--> statement-breakpoint');

describe('0001_money_as_integer', () => {
  it('turns saved amounts into positive whole pesos typed as expenses', async () => {
    const client = createClient({ url: ':memory:' });
    for (const sql of statements('0000_modern_speed_demon.sql')) await client.execute(sql);
    await client.execute(
      "INSERT INTO movements (name, category, amount, date) VALUES ('Almuerzo', 'Comida', -4500, '2026-11-25'), ('Pan', 'Comida', -1234.6, '2026-11-26')",
    );

    for (const sql of statements('0001_money_as_integer.sql')) await client.execute(sql);

    const { rows } = await client.execute('SELECT name, amount, typeof(amount) AS storage, type FROM movements ORDER BY id');
    expect(rows.map((row) => ({ ...row }))).toEqual([
      { name: 'Almuerzo', amount: 4500, storage: 'integer', type: 'expense' },
      { name: 'Pan', amount: 1235, storage: 'integer', type: 'expense' },
    ]);
  });
});
