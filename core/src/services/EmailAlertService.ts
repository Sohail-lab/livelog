import nodemailer, { type Transporter } from "nodemailer";
import type {
  IAlertService,
  StoredLog,
  TriageReport,
} from "../interfaces/index.js";

export class EmailAlertService implements IAlertService {
  private readonly transporter: Transporter;
  private readonly fromAddress: string;
  private readonly toAddress: string;

  constructor() {
    const port = Number(process.env.SMTP_PORT ?? 465);
    this.fromAddress = process.env.SMTP_USER ?? "";
    this.toAddress = process.env.ALERT_TO ?? "";

    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  public async sendErrorAlert(
    appId: string,
    errorLog: StoredLog,
    context: StoredLog[],
    triage: TriageReport | null
  ): Promise<void> {
    const severity = triage ? triage.severity.toUpperCase() : "RAW ALERT";

    const logBlock = context
      .map((l) => `[${l.timestamp}] [${l.level.toUpperCase()}] ${l.message}`)
      .join("\n");

    const body = `
Application: ${appId}
Time:        ${errorLog.timestamp}
Severity:    ${severity}

=== EXACT ERROR ===
[${errorLog.level.toUpperCase()}] ${errorLog.message}
${errorLog.metadata ? `Metadata: ${JSON.stringify(errorLog.metadata, null, 2)}` : ""}

=== AI TRIAGE ===
Root Cause:    ${triage?.rootCause ?? "Unavailable (LLM fallback)"}
Suggested Fix: ${triage?.suggestedFix ?? "Inspect application logs and recent deployments."}

=== RECENT LOGS (LAST ${context.length}) ===
${logBlock}
`.trim();

    await this.transporter.sendMail({
      from: `"LogSentinel" <${this.fromAddress}>`,
      to: this.toAddress,
      subject: `[${severity}] ${appId}: ${errorLog.message.slice(0, 70)}`,
      text: body,
    });
  }
}