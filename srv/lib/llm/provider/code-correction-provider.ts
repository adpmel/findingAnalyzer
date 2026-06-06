import type { CodeCorrectionContext } from "../model/code-correction-context";
import type { CodeCorrectionResult } from "../model/code-correction-result";

export interface CodeCorrectionProvider {
  correctCode(context: CodeCorrectionContext): Promise<CodeCorrectionResult>;
}
