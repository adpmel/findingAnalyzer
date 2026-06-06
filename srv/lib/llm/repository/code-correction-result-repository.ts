import type CdsRuntime from "@sap/cds";
import { randomUUID } from "node:crypto";
import type { FindingBusinessKey } from "../../source-code/repository/findings-source-repository";
import type { CodeCorrectionResult } from "../model/code-correction-result";

const STATUS_SOLUTION_PROPOSED = "Solucion propuesta";
const SOLUTION_PROPOSED_CONFIDENCE_THRESHOLD = 0.9;

export type CodeCorrectionUpdate = {
  readonly findingKey: FindingBusinessKey;
  readonly result: CodeCorrectionResult;
};

export interface CodeCorrectionResultRepository {
  saveCorrectedCode(update: CodeCorrectionUpdate): Promise<void>;
}

/**
 * Persists LLM correction results on findings.
 */
export class CapCodeCorrectionResultRepository implements CodeCorrectionResultRepository {
  public constructor(private readonly dependencies: { readonly cds: typeof CdsRuntime }) {}

  public async saveCorrectedCode(update: CodeCorrectionUpdate): Promise<void> {
    const { Findings, FindingCorrectionProposals } = this.dependencies.cds.entities("finding.analyzer");
    const findingUpdate: Record<string, unknown> = {
      correctedCode: update.result.correctedCode,
      correctionConfidence: update.result.confidence,
      correctionExplanation: update.result.explanation,
      correctionPrompt: update.result.prompt,
      correctionExecutedAt: new Date().toISOString()
    };

    if (update.result.confidence >= SOLUTION_PROPOSED_CONFIDENCE_THRESHOLD) {
      findingUpdate.status = STATUS_SOLUTION_PROPOSED;
    }

    await this.dependencies.cds.run(
      this.dependencies.cds.ql.UPDATE(Findings).set(findingUpdate).where({
        objectType: update.findingKey.objectType,
        objectName: update.findingKey.objectName,
        noteNumber: update.findingKey.noteNumber,
        checkClass: update.findingKey.checkClass,
        messageId: update.findingKey.messageId
      })
    );

    await this.dependencies.cds.ql.UPSERT.into(FindingCorrectionProposals).entries([{
      ID: randomUUID(),
      findingObjectType: update.findingKey.objectType,
      findingObjectName: update.findingKey.objectName,
      findingNoteNumber: update.findingKey.noteNumber,
      findingCheckClass: update.findingKey.checkClass,
      findingMessageId: update.findingKey.messageId,
      correctedCode: update.result.correctedCode,
      model: update.result.model,
      confidence: update.result.confidence,
      explanation: update.result.explanation,
      prompt: update.result.prompt
    }]);
  }
}
