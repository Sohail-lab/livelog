import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import type {
  IAITriageService,
  StoredLog,
  TriageReport,
} from "../interfaces/index.js";

const TriageSchema = z.object({
  severity: z.enum(["critical", "high", "medium"]),
  rootCause: z.string(),
  suggestedFix: z.string(),
});

export class AITriageService implements IAITriageService {
  private readonly ai: GoogleGenAI;

  constructor(apiKey: string) {
    this.ai = new GoogleGenAI({ apiKey });
  }

  public async analyze(
    appId: string,
    errorLog: StoredLog,
    context: StoredLog[]
  ): Promise<TriageReport | null> {
    const formattedContext = context
      .map((l) => `[${l.timestamp}] [${l.level.toUpperCase()}] ${l.message}`)
      .join("\n");

    const prompt = `You are a backend reliability engineer. Analyze this application error and return ONLY valid JSON matching:
{"severity":"critical"|"high"|"medium","rootCause":"1-2 sentences","suggestedFix":"concise next step or command"}

Application: ${appId}
Trigger Error: [${errorLog.level.toUpperCase()}] ${errorLog.message}
Metadata: ${JSON.stringify(errorLog.metadata ?? {})}

Recent Logs:
${formattedContext}`;

    try {
      const response = await this.ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: prompt,
        config: { responseMimeType: "application/json" },
      });

      const parsed = JSON.parse(response.text ?? "{}");
      return TriageSchema.parse(parsed);
    } catch (err) {
      console.error("[AITriageService] Analysis failed, using raw fallback:", err);
      return null;
    }
  }
}