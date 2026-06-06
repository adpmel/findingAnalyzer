import type CdsRuntime from "@sap/cds";
import type { FindingBusinessKey } from "../../source-code/repository/findings-source-repository";
import type {
  CodeCorrectionContext,
  FindingOccurrenceContext,
  NoteExampleContext,
  SourceSnapshotContext
} from "../model/code-correction-context";

type CapCodeCorrectionContextRepositoryDependencies = {
  readonly cds: typeof CdsRuntime;
};

type NoteRow = {
  readonly noteNumber: string;
  readonly checkClass: string;
  readonly messageId: string;
  readonly title: string | null;
  readonly noteUrl: string | null;
  readonly noteText: string | null;
  readonly knowledge: string | null;
  readonly sendNoteText: boolean | null;
  readonly sendKnowledge: boolean | null;
  readonly sendExamples: boolean | null;
};

type SnapshotRow = {
  readonly ID: string;
  readonly sourceCode: string;
  readonly fetchedAt: string;
};

export interface CodeCorrectionContextRepository {
  getContext(key: FindingBusinessKey): Promise<CodeCorrectionContext>;
}

/**
 * Builds the full correction context from CAP persistence.
 */
export class CapCodeCorrectionContextRepository implements CodeCorrectionContextRepository {
  public constructor(private readonly dependencies: CapCodeCorrectionContextRepositoryDependencies) {}

  public async getContext(key: FindingBusinessKey): Promise<CodeCorrectionContext> {
    const note = await this.readNote(key.noteNumber, key.checkClass, key.messageId);
    if (note === null) {
      throw new Error(`SAP note '${key.noteNumber}' was not found.`);
    }

    const snapshot = await this.readLatestSnapshot(key);
    if (snapshot === null) {
      throw new Error(`No source code snapshot found for ${key.objectType}/${key.objectName}/${key.noteNumber}.`);
    }

    return {
      findingKey: key,
      occurrences: await this.readOccurrences(key),
      note: {
        noteNumber: note.noteNumber,
        checkClass: note.checkClass,
        messageId: note.messageId,
        title: note.title,
        noteUrl: note.noteUrl,
        noteText: note.sendNoteText === true ? note.noteText : null,
        knowledge: note.sendKnowledge === true ? note.knowledge : null,
        examples: note.sendExamples === true ? await this.readExamples(key.noteNumber, key.checkClass, key.messageId) : []
      },
      snapshot
    };
  }

  private async readNote(noteNumber: string, checkClass: string, messageId: string): Promise<NoteRow | null> {
    const { Notes } = this.dependencies.cds.entities("finding.analyzer");
    const note = await this.dependencies.cds.run<NoteRow | undefined>(
      this.dependencies.cds.ql.SELECT.one
        .from(Notes)
        .columns("noteNumber", "checkClass", "messageId", "title", "noteUrl", "noteText", "knowledge", "sendNoteText", "sendKnowledge", "sendExamples")
        .where({ noteNumber, checkClass, messageId })
    );

    return note ?? null;
  }

  private async readOccurrences(key: FindingBusinessKey): Promise<FindingOccurrenceContext[]> {
    const { FindingOccurrences } = this.dependencies.cds.entities("finding.analyzer");
    return await this.dependencies.cds.run<FindingOccurrenceContext[]>(
      this.dependencies.cds.ql.SELECT.from(FindingOccurrences)
        .columns("sourceStartLine", "messageId", "checkClass", "checkMessage")
        .where({
          findingObjectType: key.objectType,
          findingObjectName: key.objectName,
          findingNoteNumber: key.noteNumber,
          findingCheckClass: key.checkClass,
          messageId: key.messageId
        })
    );
  }

  private async readExamples(noteNumber: string, checkClass: string, messageId: string): Promise<NoteExampleContext[]> {
    const { NoteExamples } = this.dependencies.cds.entities("finding.analyzer");
    return await this.dependencies.cds.run<NoteExampleContext[]>(
      this.dependencies.cds.ql.SELECT.from(NoteExamples).columns("description", "sourceBefore", "sourceAfter").where({
        note_noteNumber: noteNumber,
        note_checkClass: checkClass,
        note_messageId: messageId
      })
    );
  }

  private async readLatestSnapshot(key: FindingBusinessKey): Promise<SourceSnapshotContext | null> {
    const { FindingSourceSnapshots } = this.dependencies.cds.entities("finding.analyzer");
    const snapshots = await this.dependencies.cds.run<SnapshotRow[]>(
      this.dependencies.cds.ql.SELECT.from(FindingSourceSnapshots)
        .columns("ID", "sourceCode", "fetchedAt")
        .where({
          findingObjectType: key.objectType,
          findingObjectName: key.objectName,
          findingNoteNumber: key.noteNumber,
          findingCheckClass: key.checkClass,
          findingMessageId: key.messageId,
          status: "SUCCESS"
        })
    );

    const latest = snapshots.sort((left, right) => Date.parse(right.fetchedAt) - Date.parse(left.fetchedAt))[0];
    return latest ?? null;
  }
}
