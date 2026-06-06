import cds from "@sap/cds";
import { OpenRouterCodeCorrectionProvider } from "./lib/llm/provider/open-router-code-correction-provider";
import { CapCodeCorrectionContextRepository } from "./lib/llm/repository/code-correction-context-repository";
import { CapCodeCorrectionResultRepository } from "./lib/llm/repository/code-correction-result-repository";
import { CodeCorrectionService } from "./lib/llm/services/code-correction-service";
import { CapNotesRepository } from "./lib/notes/repository/notes-repository";
import { NotConfiguredNoteTextProvider } from "./lib/notes/provider/not-configured-note-text-provider";
import { NotesEnrichmentService } from "./lib/notes/services/notes-enrichment-service";
import { AdtReaderFactory } from "./lib/source-code/adt/adt-reader-factory";
import type { FindingBusinessKey } from "./lib/source-code/repository/findings-source-repository";
import { CapCorrectedCodeRepository } from "./lib/source-code/repository/corrected-code-repository";
import { CapFindingsSourceRepository } from "./lib/source-code/repository/findings-source-repository";
import { CapSourceCodeSnapshotRepository } from "./lib/source-code/repository/source-code-snapshot-repository";
import { SaveCorrectionService } from "./lib/source-code/services/save-correction-service";
import { SourceCodeFetchService } from "./lib/source-code/services/source-code-fetch-service";

type BoundActionRequest = {
  data: Record<string, unknown>;
  headers?: Record<string, string | string[] | undefined>;
  params?: Array<Record<string, unknown>>;
  query?: unknown;
  subject?: unknown;
  notify(message: string): unknown;
  reject(status: number, message: string): never;
};

type FindingReadRow = {
  noteNumber?: unknown;
  checkClass?: unknown;
  messageId?: unknown;
  notePreviewUrl?: string;
};

type NoteBusinessKey = {
  readonly noteNumber: string;
  readonly checkClass: string;
  readonly messageId: string;
};

const STATUS_SOLVED = "Solucionado";

export = cds.service.impl(function () {
  this.after("READ", "Findings", (result: unknown, request: BoundActionRequest) => {
    const rows = Array.isArray(result) ? result : [result];
    for (const row of rows) {
      fillNotePreviewUrl(row, request);
    }
  });

  this.on("fetchNoteText", "Notes", async (request: BoundActionRequest) => {
    try {
      const noteKey = resolveNoteKey(request);
      if (noteKey === null) {
        return request.reject(400, `Note key could not be resolved. Available request keys: ${describeRequestShape(request)}.`);
      }

      const service = new NotesEnrichmentService({
        notesRepository: new CapNotesRepository({ cds }),
        noteTextProvider: new NotConfiguredNoteTextProvider()
      });

      const result = await service.fetchTextForNote(noteKey.noteNumber, noteKey.checkClass, noteKey.messageId);
      request.notify(`Texto cargado para la nota ${result.noteNumber}.`);
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected note text retrieval error.";
      return request.reject(400, message);
    }
  });

  this.on("fetchSourceCode", "Findings", async (request: BoundActionRequest) => {
    try {
      const findingKey = resolveFindingKey(request);
      if (findingKey === null) {
        return request.reject(400, `Finding key could not be resolved. Available request keys: ${describeRequestShape(request)}.`);
      }

      const service = new SourceCodeFetchService({
        findingsRepository: new CapFindingsSourceRepository({ cds }),
        snapshotRepository: new CapSourceCodeSnapshotRepository({ cds }),
        reader: new AdtReaderFactory().createFromEnvironment()
      });

      const result = await service.fetchForFinding(findingKey);
      request.notify(`Snapshot creado para ${result.objectType} ${result.objectName}.`);
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected source code retrieval error.";
      return request.reject(400, message);
    }
  });

  this.on("proposeCorrection", "Findings", async (request: BoundActionRequest) => {
    try {
      const findingKey = resolveFindingKey(request);
      if (findingKey === null) {
        return request.reject(400, `Finding key could not be resolved. Available request keys: ${describeRequestShape(request)}.`);
      }

      const service = new CodeCorrectionService({
        contextRepository: new CapCodeCorrectionContextRepository({ cds }),
        resultRepository: new CapCodeCorrectionResultRepository({ cds }),
        provider: OpenRouterCodeCorrectionProvider.fromEnvironment()
      });

      const result = await service.correctFinding(findingKey);
      request.notify(`Correccion propuesta para ${findingKey.objectType} ${findingKey.objectName}.`);
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected code correction error.";
      return request.reject(400, message);
    }
  });

  this.on("proposeCorrections", async (request: BoundActionRequest) => {
    try {
      const findingKeys = readBulkFindingKeys(request.data.keys);
      if (findingKeys.length === 0) {
        return request.reject(400, "At least one finding key is required.");
      }

      const service = createCodeCorrectionService();
      const failures: string[] = [];

      for (const findingKey of findingKeys) {
        try {
          await service.correctFinding(findingKey);
        } catch (error) {
          failures.push(`${findingKey.objectType} ${findingKey.objectName} ${findingKey.noteNumber} ${findingKey.checkClass} ${findingKey.messageId}: ${readErrorMessage(error)}`);
        }
      }

      const succeeded = findingKeys.length - failures.length;
      const message = failures.length === 0
        ? `Correcciones propuestas para ${succeeded} findings.`
        : `Correcciones propuestas para ${succeeded} findings. Fallos: ${failures.length}. ${failures.join(" | ")}`;

      request.notify(message);

      return {
        requested: findingKeys.length,
        succeeded,
        failed: failures.length,
        message
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected bulk code correction error.";
      return request.reject(400, message);
    }
  });

  this.on("previewCorrectionPrompt", "Findings", async (request: BoundActionRequest) => {
    try {
      const findingKey = resolveFindingKey(request);
      if (findingKey === null) {
        return request.reject(400, `Finding key could not be resolved. Available request keys: ${describeRequestShape(request)}.`);
      }

      const contextRepository = new CapCodeCorrectionContextRepository({ cds });
      const context = await contextRepository.getContext(findingKey);
      const prompt = OpenRouterCodeCorrectionProvider.buildPromptPreview(context);

      const { Findings } = cds.entities("finding.analyzer");
      await cds.run(
        cds.ql.UPDATE(Findings).set({
          correctionPrompt: prompt
        }).where({
          objectType: findingKey.objectType,
          objectName: findingKey.objectName,
          noteNumber: findingKey.noteNumber,
          checkClass: findingKey.checkClass,
          messageId: findingKey.messageId
        })
      );

      request.notify("Prompt generado en la seccion Prompt LLM.");

      return {
        prompt
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected prompt preview error.";
      return request.reject(400, message);
    }
  });

  this.on("saveCorrection", "Findings", async (request: BoundActionRequest) => {
    try {
      const findingKey = resolveFindingKey(request);
      if (findingKey === null) {
        return request.reject(400, `Finding key could not be resolved. Available request keys: ${describeRequestShape(request)}.`);
      }

      const adtFactory = new AdtReaderFactory();
      const service = new SaveCorrectionService({
        correctedCodeRepository: new CapCorrectedCodeRepository({ cds }),
        snapshotRepository: new CapSourceCodeSnapshotRepository({ cds }),
        writer: adtFactory.createWriterFromEnvironment()
      });

      const result = await service.saveCorrection(findingKey);
      notifyCorrectionSaveResult(request, result);
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected correction save error.";
      return request.reject(400, message);
    }
  });

  this.on("applyCorrection", "FindingCorrectionProposals", async (request: BoundActionRequest) => {
    try {
      const proposalID = resolveProposalID(request);
      if (proposalID === null) {
        return request.reject(400, `Correction proposal key could not be resolved. Available request keys: ${describeRequestShape(request)}.`);
      }

      const service = new SaveCorrectionService({
        correctedCodeRepository: new CapCorrectedCodeRepository({ cds }),
        snapshotRepository: new CapSourceCodeSnapshotRepository({ cds }),
        writer: new AdtReaderFactory().createWriterFromEnvironment()
      });

      const result = await service.applyProposalCorrection(proposalID);
      notifyCorrectionSaveResult(request, result);
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected correction application error.";
      return request.reject(400, message);
    }
  });

  this.on("markSolved", "Findings", async (request: BoundActionRequest) => {
    try {
      const findingKey = resolveFindingKey(request);
      if (findingKey === null) {
        return request.reject(400, `Finding key could not be resolved. Available request keys: ${describeRequestShape(request)}.`);
      }

      const { Findings } = cds.entities("finding.analyzer");
      await cds.run(
        cds.ql.UPDATE(Findings).set({
          status: STATUS_SOLVED
        }).where({
          objectType: findingKey.objectType,
          objectName: findingKey.objectName,
          noteNumber: findingKey.noteNumber,
          checkClass: findingKey.checkClass,
          messageId: findingKey.messageId
        })
      );

      request.notify(`Finding marcado como ${STATUS_SOLVED}.`);
      return {
        status: STATUS_SOLVED
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected status update error.";
      return request.reject(400, message);
    }
  });
});

function createCodeCorrectionService(): CodeCorrectionService {
  return new CodeCorrectionService({
    contextRepository: new CapCodeCorrectionContextRepository({ cds }),
    resultRepository: new CapCodeCorrectionResultRepository({ cds }),
    provider: OpenRouterCodeCorrectionProvider.fromEnvironment()
  });
}

function fillNotePreviewUrl(row: unknown, request: BoundActionRequest): void {
  if (
    !isRecord(row)
    || typeof row.noteNumber !== "string"
    || row.noteNumber.length === 0
    || typeof row.checkClass !== "string"
    || row.checkClass.length === 0
    || typeof row.messageId !== "string"
    || row.messageId.length === 0
  ) {
    return;
  }

  const finding = row as FindingReadRow;
  finding.notePreviewUrl = buildNotePreviewUrl(row.noteNumber, row.checkClass, row.messageId, request);
}

function buildNotePreviewUrl(noteNumber: string, checkClass: string, messageId: string, request: BoundActionRequest): string {
  return `${readRequestOrigin(request)}/$fiori-preview/FindingsService/Notes#preview-app&/Notes(noteNumber='${encodeODataStringLiteral(noteNumber)}',checkClass='${encodeODataStringLiteral(checkClass)}',messageId='${encodeODataStringLiteral(messageId)}',IsActiveEntity=true)`;
}

function encodeODataStringLiteral(value: string): string {
  return encodeURIComponent(value.replace(/'/g, "''"));
}

function readRequestOrigin(request: BoundActionRequest): string {
  const forwardedProto = readHeader(request, "x-forwarded-proto");
  const forwardedHost = readHeader(request, "x-forwarded-host");
  if (forwardedProto !== null && forwardedHost !== null) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  const host = readHeader(request, "host") ?? "localhost:4004";
  const protocol = host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https";
  return `${protocol}://${host}`;
}

function readHeader(request: BoundActionRequest, name: string): string | null {
  const headers = request.headers ?? {};
  const value = headers[name] ?? headers[name.toLowerCase()];
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }

  return typeof value === "string" && value.length > 0 ? value : null;
}

function resolveNoteKey(request: BoundActionRequest): NoteBusinessKey | null {
  const fromParams = request.params?.map((entry) => readNoteKey(entry)).find((value) => value !== null);
  if (fromParams) {
    return fromParams;
  }

  const fromData = readNoteKey(request.data);
  if (fromData) {
    return fromData;
  }

  const input = request.data.in;
  if (isRecord(input)) {
    const fromInput = readNoteKey(input);
    if (fromInput) {
      return fromInput;
    }
  }

  return findNoteKeyInCqn(request.subject) ?? findNoteKeyInCqn(request.query);
}

function resolveFindingKey(request: BoundActionRequest): FindingBusinessKey | null {
  const fromParams = request.params?.map((entry) => readBusinessKey(entry)).find((value) => value !== null);
  if (fromParams) {
    return fromParams;
  }

  const fromData = readBusinessKey(request.data);
  if (fromData) {
    return fromData;
  }

  const input = request.data.in;
  if (isRecord(input)) {
    const fromInput = readBusinessKey(input);
    if (fromInput) {
      return fromInput;
    }
  }

  return findKeyInCqn(request.subject) ?? findKeyInCqn(request.query);
}

function resolveProposalID(request: BoundActionRequest): string | null {
  const fromParams = request.params?.map((entry) => readStringProperty(entry, "ID")).find((value) => value !== null);
  if (fromParams) {
    return fromParams;
  }

  const fromData = readStringProperty(request.data, "ID");
  if (fromData) {
    return fromData;
  }

  const input = request.data.in;
  if (isRecord(input)) {
    const fromInput = readStringProperty(input, "ID");
    if (fromInput) {
      return fromInput;
    }
  }

  return findStringPropertyInCqn(request.subject, "ID") ?? findStringPropertyInCqn(request.query, "ID");
}

function readBulkFindingKeys(value: unknown): FindingBusinessKey[] {
  const parsed = typeof value === "string" ? JSON.parse(value) as unknown : value;
  if (!Array.isArray(parsed)) {
    throw new Error("keys must be a JSON array.");
  }

  const keys = parsed.map((entry) => {
    if (!isRecord(entry)) {
      throw new Error("Every key must be an object.");
    }

    const key = readBusinessKey(entry);
    if (key === null) {
      throw new Error("Every key must contain objectType, objectName, noteNumber, checkClass and messageId.");
    }

    return key;
  });

  return deduplicateFindingKeys(keys);
}

function notifyCorrectionSaveResult(request: BoundActionRequest, result: {
  readonly objectType: string;
  readonly objectName: string;
  readonly activationStatus: string;
  readonly activationError: string | null;
}): void {
  if (result.activationStatus === "OK") {
    request.notify(`Correccion guardada y activada para ${result.objectType} ${result.objectName}.`);
    return;
  }

  request.notify(`La correccion se escribio pero fallo la activacion; se restauro el codigo anterior. Error: ${result.activationError ?? "sin detalle"}`);
}

function deduplicateFindingKeys(keys: FindingBusinessKey[]): FindingBusinessKey[] {
  const seen = new Set<string>();
  const uniqueKeys: FindingBusinessKey[] = [];

  for (const key of keys) {
    const fingerprint = `${key.objectType}\u0000${key.objectName}\u0000${key.noteNumber}\u0000${key.checkClass}\u0000${key.messageId}`;
    if (!seen.has(fingerprint)) {
      seen.add(fingerprint);
      uniqueKeys.push(key);
    }
  }

  return uniqueKeys;
}

function readErrorMessage(error: unknown): string {
  return error instanceof Error && error.message ? error.message : "unknown error";
}

function readStringProperty(record: Record<string, unknown>, propertyName: string): string | null {
  const value = record[propertyName];
  return typeof value === "string" && value.length > 0 ? value : null;
}

function readNoteKey(record: Record<string, unknown>): NoteBusinessKey | null {
  const noteNumber = readStringProperty(record, "noteNumber");
  const checkClass = readStringProperty(record, "checkClass");
  const messageId = readStringProperty(record, "messageId");

  return noteNumber !== null && checkClass !== null && messageId !== null ? { noteNumber, checkClass, messageId } : null;
}

function readBusinessKey(record: Record<string, unknown>): FindingBusinessKey | null {
  const objectType = readStringProperty(record, "objectType");
  const objectName = readStringProperty(record, "objectName");
  const noteNumber = readStringProperty(record, "noteNumber");
  const checkClass = readStringProperty(record, "checkClass");
  const messageId = readStringProperty(record, "messageId");

  if (objectType === null || objectName === null || noteNumber === null || checkClass === null || messageId === null) {
    return null;
  }

  return { objectType, objectName, noteNumber, checkClass, messageId };
}

function findKeyInCqn(value: unknown): FindingBusinessKey | null {
  if (Array.isArray(value)) {
    for (const entry of value) {
      const result = findKeyInCqn(entry);
      if (result !== null) {
        return result;
      }
    }
    return null;
  }

  if (!isRecord(value)) {
    return null;
  }

  const directKey = readBusinessKey(value);
  if (directKey !== null) {
    return directKey;
  }

  if (Array.isArray(value.ref)) {
    for (const refEntry of value.ref) {
      if (isRecord(refEntry)) {
        const whereKey = readKeyFromWhere(refEntry.where);
        if (whereKey !== null) {
          return whereKey;
        }
      }
    }
  }

  for (const nestedValue of Object.values(value)) {
    const result = findKeyInCqn(nestedValue);
    if (result !== null) {
      return result;
    }
  }

  return null;
}

function findStringPropertyInCqn(value: unknown, propertyName: string): string | null {
  if (Array.isArray(value)) {
    for (const entry of value) {
      const result = findStringPropertyInCqn(entry, propertyName);
      if (result !== null) {
        return result;
      }
    }
    return null;
  }

  if (!isRecord(value)) {
    return null;
  }

  const directValue = readStringProperty(value, propertyName);
  if (directValue !== null) {
    return directValue;
  }

  if (Array.isArray(value.ref)) {
    for (const refEntry of value.ref) {
      if (isRecord(refEntry)) {
        const whereValue = readStringFromWhere(refEntry.where, propertyName);
        if (whereValue !== null) {
          return whereValue;
        }
      }
    }
  }

  for (const nestedValue of Object.values(value)) {
    const result = findStringPropertyInCqn(nestedValue, propertyName);
    if (result !== null) {
      return result;
    }
  }

  return null;
}

function findNoteKeyInCqn(value: unknown): NoteBusinessKey | null {
  const noteNumber = findStringPropertyInCqn(value, "noteNumber");
  const checkClass = findStringPropertyInCqn(value, "checkClass");
  const messageId = findStringPropertyInCqn(value, "messageId");

  return noteNumber !== null && checkClass !== null && messageId !== null ? { noteNumber, checkClass, messageId } : null;
}

function readKeyFromWhere(where: unknown): FindingBusinessKey | null {
  if (!Array.isArray(where)) {
    return null;
  }

  const keyParts: MutableFindingBusinessKey = {};
  for (let index = 0; index < where.length; index += 1) {
    const token = where[index];
    if (!isRecord(token) || !Array.isArray(token.ref)) {
      continue;
    }

    const propertyName = token.ref[0];
    if (!isFindingKeyProperty(propertyName)) {
      continue;
    }

    const valueToken = where[index + 2];
    if (isRecord(valueToken) && typeof valueToken.val === "string") {
      keyParts[propertyName] = valueToken.val;
    }
  }

  return keyParts.objectType && keyParts.objectName && keyParts.noteNumber && keyParts.checkClass && keyParts.messageId
    ? {
        objectType: keyParts.objectType,
        objectName: keyParts.objectName,
        noteNumber: keyParts.noteNumber,
        checkClass: keyParts.checkClass,
        messageId: keyParts.messageId
      }
    : null;
}

function readStringFromWhere(where: unknown, propertyName: string): string | null {
  if (!Array.isArray(where)) {
    return null;
  }

  for (let index = 0; index < where.length; index += 1) {
    const token = where[index];
    if (!isRecord(token) || !Array.isArray(token.ref) || token.ref[0] !== propertyName) {
      continue;
    }

    const valueToken = where[index + 2];
    if (isRecord(valueToken) && typeof valueToken.val === "string") {
      return valueToken.val;
    }
  }

  return null;
}

function describeRequestShape(request: BoundActionRequest): string {
  return JSON.stringify({
    data: Object.keys(request.data ?? {}),
    params: request.params?.map((entry) => Object.keys(entry)) ?? [],
    hasSubject: request.subject !== undefined,
    hasQuery: request.query !== undefined
  });
}

function isFindingKeyProperty(value: unknown): value is keyof FindingBusinessKey {
  return value === "objectType" || value === "objectName" || value === "noteNumber" || value === "checkClass" || value === "messageId";
}

type MutableFindingBusinessKey = {
  -readonly [Property in keyof FindingBusinessKey]?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
