import { visibleContent } from './message-bubble';

describe('visibleContent', () => {
  it('strips closed think and tool_call blocks', () => {
    expect(
      visibleContent('<think>razono</think>Listo.<tool_call>{"name":"x"}</tool_call>'),
    ).toBe('Listo.');
  });

  it('strips an unterminated think block while streaming', () => {
    expect(visibleContent('Hola <think>todavía pensando')).toBe('Hola');
  });

  it('strips multiple blocks and trims', () => {
    expect(visibleContent('  <think>a</think> Uno <think>b</think> dos  ')).toBe('Uno  dos');
  });

  it('returns empty when only hidden content is present', () => {
    expect(visibleContent('<tool_call>{}</tool_call>')).toBe('');
  });
});
