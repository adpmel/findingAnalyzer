import type { FindingBusinessKey } from "../../source-code/repository/findings-source-repository";

export type FindingOccurrenceContext = {
  readonly sourceStartLine: number;
  readonly messageId: string;
  readonly checkClass: string | null;
  readonly checkMessage: string;
};

export type NoteExampleContext = {
  readonly description: string | null;
  readonly sourceBefore: string | null;
  readonly sourceAfter: string | null;
};

export type NoteLlmContext = {
  readonly noteNumber: string;
  readonly checkClass: string;
  readonly messageId: string;
  readonly title: string | null;
  readonly noteUrl: string | null;
  readonly noteText: string | null;
  readonly knowledge: string | null;
  readonly examples: NoteExampleContext[];
};

export type SourceSnapshotContext = {
  readonly ID: string;
  readonly sourceCode: string;
  readonly fetchedAt: string;
};

export type CodeCorrectionContext = {
  readonly findingKey: FindingBusinessKey;
  readonly occurrences: FindingOccurrenceContext[];
  readonly note: NoteLlmContext;
  readonly snapshot: SourceSnapshotContext;
};
