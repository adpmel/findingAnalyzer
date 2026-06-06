namespace finding.analyzer;

using { managed } from '@sap/cds/common';

entity Findings : managed {
  key objectType               : String(40);
  key objectName               : String(120);
  key noteNumber               : String(40);
  key checkClass               : String(120);
  key messageId                : String(80);
      sourceFindingId          : String(160);
      itemId                   : UUID;
      projectId                : UUID;
      displayId                : UUID;
      priority                 : Integer;
      criticality              : Integer;
      checkTitle               : String(255);
      checkMessage             : String(500);
      packageName              : String(120);
      personResponsible        : String(120);
      quickfixAvailability     : String(120);
      quickfixReleaseAssurance : String(120);
      noteTitle                : String(255);
      applicationComponent     : String(120);
      referencedObjectType     : String(40);
      referencedObjectName     : String(120);
      simplificationItemState  : String(120);
      changeCategory           : String(80);
      additionalInformation    : String(500);
      findingCount             : Integer;
      noteUrl                  : String(500);
      virtual notePreviewUrl   : String(500);
      sourceCodeUrl            : String(1000);
      usageInformation         : String(120);
      scopeInformation         : String(120);
      status                   : String(40) default 'Nuevo';
      correctedCode            : LargeString;
      correctionConfidence     : Decimal(5, 4);
      correctionExplanation    : LargeString;
      correctionPrompt         : LargeString;
      correctionExecutedAt     : Timestamp;
      note                     : Association to Notes
                                   on  note.noteNumber = noteNumber
                                   and note.checkClass = checkClass
                                   and note.messageId = messageId;
      occurrences              : Association to many FindingOccurrences
                                   on  occurrences.findingObjectType = objectType
                                   and occurrences.findingObjectName = objectName
                                   and occurrences.findingNoteNumber = noteNumber
                                   and occurrences.findingCheckClass = checkClass
                                   and occurrences.messageId = messageId;
      snapshots                : Association to many FindingSourceSnapshots
                                   on  snapshots.findingObjectType = objectType
                                   and snapshots.findingObjectName = objectName
                                   and snapshots.findingNoteNumber = noteNumber
                                   and snapshots.findingCheckClass = checkClass
                                   and snapshots.findingMessageId = messageId;
      correctionProposals      : Association to many FindingCorrectionProposals
                                   on  correctionProposals.findingObjectType = objectType
                                   and correctionProposals.findingObjectName = objectName
                                   and correctionProposals.findingNoteNumber = noteNumber
                                   and correctionProposals.findingCheckClass = checkClass
                                   and correctionProposals.findingMessageId = messageId;
}

entity FindingOccurrences : managed {
  key findingObjectType  : String(40);
  key findingObjectName  : String(120);
  key findingNoteNumber  : String(40);
  key findingCheckClass  : String(120);
  key sourceStartLine    : Integer;
  key messageId          : String(80);
      sourceFindingId    : String(160);
      sourceCodeUrl      : String(1000);
      checkClass         : String(120);
      checkMessage       : String(500);
      findingCount       : Integer;
      finding            : Association to Findings
                             on  finding.objectType = findingObjectType
                             and finding.objectName = findingObjectName
                             and finding.noteNumber = findingNoteNumber
                             and finding.checkClass = findingCheckClass
                             and finding.messageId = messageId;
}

entity Notes : managed {
  key noteNumber     : String(40);
  key checkClass     : String(120);
  key messageId      : String(80);
      title          : String(255);
      noteUrl        : String(500);
      noteText       : LargeString;
      knowledge      : LargeString;
      sendNoteText   : Boolean default true;
      sendKnowledge  : Boolean default true;
      sendExamples   : Boolean default true;
      examples       : Composition of many NoteExamples on examples.note = $self;
      findings       : Association to many Findings
                         on  findings.noteNumber = noteNumber
                         and findings.checkClass = checkClass
                         and findings.messageId = messageId;
}

entity NoteExamples : managed {
  key ID            : UUID;
      note          : Association to Notes;
      description   : String(40);
      sourceBefore  : LargeString;
      sourceAfter   : LargeString;
}

entity FindingSourceSnapshots : managed {
  key ID                 : UUID;
      findingObjectType  : String(40);
      findingObjectName  : String(120);
      findingNoteNumber  : String(40);
      findingCheckClass  : String(120);
      findingMessageId   : String(80);
      snapshotType       : String(20);
      objectType         : String(40);
      objectName         : String(120);
      sourceCode         : LargeString;
      fetchedAt          : Timestamp;
      status             : String(30);
      errorMessage       : String(500);
      finding            : Association to Findings
                             on  finding.objectType = findingObjectType
                             and finding.objectName = findingObjectName
                             and finding.noteNumber = findingNoteNumber
                             and finding.checkClass = findingCheckClass
                             and finding.messageId = findingMessageId;
}

entity FindingCorrectionProposals : managed {
  key ID                 : UUID;
      findingObjectType  : String(40);
      findingObjectName  : String(120);
      findingNoteNumber  : String(40);
      findingCheckClass  : String(120);
      findingMessageId   : String(80);
      correctedCode      : LargeString;
      model              : String(160);
      confidence         : Decimal(5, 4);
      explanation        : LargeString;
      prompt             : LargeString;
      applicationStatus  : String(40);
      applicationError   : LargeString;
      appliedAt          : Timestamp;
      finding            : Association to Findings
                             on  finding.objectType = findingObjectType
                             and finding.objectName = findingObjectName
                             and finding.noteNumber = findingNoteNumber
                             and finding.checkClass = findingCheckClass
                             and finding.messageId = findingMessageId;
}
