sap.ui.define(
  ["sap/ui/core/mvc/Controller", "sap/m/MessageToast", "sap/ui/model/json/JSONModel"],
  function (Controller, MessageToast, JSONModel) {
    "use strict";

    return Controller.extend("finding.analyzer.uploader.controller.Upload", {
      onInit: function () {
        this._fileContent = null;
        this.getView().setModel(
          new JSONModel({
            items: [],
            statusText: "Cargando proyectos..."
          }),
          "projects"
        );
        this._loadProjects();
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

          this._showImportResult(result);
        } catch (error) {
          this._showMessage("Error", error instanceof Error ? error.message : "Error inesperado.");
        } finally {
          this.byId("uploadButton").setEnabled(true);
        }
      },

      onRefreshProjects: function () {
        this._loadProjects();
      },

      onProjectSelectionChange: function () {
        this._updateODataLoadButton();
      },

      onLoadFromOData: async function () {
        const projectId = this.byId("projectSelect").getSelectedKey();
        const maxFindings = Number(this.byId("maxFindingsInput").getValue());

        if (!this._isValidProjectId(projectId)) {
          MessageToast.show("Selecciona un proyecto valido.");
          return;
        }

        this.byId("odataLoadButton").setEnabled(false);
        this._showMessage("Information", "Cargando findings desde el servicio...");

        try {
          const response = await fetch("/odata/v4/findings-import/importFromOData", {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              projectId,
              maxFindings
            })
          });

          const result = await response.json();

          if (!response.ok) {
            throw new Error(result.error?.message || "No se pudo cargar desde el servicio.");
          }

          this._showImportResult(result);
        } catch (error) {
          this._showMessage("Error", error instanceof Error ? error.message : "Error inesperado.");
        } finally {
          this._updateODataLoadButton();
        }
      },

      _loadProjects: async function () {
        const model = this.getView().getModel("projects");
        model.setProperty("/statusText", "Cargando proyectos...");
        this.byId("odataLoadButton").setEnabled(false);

        try {
          const response = await fetch("/odata/v4/findings-import/getProjects", {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({})
          });

          const result = await response.json();

          if (!response.ok) {
            throw new Error(result.error?.message || "No se pudieron recuperar los proyectos.");
          }

          const projects = Array.isArray(result.value) ? result.value : result;
          model.setProperty("/items", projects);
          model.setProperty(
            "/statusText",
            projects.length === 0 ? "No se han encontrado proyectos." : `${projects.length} proyectos disponibles.`
          );

          const projectSelect = this.byId("projectSelect");
          if (projects.length > 0 && !projectSelect.getSelectedKey()) {
            projectSelect.setSelectedKey(projects[0].projectId);
          }
        } catch (error) {
          model.setProperty("/items", []);
          model.setProperty("/statusText", error instanceof Error ? error.message : "Error inesperado al cargar proyectos.");
        } finally {
          this._updateODataLoadButton();
        }
      },

      _showMessage: function (type, text) {
        const message = this.byId("resultMessage");
        message.setType(type);
        message.setText(text);
        message.setVisible(true);
      },

      _showImportResult: function (result) {
        this._showMessage(
          "Success",
          `Carga completada. Notas: ${result.importedNotes}. Findings: ${result.imported}. ` +
            `Ocurrencias: ${result.importedOccurrences}. Notas agrupadas: ${result.skippedNotes}. ` +
            `Findings agrupados: ${result.skippedFindings}. Ocurrencias omitidas: ${result.skippedOccurrences}.`
        );
      },

      _isValidProjectId: function (projectId) {
        return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(projectId.trim());
      },

      _updateODataLoadButton: function () {
        this.byId("odataLoadButton").setEnabled(this._isValidProjectId(this.byId("projectSelect").getSelectedKey()));
      }
    });
  }
);
