/**
 * Contract for sources capable of providing findings as raw JSON text.
 *
 * Implementations can read from an action payload, a local file, a remote OData
 * endpoint, object storage, or any other input mechanism.
 */
export interface JsonFindingSource {
  /**
   * @returns Raw JSON payload.
   */
  getJson(): Promise<string>;
}

/**
 * JSON source backed by the text received in the CAP import action.
 */
export class TextJsonFindingSource implements JsonFindingSource {
  public constructor(private readonly payload: unknown) {}

  /**
   * Validates and returns the configured text payload.
   *
   * @returns Raw JSON payload.
   */
  public async getJson(): Promise<string> {
    if (typeof this.payload !== "string" || this.payload.trim().length === 0) {
      throw new Error("Payload must contain the exported OData JSON as text.");
    }

    return this.payload;
  }
}
