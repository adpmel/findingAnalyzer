import type { Finding } from "../../domain/finding.js";

export interface FindingRepository {
  replaceAll(findings: readonly Finding[]): Promise<void>;
  findAll(): Promise<readonly Finding[]>;
}
