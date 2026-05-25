export type FindingPriority = 1 | 2 | 3 | 4;

export type Finding = {
  readonly id: string;
  readonly itemId: string;
  readonly projectId: string;
  readonly displayId: string;
  readonly priority: FindingPriority;
  readonly criticality: number;
  readonly checkTitle: string;
  readonly checkMessage: string;
  readonly objectType: string;
  readonly objectName: string;
  readonly packageName: string;
  readonly personResponsible: string;
  readonly noteNumber: string;
  readonly quickfixAvailability: string;
  readonly quickfixReleaseAssurance: string;
  readonly noteTitle: string;
  readonly applicationComponent: string;
  readonly referencedObjectType: string;
  readonly referencedObjectName: string;
  readonly simplificationItemState: string;
  readonly changeCategory: string;
  readonly additionalInformation: string;
  readonly checkClass: string;
  readonly messageId: string;
  readonly findingCount: number;
  readonly noteUrl: string;
  readonly sourceCodeUrl: string;
  readonly usageInformation: string;
  readonly scopeInformation: string;
};

export type FindingSummary = {
  readonly total: number;
  readonly byPriority: Readonly<Record<FindingPriority, number>>;
};
