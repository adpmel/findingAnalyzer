import type { FindingOccurrenceRecord } from "./finding-occurrence-record";
import type { FindingRecord } from "./finding-record";
import type { NoteRecord } from "../../notes/model/note-record";

export type FindingImportRecord = {
  readonly finding: FindingRecord;
  readonly occurrence: FindingOccurrenceRecord;
  readonly note: NoteRecord;
};
