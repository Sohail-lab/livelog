// import mysql, { type Pool, type RowDataPacket } from "mysql2/promise";
// import type { ILogRepository, StoredLog } from "../interfaces/index.js";

// interface LogRow extends RowDataPacket {
//   app_id: string;
//   level: "info" | "warn" | "error" | "fatal";
//   message: string;
//   metadata: Record<string, unknown> | null;
//   logged_at: Date;
// }

// export class MySqlLogRepository implements ILogRepository {
//   private readonly pool: Pool;

//   constructor() {
//     this.pool = mysql.createPool({
//       host: process.env.DB_HOST ?? "localhost",
//       port: Number(process.env.DB_PORT ?? 3306),
//       user: process.env.DB_USER,
//       password: process.env.DB_PASSWORD,
//       database: process.env.DB_NAME,
//       waitForConnections: true,
//       connectionLimit: 10,
//     });
//   }

//   public async saveBatch(appId: string, logs: StoredLog[]): Promise<void> {
//     if (logs.length === 0) return;

//     const values = logs.map((log) => [
//       appId,
//       log.level,
//       log.message,
//       log.metadata ? JSON.stringify(log.metadata) : null,
//       new Date(log.timestamp),
//     ]);

//     await this.pool.query(
//       "INSERT INTO app_logs (app_id, level, message, metadata, logged_at) VALUES ?",
//       [values]
//     );
//   }

//   public async getRecentLogs(appId: string, limit: number): Promise<StoredLog[]> {
//     const [rows] = await this.pool.query<LogRow[]>(
//       `SELECT app_id, level, message, metadata, logged_at
//        FROM app_logs
//        WHERE app_id = ?
//        ORDER BY logged_at DESC
//        LIMIT ?`,
//       [appId, limit]
//     );

//     // Reverse so logs are returned in chronological order (oldest -> newest)
//     return rows.reverse().map((row) => ({
//       appId: row.app_id,
//       level: row.level,
//       message: row.message,
//       timestamp: row.logged_at.toISOString(),
//       metadata: row.metadata ?? undefined,
//     }));
//   }
// }