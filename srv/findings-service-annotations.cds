using FindingsService as service from './findings-service';

annotate service.Notes with {
  title     @Common.FieldControl : #ReadOnly;
  noteUrl   @Common.FieldControl : #ReadOnly;
  noteText  @UI.MultiLineText;
  knowledge @UI.MultiLineText;
};

annotate service.NoteExamples with {
  ID           @UI.Hidden;
  sourceBefore @UI.MultiLineText;
  sourceAfter  @UI.MultiLineText;
  createdAt    @UI.Hidden;
  createdBy    @UI.Hidden;
  modifiedAt   @UI.Hidden;
  modifiedBy   @UI.Hidden;
};

annotate service.Findings with {
  correctedCode         @UI.MultiLineText;
  correctionExplanation @UI.MultiLineText;
  correctionPrompt      @UI.MultiLineText;
};

annotate service.FindingCorrectionProposals with {
  correctedCode @UI.MultiLineText;
  explanation   @UI.MultiLineText;
  prompt        @UI.MultiLineText;
  applicationError @UI.MultiLineText;
};

annotate service.FindingSourceSnapshots with {
  sourceCode @UI.MultiLineText;
};

annotate service.Findings with @(
  UI.HeaderInfo : {
    TypeName       : 'Finding',
    TypeNamePlural : 'Findings',
    Title          : { Value : objectName },
    Description    : { Value : checkMessage }
  },
  UI.SelectionFields : [
    objectName,
    packageName,
    status,
    priority,
    noteNumber,
    checkClass,
    messageId
  ],
  UI.LineItem : [
    { $Type : 'UI.DataFieldForAction', Label : 'Proponer correccion LLM', Action : 'FindingsService.proposeCorrection' },
    { $Type : 'UI.DataField', Label : 'Prioridad', Value : priority },
    { $Type : 'UI.DataField', Label : 'Estado', Value : status },
    { $Type : 'UI.DataField', Label : 'Tipo', Value : objectType },
    { $Type : 'UI.DataField', Label : 'Objeto', Value : objectName },
    { $Type : 'UI.DataField', Label : 'Nota', Value : noteNumber },
    { $Type : 'UI.DataField', Label : 'Texto nota', Value : noteTitle },
    { $Type : 'UI.DataField', Label : 'Message ID', Value : messageId },
    { $Type : 'UI.DataField', Label : 'Paquete', Value : packageName },
    { $Type : 'UI.DataField', Label : 'Mensaje', Value : checkMessage }
  ],
  UI.Identification : [
    { $Type : 'UI.DataFieldForAction', Label : 'Obtener snapshot', Action : 'FindingsService.fetchSourceCode' },
    { $Type : 'UI.DataFieldForAction', Label : 'Proponer correccion', Action : 'FindingsService.proposeCorrection' },
    { $Type : 'UI.DataFieldForAction', Label : 'Guardar correccion', Action : 'FindingsService.saveCorrection' },
    { $Type : 'UI.DataFieldForAction', Label : 'Pasar a solucionado', Action : 'FindingsService.markSolved' }
  ],
  UI.Facets : [
    { $Type : 'UI.ReferenceFacet', Label : 'Detalle', Target : '@UI.FieldGroup#Details' },
    { $Type : 'UI.ReferenceFacet', Label : 'Clasificacion', Target : '@UI.FieldGroup#Classification' },
    { $Type : 'UI.ReferenceFacet', Label : 'Codigo corregido', Target : '@UI.FieldGroup#CorrectedCode' },
    { $Type : 'UI.ReferenceFacet', Label : 'Prompt LLM', Target : '@UI.FieldGroup#CorrectionPrompt' },
    { $Type : 'UI.ReferenceFacet', Label : 'Historico correcciones', Target : 'correctionProposals/@UI.LineItem' },
    { $Type : 'UI.ReferenceFacet', Label : 'Nota', Target : '@UI.FieldGroup#NoteNavigation' },
    { $Type : 'UI.ReferenceFacet', Label : 'Ocurrencias', Target : 'occurrences/@UI.LineItem' },
    { $Type : 'UI.ReferenceFacet', Label : 'Snapshots', Target : 'snapshots/@UI.LineItem' }
  ],
  UI.FieldGroup #Details : {
    Data : [
      { $Type : 'UI.DataField', Label : 'Titulo del check', Value : checkTitle },
      { $Type : 'UI.DataField', Label : 'Estado', Value : status },
      { $Type : 'UI.DataField', Label : 'Mensaje', Value : checkMessage },
      { $Type : 'UI.DataField', Label : 'Clase de check', Value : checkClass },
      { $Type : 'UI.DataField', Label : 'Message ID', Value : messageId }
    ]
  },
  UI.FieldGroup #Classification : {
    Data : [
      { $Type : 'UI.DataField', Label : 'Categoria', Value : changeCategory },
      { $Type : 'UI.DataField', Label : 'Estado simplification item', Value : simplificationItemState },
      { $Type : 'UI.DataField', Label : 'Scope', Value : scopeInformation },
      { $Type : 'UI.DataField', Label : 'Uso', Value : usageInformation }
    ]
  },
  UI.FieldGroup #CorrectedCode : {
    Data : [
      { $Type : 'UI.DataField', Label : 'Fecha ejecucion', Value : correctionExecutedAt },
      { $Type : 'UI.DataField', Label : 'Certeza', Value : correctionConfidence },
      { $Type : 'UI.DataField', Label : 'Explicacion', Value : correctionExplanation },
      { $Type : 'UI.DataField', Label : 'Codigo corregido', Value : correctedCode }
    ]
  },
  UI.FieldGroup #CorrectionPrompt : {
    Data : [
      { $Type : 'UI.DataField', Label : 'Prompt enviado', Value : correctionPrompt }
    ]
  },
  UI.FieldGroup #NoteNavigation : {
    Data : [
      { $Type : 'UI.DataFieldWithUrl', Label : 'Nota SAP', Value : noteNumber, Url : notePreviewUrl }
    ]
  }
);

annotate service.Notes with @(
  UI.HeaderInfo : {
    TypeName       : 'Nota',
    TypeNamePlural : 'Notas',
    Title          : { Value : noteNumber },
    Description    : { Value : title }
  },
  UI.SelectionFields : [
    noteNumber,
    checkClass,
    messageId,
    title
  ],
  UI.LineItem : [
    { $Type : 'UI.DataField', Label : 'Nota', Value : noteNumber },
    { $Type : 'UI.DataField', Label : 'Clase de check', Value : checkClass },
    { $Type : 'UI.DataField', Label : 'Message ID', Value : messageId },
    { $Type : 'UI.DataField', Label : 'Titulo', Value : title },
    { $Type : 'UI.DataFieldWithUrl', Label : 'Link nota', Value : noteUrl, Url : noteUrl },
    { $Type : 'UI.DataField', Label : 'Enviar texto', Value : sendNoteText },
    { $Type : 'UI.DataField', Label : 'Enviar conocimiento', Value : sendKnowledge },
    { $Type : 'UI.DataField', Label : 'Enviar ejemplos', Value : sendExamples }
  ],
  UI.Identification : [
    { $Type : 'UI.DataFieldForAction', Label : 'Obtener texto de nota', Action : 'FindingsService.fetchNoteText' }
  ],
  UI.Facets : [
    { $Type : 'UI.ReferenceFacet', Label : 'Referencia', Target : '@UI.FieldGroup#NoteReference' },
    { $Type : 'UI.ReferenceFacet', Label : 'Envio LLM', Target : '@UI.FieldGroup#LlmFlags' },
    { $Type : 'UI.ReferenceFacet', Label : 'Texto de nota', Target : '@UI.FieldGroup#NoteText' },
    { $Type : 'UI.ReferenceFacet', Label : 'Conocimiento', Target : '@UI.FieldGroup#Knowledge' },
    { $Type : 'UI.ReferenceFacet', Label : 'Ejemplos', Target : 'examples/@UI.LineItem' },
    { $Type : 'UI.ReferenceFacet', Label : 'Findings', Target : 'findings/@UI.LineItem' }
  ],
  UI.FieldGroup #NoteReference : {
    Data : [
      { $Type : 'UI.DataField', Label : 'Titulo', Value : title },
      { $Type : 'UI.DataField', Label : 'Clase de check', Value : checkClass },
      { $Type : 'UI.DataField', Label : 'Message ID', Value : messageId },
      { $Type : 'UI.DataFieldWithUrl', Label : 'Link nota', Value : noteUrl, Url : noteUrl }
    ]
  },
  UI.FieldGroup #LlmFlags : {
    Data : [
      { $Type : 'UI.DataField', Label : 'Enviar texto', Value : sendNoteText },
      { $Type : 'UI.DataField', Label : 'Enviar conocimiento', Value : sendKnowledge },
      { $Type : 'UI.DataField', Label : 'Enviar ejemplos', Value : sendExamples }
    ]
  },
  UI.FieldGroup #NoteText : {
    Data : [
      { $Type : 'UI.DataField', Label : 'Texto de la nota', Value : noteText }
    ]
  },
  UI.FieldGroup #Knowledge : {
    Data : [
      { $Type : 'UI.DataField', Label : 'Conocimiento', Value : knowledge }
    ]
  }
);

annotate service.NoteExamples with @(
  UI.HeaderInfo : {
    TypeName       : 'Ejemplo',
    TypeNamePlural : 'Ejemplos',
    Title          : { Value : description }
  },
  UI.Identification : [
    { $Type : 'UI.DataField', Label : 'Descripcion', Value : description }
  ],
  UI.LineItem : [
    {
      $Type : 'UI.DataField',
      Label : 'Descripcion',
      Value : description,
      ![@Common.FieldControl] : #ReadOnly
    }
  ],
  UI.Facets : [
    { $Type : 'UI.ReferenceFacet', Label : 'Código original', Target : '@UI.FieldGroup#SourceBefore' },
    { $Type : 'UI.ReferenceFacet', Label : 'Código modificado', Target : '@UI.FieldGroup#SourceAfter' }
  ],
  UI.FieldGroup #SourceBefore : {
    Data : [
      { $Type : 'UI.DataField', Label : 'Código original', Value : sourceBefore }
    ]
  },
  UI.FieldGroup #SourceAfter : {
    Data : [
      { $Type : 'UI.DataField', Label : 'Código modificado', Value : sourceAfter }
    ]
  }
);

annotate service.Findings actions {
  fetchSourceCode @Common.SideEffects : {
    TargetEntities : [ snapshots ]
  };
  proposeCorrection @Common.SideEffects : {
    TargetProperties : [
      status,
      correctedCode,
      correctionConfidence,
      correctionExplanation,
      correctionPrompt,
      correctionExecutedAt
    ],
    TargetEntities : [ correctionProposals ]
  };
  markSolved @Common.SideEffects : {
    TargetProperties : [
      status
    ]
  };
};

annotate service.FindingCorrectionProposals actions {
  applyCorrection @Common.SideEffects : {
    TargetProperties : [
      applicationStatus,
      applicationError,
      appliedAt
    ]
  };
};

annotate service.FindingOccurrences with @(
  UI.HeaderInfo : {
    TypeName       : 'Ocurrencia',
    TypeNamePlural : 'Ocurrencias',
    Title          : { Value : sourceStartLine },
    Description    : { Value : checkMessage }
  },
  UI.LineItem : [
    { $Type : 'UI.DataField', Label : 'Linea', Value : sourceStartLine },
    { $Type : 'UI.DataField', Label : 'Message ID', Value : messageId },
    { $Type : 'UI.DataField', Label : 'Clase de check', Value : checkClass },
    { $Type : 'UI.DataField', Label : 'Mensaje', Value : checkMessage },
    { $Type : 'UI.DataFieldWithUrl', Label : 'Codigo fuente', Value : sourceCodeUrl, Url : sourceCodeUrl }
  ],
  UI.Facets : [
    { $Type : 'UI.ReferenceFacet', Label : 'Detalle', Target : '@UI.FieldGroup#Details' }
  ],
  UI.FieldGroup #Details : {
    Data : [
      { $Type : 'UI.DataField', Label : 'Tipo', Value : findingObjectType },
      { $Type : 'UI.DataField', Label : 'Objeto', Value : findingObjectName },
      { $Type : 'UI.DataField', Label : 'Nota', Value : findingNoteNumber },
      { $Type : 'UI.DataField', Label : 'Linea', Value : sourceStartLine },
      { $Type : 'UI.DataField', Label : 'Message ID', Value : messageId },
      { $Type : 'UI.DataField', Label : 'Clase de check', Value : checkClass },
      { $Type : 'UI.DataField', Label : 'Mensaje', Value : checkMessage },
      { $Type : 'UI.DataFieldWithUrl', Label : 'Codigo fuente', Value : sourceCodeUrl, Url : sourceCodeUrl }
    ]
  }
);

annotate service.FindingSourceSnapshots with @(
  UI.HeaderInfo : {
    TypeName       : 'Snapshot',
    TypeNamePlural : 'Snapshots',
    Title          : { Value : objectName },
    Description    : { Value : fetchedAt }
  },
  UI.LineItem : [
    { $Type : 'UI.DataField', Label : 'Tipo snapshot', Value : snapshotType },
    { $Type : 'UI.DataField', Label : 'Tipo', Value : objectType },
    { $Type : 'UI.DataField', Label : 'Objeto', Value : objectName },
    { $Type : 'UI.DataField', Label : 'Fecha', Value : fetchedAt },
    { $Type : 'UI.DataField', Label : 'Estado', Value : status },
    { $Type : 'UI.DataField', Label : 'Error', Value : errorMessage }
  ],
  UI.Facets : [
    { $Type : 'UI.ReferenceFacet', Label : 'Codigo fuente', Target : '@UI.FieldGroup#SourceCode' }
  ],
  UI.FieldGroup #SourceCode : {
    Data : [
      { $Type : 'UI.DataField', Label : 'Codigo fuente', Value : sourceCode }
    ]
  }
);

annotate service.FindingCorrectionProposals with @(
  UI.HeaderInfo : {
    TypeName       : 'Propuesta de correccion',
    TypeNamePlural : 'Propuestas de correccion',
    Title          : { Value : createdAt },
    Description    : { Value : confidence }
  },
  UI.LineItem : [
    { $Type : 'UI.DataFieldForAction', Label : 'Aplicar correccion', Action : 'FindingsService.applyCorrection' },
    { $Type : 'UI.DataField', Label : 'Fecha', Value : createdAt },
    { $Type : 'UI.DataField', Label : 'Modelo', Value : model },
    { $Type : 'UI.DataField', Label : 'Certeza', Value : confidence },
    { $Type : 'UI.DataField', Label : 'Estado aplicacion', Value : applicationStatus },
    { $Type : 'UI.DataField', Label : 'Error aplicacion', Value : applicationError },
    { $Type : 'UI.DataField', Label : 'Explicacion', Value : explanation },
    { $Type : 'UI.DataField', Label : 'Prompt enviado', Value : prompt },
    { $Type : 'UI.DataField', Label : 'Codigo corregido', Value : correctedCode }
  ],
  UI.Facets : [
    { $Type : 'UI.ReferenceFacet', Label : 'Resultado', Target : '@UI.FieldGroup#Result' }
  ],
  UI.FieldGroup #Result : {
    Data : [
      { $Type : 'UI.DataField', Label : 'Fecha', Value : createdAt },
      { $Type : 'UI.DataField', Label : 'Modelo', Value : model },
      { $Type : 'UI.DataField', Label : 'Certeza', Value : confidence },
      { $Type : 'UI.DataField', Label : 'Estado aplicacion', Value : applicationStatus },
      { $Type : 'UI.DataField', Label : 'Error aplicacion', Value : applicationError },
      { $Type : 'UI.DataField', Label : 'Fecha aplicacion', Value : appliedAt },
      { $Type : 'UI.DataField', Label : 'Explicacion', Value : explanation },
      { $Type : 'UI.DataField', Label : 'Prompt enviado', Value : prompt },
      { $Type : 'UI.DataField', Label : 'Codigo corregido', Value : correctedCode }
    ]
  }
);
