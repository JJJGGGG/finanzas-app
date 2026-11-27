/** Removes model reasoning and raw tool-call markup from what the user sees. */
export function visibleContent(content: string): string {
  return content
    .replace(/<think>[\s\S]*?(<\/think>|$)/g, '')
    .replace(/<tool_call>[\s\S]*?(<\/tool_call>|$)/g, '')
    .trim();
}
