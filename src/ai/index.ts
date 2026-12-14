import { app } from "../common/app";
import { makeRequest, HTTPMethod } from "../common/makerequest";

export interface AIToolCall {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string;
  };
}

export interface AITool {
  type: "function";
  function: {
    name: string;
    description?: string;
    parameters?: Record<string, any>;
  };
}

export interface AIChatMessage {
  role: "system" | "user" | "assistant" | "tool";
  content?: string | null;
  name?: string;
  tool_call_id?: string;
  tool_calls?: AIToolCall[];
}

export interface AIChatCompletionOptions {
  model?: string;
  messages: AIChatMessage[];
  tools?: AITool[];
  tool_choice?: any;
  temperature?: number;
  max_tokens?: number;
  bypass_guardrails?: boolean;
  bypassGuardrails?: boolean;
  apiKey?: string;
}

export interface AIChatCompletionResponse {
  id?: string;
  object?: string;
  created?: number;
  model?: string;
  choices: Array<{
    index?: number;
    message: {
      role: string;
      content: string | null;
      tool_calls?: AIToolCall[];
    };
    finish_reason?: string;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface AIPromptRunOptions {
  inputs?: Record<string, any>;
  parameters?: Record<string, any>;
  model?: string;
  temperature?: number;
  max_tokens?: number;
}

export interface AIPromptRunResponse {
  success?: boolean;
  output?: string;
  response?: string;
  model?: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface AIImageGenerationOptions {
  model?: string;
  prompt: string;
  n?: number;
  size?: "1024x1024" | "1024x1536" | "1536x1024" | "1024x1792" | "1792x1024" | "2048x2048" | "4096x4096" | string;
  quality?: "low" | "medium" | "high" | "auto";
  response_format?: "b64_json" | "url";
  output_format?: "png" | "jpeg" | "webp";
  bypass_guardrails?: boolean;
  bypassGuardrails?: boolean;
  apiKey?: string;
}

export interface AIImageGenerationResponse {
  created: number;
  data: Array<{
    b64_json?: string;
    url?: string;
    revised_prompt?: string;
  }>;
  usage?: {
    input_tokens: number;
    output_tokens: number;
    total_tokens: number;
  };
}

/**
 * AI Service interface for completions, image generation, and prompts.
 */
export const ai = {
  chat: {
    completions: {
      create: async (options: AIChatCompletionOptions): Promise<AIChatCompletionResponse> => {
        const key = options.apiKey || app.aiApiKey;
        const body = {
          model: options.model || "gemini-3.5-flash",
          messages: options.messages,
          tools: options.tools,
          tool_choice: options.tool_choice,
          temperature: options.temperature,
          max_tokens: options.max_tokens,
          bypass_guardrails: options.bypass_guardrails ?? options.bypassGuardrails,
          bypassGuardrails: options.bypassGuardrails ?? options.bypass_guardrails,
        };
        return key
          ? await makeRequest(HTTPMethod.POST, "/api/ai/chat/completions", undefined, body, key)
          : await makeRequest(HTTPMethod.POST, "/api/ai/chat/completions", undefined, body);
      }
    }
  },
  images: {
    generate: async (options: AIImageGenerationOptions): Promise<AIImageGenerationResponse> => {
      const key = options.apiKey || app.aiApiKey;
      const body = {
        model: options.model || "gemini-nano-banana-2.1",
        prompt: options.prompt,
        n: options.n,
        size: options.size,
        quality: options.quality,
        response_format: options.response_format,
        output_format: options.output_format,
        bypass_guardrails: options.bypass_guardrails ?? options.bypassGuardrails,
        bypassGuardrails: options.bypassGuardrails ?? options.bypass_guardrails,
      };
      return key
        ? await makeRequest(HTTPMethod.POST, "/api/ai/v1/images/generations", undefined, body, key)
        : await makeRequest(HTTPMethod.POST, "/api/ai/v1/images/generations", undefined, body);
    }
  },
  prompts: {
    run: async (promptId: string, options?: AIPromptRunOptions): Promise<AIPromptRunResponse> => {
      return await makeRequest(HTTPMethod.POST, `/api/ai/prompts/${encodeURIComponent(promptId)}/run`, undefined, {
        parameters: options?.parameters || options?.inputs || {},
        inputs: options?.inputs || options?.parameters || {},
        model: options?.model,
        temperature: options?.temperature,
        max_tokens: options?.max_tokens,
      });
    }
  }
};
