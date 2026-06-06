import type { FindingBusinessKey } from "../../source-code/repository/findings-source-repository";
import type { CodeCorrectionResult } from "../model/code-correction-result";
import type { CodeCorrectionProvider } from "../provider/code-correction-provider";
import type { CodeCorrectionContextRepository } from "../repository/code-correction-context-repository";
import type { CodeCorrectionResultRepository } from "../repository/code-correction-result-repository";

type CodeCorrectionServiceDependencies = {
  readonly contextRepository: CodeCorrectionContextRepository;
  readonly resultRepository: CodeCorrectionResultRepository;
  readonly provider: CodeCorrectionProvider;
};

/**
 * Application service that builds the correction context and delegates the
 * actual code correction to an LLM provider.
 */
export class CodeCorrectionService {
  public constructor(private readonly dependencies: CodeCorrectionServiceDependencies) {}

  public async correctFinding(key: FindingBusinessKey): Promise<CodeCorrectionResult> {
    const context = await this.dependencies.contextRepository.getContext(key);
    const result = await this.dependencies.provider.correctCode(context);
    await this.dependencies.resultRepository.saveCorrectedCode({
      findingKey: key,
      result
    });

    return result;
  }
}
