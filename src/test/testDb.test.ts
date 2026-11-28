/** @jest-environment node */
import { movements } from '../db/schema';
import { createTestDb } from './testDb';

test('migrations apply to an in-memory database', async () => {
  const db = await createTestDb();
  await expect(db.select().from(movements)).resolves.toEqual([]);
});
