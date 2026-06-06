type FetchSourceCodeResult {
  snapshotID   : UUID;
  objectType   : String(40);
  objectName   : String(120);
  sourceLength : Integer;
}

service SourceCodeService {
  action testAdtConnection() returns Boolean;
  action fetchSourceForFinding(
    objectType : String(40),
    objectName : String(120),
    noteNumber : String(40),
    checkClass : String(120),
    messageId  : String(80)
  ) returns FetchSourceCodeResult;
}
