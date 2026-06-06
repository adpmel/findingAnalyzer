import cds from "@sap/cds";
import { AdtReaderFactory } from "./lib/source-code/adt/adt-reader-factory";
import { CapFindingsSourceRepository } from "./lib/source-code/repository/findings-source-repository";
import { CapSourceCodeSnapshotRepository } from "./lib/source-code/repository/source-code-snapshot-repository";
import { SourceCodeFetchService } from "./lib/source-code/services/source-code-fetch-service";

type SourceCodeRequest = {
  data: {
    objectType?: unknown;
    objectName?: unknown;
    noteNumber?: unknown;
    checkClass?: unknown;
    messageId?: unknown;
  };
  reject(status: number, message: string): never;
};

type SourceCodeCapService = {
  on(event: string, handler: (request: SourceCodeRequest) => Promise<unknown>): void;
};

export = cds.service.impl(function (this: SourceCodeCapService) {
  this.on("testAdtConnection", async (request) => {
    try {
      const reader = new AdtReaderFactory().createFromEnvironment();
      await reader.testConnection();
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected ADT connection error.";
      return request.reject(400, message);
    }
  });

  this.on("fetchSourceForFinding", async (request) => {
    try {
      const { objectType, objectName, noteNumber, checkClass, messageId } = request.data;
      if (typeof objectType !== "string" || typeof objectName !== "string" || typeof noteNumber !== "string" || typeof checkClass !== "string" || typeof messageId !== "string") {
        return request.reject(400, "objectType, objectName, noteNumber, checkClass and messageId must be provided as strings.");
      }

      const service = new SourceCodeFetchService({
        findingsRepository: new CapFindingsSourceRepository({ cds }),
        snapshotRepository: new CapSourceCodeSnapshotRepository({ cds }),
        reader: new AdtReaderFactory().createFromEnvironment()
      });

      return await service.fetchForFinding({ objectType, objectName, noteNumber, checkClass, messageId });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected source code retrieval error.";
      return request.reject(400, message);
    }
  });
});
