import { isDisplayable } from './message-bubble';

describe('isDisplayable', () => {
  it.each([
    [{ role: 'user', content: 'gasté mil' }, true],
    [{ role: 'assistant', content: 'Listo.' }, true],
    [{ role: 'assistant', content: '<think>razono</think>' }, false],
    [{ role: 'tool', content: 'ok' }, false],
    [{ role: 'system', content: 'SYSTEM' }, false],
  ] as const)('%p → %p', (message, shown) => {
    expect(isDisplayable(message)).toBe(shown);
  });
});
