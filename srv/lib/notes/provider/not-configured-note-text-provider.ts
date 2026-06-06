import type { NoteDetails } from "../model/note-details";
import type { NoteTextProvider } from "./note-text-provider";

/**
 * Placeholder provider used until a real MCP-backed provider is configured.
 */
export class NotConfiguredNoteTextProvider implements NoteTextProvider {
  public async fetchText(note: NoteDetails): Promise<string> {
    throw new Error(`No note text provider is configured for SAP note '${note.noteNumber}'.`);
  }
}
