import type { FindingsParser } from "../parser/findings-parser";
import { FindingLoader } from "./finding-loader";
import { TextJsonFindingSource } from "./json-finding-source";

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
}
