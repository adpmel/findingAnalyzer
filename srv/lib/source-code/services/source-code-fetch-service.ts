import type { SourceCodeReader } from "../reader/source-code-reader";
import type { FindingBusinessKey, FindingsSourceRepository } from "../repository/findings-source-repository";
import type { SourceCodeSnapshotRepository } from "../repository/source-code-snapshot-repository";

export type FetchSourceCodeResult = {
  readonly snapshotID: string;
  readonly objectType: string;
  readonly objectName: string;
  readonly sourceLength: number;
};

type SourceCodeFetchServiceDependencies = {
  readonly findingsRepository: FindingsSourceRepository;
  readonly snapshotRepository: SourceCodeSnapshotRepository;
  readonly reader: SourceCodeReader;
};

/**
 * Application service that retrieves current SAP source code for a finding and
 * stores a snapshot in persistence.
 */
export class SourceCodeFetchService {
  public constructor(private readonly dependencies: SourceCodeFetchServiceDependencies) {}

  public async fetchForFinding(key: FindingBusinessKey): Promise<FetchSourceCodeResult> {
    if (
      key.objectType.trim().length === 0
      || key.objectName.trim().length === 0
      || key.noteNumber.trim().length === 0
      || key.checkClass.trim().length === 0
      || key.messageId.trim().length === 0
    ) {
      throw new Error("Finding business key is required.");
    }

    const finding = await this.dependencies.findingsRepository.findTargetByKey(key);
    if (finding === null) {
      throw new Error(`Finding '${key.objectType}/${key.objectName}/${key.noteNumber}/${key.messageId}' was not found.`);
    }

    const sapObject = await this.dependencies.reader.readSource(finding.objectType, finding.objectName);
    if (sapObject === null) {
      throw new Error(`Source code for ${finding.objectType} ${finding.objectName} could not be retrieved.`);
    }

    const snapshot = await this.dependencies.snapshotRepository.saveSuccess(finding, sapObject, "manual");

    return {
      snapshotID: snapshot.ID,
      objectType: snapshot.objectType,
      objectName: snapshot.objectName,
      sourceLength: snapshot.sourceCode.length
    };
  }
}
