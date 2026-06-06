import type { FindingLoader, FindingLoaderResult } from "../loader/finding-loader";
import type { FindingLoaderFactory } from "../loader/finding-loader-factory";
import type { CcmtODataClient } from "../odata/ccmt-odata-client";
import type { FindingsRepository } from "../repository/findings-repository";
import type { NotesRepository } from "../../notes/repository/notes-repository";

export type ImportFindingsResult = {
  readonly importedNotes: number;
  readonly imported: number;
  readonly importedOccurrences: number;
  readonly skippedNotes: number;
  readonly skippedFindings: number;
  readonly skippedOccurrences: number;
};

type FindingsImportServiceDependencies = {
  readonly loaderFactory: Pick<FindingLoaderFactory, "createFromTextPayload" | "createFromODataProject">;
  readonly findingsRepository: FindingsRepository;
  readonly notesRepository: NotesRepository;
};

/**
 * Application service that coordinates importing findings from JSON.
 *
 * It depends on abstractions for loading and persistence, so CAP handlers remain
 * thin and future input channels can reuse the same import flow.
 */
export class FindingsImportService {
  public constructor(private readonly dependencies: FindingsImportServiceDependencies) {}

  /**
   * Imports findings from an exported OData JSON text payload.
   *
   * @param payload Exported OData JSON as text.
   * @returns Import result.
   */
  public async importFromJson(payload: unknown): Promise<ImportFindingsResult> {
    const loader: FindingLoader = this.dependencies.loaderFactory.createFromTextPayload(payload);
    return this.importFromLoader(loader);
  }

  /**
   * Imports findings from the CCMT OData service for one project.
   *
   * @param client Configured CCMT OData client.
   * @param projectId Custom code migration project GUID.
   * @param maxFindings Maximum findings to import. Zero means all returned by the service.
   * @param path Optional OData entity-set path override.
   * @returns Import result.
   */
  public async importFromODataProject(client: CcmtODataClient, projectId: string, maxFindings: number, path?: string): Promise<ImportFindingsResult> {
    if (!Number.isInteger(maxFindings) || maxFindings < 0) {
      throw new Error("maxFindings must be an integer greater than or equal to zero.");
    }

    const loader = this.dependencies.loaderFactory.createFromODataProject(client, projectId, maxFindings, path);
    return this.importFromLoader(loader);
  }

  private async importFromLoader(loader: FindingLoader): Promise<ImportFindingsResult> {
    const result: FindingLoaderResult = await loader.load();
    const importedNotes = await this.dependencies.notesRepository.upsertMany(result.notes);
    const imported = await this.dependencies.findingsRepository.upsertMany(result.findings, result.occurrences);

    return {
      importedNotes,
      imported: imported.findings,
      importedOccurrences: imported.occurrences,
      skippedNotes: result.skippedNotes,
      skippedFindings: result.skippedFindings,
      skippedOccurrences: result.skippedOccurrences
    };
  }
}
