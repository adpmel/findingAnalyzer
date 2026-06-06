import type { CcmtODataClient } from "../odata/ccmt-odata-client";
import type { JsonFindingSource } from "./json-finding-source";

const DEFAULT_FINDINGS_ODATA_PATH = "/sap/opu/odata/sap/SYCM_APS_C_ATC_FIND_ALP_CDS/sycm_aps_c_atc_find_alp";

export type ODataFindingSourceOptions = {
  readonly projectId: string;
  readonly maxFindings: number;
  readonly path?: string;
};

/**
 * JSON source backed by the SAP ATC findings OData service.
 */
export class ODataFindingSource implements JsonFindingSource {
  public constructor(
    private readonly client: CcmtODataClient,
    private readonly options: ODataFindingSourceOptions
  ) {}

  /**
   * Fetches findings for one custom code migration project.
   *
   * @returns Raw OData JSON payload.
   */
  public async getJson(): Promise<string> {
    const params: Record<string, string> = {
      "$format": "json",
      "$filter": `project_id eq guid'${normalizeGuid(this.options.projectId)}'`
    };

    if (this.options.maxFindings > 0) {
      params["$top"] = String(this.options.maxFindings);
    }

    return this.client.getJson(this.options.path ?? DEFAULT_FINDINGS_ODATA_PATH, params);
  }
}

function normalizeGuid(value: string): string {
  const normalized = value.trim();
  if (!/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/u.test(normalized)) {
    throw new Error("projectId must be a GUID with format xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx.");
  }

  return normalized.toLowerCase();
}
