import { LogClient } from "../../sdk/src/LogClient.js";

const logger = new LogClient({
  appId: "expense-split-api",
  endpointUrl: "http://localhost:4040/api/logs", // Make sure server listens on 4040 (not 4000)
  apiKey: "1234",                                // Must match API_KEY in server/.env
  bufferSize: 15,
  flushIntervalMs: 10_000,
});

logger.info("Server started on port 3000");
logger.error("MySQL connection timeout", { query: "SELECT * FROM expenses" });

await logger.shutdown();
console.log("Flushed logs!");