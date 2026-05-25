type ImportFindingsResult {
  imported : Integer;
  skipped  : Integer;
}

service FindingsImportService {
  action importFromJson(payload : LargeString) returns ImportFindingsResult;
}
