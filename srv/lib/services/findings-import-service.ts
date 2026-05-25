import type { FindingLoader, FindingLoaderResult } from "../loader/finding-loader";
import type { FindingLoaderFactory } from "../loader/finding-loader-factory";
import type { FindingsRepository } from "../repository/findings-repository";

export type ImportFindingsResult = {
  readonly imported: number;
  readonly skipped: number;
};

type FindingsImportServiceDependencies = {
  readonly loaderFactory: Pick<FindingLoaderFactory, "createFromTextPayload">;
  readonly repository: FindingsRepository;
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
    const result: FindingLoaderResult = await loader.load();
    const imported = await this.dependencies.repository.upsertMany(result.findings);

    return {
      imported,
      skipped: result.skipped
    };
  }
}
