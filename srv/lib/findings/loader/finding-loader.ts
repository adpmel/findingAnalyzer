import type { FindingOccurrenceRecord } from "../model/finding-occurrence-record";
import type { FindingRecord } from "../model/finding-record";
import type { NoteRecord } from "../../notes/model/note-record";
import type { FindingsParser } from "../parser/findings-parser";
import type { JsonFindingSource } from "./json-finding-source";

export type FindingLoaderResult = {
  readonly notes: NoteRecord[];
  readonly findings: FindingRecord[];
  readonly occurrences: FindingOccurrenceRecord[];
  readonly skippedNotes: number;
  readonly skippedFindings: number;
  readonly skippedOccurrences: number;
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
   * Reads the JSON source, parses the findings and removes duplicate records by business key.
   *
   * @returns Findings to persist and number of duplicates skipped.
   */
  public async load(): Promise<FindingLoaderResult> {
    const json = await this.dependencies.jsonSource.getJson();
    const parsedRecords = this.dependencies.parser.parse(json);
    const notes = uniqueNotesByNumber(parsedRecords.map((record) => record.note));
    const findings = uniqueFindingsByBusinessKey(parsedRecords.map((record) => record.finding));
    const occurrences = uniqueOccurrencesByBusinessKey(parsedRecords.map((record) => record.occurrence));

    return {
      notes,
      findings,
      occurrences,
      skippedNotes: parsedRecords.length - notes.length,
      skippedFindings: parsedRecords.length - findings.length,
      skippedOccurrences: parsedRecords.length - occurrences.length
    };
  }
}

function uniqueNotesByNumber(notes: NoteRecord[]): NoteRecord[] {
  return [...new Map(notes.map((note) => [`${note.noteNumber}\u0000${note.checkClass}\u0000${note.messageId}`, note])).values()];
}

function uniqueFindingsByBusinessKey(findings: FindingRecord[]): FindingRecord[] {
  return [...new Map(findings.map((finding) => [businessKey(finding), finding])).values()];
}

function businessKey(finding: FindingRecord): string {
  return `${finding.objectType}\u0000${finding.objectName}\u0000${finding.noteNumber}\u0000${finding.checkClass}\u0000${finding.messageId}`;
}

function uniqueOccurrencesByBusinessKey(occurrences: FindingOccurrenceRecord[]): FindingOccurrenceRecord[] {
  return [...new Map(occurrences.map((occurrence) => [occurrenceKey(occurrence), occurrence])).values()];
}

function occurrenceKey(occurrence: FindingOccurrenceRecord): string {
  return [
    occurrence.findingObjectType,
    occurrence.findingObjectName,
    occurrence.findingNoteNumber,
    occurrence.findingCheckClass,
    occurrence.sourceStartLine,
    occurrence.messageId
  ].join("\u0000");
}
