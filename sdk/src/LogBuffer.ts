import type { LogEntry } from "./types.js";

export class LogBuffer {
  private items: LogEntry[] = [];

  constructor(private readonly maxSize: number) {}

  public add(entry: LogEntry): boolean {
    this.items.push(entry);
    return this.items.length >= this.maxSize;
  }

  public drain(): LogEntry[] {
    if (this.items.length === 0) return [];
    const batch = this.items;
    this.items = [];
    return batch;
  }

  public isEmpty(): boolean {
    return this.items.length === 0;
  }
}