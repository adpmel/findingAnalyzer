import type { FindingsParser } from "../parser/findings-parser";
import type { CcmtODataClient } from "../odata/ccmt-odata-client";
import { FindingLoader } from "./finding-loader";
import { TextJsonFindingSource } from "./json-finding-source";
import { ODataFindingSource, type ODataFindingSourceOptions } from "./odata-finding-source";

type FindingLoaderFactoryDependencies = {
  readonly parser: FindingsParser;
};

/**
 * Creates configured finding loaders for the supported input channels.
 *
 * Keeping this creation logic here avoids coupling CAP handlers to concrete
 * source classes and keeps future sources explicit.
 */
export class FindingLoaderFactory {
  public constructor(private readonly dependencies: FindingLoaderFactoryDependencies) {}

  /**
   * Creates a loader for JSON received as a plain text payload.
   *
   * @param payload Exported OData JSON as text.
   * @returns Configured finding loader.
   */
  public createFromTextPayload(payload: unknown): FindingLoader {
    return new FindingLoader({
      jsonSource: new TextJsonFindingSource(payload),
      parser: this.dependencies.parser
    });
  }

  /**
   * Creates a loader for findings read directly from the CCMT OData service.
   *
   * @param client Configured CCMT OData HTTP client.
   * @param projectId Custom code migration project GUID.
   * @param maxFindings Maximum findings to request. Zero means no top limit.
   * @param path Optional OData entity-set path override.
   * @returns Configured finding loader.
   */
  public createFromODataProject(client: CcmtODataClient, projectId: string, maxFindings: number, path?: string): FindingLoader {
    const options: ODataFindingSourceOptions = path === undefined
      ? { projectId, maxFindings }
      : { projectId, maxFindings, path };

    return new FindingLoader({
      jsonSource: new ODataFindingSource(client, options),
      parser: this.dependencies.parser
    });
  }
}
