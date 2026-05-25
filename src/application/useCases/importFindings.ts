import type { Finding } from "../../domain/finding.js";
import type { FindingRepository } from "../ports/findingRepository.js";
import type { FindingSource } from "../ports/findingSource.js";

export type ImportFindingsResult = {
  readonly imported: number;
};

export class ImportFindings {
  public constructor(private readonly repository: FindingRepository) {}

  public async execute(source: FindingSource): Promise<ImportFindingsResult> {
    const findings = await source.load();
    const uniqueFindings = deduplicateById(findings);
    await this.repository.replaceAll(uniqueFindings);

    return { imported: uniqueFindings.length };
  }
}

function deduplicateById(findings: readonly Finding[]): Finding[] {
  return Array.from(new Map(findings.map((finding) => [finding.id, finding])).values());
}
