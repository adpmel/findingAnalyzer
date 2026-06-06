import type CdsRuntime from "@sap/cds";
import type { NoteDetails } from "../model/note-details";
import type { NoteRecord } from "../model/note-record";
import type { NoteTextUpdate } from "../model/note-text-update";

export interface NotesRepository {
  upsertMany(notes: NoteRecord[]): Promise<number>;
  findByKey(noteNumber: string, checkClass: string, messageId: string): Promise<NoteDetails | null>;
  updateNoteText(update: NoteTextUpdate): Promise<void>;
}

type CapNotesRepositoryDependencies = {
  readonly cds: typeof CdsRuntime;
};

/**
 * Repository responsible for persistence operations over SAP notes.
 *
 * Notes can be discovered while importing findings or loaded later from a
 * dedicated notes service. This repository is the persistence boundary for both
 * flows.
 */
export class CapNotesRepository implements NotesRepository {
  public constructor(private readonly dependencies: CapNotesRepositoryDependencies) {}

  /**
   * Inserts or updates notes using the note number as business key.
   *
   * @param notes Note records compatible with `finding.analyzer.Notes`.
   * @returns Number of records sent to persistence.
   */
  public async upsertMany(notes: NoteRecord[]): Promise<number> {
    if (notes.length === 0) {
      return 0;
    }

    const { Notes } = this.dependencies.cds.entities("finding.analyzer");
    await this.dependencies.cds.ql.UPSERT.into(Notes).entries(notes);

    return notes.length;
  }

  public async findByKey(noteNumber: string, checkClass: string, messageId: string): Promise<NoteDetails | null> {
    const { Notes } = this.dependencies.cds.entities("finding.analyzer");
    const note = await this.dependencies.cds.run<NoteDetails | undefined>(
      this.dependencies.cds.ql.SELECT.one.from(Notes).columns("noteNumber", "checkClass", "messageId", "title", "noteUrl", "noteText").where({
        noteNumber,
        checkClass,
        messageId
      })
    );

    return note ?? null;
  }

  public async updateNoteText(update: NoteTextUpdate): Promise<void> {
    const { Notes } = this.dependencies.cds.entities("finding.analyzer");
    await this.dependencies.cds.run(
      this.dependencies.cds.ql.UPDATE(Notes).set({ noteText: update.noteText }).where({
        noteNumber: update.noteNumber,
        checkClass: update.checkClass,
        messageId: update.messageId
      })
    );
  }
}
