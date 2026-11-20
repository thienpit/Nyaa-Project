export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, any>;
}

export interface PendingToolAction {
  id: string;
  toolName: string;
  parameters: Record<string, any>;
  description: string;
  dangerLevel: "low" | "medium" | "high";
  requiresConfirmation: boolean;
}

export interface SystemStats {
  cpu_usage: number;
  total_memory_mb: number;
  used_memory_mb: number;
  free_memory_mb: number;
  memory_usage_percent: number;
  os_name: string;
}
