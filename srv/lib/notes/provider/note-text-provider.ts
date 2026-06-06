import type { NoteDetails } from "../model/note-details";

export interface NoteTextProvider {
  fetchText(note: NoteDetails): Promise<string>;
}
