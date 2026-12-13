import "dotenv/config";
import express from "express";
import { SqliteLogRepository } from "./repositories/SqliteLogRepository.js";
import { AITriageService } from "./services/AITriageService.js";
import { EmailAlertService } from "./services/EmailAlertService.js";
import { LogIngestionService } from "./services/LogIngestionService.js";

const app = express();
app.use(express.json({ limit: "1mb" }));

// Wire dependencies
const repo = new SqliteLogRepository();
const ai = new AITriageService(process.env.GEMINI_API_KEY!);
const mailer = new EmailAlertService();
const ingestionService = new LogIngestionService(repo, ai, mailer);

app.post("/api/logs", async (req, res) => {
  if (req.headers["x-api-key"] !== process.env.API_KEY) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const { appId, logs } = req.body;
  if (!appId || !Array.isArray(logs)) {
    return res.status(400).json({ error: "Invalid payload" });
  }

  // Acknowledge fast so the client SDK never waits on AI/email
  res.status(202).json({ accepted: logs.length });

  ingestionService.ingest(appId, logs).catch((err) => {
    console.error("[ingestion error]", err);
  });
});

app.listen(4040, () => console.log("Logging service listening on :4040"));