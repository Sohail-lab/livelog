import type {
  IAITriageService,
  IAlertService,
  ILogRepository,
  StoredLog,
} from "../interfaces/index.js";

export class LogIngestionService {
  constructor(
    private readonly repo: ILogRepository,
    private readonly ai: IAITriageService,
    private readonly mailer: IAlertService
  ) {}

  public async ingest(appId: string, logs: StoredLog[]): Promise<void> {
    if (logs.length === 0) return;

    // 1. Always store all incoming logs per application
    await this.repo.saveBatch(appId, logs);

    // 2. Check if this batch contains any error/fatal logs
    const firstError = logs.find((l) => l.level === "error" || l.level === "fatal");
    if (!firstError) return;

    // 3. Pull recent logs for this app to give context, run AI triage, and email immediately
    const recentContext = await this.repo.getRecentLogs(appId, 30);
    const triage = await this.ai.analyze(appId, firstError, recentContext);
    await this.mailer.sendErrorAlert(appId, firstError, recentContext, triage);
  }
}