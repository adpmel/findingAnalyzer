export type FindingOccurrenceRecord = {
  readonly findingObjectType: string;
  readonly findingObjectName: string;
  readonly findingNoteNumber: string;
  readonly findingCheckClass: string;
  readonly sourceStartLine: number;
  readonly messageId: string;
  readonly sourceFindingId: string;
  readonly sourceCodeUrl: string | null;
  readonly checkClass: string | null;
  readonly checkMessage: string;
  readonly findingCount: number | null;
};
