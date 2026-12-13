export interface StoredLog {
  appId: string;
  level: "info" | "warn" | "error" | "fatal";
  message: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

export interface TriageReport {
  severity: "critical" | "high" | "medium";
  rootCause: string;
  suggestedFix: string;
}

export interface ILogRepository {
  saveBatch(appId: string, logs: StoredLog[]): Promise<void>;
  getRecentLogs(appId: string, limit: number): Promise<StoredLog[]>;
}

export interface IAITriageService {
  analyze(appId: string, errorLog: StoredLog, context: StoredLog[]): Promise<TriageReport | null>;
}

export interface IAlertService {
  sendErrorAlert(
    appId: string,
    errorLog: StoredLog,
    context: StoredLog[],
    triage: TriageReport | null
  ): Promise<void>;
}