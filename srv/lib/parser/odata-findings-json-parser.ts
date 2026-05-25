import type { FindingRecord } from "../model/finding-record";
import type { FindingsParser } from "./findings-parser";

type JsonRecord = Record<string, unknown>;

/**
 * Parses SAP OData exported findings into records compatible with the CAP
 * `finding.analyzer.Findings` entity.
 *
 * Expected input structure:
 * `{ "d": { "results": [ ... ] } }`
 */
export class ODataFindingsJsonParser implements FindingsParser {
  /**
   * @param payload Exported OData JSON as text.
   * @returns Finding records ready for repository persistence.
   */
  public parse(payload: string): FindingRecord[] {
    const parsedPayload = parseJson(payload);
    const results = readResults(parsedPayload);

    return results.map((entry, index) => mapFinding(entry, index));
  }
}

function parseJson(payload: string): unknown {
  try {
    return JSON.parse(payload) as unknown;
  } catch {
    throw new Error("Payload is not valid JSON.");
  }
}

function readResults(payload: unknown): unknown[] {
  if (!isRecord(payload) || !isRecord(payload.d) || !Array.isArray(payload.d.results)) {
    throw new Error("Payload must contain the OData structure 'd.results'.");
  }

  return payload.d.results;
}

function mapFinding(entry: unknown, index: number): FindingRecord {
  if (!isRecord(entry)) {
    throw new Error(`Finding at index ${index} must be an object.`);
  }

  return {
    ID: requiredString(entry, "ID", index),
    itemId: nullableString(entry, "item_id"),
    projectId: nullableString(entry, "project_id"),
    displayId: nullableString(entry, "display_id"),
    priority: nullableNumber(entry, "priority"),
    criticality: nullableNumber(entry, "crit_indicator"),
    checkTitle: requiredString(entry, "check_title", index),
    checkMessage: requiredString(entry, "check_message", index),
    objectType: requiredString(entry, "obj_type", index),
    objectName: requiredString(entry, "obj_name", index),
    packageName: nullableString(entry, "package_name"),
    personResponsible: nullableString(entry, "person_responsible"),
    noteNumber: nullableString(entry, "note_number"),
    quickfixAvailability: nullableString(entry, "has_quickfixes"),
    quickfixReleaseAssurance: nullableString(entry, "qf_assured_for_release"),
    noteTitle: nullableString(entry, "note_title"),
    applicationComponent: nullableString(entry, "application_component"),
    referencedObjectType: nullableString(entry, "referenced_object_type"),
    referencedObjectName: nullableString(entry, "referenced_object_name"),
    simplificationItemState: nullableString(entry, "simplification_item_state"),
    changeCategory: nullableString(entry, "change_category"),
    additionalInformation: nullableString(entry, "additional_information"),
    checkClass: nullableString(entry, "check_class"),
    messageId: nullableString(entry, "message_id"),
    findingCount: nullableNumber(entry, "counter_fnd"),
    noteUrl: nullableString(entry, "link_to_note"),
    sourceCodeUrl: nullableString(entry, "link_to_source_code"),
    usageInformation: nullableString(entry, "usage_information"),
    scopeInformation: nullableString(entry, "scope_information")
  };
}

function requiredString(record: JsonRecord, fieldName: string, index: number): string {
  const value = nullableString(record, fieldName);

  if (value === null) {
    throw new Error(`Finding at index ${index} must contain '${fieldName}'.`);
  }

  return value;
}

function nullableString(record: JsonRecord, fieldName: string): string | null {
  const value = record[fieldName];

  if (value === null || value === undefined || value === "") {
    return null;
  }

  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  return null;
}

function nullableNumber(record: JsonRecord, fieldName: string): number | null {
  const value = record[fieldName];

  if (value === null || value === undefined || value === "") {
    return null;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return null;
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
