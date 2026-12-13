import Database, { type Database as SqliteDatabase } from "better-sqlite3";
import type { ILogRepository, StoredLog } from "../interfaces/index.js";

interface LogRow {
  app_id: string;
  level: "info" | "warn" | "error" | "fatal";
  message: string;
  metadata: string | null;
  logged_at: string;
}

export class SqliteLogRepository implements ILogRepository {
  private readonly db: SqliteDatabase;
  private readonly insertStmt;
  private readonly selectRecentStmt;

  constructor(dbPath = process.env.DB_PATH ?? "./logs.db") {
    this.db = new Database(dbPath);
    this.db.pragma("journal_mode = WAL"); // Better concurrent read/write performance
    this.initSchema();

    this.insertStmt = this.db.prepare(
      `INSERT INTO app_logs (app_id, level, message, metadata, logged_at)
       VALUES (?, ?, ?, ?, ?)`
    );

    this.selectRecentStmt = this.db.prepare(
      `SELECT app_id, level, message, metadata, logged_at
       FROM app_logs
       WHERE app_id = ?
       ORDER BY logged_at DESC
       LIMIT ?`
    );
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS app_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        app_id TEXT NOT NULL,
        level TEXT NOT NULL CHECK (level IN ('info', 'warn', 'error', 'fatal')),
        message TEXT NOT NULL,
        metadata TEXT,
        logged_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_app_time
        ON app_logs (app_id, logged_at DESC);
    `);
  }

  public async saveBatch(appId: string, logs: StoredLog[]): Promise<void> {
    if (logs.length === 0) return;

    const insertMany = this.db.transaction((batch: StoredLog[]) => {
      for (const log of batch) {
        this.insertStmt.run(
          appId,
          log.level,
          log.message,
          log.metadata ? JSON.stringify(log.metadata) : null,
          new Date(log.timestamp).toISOString()
        );
      }
    });

    insertMany(logs);
  }

  public async getRecentLogs(appId: string, limit: number): Promise<StoredLog[]> {
    const rows = this.selectRecentStmt.all(appId, limit) as LogRow[];

    // Reverse so logs are returned in chronological order (oldest -> newest)
    return rows.reverse().map((row) => ({
      appId: row.app_id,
      level: row.level,
      message: row.message,
      timestamp: row.logged_at,
      metadata: row.metadata ? JSON.parse(row.metadata) : undefined,
    }));
  }
}