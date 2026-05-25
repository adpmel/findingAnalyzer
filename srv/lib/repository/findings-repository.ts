import type CdsRuntime from "@sap/cds";
import type { FindingRecord } from "../model/finding-record";

export interface FindingsRepository {
  upsertMany(findings: FindingRecord[]): Promise<number>;
}

type CapFindingsRepositoryDependencies = {
  readonly cds: typeof CdsRuntime;
};

/**
 * Repository responsible for persistence operations over findings using CAP.
 *
 * The rest of the application does not depend on CAP query details. If the
 * persistence strategy changes, this class is the boundary to replace.
 */
export class CapFindingsRepository implements FindingsRepository {
  public constructor(private readonly dependencies: CapFindingsRepositoryDependencies) {}

  /**
   * Inserts or updates findings using their key fields.
   *
   * @param findings Finding records compatible with `finding.analyzer.Findings`.
   * @returns Number of records sent to persistence.
   */
  public async upsertMany(findings: FindingRecord[]): Promise<number> {
    if (findings.length === 0) {
      return 0;
    }

    const { Findings } = this.dependencies.cds.entities("finding.analyzer");
    await this.dependencies.cds.ql.UPSERT.into(Findings).entries(findings);

    return findings.length;
  }
}
