export type SapObject = {
  readonly objectType: string;
  readonly objectName: string;
  readonly sourceCode: string;
  readonly metadata?: Readonly<Record<string, unknown>>;
};

export type FindingSourceTarget = {
  readonly objectType: string;
  readonly objectName: string;
  readonly noteNumber: string;
  readonly checkClass: string;
  readonly messageId: string;
};

export type SourceCodeSnapshot = {
  readonly ID: string;
  readonly findingObjectType: string;
  readonly findingObjectName: string;
  readonly findingNoteNumber: string;
  readonly findingCheckClass: string;
  readonly findingMessageId: string;
  readonly snapshotType: SourceCodeSnapshotType;
  readonly objectType: string;
  readonly objectName: string;
  readonly sourceCode: string;
  readonly fetchedAt: string;
  readonly status: "SUCCESS" | "ERROR";
  readonly errorMessage: string | null;
};

export type SourceCodeSnapshotType = "manual" | "pre_correccion" | "correccion" | "rollback";
