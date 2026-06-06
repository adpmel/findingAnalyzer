export type CodeCorrectionResult = {
  readonly correctedCode: string;
  readonly model: string | null;
  readonly confidence: number;
  readonly explanation: string | null;
  readonly prompt: string;
};
