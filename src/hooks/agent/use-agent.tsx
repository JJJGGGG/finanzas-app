import { TokenData } from 'llama.rn';
import { useContext, useState } from 'react';
import { AgentContext, Message, ToolDefinition } from './agent-context';

export type ExecuteToolCallback = (name: string, args: Record<string, any>) => Promise<string>;

const INITIAL_PROMPT = 'Eres un agente asistente útil con acceso a herramientas locales. Responde siempre en español de forma concisa.';
export function useAgent(
    tools: ToolDefinition[], 
    executeTool: ExecuteToolCallback,
  ) {
  const context = useContext(AgentContext);
  
  if (!context) throw new Error('useAgent debe ser ejecutado dentro de un AgentProvider.');

  const initialMessage: Message = {role: 'system', content: INITIAL_PROMPT};

  const [messages, setMessages] = useState<Message[]>([
    initialMessage
  ])

  function addMessage(message: Message, localMessages: Message[]) {
    setMessages((messages => [...messages, message]))
    localMessages.push(message);
  }

  function resetMessages() {
    setMessages([
      {role: 'system', content: INITIAL_PROMPT}
    ])
  }

  const [partialAnswer, setPartialAnswer] = useState("");

  function completionCallback(data: TokenData) {
    setPartialAnswer(data.content || '');
  }

  const askAgent = async (
    userPrompt: string,
  ): Promise<string> => {

    let turns = 0;
    const MAX_TURNS = 5; 
    const localMessages = [...messages]

    addMessage({
      role: 'user',
      content: userPrompt
    }, localMessages)

    while (turns < MAX_TURNS) {
      try {
        const response = await context.askLLM(localMessages, tools, completionCallback)

        const text = response.text;
        const tool_calls = response.tool_calls;

        addMessage({
          content: text || '', 
          role: 'assistant',
          tool_calls
        }, localMessages)

        if (tool_calls && tool_calls.length > 0) {
          const toolCall = tool_calls[0]; 
          const toolName = toolCall.function.name;
          
          const toolArgs = JSON.parse(toolCall.function.arguments);
          
          const toolResult = await executeTool(toolName, toolArgs);
          
          addMessage({
            role: 'tool',
            tool_call_id: toolCall.id,
            content: toolResult,
          }, localMessages)

          turns++;
        } else {
          setPartialAnswer('')
          return text || '';
        }
      } catch (err) {
        console.error('Error durante el ciclo del agente:', err);
        throw err;
      }
    }

    throw new Error('Se alcanzó el límite de pasos del agente sin obtener una respuesta final.');
  };
  return {
    askAgent,
    resetMessages,
    partialAnswer,
    messages
  };
}
