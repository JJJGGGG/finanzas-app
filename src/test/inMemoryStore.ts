/** The base every repository.fake.ts uses. */
export function createInMemoryStore<T extends { id: string | number }>(initial: T[] = []) {
  const items = new Map<T['id'], T>(initial.map((item) => [item.id, item]));
  return {
    all: () => [...items.values()],
    get: (id: T['id']) => items.get(id),
    put: (item: T) => void items.set(item.id, item),
    remove: (id: T['id']) => items.delete(id),
  };
}
