import type { TokenData } from 'llama.rn';
import type { AgentContextProps, Message, ToolDefinition, ToolFunctions } from './agent-context';

export interface AgentDefinition<T extends readonly ToolDefinition[]> {
  systemPrompt: string;
  tools: T;
  toolFunctions: ToolFunctions<T>;
  maxTurns?: number;
}

export interface RunAgentOptions {
  askLLM: AgentContextProps['askLLM'];
  onToken?: (data: TokenData) => void;
}

export interface RunAgentResult {
  text: string;
  // This run's messages only, for debugging. Never re-sent to the model.
  messages: Message[];
}

const DEFAULT_MAX_TURNS = 5;

function parseToolArgs(rawArgs: unknown): Record<string, any> {
  if (rawArgs == null || rawArgs === '') return {};
  if (typeof rawArgs === 'object' && !Array.isArray(rawArgs)) {
    return rawArgs as Record<string, any>;
  }
  if (typeof rawArgs !== 'string') {
    throw new Error(`argumentos de tipo inesperado (${typeof rawArgs})`);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawArgs);
  } catch {
    throw new Error(`los argumentos no son JSON válido: ${rawArgs}`);
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`los argumentos deben ser un objeto JSON: ${rawArgs}`);
  }
  return parsed as Record<string, any>;
}

async function executeTool<T extends readonly ToolDefinition[]>(
  toolFunctions: ToolFunctions<T>,
  toolName: string,
  toolArgs: Record<string, any>,
): Promise<string> {
  if (!(toolName in toolFunctions)) {
    throw new Error(`Tool "${toolName}" is not registered in this agent context.`);
  }
  const fn = toolFunctions[toolName as keyof ToolFunctions<T>] as (...args: any[]) => Promise<string>;
  return await fn(toolArgs);
}

// Thrown by a tool function to report a failure the model should see as is
// (e.g. a JSON list of invalid fields), without the generic wrapper.
export class ToolError extends Error {}

// Never throws: any failure is returned as the tool result so the model sees it.
async function runToolCall<T extends readonly ToolDefinition[]>(
  toolFunctions: ToolFunctions<T>,
  toolName: string,
  rawArgs: unknown,
): Promise<{ content: string; failed: boolean }> {
  try {
    const toolArgs = parseToolArgs(rawArgs);
    return { content: await executeTool(toolFunctions, toolName, toolArgs), failed: false };
  } catch (err) {
    if (err instanceof ToolError) return { content: err.message, failed: true };
    const reason = err instanceof Error ? err.message : String(err);
    console.warn(`Fallo en la herramienta "${toolName}":`, reason);
    return {
      content: `Error al ejecutar la herramienta "${toolName}": ${reason}. Revisa los argumentos e inténtalo de nuevo.`,
      failed: true,
    };
  }
}

// The schemas the model sees: app-only options like end_in_tool_use are left out.
function modelTools(tools: readonly ToolDefinition[]): ToolDefinition[] {
  return tools.map(({ end_in_tool_use: _, ...tool }) => tool);
}

/**
 * Runs one stateless agent task: a fresh history (system + one user message),
 * looping over tool calls until the model answers without calling tools, or until a
 * tool marked end_in_tool_use succeeds (its output is then the reply).
 * Pure (no React), so it can also back a subagent called from a tool function.
 */
export async function runAgent<T extends readonly ToolDefinition[]>(
  def: AgentDefinition<T>,
  userPrompt: string,
  { askLLM, onToken }: RunAgentOptions,
): Promise<RunAgentResult> {
  const maxTurns = def.maxTurns ?? DEFAULT_MAX_TURNS;
  const messages: Message[] = [
    { role: 'system', content: def.systemPrompt },
    { role: 'user', content: userPrompt },
  ];

  const tools = modelTools(def.tools);
  const endingTools = new Set(def.tools.filter((t) => t.end_in_tool_use).map((t) => t.function.name));

  for (let turn = 0; turn < maxTurns; turn++) {
    const response = await askLLM(messages, tools, onToken);
    const text = response.text || '';
    const toolCalls = response.tool_calls;

    // Every call needs an id so its tool result can be matched to it.
    toolCalls?.forEach((call, index) => {
      if (!call.id) {
        call.id = `call_${call.function.name}_${Date.now()}_${index}`;
      }
    });

    messages.push({ role: 'assistant', content: text, tool_calls: toolCalls });

    if (!toolCalls || toolCalls.length === 0) {
      return { text, messages };
    }

    // Answer every call, even on failure, so the history never holds an
    // unanswered tool call and the model can retry with the error.
    let endReply: string | null = null;
    for (const toolCall of toolCalls) {
      const { content, failed } = await runToolCall(def.toolFunctions, toolCall.function.name, toolCall.function.arguments);
      messages.push({ role: 'tool', tool_call_id: toolCall.id, content });
      if (!failed && endReply === null && endingTools.has(toolCall.function.name)) endReply = content;
    }

    // A successful end_in_tool_use tool ends the run; its output is the reply.
    if (endReply !== null) {
      return { text: endReply, messages };
    }
  }

  throw new Error('Se alcanzó el límite de pasos del agente sin obtener una respuesta final.');
}
