import type { CcmtODataClient } from "../odata/ccmt-odata-client";

const DEFAULT_PROJECTS_ODATA_PATH = "/sap/opu/odata/sap/SYCM_APS_C_PROJECT_CDS/sycm_aps_c_project";
const PROJECT_SELECT_FIELDS = [
  "description",
  "project_type",
  "project_type_Text",
  "created_by",
  "created_at",
  "s4h_state",
  "s4h_crit_indicator",
  "s4h_state_text",
  "number_findings",
  "project_id",
  "IsActiveEntity"
].join(",");

export type FindingProjectOption = {
  readonly projectId: string;
  readonly title: string;
  readonly description: string | null;
  readonly numberFindings: number | null;
  readonly displayText: string;
};

type JsonRecord = Record<string, unknown>;

/**
 * Reads available custom code migration projects from SAP OData.
 */
export class FindingsProjectService {
  public constructor(private readonly client: CcmtODataClient) {}

  /**
   * Lists projects available in the SAP findings service.
   *
   * @param path Optional OData entity-set path override.
   * @returns Project options.
   */
  public async listProjects(path?: string): Promise<FindingProjectOption[]> {
    const payload = await this.client.getJson(path ?? DEFAULT_PROJECTS_ODATA_PATH, {
      "$format": "json",
      "sap-client": this.client.sapClient,
      "$skip": "0",
      "$top": "20",
      "$filter": "IsActiveEntity eq true",
      "$select": PROJECT_SELECT_FIELDS,
      "$inlinecount": "allpages"
    });

    return readResults(payload).map(mapProject).filter((project): project is FindingProjectOption => project !== null);
  }
}

function readResults(payload: string): unknown[] {
  const parsed = JSON.parse(payload) as unknown;
  if (!isRecord(parsed) || !isRecord(parsed.d) || !Array.isArray(parsed.d.results)) {
    throw new Error("Projects response must contain the OData structure 'd.results'.");
  }

  return parsed.d.results;
}

function mapProject(entry: unknown): FindingProjectOption | null {
  if (!isRecord(entry)) {
    return null;
  }

  const projectId = readFirstString(entry, ["project_id", "ProjectId", "ProjectID", "projectId", "ID", "id"]);
  if (projectId === null) {
    return null;
  }

  const title = readFirstString(entry, ["project_name", "ProjectName", "projectName", "name", "Name", "description", "Description"]) ?? projectId;
  const description = readFirstString(entry, ["project_description", "ProjectDescription", "description", "Description"]);
  const numberFindings = readFirstNumber(entry, ["number_findings", "NumberFindings", "numberFindings"]);

  return {
    projectId,
    title,
    description,
    numberFindings,
    displayText: formatDisplayText(title, projectId, numberFindings)
  };
}

function readFirstString(record: JsonRecord, fieldNames: string[]): string | null {
  for (const fieldName of fieldNames) {
    const value = record[fieldName];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }

  return null;
}

function readFirstNumber(record: JsonRecord, fieldNames: string[]): number | null {
  for (const fieldName of fieldNames) {
    const value = record[fieldName];
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }
  }

  return null;
}

function formatDisplayText(title: string, projectId: string, numberFindings: number | null): string {
  const findingsText = numberFindings === null ? "" : ` - ${numberFindings} findings`;
  return `${title} (${projectId})${findingsText}`;
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
