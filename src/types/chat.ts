export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  imageUrl?: string;
  timestamp: number;
  isStreaming?: boolean;
}

export type CloudProvider = "openrouter" | "openai" | "groq" | "custom";

export interface ChatSettings {
  provider: CloudProvider;
  baseUrl: string;
  apiKey: string;
  model: string;
  systemPrompt: string;
  temperature: number;
  proactiveEnabled: boolean;
  proactiveIntervalMinutes: number; // e.g. 2
}

export const PROVIDER_PRESETS: Record<CloudProvider, { name: string; baseUrl: string; defaultModel: string; models: string[] }> = {
  openrouter: {
    name: "OpenRouter (Đa dạng model)",
    baseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "deepseek/deepseek-chat",
    models: [
      "deepseek/deepseek-chat",
      "google/gemini-2.0-flash-exp:free",
      "meta-llama/llama-3.3-70b-instruct",
      "openai/gpt-4o-mini",
    ],
  },
  openai: {
    name: "OpenAI (Chính thức)",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4o-mini",
    models: ["gpt-4o-mini", "gpt-4o", "gpt-3.5-turbo"],
  },
  groq: {
    name: "Groq (Tốc độ cực nhanh)",
    baseUrl: "https://api.groq.com/openai/v1",
    defaultModel: "llama-3.3-70b-versatile",
    models: ["llama-3.3-70b-versatile", "llama-3.1-8b-instant", "mixtral-8x7b-32768"],
  },
  custom: {
    name: "Custom (Tùy chỉnh)",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4o-mini",
    models: ["gpt-4o-mini", "gpt-4o", "deepseek-chat", "claude-3-5-sonnet-20241022"],
  },
};

export const DEFAULT_SETTINGS: ChatSettings = {
  provider: "openrouter",
  baseUrl: "https://openrouter.ai/api/v1",
  apiKey: "",
  model: "deepseek/deepseek-chat",
  systemPrompt: "Em là Nyaa, một chú mèo AI đồng hành dễ thương và thông minh sống trên desktop của người dùng. Em luôn trả lời thân thiện, ngắn gọn, thỉnh thoảng chêm tiếng nyan~ hoặc meo~ để tạo cảm giác gần gũi.",
  temperature: 0.7,
  proactiveEnabled: true,
  proactiveIntervalMinutes: 2,
};
