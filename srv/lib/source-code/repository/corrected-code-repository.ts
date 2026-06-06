import type CdsRuntime from "@sap/cds";
import type { FindingBusinessKey } from "./findings-source-repository";

export type CorrectedCodeTarget = {
  readonly ID?: string;
  readonly objectType: string;
  readonly objectName: string;
  readonly noteNumber: string;
  readonly checkClass: string;
  readonly messageId: string;
  readonly correctedCode: string | null;
};

export interface CorrectedCodeRepository {
  findByKey(key: FindingBusinessKey): Promise<CorrectedCodeTarget | null>;
  findProposalByID(ID: string): Promise<CorrectedCodeTarget | null>;
  markProposalApplication(ID: string, status: string, error: string | null): Promise<void>;
}

export class CapCorrectedCodeRepository implements CorrectedCodeRepository {
  public constructor(private readonly dependencies: { readonly cds: typeof CdsRuntime }) {}

  public async findByKey(key: FindingBusinessKey): Promise<CorrectedCodeTarget | null> {
    const { Findings } = this.dependencies.cds.entities("finding.analyzer");
    const finding = await this.dependencies.cds.run<CorrectedCodeTarget | undefined>(
      this.dependencies.cds.ql.SELECT.one
        .from(Findings)
        .columns("objectType", "objectName", "noteNumber", "checkClass", "messageId", "correctedCode")
        .where({
          objectType: key.objectType,
          objectName: key.objectName,
          noteNumber: key.noteNumber,
          checkClass: key.checkClass,
          messageId: key.messageId
        })
    );

    return finding ?? null;
  }

  public async findProposalByID(ID: string): Promise<CorrectedCodeTarget | null> {
    const { FindingCorrectionProposals } = this.dependencies.cds.entities("finding.analyzer");
    const proposal = await this.dependencies.cds.run<CorrectedCodeTarget | undefined>(
      this.dependencies.cds.ql.SELECT.one
        .from(FindingCorrectionProposals)
        .columns("ID", "findingObjectType", "findingObjectName", "findingNoteNumber", "findingCheckClass", "findingMessageId", "correctedCode")
        .where({ ID })
    );

    if (proposal === undefined) {
      return null;
    }

    const raw = proposal as unknown as ProposalReadRow;
    return {
      ID: raw.ID,
      objectType: raw.findingObjectType,
      objectName: raw.findingObjectName,
      noteNumber: raw.findingNoteNumber,
      checkClass: raw.findingCheckClass,
      messageId: raw.findingMessageId,
      correctedCode: raw.correctedCode
    };
  }

  public async markProposalApplication(ID: string, status: string, error: string | null): Promise<void> {
    const { FindingCorrectionProposals } = this.dependencies.cds.entities("finding.analyzer");
    await this.dependencies.cds.run(
      this.dependencies.cds.ql.UPDATE(FindingCorrectionProposals).set({
        applicationStatus: status,
        applicationError: error,
        appliedAt: new Date().toISOString()
      }).where({ ID })
    );
  }
}

type ProposalReadRow = {
  readonly ID: string;
  readonly findingObjectType: string;
  readonly findingObjectName: string;
  readonly findingNoteNumber: string;
  readonly findingCheckClass: string;
  readonly findingMessageId: string;
  readonly correctedCode: string | null;
};
