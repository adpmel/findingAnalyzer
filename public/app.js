const table = document.querySelector("#findings-table");
const fileInput = document.querySelector("#finding-file");
const filterInput = document.querySelector("#finding-filter");
const statusMessage = document.querySelector("#status-message");

let findings = [];

fileInput.addEventListener("change", async () => {
  const file = fileInput.files?.[0];
  if (!file) {
    return;
  }

  setStatus("Importando findings...");

  try {
    const payload = await file.text();
    const response = await fetch("/api/findings/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error ?? "No se pudo importar el archivo.");
    }

    await refreshFindings();
    setStatus("Findings importados.");
  } catch (error) {
    setStatus(error instanceof Error ? error.message : "Error inesperado.");
  } finally {
    fileInput.value = "";
  }
});

filterInput.addEventListener("input", () => {
  renderTable(findings);
});

await refreshFindings();

async function refreshFindings() {
  const response = await fetch("/api/findings");
  const result = await response.json();
  findings = result.findings;
  renderSummary(result.summary);
  renderTable(findings);
}

function renderSummary(summary) {
  document.querySelector("#total-count").textContent = summary.total;
  document.querySelector("#priority-1").textContent = summary.byPriority[1];
  document.querySelector("#priority-2").textContent = summary.byPriority[2];
  document.querySelector("#priority-3").textContent = summary.byPriority[3];
  document.querySelector("#priority-4").textContent = summary.byPriority[4];
}

function renderTable(items) {
  const query = filterInput.value.trim().toLowerCase();
  const visibleItems = query.length === 0 ? items : items.filter((finding) => matchesFilter(finding, query));

  table.replaceChildren(
    ...(visibleItems.length > 0
      ? visibleItems.map(renderRow)
      : [renderEmptyRow(query.length > 0 ? "No hay findings para el filtro indicado." : "Carga un JSON para empezar.")])
  );
}

function renderRow(finding) {
  const row = document.createElement("tr");
  row.append(
    cell(finding.priority),
    cell(`${finding.objectType} ${finding.objectName}`),
    cell(finding.packageName),
    cell(finding.personResponsible),
    cell(finding.checkMessage),
    linkCell(finding.noteNumber, finding.noteUrl),
    cell(finding.scopeInformation)
  );
  return row;
}

function renderEmptyRow(message) {
  const row = document.createElement("tr");
  const td = cell(message);
  td.className = "empty-row";
  td.colSpan = 7;
  row.append(td);
  return row;
}

function cell(value) {
  const td = document.createElement("td");
  td.textContent = String(value);
  return td;
}

function linkCell(label, href) {
  const td = document.createElement("td");
  if (!href || href === "N/A") {
    td.textContent = label;
    return td;
  }

  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.target = "_blank";
  anchor.rel = "noreferrer";
  anchor.textContent = label;
  td.append(anchor);
  return td;
}

function matchesFilter(finding, query) {
  return [
    finding.objectName,
    finding.objectType,
    finding.packageName,
    finding.personResponsible,
    finding.checkMessage,
    finding.checkTitle,
    finding.noteNumber
  ]
    .join(" ")
    .toLowerCase()
    .includes(query);
}

function setStatus(message) {
  statusMessage.textContent = message;
}
