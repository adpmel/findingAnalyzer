import cds from "@sap/cds";
import { randomUUID } from "node:crypto";
import type CdsRuntime from "@sap/cds";
import type { FindingSourceTarget, SapObject, SourceCodeSnapshot, SourceCodeSnapshotType } from "../model/sap-object";

export interface SourceCodeSnapshotRepository {
  saveSuccess(finding: FindingSourceTarget, sapObject: SapObject, snapshotType: SourceCodeSnapshotType): Promise<SourceCodeSnapshot>;
}

type CapSourceCodeSnapshotRepositoryDependencies = {
  readonly cds: typeof CdsRuntime;
};

/**
 * Stores source code snapshots obtained from ADT.
 */
export class CapSourceCodeSnapshotRepository implements SourceCodeSnapshotRepository {
  public constructor(private readonly dependencies: CapSourceCodeSnapshotRepositoryDependencies) {}

  public async saveSuccess(finding: FindingSourceTarget, sapObject: SapObject, snapshotType: SourceCodeSnapshotType): Promise<SourceCodeSnapshot> {
    const snapshot: SourceCodeSnapshot = {
      ID: randomUUID(),
      findingObjectType: finding.objectType,
      findingObjectName: finding.objectName,
      findingNoteNumber: finding.noteNumber,
      findingCheckClass: finding.checkClass,
      findingMessageId: finding.messageId,
      snapshotType,
      objectType: sapObject.objectType,
      objectName: sapObject.objectName,
      sourceCode: sapObject.sourceCode,
      fetchedAt: new Date().toISOString(),
      status: "SUCCESS",
      errorMessage: null
    };

    const { FindingSourceSnapshots } = this.dependencies.cds.entities("finding.analyzer");
    await cds.ql.UPSERT.into(FindingSourceSnapshots).entries([snapshot]);

    return snapshot;
  }
}
