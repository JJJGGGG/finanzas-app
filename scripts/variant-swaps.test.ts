import fs from 'node:fs';
import path from 'node:path';
import { createVariantSwap } from './variant-resolver';
import { SWAPS } from './variant-swaps';

const projectRoot = path.join(__dirname, '..');
const fileExists = (relativePath: string) => fs.existsSync(path.join(projectRoot, relativePath));

describe.each(Object.entries(SWAPS))('SWAPS.%s', (variant, table) => {
  it('names only files that exist on disk', () => {
    const missing = Object.entries(table)
      .flat()
      .filter((relativePath) => !fileExists(relativePath));
    expect(missing).toEqual([]);
  });

  it('passes the resolver checks Metro runs at startup', () => {
    expect(() => createVariantSwap({ variant, swaps: SWAPS, projectRoot, fileExists })).not.toThrow();
  });
});
