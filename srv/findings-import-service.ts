import cds from "@sap/cds";
import { FindingLoaderFactory } from "./lib/loader/finding-loader-factory";
import { ODataFindingsJsonParser } from "./lib/parser/odata-findings-json-parser";
import { CapFindingsRepository } from "./lib/repository/findings-repository";
import { FindingsImportService } from "./lib/services/findings-import-service";

export = cds.service.impl(function (this: { on: (event: string, handler: (request: { data: { payload?: unknown }; reject: (status: number, message: string) => never }) => Promise<unknown>) => void }) {
  const parser = new ODataFindingsJsonParser();
  const repository = new CapFindingsRepository({ cds });
  const importService = new FindingsImportService({
    loaderFactory: new FindingLoaderFactory({ parser }),
    repository
  });

  this.on("importFromJson", async (request) => {
    try {
      return await importService.importFromJson(request.data.payload);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected import error.";
      return request.reject(400, message);
    }
  });
});
