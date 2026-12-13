export type LogLevel = "info" | "warn" | "error" | "fatal";

export interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: string;
  metadata?: Record<string, unknown> | undefined;
}

export interface LogClientConfig {
  appId: string;
  endpointUrl: string;
  apiKey: string;
  bufferSize?: number;
  flushIntervalMs?: number;
}