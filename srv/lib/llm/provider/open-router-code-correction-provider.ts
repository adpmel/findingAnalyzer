import { request } from "undici";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { CodeCorrectionContext } from "../model/code-correction-context";
import type { CodeCorrectionResult } from "../model/code-correction-result";
import type { CodeCorrectionProvider } from "./code-correction-provider";

const DEFAULT_OPENROUTER_ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_CODE_CORRECTION_PROMPT_PATH = "config/prompts/code-correction.md";

type OpenRouterCodeCorrectionProviderConfig = {
  readonly endpoint: string;
  readonly apiKey: string;
  readonly model: string;
  readonly siteUrl: string | null;
  readonly appTitle: string | null;
  readonly systemPromptPath: string;
  readonly solutionComment: string | null;
};

type OpenRouterResponse = {
  readonly choices?: Array<{
    readonly message?: {
      readonly content?: unknown;
    };
  }>;
};

type OpenRouterCorrectionPayload = {
  readonly correctedCode?: unknown;
  readonly confidence?: unknown;
  readonly explanation?: unknown;
};

type ParsedOpenRouterCorrection = Omit<CodeCorrectionResult, "model" | "prompt">;

type OpenRouterMessage = {
  readonly role: "system" | "user";
  readonly content: string;
};

/**
 * OpenRouter implementation for code correction requests.
 *
 * The rest of the application depends only on CodeCorrectionProvider, so this
 * adapter is the single place that knows OpenRouter's Chat Completions shape.
 */
export class OpenRouterCodeCorrectionProvider implements CodeCorrectionProvider {
  public constructor(private readonly config: OpenRouterCodeCorrectionProviderConfig) {}

  public static buildPromptPreview(context: CodeCorrectionContext, environment: NodeJS.ProcessEnv = process.env): string {
    const promptPath = environment.CODE_CORRECTION_PROMPT_PATH?.trim() || DEFAULT_CODE_CORRECTION_PROMPT_PATH;
    const solutionComment = environment.ComentarioSolucion?.trim() || null;
    return serializePrompt(buildMessages(context, readSystemPromptFile(promptPath), solutionComment));
  }

  public static fromEnvironment(environment: NodeJS.ProcessEnv = process.env): OpenRouterCodeCorrectionProvider {
    const apiKey = environment.OPENROUTER_API_KEY;
    const model = environment.OPENROUTER_MODEL;
    const systemPromptPath = environment.CODE_CORRECTION_PROMPT_PATH?.trim() || DEFAULT_CODE_CORRECTION_PROMPT_PATH;

    if (!apiKey) {
      throw new Error("OPENROUTER_API_KEY must be configured.");
    }

    if (!model) {
      throw new Error("OPENROUTER_MODEL must be configured.");
    }

    return new OpenRouterCodeCorrectionProvider({
      endpoint: environment.OPENROUTER_ENDPOINT ?? DEFAULT_OPENROUTER_ENDPOINT,
      apiKey,
      model,
      siteUrl: environment.OPENROUTER_SITE_URL ?? null,
      appTitle: environment.OPENROUTER_APP_TITLE ?? null,
      systemPromptPath,
      solutionComment: environment.ComentarioSolucion?.trim() || null
    });
  }

  public async correctCode(context: CodeCorrectionContext): Promise<CodeCorrectionResult> {
    const messages = buildMessages(context, readSystemPromptFile(this.config.systemPromptPath), this.config.solutionComment);
    const response = await request(this.config.endpoint, {
      method: "POST",
      headers: this.buildHeaders(),
      body: JSON.stringify({
        model: this.config.model,
        messages,
        response_format: buildResponseFormat(),
        stream: false
      })
    });

    const body = (await response.body.json()) as OpenRouterResponse;
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw new Error(`OpenRouter returned HTTP ${response.statusCode}.`);
    }

    return {
      ...parseOpenRouterResponse(body),
      model: this.config.model,
      prompt: serializePrompt(messages)
    };
  }

  private buildHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      authorization: `Bearer ${this.config.apiKey}`,
      "content-type": "application/json",
      accept: "application/json"
    };

    if (this.config.siteUrl !== null) {
      headers["HTTP-Referer"] = this.config.siteUrl;
    }

    if (this.config.appTitle !== null) {
      headers["X-OpenRouter-Title"] = this.config.appTitle;
    }

    return headers;
  }
}

function buildMessages(context: CodeCorrectionContext, systemPrompt: string, solutionComment: string | null): OpenRouterMessage[] {
  return [
    {
      role: "system",
      content: systemPrompt
    },
    {
      role: "user",
      content: buildUserPrompt(context, solutionComment)
    }
  ];
}

function buildUserPrompt(context: CodeCorrectionContext, solutionComment: string | null): string {
  return [
    "Entrada:",
    buildDynamicInput(context, solutionComment)
  ].join("\n\n");
}

function buildDynamicInput(context: CodeCorrectionContext, solutionComment: string | null): string {
  return [
    renderSection("FINDING", renderFinding(context)),
    renderSection("ALCANCE DE CORRECCION", renderCorrectionScope(context)),
    renderSection("COMENTARIO SOLUCION", renderSolutionComment(solutionComment)),
    renderSection("DESCRIPCION NOTA", context.note.noteText),
    renderSection("INSTRUCCIONES ADICIONALES", context.note.knowledge),
    renderSection("CODIGO COMPLETO", context.snapshot.sourceCode),
    renderSection("EJEMPLOS", renderExamples(context.note.examples))
  ].filter((section): section is string => section !== null).join("\n\n");
}

function renderCorrectionScope(context: CodeCorrectionContext): string {
  if (context.occurrences.length === 0) {
    return [
      "No hay ocurrencias registradas.",
      "Revisa el codigo completo de forma conservadora y corrige solo el patron descrito por el finding y las instrucciones adicionales."
    ].join("\n");
  }

  return [
    "No filtres la correccion por linea concreta.",
    "Usa las ocurrencias registradas solo como evidencia de que el finding existe en este objeto.",
    "Revisa el codigo completo y corrige todas las apariciones seguras del patron descrito por el finding y las instrucciones adicionales.",
    "Si las instrucciones adicionales y los ejemplos describen una transformacion concreta aplicable, debes aplicarla a todas las apariciones seguras del patron.",
    "No corrijas otros problemas no relacionados con este finding.",
    "Si una aparicion del patron no puede corregirse con seguridad, dejala sin cambios y explicalo.",
    "",
    "Ocurrencias registradas:",
    ...context.occurrences.map((occurrence, index) => [
      `${index + 1}. sourceStartLine=${occurrence.sourceStartLine}`,
      `   messageId=${occurrence.messageId}`,
      `   checkClass=${occurrence.checkClass ?? "N/A"}`,
      `   checkMessage=${occurrence.checkMessage}`
    ].join("\n"))
  ].join("\n");
}

function renderSolutionComment(solutionComment: string | null): string | null {
  if (solutionComment === null || solutionComment.trim().length === 0) {
    return null;
  }

  return [
    `Usa el siguiente texto base para delimitar el codigo nuevo o modificado que anadas: ${solutionComment.trim()}`,
    "Esta instruccion de comentario tiene prioridad sobre cualquier regla general que limite la creacion de comentarios.",
    `Inserta antes del bloque solucionado un comentario ABAP con este formato exacto: * ${solutionComment.trim()} INICIO`,
    `Inserta despues del bloque solucionado un comentario ABAP con este formato exacto: * ${solutionComment.trim()} FIN`,
    "No envuelvas codigo existente que no hayas modificado."
  ].join("\n");
}

function renderFinding(context: CodeCorrectionContext): string {
  return JSON.stringify({
    objectType: context.findingKey.objectType,
    objectName: context.findingKey.objectName,
    noteNumber: context.findingKey.noteNumber,
    checkClass: context.findingKey.checkClass,
    messageId: context.findingKey.messageId,
    occurrences: context.occurrences.map((occurrence) => ({
      sourceStartLine: occurrence.sourceStartLine,
      messageId: occurrence.messageId,
      checkClass: occurrence.checkClass,
      checkMessage: occurrence.checkMessage
    }))
  }, null, 2);
}

function renderSection(title: string, content: string | null): string | null {
  if (content === null || content.trim().length === 0) {
    return null;
  }

  return `[${title}]\n${content}`;
}

function renderExamples(examples: CodeCorrectionContext["note"]["examples"]): string {
  return examples.map((example, index) => [
    `Ejemplo ${index + 1}:`,
    renderSection("DESCRIPCION", example.description),
    renderSection("CODIGO ANTES", example.sourceBefore),
    renderSection("CODIGO DESPUES", example.sourceAfter)
  ].filter((section): section is string => section !== null).join("\n")).join("\n\n");
}

function serializePrompt(messages: OpenRouterMessage[]): string {
  return JSON.stringify({ messages }, null, 2);
}

function readSystemPromptFile(promptPath: string): string {
  try {
    const content = readFileSync(resolve(process.cwd(), promptPath), "utf8").trim();
    if (content.length === 0) {
      throw new Error("CODE_CORRECTION_PROMPT_PATH points to an empty file.");
    }

    return content;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown prompt file error.";
    throw new Error(`Could not read code correction prompt file '${promptPath}': ${message}`);
  }
}

function buildResponseFormat(): object {
  return {
    type: "json_schema",
    json_schema: {
      name: "code_correction",
      strict: true,
      schema: {
        type: "object",
        properties: {
          correctedCode: {
            type: "string",
            description: "Full corrected source code."
          },
          confidence: {
            type: "number",
            description: "Confidence as a decimal value between 0 and 1."
          },
          explanation: {
            type: "string",
            description: "Short explanation of the applied correction."
          }
        },
        required: ["correctedCode", "confidence", "explanation"],
        additionalProperties: false
      }
    }
  };
}

function parseOpenRouterResponse(response: OpenRouterResponse): ParsedOpenRouterCorrection {
  const content = response.choices?.[0]?.message?.content;
  if (typeof content !== "string" || content.trim().length === 0) {
    throw new Error("OpenRouter response did not contain a text message.");
  }

  return parseCorrectionPayload(content);
}

function parseCorrectionPayload(content: string): ParsedOpenRouterCorrection {
  const parsed = JSON.parse(stripJsonFence(content)) as OpenRouterCorrectionPayload;
  if (typeof parsed.correctedCode !== "string" || parsed.correctedCode.trim().length === 0) {
    throw new Error("OpenRouter response must contain correctedCode.");
  }

  if (typeof parsed.confidence !== "number" || !Number.isFinite(parsed.confidence)) {
    throw new Error("OpenRouter response must contain numeric confidence.");
  }

  return {
    correctedCode: parsed.correctedCode,
    confidence: clampConfidence(parsed.confidence),
    explanation: typeof parsed.explanation === "string" ? parsed.explanation : null
  };
}

function stripJsonFence(value: string): string {
  return value.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
}

function clampConfidence(value: number): number {
  return Math.max(0, Math.min(1, value));
}
