import type { CodeCorrectionContext } from "../model/code-correction-context";
import type { CodeCorrectionResult } from "../model/code-correction-result";
import type { CodeCorrectionProvider } from "./code-correction-provider";

/**
 * Placeholder LLM adapter used until a concrete provider is selected.
 *
 * The application service can already build the full correction request and
 * persist the response, but this class prevents the LLM layer from being tied
 * to any vendor-specific HTTP contract.
 */
export class NotConfiguredCodeCorrectionProvider implements CodeCorrectionProvider {
  public async correctCode(_context: CodeCorrectionContext): Promise<CodeCorrectionResult> {
    throw new Error("No LLM correction provider is configured.");
  }
}
