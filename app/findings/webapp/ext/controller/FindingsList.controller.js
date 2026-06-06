sap.ui.define([
  "sap/m/BusyDialog",
  "sap/m/MessageBox",
  "sap/m/MessageToast"
], function (BusyDialog, MessageBox, MessageToast) {
  "use strict";

  return {
    onBulkProposeCorrection: async function (event) {
      const contexts = readSelectedContexts(event);
      if (contexts.length === 0) {
        MessageBox.error("Selecciona al menos un finding.");
        return;
      }

      const busyDialog = new BusyDialog({
        title: "Consultando soluciones propuestas",
        text: `Procesando ${contexts.length} findings`
      });

      busyDialog.open();
      try {
        const keys = await Promise.all(contexts.map(readFindingKeyFromContext));
        const response = await fetch(`${readServiceUrl(contexts, event)}proposeCorrections`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            keys: JSON.stringify(keys)
          })
        });

        const result = await readJsonResponse(response);
        if (!response.ok) {
          throw new Error(result.error?.message || "No se pudieron proponer las correcciones.");
        }

        await requestCorrectionSideEffects(contexts);
        showBulkResult(result);
      } catch (error) {
        MessageBox.error(readErrorMessage(error));
      } finally {
        busyDialog.close();
        busyDialog.destroy();
      }
    }
  };
});

function readSelectedContexts(event) {
  if (typeof event.getParameter === "function") {
    const contexts = event.getParameter("contexts") || event.getParameter("selectedContexts");
    if (Array.isArray(contexts)) {
      return contexts;
    }
  }

  const source = typeof event.getSource === "function" ? event.getSource() : null;
  const context = source && typeof source.getBindingContext === "function" ? source.getBindingContext() : null;
  return context ? [context] : [];
}

function readServiceUrl(contexts, event) {
  const context = contexts[0];
  const model = context && typeof context.getModel === "function"
    ? context.getModel()
    : readSourceModel(event);

  const serviceUrl = model && typeof model.getServiceUrl === "function"
    ? model.getServiceUrl()
    : "/odata/v4/findings/";

  return serviceUrl.endsWith("/") ? serviceUrl : `${serviceUrl}/`;
}

function readSourceModel(event) {
  const source = typeof event.getSource === "function" ? event.getSource() : null;
  return source && typeof source.getModel === "function" ? source.getModel() : null;
}

async function readFindingKeyFromContext(context) {
  const data = typeof context.requestObject === "function"
    ? await context.requestObject()
    : typeof context.getObject === "function"
      ? context.getObject()
      : {};

  const key = readFindingKey(data) || readFindingKeyFromPath(typeof context.getPath === "function" ? context.getPath() : "");
  if (!key) {
    throw new Error("No se pudo resolver la clave de uno de los findings seleccionados.");
  }

  return key;
}

function readFindingKey(data) {
  if (!data) {
    return null;
  }

  const objectType = readString(data.objectType);
  const objectName = readString(data.objectName);
  const noteNumber = readString(data.noteNumber);
  const checkClass = readString(data.checkClass);
  const messageId = readString(data.messageId);

  return objectType && objectName && noteNumber && checkClass && messageId
    ? { objectType, objectName, noteNumber, checkClass, messageId }
    : null;
}

function readFindingKeyFromPath(path) {
  const key = {
    objectType: readKeyPredicate(path, "objectType"),
    objectName: readKeyPredicate(path, "objectName"),
    noteNumber: readKeyPredicate(path, "noteNumber"),
    checkClass: readKeyPredicate(path, "checkClass"),
    messageId: readKeyPredicate(path, "messageId")
  };

  return key.objectType && key.objectName && key.noteNumber && key.checkClass && key.messageId ? key : null;
}

function readKeyPredicate(path, propertyName) {
  const match = new RegExp(`${propertyName}='((?:''|[^'])*)'`).exec(path);
  return match ? decodeURIComponent(match[1].replace(/''/g, "'")) : null;
}

function readString(value) {
  return typeof value === "string" && value.length > 0 ? value : null;
}

async function readJsonResponse(response) {
  const text = await response.text();
  return text ? JSON.parse(text) : {};
}

async function requestCorrectionSideEffects(contexts) {
  await Promise.all(contexts.map(async (context) => {
    if (typeof context.requestSideEffects !== "function") {
      return;
    }

    await context.requestSideEffects([
      { $PropertyPath: "status" },
      { $PropertyPath: "correctedCode" },
      { $PropertyPath: "correctionConfidence" },
      { $PropertyPath: "correctionExplanation" },
      { $PropertyPath: "correctionPrompt" },
      { $PropertyPath: "correctionExecutedAt" },
      { $NavigationPropertyPath: "correctionProposals" }
    ]);
  }));
}

function showBulkResult(result) {
  const message = result.message || `Correcciones propuestas: ${result.succeeded || 0}. Fallos: ${result.failed || 0}.`;
  if (result.failed > 0) {
    MessageBox.warning(message);
  } else {
    MessageToast.show(message);
  }
}

function readErrorMessage(error) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "No se pudieron proponer las correcciones.";
}
