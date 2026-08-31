import { downloadFileIfNotExists, stripFilePrefix } from '@/utils/files/file-tools';
import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
// @ts-ignore
import { initLlama, LlamaContext as RNLlamaContextType } from 'llama.rn';

const MODEL_FILE_NAME = process.env.EXPO_PUBLIC_QWEN_MODEL_NAME; 
const MODEL_URL = `https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/${MODEL_FILE_NAME}?download=true`;

export interface JSONSchemaProperty {
  type: 'string' | 'number' | 'integer' | 'boolean' | 'object' | 'array';
  description?: string;
  enum?: string[];
  properties?: Record<string, JSONSchemaProperty>;
  required?: string[];
}

export interface ToolDefinition {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: {
      type: 'object';
      properties: Record<string, JSONSchemaProperty>;
      required?: string[];
    };
  };
}

export type ExecuteToolCallback = (name: string, args: Record<string, any>) => Promise<string>;

export interface Message {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  tool_calls?: Array<{
    id?: string;
    type: 'function';
    function: {
      name: string;
      arguments: string | Record<string, any>;
    };
  }>;
  tool_call_id?: string;
}

interface AgentContextProps {
  isReady: boolean;
  error: string | null;
  downloadProgress: number;
  runAgentLoop: (userPrompt: string, tools: ToolDefinition[], executeTool: ExecuteToolCallback) => Promise<string>;
}

const AgentContext = createContext<AgentContextProps | undefined>(undefined);

export function AgentProvider({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);
  const nativeContextRef = useRef<RNLlamaContextType | null>(null);

  useEffect(() => {
    async function initializeAgentEngine() {
      try {
        const modelFile = await downloadFileIfNotExists(MODEL_FILE_NAME, MODEL_URL, setDownloadProgress);
        const nativeFilePath = stripFilePrefix(modelFile.uri);
        
        const context = await initLlama({ 
          model: nativeFilePath,
          n_ctx: 2048,          
          n_gpu_layers: 0,      
          n_threads: 4,    
        });
        
        nativeContextRef.current = context;
        setIsReady(true);
      } catch (err: any) {
        console.error('Failed to initialize Agent engine:', err);
        setError(err?.message || 'Agent Initialization failed.');
      }
    }

    initializeAgentEngine();

    return () => {
      if (nativeContextRef.current) {
        nativeContextRef.current.release();
        nativeContextRef.current = null;
      }
    };
  }, []);

  const runAgentLoop = async (
    userPrompt: string, 
    tools: ToolDefinition[], 
    executeTool: ExecuteToolCallback
  ): Promise<string> => {
    if (!nativeContextRef.current || !isReady) {
      throw new Error('Agent engine is not ready.');
    }

    const messages: Message[] = [
      { 
        role: 'system', 
        content: 'Eres un agente asistente útil con acceso a herramientas locales. Responde siempre en español de forma concisa.' 
      },
      { role: 'user', content: userPrompt }
    ];

    let turns = 0;
    const MAX_TURNS = 5; 

    while (turns < MAX_TURNS) {
      try {
        const response = await nativeContextRef.current.completion({
          messages: messages as any, 
          tools: tools,
          tool_choice: 'auto',
          temperature: 0.1,
        });

        const text = response.text;
        const tool_calls = response.tool_calls;

        if (tool_calls && tool_calls.length > 0) {
          const toolCall = tool_calls[0]; 
          const toolName = toolCall.function.name;
          
          const toolArgs = typeof toolCall.function.arguments === 'string' 
            ? JSON.parse(toolCall.function.arguments) 
            : toolCall.function.arguments;

          console.log(`[Agente CPU] Solicitando herramienta: ${toolName}`, toolArgs);
          
          const toolResult = await executeTool(toolName, toolArgs);

          messages.push({
            role: 'assistant',
            content: text || '',
            tool_calls: tool_calls
          });

          messages.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            content: toolResult
          });

          turns++;
        } else {
          return text || '';
        }
      } catch (err) {
        console.error('Error durante el ciclo del agente en CPU:', err);
        throw err;
      }
    }

    throw new Error('Se alcanzó el límite de pasos del agente sin obtener una respuesta final.');
  };
  return (
    <AgentContext.Provider value={{ isReady, error, downloadProgress, runAgentLoop }}>
      {children}
    </AgentContext.Provider>
  );
}

export function useAgent() {
  const context = useContext(AgentContext);
  if (!context) throw new Error('useAgent debe ser ejecutado dentro de un AgentProvider.');
  return context;
}
