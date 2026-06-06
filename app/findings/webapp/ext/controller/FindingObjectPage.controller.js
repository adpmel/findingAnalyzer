sap.ui.define([
  "sap/m/BusyDialog",
  "sap/m/MessageBox",
  "sap/m/MessageToast"
], function (BusyDialog, MessageBox, MessageToast) {
  "use strict";

  return {
    onProposeCorrection: async function (event) {
      const context = event.getSource().getBindingContext();
      if (!context) {
        MessageBox.error("No se pudo resolver el finding seleccionado.");
        return;
      }

      const busyDialog = new BusyDialog({
        title: "Consultando solución propuesta",
        text: "Consultando solución propuesta"
      });

      busyDialog.open();
      try {
        const operation = context.getModel().bindContext("FindingsService.proposeCorrection(...)", context);
        await operation.execute();
        await requestCorrectionSideEffects(context);
        MessageToast.show("Corrección propuesta actualizada.");
      } catch (error) {
        MessageBox.error(readErrorMessage(error));
      } finally {
        busyDialog.close();
        busyDialog.destroy();
      }
    }
  };
});

async function requestCorrectionSideEffects(context) {
  if (typeof context.requestSideEffects !== "function") {
    return;
  }

  await context.requestSideEffects([
    { $PropertyPath: "status" },
    { $PropertyPath: "correctedCode" },
    { $PropertyPath: "correctionConfidence" },
    { $PropertyPath: "correctionExplanation" },
    { $PropertyPath: "correctionPrompt" },
    { $NavigationPropertyPath: "correctionProposals" }
  ]);
}

function readErrorMessage(error) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "No se pudo consultar la solución propuesta.";
}
