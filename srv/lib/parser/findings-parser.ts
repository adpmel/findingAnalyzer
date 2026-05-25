import type { FindingRecord } from "../model/finding-record";

export interface FindingsParser {
  parse(payload: string): FindingRecord[];
}
