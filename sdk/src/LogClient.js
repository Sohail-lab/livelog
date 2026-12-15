import { LogBuffer } from "./LogBuffer.js";
export class LogClient {
    config;
    buffer;
    timer;
    constructor(config) {
        this.config = config;
        const bufferSize = config.bufferSize ?? 1;
        const flushIntervalMs = config.flushIntervalMs ?? 1000;
        this.buffer = new LogBuffer(bufferSize);
        this.timer = setInterval(() => void this.flush(), flushIntervalMs);
        this.timer.unref(); // Doesn't keep the host app alive on exit
    }
    info(message, metadata) {
        this.enqueue("info", message, metadata);
    }
    warn(message, metadata) {
        this.enqueue("warn", message, metadata);
    }
    error(message, metadata) {
        this.enqueue("error", message, metadata);
    }
    fatal(message, metadata) {
        this.enqueue("fatal", message, metadata);
    }
    enqueue(level, message, metadata) {
        const entry = {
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
    async flush() {
        if (this.buffer.isEmpty())
            return;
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
        }
        catch {
            // Never crash the host app if the logging server is unreachable
        }
    }
    async shutdown() {
        clearInterval(this.timer);
        await this.flush();
    }
}
