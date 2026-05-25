import { createFinding } from "../../domain/findingFactory.js";
import type { Finding } from "../../domain/finding.js";
import type { FindingSource } from "../../application/ports/findingSource.js";

type JsonRecord = Record<string, unknown>;

export class ODataJsonFindingSource implements FindingSource {
  public constructor(private readonly payload: unknown) {}

  public async load(): Promise<readonly Finding[]> {
    const results = extractResults(this.payload);

    return results.map((entry) =>
      createFinding({
        id: readString(entry, "ID"),
        itemId: readString(entry, "item_id"),
        projectId: readString(entry, "project_id"),
        displayId: readString(entry, "display_id"),
        priority: readNumber(entry, "priority"),
        criticality: readNumber(entry, "crit_indicator"),
        checkTitle: readString(entry, "check_title"),
        checkMessage: readString(entry, "check_message"),
        objectType: readString(entry, "obj_type"),
        objectName: readString(entry, "obj_name"),
        packageName: readString(entry, "package_name"),
        personResponsible: readString(entry, "person_responsible"),
        noteNumber: readString(entry, "note_number"),
        quickfixAvailability: readString(entry, "has_quickfixes"),
        quickfixReleaseAssurance: readString(entry, "qf_assured_for_release"),
        noteTitle: readString(entry, "note_title"),
        applicationComponent: readString(entry, "application_component"),
        referencedObjectType: readString(entry, "referenced_object_type"),
        referencedObjectName: readString(entry, "referenced_object_name"),
        simplificationItemState: readString(entry, "simplification_item_state"),
        changeCategory: readString(entry, "change_category"),
        additionalInformation: readString(entry, "additional_information"),
        checkClass: readString(entry, "check_class"),
        messageId: readString(entry, "message_id"),
        findingCount: readNumber(entry, "counter_fnd"),
        noteUrl: readString(entry, "link_to_note"),
        sourceCodeUrl: readString(entry, "link_to_source_code"),
        usageInformation: readString(entry, "usage_information"),
        scopeInformation: readString(entry, "scope_information")
      })
    );
  }
}

function extractResults(payload: unknown): JsonRecord[] {
  if (!isRecord(payload)) {
    throw new Error("The OData payload must be a JSON object.");
  }

  const data = payload.d;
  if (!isRecord(data) || !Array.isArray(data.results)) {
    throw new Error("The OData payload must contain 'd.results'.");
  }

  return data.results.map((entry, index) => {
    if (!isRecord(entry)) {
      throw new Error(`Finding at index ${index} must be an object.`);
    }

    return entry;
  });
}

function readString(record: JsonRecord, fieldName: string): string {
  const value = record[fieldName];
  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  return "";
}

function readNumber(record: JsonRecord, fieldName: string): number {
  const value = record[fieldName];

  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return 0;
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
