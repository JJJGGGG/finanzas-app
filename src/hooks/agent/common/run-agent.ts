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
  // Compact state appended to the system prompt (current draft, last exchange...).
  context?: string | null;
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

// Never throws: any failure is returned as the tool result so the model sees it.
async function runToolCall<T extends readonly ToolDefinition[]>(
  toolFunctions: ToolFunctions<T>,
  toolName: string,
  rawArgs: unknown,
): Promise<string> {
  try {
    const toolArgs = parseToolArgs(rawArgs);
    return await executeTool(toolFunctions, toolName, toolArgs);
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    console.warn(`Fallo en la herramienta "${toolName}":`, reason);
    return `Error al ejecutar la herramienta "${toolName}": ${reason}. Revisa los argumentos e inténtalo de nuevo.`;
  }
}

/**
 * Runs one stateless agent task: a fresh history (system + one user message),
 * looping over tool calls until the model answers without calling tools.
 * Pure (no React), so it can also back a subagent called from a tool function.
 */
export async function runAgent<T extends readonly ToolDefinition[]>(
  def: AgentDefinition<T>,
  userPrompt: string,
  { askLLM, context, onToken }: RunAgentOptions,
): Promise<RunAgentResult> {
  const maxTurns = def.maxTurns ?? DEFAULT_MAX_TURNS;
  // Qwen's chat template allows a single leading system message, so the state goes there.
  const systemContent = context ? `${def.systemPrompt}\n\n${context}` : def.systemPrompt;
  const messages: Message[] = [
    { role: 'system', content: systemContent },
    { role: 'user', content: userPrompt },
  ];

  for (let turn = 0; turn < maxTurns; turn++) {
    const response = await askLLM(messages, def.tools, onToken);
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
    for (const toolCall of toolCalls) {
      const toolResult = await runToolCall(def.toolFunctions, toolCall.function.name, toolCall.function.arguments);
      messages.push({ role: 'tool', tool_call_id: toolCall.id, content: toolResult });
    }
  }

  throw new Error('Se alcanzó el límite de pasos del agente sin obtener una respuesta final.');
}
