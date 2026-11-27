/** The base every repository.fake.ts uses. */
export function createInMemoryStore<T extends { id: string }>(initial: T[] = []) {
  const items = new Map(initial.map((item) => [item.id, item]));
  return {
    all: () => [...items.values()],
    get: (id: string) => items.get(id),
    put: (item: T) => void items.set(item.id, item),
    remove: (id: string) => items.delete(id),
  };
}
