import { LogBuffer } from "./LogBuffer.js";
import type { LogClientConfig, LogEntry, LogLevel } from "./types.js";

export class LogClient {
  private readonly buffer: LogBuffer;
  private readonly timer: NodeJS.Timeout;

  constructor(private readonly config: LogClientConfig) {
    const bufferSize = config.bufferSize ?? 20;
    const flushIntervalMs = config.flushIntervalMs ?? 5000;

    this.buffer = new LogBuffer(bufferSize);
    this.timer = setInterval(() => void this.flush(), flushIntervalMs);
    this.timer.unref(); // Doesn't keep the host app alive on exit
  }

  public info(message: string, metadata?: Record<string, unknown>): void {
    this.enqueue("info", message, metadata);
  }

  public warn(message: string, metadata?: Record<string, unknown>): void {
    this.enqueue("warn", message, metadata);
  }

  public error(message: string, metadata?: Record<string, unknown>): void {
    this.enqueue("error", message, metadata);
  }

  public fatal(message: string, metadata?: Record<string, unknown>): void {
    this.enqueue("fatal", message, metadata);
  }

  private enqueue(
    level: LogLevel,
    message: string,
    metadata?: Record<string, unknown>
  ): void {
    const entry: LogEntry = {
      level,
      message,
      timestamp: new Date().toISOString(),
      metadata,
    };

    const isFull = this.buffer.add(entry);
    // Flush immediately if buffer is full OR if it's a fatal crash
    if (isFull || level === "fatal") {
      void this.flush();
    }
  }

  public async flush(): Promise<void> {
    if (this.buffer.isEmpty()) return;
    const batch = this.buffer.drain();

    try {
      await fetch(this.config.endpointUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": this.config.apiKey,
        },
        body: JSON.stringify({
          appId: this.config.appId,
          logs: batch,
        }),
      });
    } catch {
      // Never crash the host app if the logging server is unreachable
    }
  }

  public async shutdown(): Promise<void> {
    clearInterval(this.timer);
    await this.flush();
  }
}