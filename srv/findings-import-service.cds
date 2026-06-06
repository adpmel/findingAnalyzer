type ImportFindingsResult {
  importedNotes       : Integer;
  imported            : Integer;
  importedOccurrences : Integer;
  skippedNotes        : Integer;
  skippedFindings     : Integer;
  skippedOccurrences  : Integer;
}

type FindingProjectOption {
  projectId      : String(36);
  title          : String(255);
  description    : String(500);
  numberFindings : Integer;
  displayText    : String(500);
}

service FindingsImportService {
  action getProjects() returns array of FindingProjectOption;
  action importFromJson(payload : LargeString) returns ImportFindingsResult;
  action importFromOData(projectId : String(36), maxFindings : Integer) returns ImportFindingsResult;
}
