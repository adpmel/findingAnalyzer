import type { FindingImportRecord } from "../model/finding-import-record";

export interface FindingsParser {
  parse(payload: string): FindingImportRecord[];
}
