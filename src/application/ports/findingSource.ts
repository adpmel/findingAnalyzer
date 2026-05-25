import type { Finding } from "../../domain/finding.js";

export interface FindingSource {
  load(): Promise<readonly Finding[]>;
}
