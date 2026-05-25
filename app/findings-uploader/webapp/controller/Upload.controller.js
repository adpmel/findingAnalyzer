sap.ui.define(
  ["sap/ui/core/mvc/Controller", "sap/m/MessageToast"],
  function (Controller, MessageToast) {
    "use strict";

    return Controller.extend("finding.analyzer.uploader.controller.Upload", {
      onInit: function () {
        this._fileContent = null;
      },

      onFileChange: function (event) {
        const files = event.getParameter("files");
        const file = files && files[0];

        if (!file) {
          this._fileContent = null;
          this.byId("uploadButton").setEnabled(false);
          return;
        }

        const reader = new FileReader();
        reader.onload = () => {
          this._fileContent = String(reader.result || "");
          this.byId("uploadButton").setEnabled(true);
          this._showMessage("Information", "JSON preparado para cargar.");
        };
        reader.onerror = () => {
          this._fileContent = null;
          this.byId("uploadButton").setEnabled(false);
          this._showMessage("Error", "No se pudo leer el fichero seleccionado.");
        };
        reader.readAsText(file);
      },

      onUpload: async function () {
        if (!this._fileContent) {
          MessageToast.show("Selecciona un fichero JSON antes de cargar.");
          return;
        }

        this.byId("uploadButton").setEnabled(false);
        this._showMessage("Information", "Cargando findings...");

        try {
          const response = await fetch("/odata/v4/findings-import/importFromJson", {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              payload: this._fileContent
            })
          });

          const result = await response.json();

          if (!response.ok) {
            throw new Error(result.error?.message || "No se pudo cargar el JSON.");
          }

          this._showMessage("Success", `Carga completada. Importados: ${result.imported}. Omitidos: ${result.skipped}.`);
        } catch (error) {
          this._showMessage("Error", error instanceof Error ? error.message : "Error inesperado.");
        } finally {
          this.byId("uploadButton").setEnabled(true);
        }
      },

      _showMessage: function (type, text) {
        const message = this.byId("resultMessage");
        message.setType(type);
        message.setText(text);
        message.setVisible(true);
      }
    });
  }
);
