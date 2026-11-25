// Pure formatting of the state carried between stateless agent runs.
// Shared by useAgent and the desktop evals so both send the model the same text.

export type Exchange = { user: string; assistant: string };

export const MAX_CARRIED_ANSWER_CHARS = 300;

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
