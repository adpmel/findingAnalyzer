import type { FindingRecord } from "../model/finding-record";
import type { FindingsParser } from "../parser/findings-parser";
import type { JsonFindingSource } from "./json-finding-source";

export type FindingLoaderResult = {
  readonly findings: FindingRecord[];
  readonly skipped: number;
};

type FindingLoaderDependencies = {
  readonly jsonSource: JsonFindingSource;
  readonly parser: FindingsParser;
};

/**
 * Loads findings from an abstract JSON source and converts them into records
 * ready to be persisted.
 *
 * The loader is independent from the origin of the JSON. A source may read from
 * an OData action payload, a local file, a remote service, or any future input.
 */
export class FindingLoader {
  public constructor(private readonly dependencies: FindingLoaderDependencies) {}

  /**
   * Reads the JSON source, parses the findings and removes duplicate records by ID.
   *
   * @returns Findings to persist and number of duplicates skipped.
   */
  public async load(): Promise<FindingLoaderResult> {
    const json = await this.dependencies.jsonSource.getJson();
    const parsedFindings = this.dependencies.parser.parse(json);
    const findings = uniqueById(parsedFindings);

    return {
      findings,
      skipped: parsedFindings.length - findings.length
    };
  }
}

function uniqueById(findings: FindingRecord[]): FindingRecord[] {
  return [...new Map(findings.map((finding) => [finding.ID, finding])).values()];
}
