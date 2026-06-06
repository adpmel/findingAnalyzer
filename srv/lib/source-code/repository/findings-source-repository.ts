import type CdsRuntime from "@sap/cds";
import type { FindingSourceTarget } from "../model/sap-object";

export type FindingBusinessKey = {
  readonly objectType: string;
  readonly objectName: string;
  readonly noteNumber: string;
  readonly checkClass: string;
  readonly messageId: string;
};

export interface FindingsSourceRepository {
  findTargetByKey(key: FindingBusinessKey): Promise<FindingSourceTarget | null>;
}

type CapFindingsSourceRepositoryDependencies = {
  readonly cds: typeof CdsRuntime;
};

/**
 * Reads source-code-relevant finding data from CAP persistence.
 */
export class CapFindingsSourceRepository implements FindingsSourceRepository {
  public constructor(private readonly dependencies: CapFindingsSourceRepositoryDependencies) {}

  public async findTargetByKey(key: FindingBusinessKey): Promise<FindingSourceTarget | null> {
    const { Findings } = this.dependencies.cds.entities("finding.analyzer");
    const finding = await this.dependencies.cds.run<FindingSourceTarget | undefined>(
      this.dependencies.cds.ql.SELECT.one
        .from(Findings)
        .columns("objectType", "objectName", "noteNumber", "checkClass", "messageId")
        .where({
          objectType: key.objectType,
          objectName: key.objectName,
          noteNumber: key.noteNumber,
          checkClass: key.checkClass,
          messageId: key.messageId
        })
    );

    return finding ?? null;
  }
}
