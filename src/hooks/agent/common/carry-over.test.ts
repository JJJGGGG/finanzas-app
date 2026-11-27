import { buildCarriedContext, EMPTY_CARRY_OVER, nextCarryOver } from './carry-over';

describe('nextCarryOver', () => {
  it('carries the exchange with only the visible answer', () => {
    const next = nextCarryOver(EMPTY_CARRY_OVER, {
      type: 'exchange',
      user: 'gasté en comida',
      answer: '<think>pienso</think>¿Cuánto fue?<tool_call>{}</tool_call>',
    });

    expect(next).toEqual({ lastExchange: { user: 'gasté en comida', assistant: '¿Cuánto fue?' } });
  });

  it('replaces the previous exchange instead of accumulating', () => {
    const first = nextCarryOver(EMPTY_CARRY_OVER, { type: 'exchange', user: 'a', answer: 'b' });
    const second = nextCarryOver(first, { type: 'exchange', user: 'c', answer: 'd' });

    expect(second).toEqual({ lastExchange: { user: 'c', assistant: 'd' } });
  });

  it('clears everything after save or discard', () => {
    const state = nextCarryOver(EMPTY_CARRY_OVER, { type: 'exchange', user: 'a', answer: 'b' });

    expect(nextCarryOver(state, { type: 'clear' })).toEqual(EMPTY_CARRY_OVER);
  });

  it('does not mutate the previous state', () => {
    const state = { lastExchange: null };
    nextCarryOver(state, { type: 'exchange', user: 'a', answer: 'b' });

    expect(state).toEqual({ lastExchange: null });
  });
});

describe('buildCarriedContext', () => {
  it('is null with nothing carried and no domain context', () => {
    expect(buildCarriedContext(EMPTY_CARRY_OVER, null)).toBeNull();
  });

  it('puts the last exchange before the domain context', () => {
    const state = nextCarryOver(EMPTY_CARRY_OVER, { type: 'exchange', user: 'x', answer: 'y' });

    expect(buildCarriedContext(state, 'DRAFT')).toBe('Último intercambio:\nUsuario: x\nAsistente: y\n\nDRAFT');
  });
});
