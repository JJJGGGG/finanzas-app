import {
  isLoggingAgentPrompt,
  isLoggingAgentTools,
  QWEN_MODEL_NAME as MODEL_FILE_NAME,
  QWEN_MODEL_URL as MODEL_URL,
} from '@/config/app-config';
import { downloadFileIfNotExists, stripFilePrefix } from '@/utils/files/file-tools';
import { initLlama, NativeCompletionResult, LlamaContext as RNLlamaContextType, TokenData } from 'llama.rn';
import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';

// Coupled limits: prompt (~600-1000 tokens) + THINKING_BUDGET + answer must fit in N_CTX.
// The KV cache is allocated up front, so RAM grows linearly with N_CTX (and depends on
// the model's KV heads). Revisit both when the model file changes.
const N_CTX = 4096;
const THINKING_BUDGET = 1024;

export interface AgentContextProps {
  isReady: boolean;
  error: string | null;
  downloadProgress: number;
  askLLM: (messages: Message[], tools: readonly ToolDefinition[], callback?: (data: TokenData) => void) => Promise<NativeCompletionResult>
}

export interface Message {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  tool_calls?: {
    id?: string;
    type: 'function';
    function: {
      name: string;
      arguments: string | Record<string, any>;
    };
  }[];
  tool_call_id?: string;
}

export interface JSONSchemaProperty {
  type: 'string' | 'number' | 'integer' | 'boolean' | 'object' | 'array';
  description?: string;
  enum?: string[];
  properties?: Record<string, JSONSchemaProperty>;
  required?: string[];
}

export interface ToolDefinition {
  type: 'function';
  // When this tool succeeds, the run ends and its output is the reply shown in the chat
  // (no further model step). Not sent to the model.
  end_in_tool_use?: boolean;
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

type ResolvePropType<P extends JSONSchemaProperty> = 
  P['enum'] extends readonly string[] ? P['enum'][number] :
  P['type'] extends 'string' ? string :
  P['type'] extends 'number' | 'integer' ? number :
  P['type'] extends 'boolean' ? boolean :
  P['type'] extends 'array' ? any[] :
  P['type'] extends 'object' ? (
    P['properties'] extends Record<string, JSONSchemaProperty> 
      ? Simplify<{ [K in keyof P['properties']]: ResolvePropType<P['properties'][K]> }>
      : Record<string, any>
  ) : any;

type Simplify<T> = { [Key in keyof T]: T[Key] } & {};

type InferParams<
  Props extends Record<string, JSONSchemaProperty>, 
  RequiredList extends readonly string[] | undefined
> = Simplify<
  {
    [K in keyof Props as K extends (RequiredList extends readonly string[] ? RequiredList[number] : never) ? K : never]: ResolvePropType<Props[K]>;
  } & 
  {
    [K in keyof Props as K extends (RequiredList extends readonly string[] ? RequiredList[number] : never) ? never : K]?: ResolvePropType<Props[K]>;
  }
>;

export type ToolFunctions<T extends readonly ToolDefinition[]> = {
  [Tool in T[number] as Tool['function']['name']]: (
    params: InferParams<
      Tool['function']['parameters']['properties'], 
      Tool['function']['parameters']['required']
    >
  ) => Promise<string>;
};

let isBeingUsed = false;

export const AgentContext = createContext<AgentContextProps | undefined>(undefined);

export function AgentProvider({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);
  const nativeContextRef = useRef<RNLlamaContextType | null>(null);

  useEffect(() => {
    async function initializeAgentEngine() {
      try {
        const modelFile = await downloadFileIfNotExists(MODEL_FILE_NAME, MODEL_URL, setDownloadProgress, false);
        const nativeFilePath = stripFilePrefix(modelFile.uri);
        
        const context = await initLlama({ 
          model: nativeFilePath,
          n_ctx: N_CTX,          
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

  async function askLLM(messages: Message[], tools: readonly ToolDefinition[], callback?: (data: TokenData) => void) {
    if (!nativeContextRef.current || !isReady) {
      throw new Error('Agent engine is not ready.');
    }
    if(isBeingUsed) {
      throw new Error('Agent is being used.')
    }
    try {
      isBeingUsed = true;

      if (isLoggingAgentTools()) {
        console.log('[agent] tools:', tools);
      }
      if (isLoggingAgentPrompt()) {
        const rawPrompt = await nativeContextRef.current.getFormattedChat(messages as any, null, {
          tools: tools,
          tool_choice: 'auto',
        });
        console.log('[agent] raw prompt:', rawPrompt);
      }

      const response = await nativeContextRef.current.completion({
        messages: messages as any, 
        tools: tools,
        tool_choice: 'auto',  
        enable_thinking: true,
        reasoning_format: 'auto',
        thinking_forced_open: true,
        thinking_budget_tokens: THINKING_BUDGET,
        thinking_budget_message: "thinking budget exceeded, let's answer now.",
        temperature: 0.2,
        penalty_repeat: 1.1,
        penalty_freq: 0.5,
        penalty_present: 0.4
      }, (data) => {
        callback?.(data)
      });

      return response;

    } finally {
      isBeingUsed = false;
    }
  }

  return (
    <AgentContext.Provider value={{ isReady, error, downloadProgress, askLLM }}>
      {children}
    </AgentContext.Provider>
  );
}

export function useAgentContext() {
  const context = useContext(AgentContext);
  if (!context) throw new Error('useAgent debe ser ejecutado dentro de un AgentProvider.');

  return context;
}