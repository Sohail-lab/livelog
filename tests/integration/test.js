import { LogClient } from "../../sdk/src/LogClient.js";
const logger = new LogClient({
    appId: "expense-split-api",
    endpointUrl: "http://localhost:4040/api/logs",
    apiKey: "1234",
    bufferSize: 1,
    flushIntervalMs: 5000,
});
for (let i = 0; i < 1; i++)
    logger.info("Server started on port 3000 - i");
logger.error("MySQL connection timeout", { query: "SELECT * FROM expenses" });
// await logger.shutdown();
console.log("Flushed logs!");
