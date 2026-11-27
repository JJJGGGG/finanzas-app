// Pure state carried between stateless agent runs: how it is updated after each
// turn and how it is formatted for the model. Shared by useAgent and the desktop
// evals so both replay a conversation the same way and send the model the same text.

import { visibleContent } from './visible-content';

export type Exchange = { user: string; assistant: string };

export type CarryOver = { lastExchange: Exchange | null };

export const EMPTY_CARRY_OVER: CarryOver = { lastExchange: null };

export type CarryOverEvent =
  // A run finished: `answer` is the model's raw final text (think and tool_call markup is stripped here).
  | { type: 'exchange'; user: string; answer: string }
  // The draft was saved or discarded, so the next request starts clean.
  | { type: 'clear' };

export const MAX_CARRIED_ANSWER_CHARS = 300;

export function nextCarryOver(state: CarryOver, event: CarryOverEvent): CarryOver {
  switch (event.type) {
    case 'exchange':
      return { ...state, lastExchange: { user: event.user, assistant: visibleContent(event.answer) } };
    case 'clear':
      return EMPTY_CARRY_OVER;
  }
}

export function describeExchange({ user, assistant }: Exchange): string {
  const answer = assistant.length > MAX_CARRIED_ANSWER_CHARS
    ? `${assistant.slice(0, MAX_CARRIED_ANSWER_CHARS)}…`
    : assistant;
  return `Último intercambio:\nUsuario: ${user}\nAsistente: ${answer}`;
}

export function joinContextBlocks(blocks: (string | null | undefined | false)[]): string | null {
  const present = blocks.filter(Boolean);
  return present.length > 0 ? present.join('\n\n') : null;
}

/** The context sent with a run: the carried blocks, then the domain context (e.g. the draft). */
export function buildCarriedContext(state: CarryOver, domainContext?: string | null): string | null {
  return joinContextBlocks([state.lastExchange && describeExchange(state.lastExchange), domainContext]);
}
