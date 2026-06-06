import type CdsRuntime from "@sap/cds";
import type { FindingOccurrenceRecord } from "../model/finding-occurrence-record";
import type { FindingRecord } from "../model/finding-record";

export type FindingsUpsertResult = {
  readonly findings: number;
  readonly occurrences: number;
};

export interface FindingsRepository {
  upsertMany(findings: FindingRecord[], occurrences: FindingOccurrenceRecord[]): Promise<FindingsUpsertResult>;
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
  public async upsertMany(findings: FindingRecord[], occurrences: FindingOccurrenceRecord[]): Promise<FindingsUpsertResult> {
    const { Findings, FindingOccurrences } = this.dependencies.cds.entities("finding.analyzer");

    if (findings.length > 0) {
      await this.dependencies.cds.ql.UPSERT.into(Findings).entries(findings);
    }

    if (occurrences.length > 0) {
      await this.dependencies.cds.ql.UPSERT.into(FindingOccurrences).entries(occurrences);
    }

    return {
      findings: findings.length,
      occurrences: occurrences.length
    };
  }
}
