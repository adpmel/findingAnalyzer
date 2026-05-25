import type { Finding } from "../../domain/finding.js";
import type { FindingRepository } from "../../application/ports/findingRepository.js";

export class InMemoryFindingRepository implements FindingRepository {
  private findings: Finding[] = [];

  public async replaceAll(findings: readonly Finding[]): Promise<void> {
    this.findings = [...findings];
  }

  public async findAll(): Promise<readonly Finding[]> {
    return [...this.findings];
  }
}
