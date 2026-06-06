using { finding.analyzer as db } from '../db/schema';

type FindingsFetchSourceCodeResult {
  snapshotID   : UUID;
  objectType   : String(40);
  objectName   : String(120);
  sourceLength : Integer;
}

type SaveCorrectionResult {
  snapshotID          : UUID;
  originalSnapshotID  : UUID;
  objectType          : String(40);
  objectName          : String(120);
  sourceLength        : Integer;
  activationStatus    : String(40);
  activationError     : LargeString;
}

type CodeCorrectionResult {
  correctedCode : LargeString;
  model         : String(160);
  confidence    : Decimal(5, 4);
  explanation   : LargeString;
  prompt        : LargeString;
}

type CodeCorrectionPromptPreviewResult {
  prompt : LargeString;
}

type BulkCodeCorrectionResult {
  requested : Integer;
  succeeded : Integer;
  failed    : Integer;
  message   : LargeString;
}

type FindingStatusResult {
  status : String(40);
}

type FetchNoteTextResult {
  noteNumber : String(40);
  checkClass : String(120);
  messageId  : String(80);
  textLength : Integer;
}

service FindingsService {
  action proposeCorrections(keys : LargeString) returns BulkCodeCorrectionResult;

  @readonly
  entity Findings as projection on db.Findings actions {
    action fetchSourceCode() returns FindingsFetchSourceCodeResult;
    action previewCorrectionPrompt() returns CodeCorrectionPromptPreviewResult;
    action proposeCorrection() returns CodeCorrectionResult;
    action saveCorrection() returns SaveCorrectionResult;
    action markSolved() returns FindingStatusResult;
  };

  @odata.draft.enabled
  entity Notes as projection on db.Notes actions {
    action fetchNoteText() returns FetchNoteTextResult;
  };

  entity NoteExamples as projection on db.NoteExamples;

  @readonly
  entity FindingOccurrences as projection on db.FindingOccurrences;

  @readonly
  entity FindingSourceSnapshots as projection on db.FindingSourceSnapshots;

  @readonly
  entity FindingCorrectionProposals as projection on db.FindingCorrectionProposals actions {
    action applyCorrection() returns SaveCorrectionResult;
  };
}
