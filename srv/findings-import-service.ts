import cds from "@sap/cds";
import { FindingLoaderFactory } from "./lib/findings/loader/finding-loader-factory";
import { CcmtODataClientFactory } from "./lib/findings/odata/ccmt-odata-client-factory";
import { ODataFindingsJsonParser } from "./lib/findings/parser/odata-findings-json-parser";
import { CapFindingsRepository } from "./lib/findings/repository/findings-repository";
import { FindingsImportService } from "./lib/findings/services/findings-import-service";
import { FindingsProjectService } from "./lib/findings/services/findings-project-service";
import { CapNotesRepository } from "./lib/notes/repository/notes-repository";

type ImportRequest = {
  data: {
    payload?: unknown;
    projectId?: unknown;
    maxFindings?: unknown;
  };
  reject: (status: number, message: string) => never;
};

export = cds.service.impl(function (this: { on: (event: string, handler: (request: ImportRequest) => Promise<unknown>) => void }) {
  const parser = new ODataFindingsJsonParser();
  const importService = new FindingsImportService({
    loaderFactory: new FindingLoaderFactory({ parser }),
    findingsRepository: new CapFindingsRepository({ cds }),
    notesRepository: new CapNotesRepository({ cds })
  });

  this.on("importFromJson", async (request) => {
    try {
      return await importService.importFromJson(request.data.payload);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected import error.";
      return request.reject(400, message);
    }
  });

  this.on("getProjects", async (request) => {
    try {
      const client = new CcmtODataClientFactory().createFromEnvironment();
      return await new FindingsProjectService(client).listProjects(process.env.CCMT_PROJECTS_ODATA_URL || process.env.SAP_PROJECTS_ODATA_PATH);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected projects retrieval error.";
      return request.reject(400, message);
    }
  });

  this.on("importFromOData", async (request) => {
    try {
      const projectId = readProjectId(request.data.projectId);
      const maxFindings = readMaxFindings(request.data.maxFindings);
      const client = new CcmtODataClientFactory().createFromEnvironment();
      return await importService.importFromODataProject(client, projectId, maxFindings, process.env.CCMT_FINDINGS_ODATA_URL || process.env.SAP_FINDINGS_ODATA_PATH);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected OData import error.";
      return request.reject(400, message);
    }
  });
});

function readProjectId(value: unknown): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error("projectId is required.");
  }

  return value.trim();
}

function readMaxFindings(value: unknown): number {
  if (value === undefined || value === null || value === "") {
    return 0;
  }

  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new Error("maxFindings must be an integer greater than or equal to zero.");
  }

  return parsed;
}
