namespace finding.analyzer;

using { managed } from '@sap/cds/common';

entity Findings : managed {
  key ID                       : String(160);
      itemId                   : UUID;
      projectId                : UUID;
      displayId                : UUID;
      priority                 : Integer;
      criticality              : Integer;
      checkTitle               : String(255);
      checkMessage             : String(500);
      objectType               : String(40);
      objectName               : String(120);
      packageName              : String(120);
      personResponsible        : String(120);
      noteNumber               : String(40);
      quickfixAvailability     : String(120);
      quickfixReleaseAssurance : String(120);
      noteTitle                : String(255);
      applicationComponent     : String(120);
      referencedObjectType     : String(40);
      referencedObjectName     : String(120);
      simplificationItemState  : String(120);
      changeCategory           : String(80);
      additionalInformation    : String(500);
      checkClass               : String(120);
      messageId                : String(80);
      findingCount             : Integer;
      noteUrl                  : String(500);
      sourceCodeUrl            : String(1000);
      usageInformation         : String(120);
      scopeInformation         : String(120);
}
