import type { Finding, FindingPriority, FindingSummary } from "../../domain/finding.js";
import type { FindingRepository } from "../ports/findingRepository.js";

export type ListFindingsResult = {
  readonly findings: readonly Finding[];
  readonly summary: FindingSummary;
};

export class ListFindings {
  public constructor(private readonly repository: FindingRepository) {}

  public async execute(): Promise<ListFindingsResult> {
    const findings = await this.repository.findAll();

    return {
      findings,
      summary: summarize(findings)
    };
  }
}

function summarize(findings: readonly Finding[]): FindingSummary {
  const byPriority: Record<FindingPriority, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0
  };

  for (const finding of findings) {
    byPriority[finding.priority] += 1;
  }

  return {
    total: findings.length,
    byPriority
  };
}
