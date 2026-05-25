import type { Finding, FindingPriority } from "./finding.js";

const DEFAULT_TEXT = "N/A";

export type FindingInput = {
  readonly id: string;
  readonly itemId: string;
  readonly projectId: string;
  readonly displayId: string;
  readonly priority: number;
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

export function createFinding(input: FindingInput): Finding {
  assertRequired(input.id, "id");
  assertRequired(input.itemId, "itemId");
  assertRequired(input.projectId, "projectId");
  assertRequired(input.checkTitle, "checkTitle");
  assertRequired(input.checkMessage, "checkMessage");
  assertRequired(input.objectType, "objectType");
  assertRequired(input.objectName, "objectName");

  return {
    id: input.id,
    itemId: input.itemId,
    projectId: input.projectId,
    displayId: textOrDefault(input.displayId),
    priority: toPriority(input.priority),
    criticality: input.criticality,
    checkTitle: input.checkTitle,
    checkMessage: input.checkMessage,
    objectType: input.objectType,
    objectName: input.objectName,
    packageName: textOrDefault(input.packageName),
    personResponsible: textOrDefault(input.personResponsible),
    noteNumber: textOrDefault(input.noteNumber),
    quickfixAvailability: textOrDefault(input.quickfixAvailability),
    quickfixReleaseAssurance: textOrDefault(input.quickfixReleaseAssurance),
    noteTitle: textOrDefault(input.noteTitle),
    applicationComponent: textOrDefault(input.applicationComponent),
    referencedObjectType: textOrDefault(input.referencedObjectType),
    referencedObjectName: textOrDefault(input.referencedObjectName),
    simplificationItemState: textOrDefault(input.simplificationItemState),
    changeCategory: textOrDefault(input.changeCategory),
    additionalInformation: textOrDefault(input.additionalInformation),
    checkClass: textOrDefault(input.checkClass),
    messageId: textOrDefault(input.messageId),
    findingCount: Math.max(0, input.findingCount),
    noteUrl: textOrDefault(input.noteUrl),
    sourceCodeUrl: textOrDefault(input.sourceCodeUrl),
    usageInformation: textOrDefault(input.usageInformation),
    scopeInformation: textOrDefault(input.scopeInformation)
  };
}

function assertRequired(value: string, fieldName: string): void {
  if (value.trim().length === 0) {
    throw new Error(`Finding field '${fieldName}' is required.`);
  }
}

function textOrDefault(value: string): string {
  return value.trim().length > 0 ? value : DEFAULT_TEXT;
}

function toPriority(value: number): FindingPriority {
  if (value === 1 || value === 2 || value === 3 || value === 4) {
    return value;
  }

  throw new Error(`Unsupported finding priority '${value}'.`);
}
