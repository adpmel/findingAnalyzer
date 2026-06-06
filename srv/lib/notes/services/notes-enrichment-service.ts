import type { NotesRepository } from "../repository/notes-repository";
import type { NoteTextProvider } from "../provider/note-text-provider";

export type FetchNoteTextResult = {
  readonly noteNumber: string;
  readonly checkClass: string;
  readonly messageId: string;
  readonly textLength: number;
};

type NotesEnrichmentServiceDependencies = {
  readonly notesRepository: NotesRepository;
  readonly noteTextProvider: NoteTextProvider;
};

/**
 * Application service that enriches SAP notes with text from an external
 * provider, for example an MCP-backed SAP Notes reader.
 */
export class NotesEnrichmentService {
  public constructor(private readonly dependencies: NotesEnrichmentServiceDependencies) {}

  public async fetchTextForNote(noteNumber: string, checkClass: string, messageId: string): Promise<FetchNoteTextResult> {
    if (noteNumber.trim().length === 0 || checkClass.trim().length === 0 || messageId.trim().length === 0) {
      throw new Error("noteNumber, checkClass and messageId are required.");
    }

    const note = await this.dependencies.notesRepository.findByKey(noteNumber, checkClass, messageId);
    if (note === null) {
      throw new Error(`SAP note '${noteNumber}' with check class '${checkClass}' was not found.`);
    }

    const noteText = await this.dependencies.noteTextProvider.fetchText(note);
    if (noteText.trim().length === 0) {
      throw new Error(`SAP note '${noteNumber}' provider returned empty text.`);
    }

    await this.dependencies.notesRepository.updateNoteText({
      noteNumber,
      checkClass,
      messageId,
      noteText
    });

    return {
      noteNumber,
      checkClass,
      messageId,
      textLength: noteText.length
    };
  }
}
