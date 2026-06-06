import type { FindingBusinessKey } from "../repository/findings-source-repository";
import type { CorrectedCodeRepository } from "../repository/corrected-code-repository";
import type { SourceCodeSnapshotRepository } from "../repository/source-code-snapshot-repository";
import type { SourceCodeWriter } from "../writer/source-code-writer";

export type SaveCorrectionResult = {
  readonly snapshotID: string;
  readonly originalSnapshotID: string;
  readonly objectType: string;
  readonly objectName: string;
  readonly sourceLength: number;
  readonly activationStatus: string;
  readonly activationError: string | null;
};

type SaveCorrectionServiceDependencies = {
  readonly correctedCodeRepository: CorrectedCodeRepository;
  readonly snapshotRepository: SourceCodeSnapshotRepository;
  readonly writer: SourceCodeWriter;
};

/**
 * Application service that writes the accepted corrected code back through ADT.
 */
export class SaveCorrectionService {
  public constructor(private readonly dependencies: SaveCorrectionServiceDependencies) {}

  public async saveCorrection(key: FindingBusinessKey): Promise<SaveCorrectionResult> {
    const finding = await this.dependencies.correctedCodeRepository.findByKey(key);
    if (finding === null) {
      throw new Error(`Finding '${key.objectType}/${key.objectName}/${key.noteNumber}/${key.messageId}' was not found.`);
    }

    if (finding.correctedCode === null || finding.correctedCode.trim().length === 0) {
      throw new Error(`Finding '${key.objectType}/${key.objectName}/${key.noteNumber}/${key.messageId}' has no corrected code to save.`);
    }

    return this.applyCorrection(finding);
  }

  public async applyProposalCorrection(proposalID: string): Promise<SaveCorrectionResult> {
    const finding = await this.dependencies.correctedCodeRepository.findProposalByID(proposalID);
    if (finding === null) {
      throw new Error(`Correction proposal '${proposalID}' was not found.`);
    }

    if (finding.correctedCode === null || finding.correctedCode.trim().length === 0) {
      throw new Error(`Correction proposal '${proposalID}' has no corrected code to apply.`);
    }

    return this.applyCorrection(finding, proposalID);
  }

  private async applyCorrection(finding: NonNullable<Awaited<ReturnType<CorrectedCodeRepository["findByKey"]>>>, proposalID?: string): Promise<SaveCorrectionResult> {
    const originalSource = await this.dependencies.writer.readSource(finding.objectType, finding.objectName);
    if (originalSource === null) {
      throw new Error(`Current source code for ${finding.objectType} ${finding.objectName} could not be retrieved before applying the correction.`);
    }

    const originalSnapshot = await this.dependencies.snapshotRepository.saveSuccess(
      {
        objectType: finding.objectType,
        objectName: finding.objectName,
        noteNumber: finding.noteNumber,
        checkClass: finding.checkClass,
        messageId: finding.messageId
      },
      {
        objectType: finding.objectType,
        objectName: finding.objectName,
        sourceCode: originalSource.sourceCode
      },
      "pre_correccion"
    );

    await this.dependencies.writer.writeSource(finding.objectType, finding.objectName, finding.correctedCode!);

    const correctionSnapshot = await this.dependencies.snapshotRepository.saveSuccess(
      {
        objectType: finding.objectType,
        objectName: finding.objectName,
        noteNumber: finding.noteNumber,
        checkClass: finding.checkClass,
        messageId: finding.messageId
      },
      {
        objectType: finding.objectType,
        objectName: finding.objectName,
        sourceCode: finding.correctedCode!
      },
      "correccion"
    );

    try {
      await this.dependencies.writer.activateSource(finding.objectType, finding.objectName);
      if (proposalID) {
        await this.dependencies.correctedCodeRepository.markProposalApplication(proposalID, "APLICADA", null);
      }

      return {
        snapshotID: correctionSnapshot.ID,
        originalSnapshotID: originalSnapshot.ID,
        objectType: correctionSnapshot.objectType,
        objectName: correctionSnapshot.objectName,
        sourceLength: correctionSnapshot.sourceCode.length,
        activationStatus: "OK",
        activationError: null
      };
    } catch (error) {
      const activationError = readErrorMessage(error);
      await this.rollbackSource(finding, originalSource.sourceCode, activationError);
      if (proposalID) {
        await this.dependencies.correctedCodeRepository.markProposalApplication(proposalID, "ERROR_ACTIVACION", activationError);
      }

      return {
        snapshotID: correctionSnapshot.ID,
        originalSnapshotID: originalSnapshot.ID,
        objectType: correctionSnapshot.objectType,
        objectName: correctionSnapshot.objectName,
        sourceLength: correctionSnapshot.sourceCode.length,
        activationStatus: "ERROR_ACTIVACION",
        activationError
      };
    }
  }

  private async rollbackSource(
    finding: NonNullable<Awaited<ReturnType<CorrectedCodeRepository["findByKey"]>>>,
    originalSourceCode: string,
    activationError: string
  ): Promise<void> {
    try {
      await this.dependencies.writer.writeSource(finding.objectType, finding.objectName, originalSourceCode);
      await this.dependencies.snapshotRepository.saveSuccess(
        {
          objectType: finding.objectType,
          objectName: finding.objectName,
          noteNumber: finding.noteNumber,
          checkClass: finding.checkClass,
          messageId: finding.messageId
        },
        {
          objectType: finding.objectType,
          objectName: finding.objectName,
          sourceCode: originalSourceCode
        },
        "rollback"
      );
    } catch (rollbackError) {
      throw new Error(`Activation failed and rollback could not be written. Activation error: ${activationError}. Rollback error: ${readErrorMessage(rollbackError)}`);
    }
  }
}

function readErrorMessage(error: unknown): string {
  return error instanceof Error && error.message ? error.message : "unknown error";
}
