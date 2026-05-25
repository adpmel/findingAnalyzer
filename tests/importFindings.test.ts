import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ImportFindings } from "../src/application/useCases/importFindings.js";
import type { FindingSource } from "../src/application/ports/findingSource.js";
import { InMemoryFindingRepository } from "../src/infrastructure/repositories/inMemoryFindingRepository.js";
import { createFinding } from "../src/domain/findingFactory.js";

describe("ImportFindings", () => {
  it("stores unique findings by id", async () => {
    const repository = new InMemoryFindingRepository();
    const useCase = new ImportFindings(repository);
    const finding = createFinding({
      id: "1",
      itemId: "item",
      projectId: "project",
      displayId: "display",
      priority: 3,
      criticality: 0,
      checkTitle: "title",
      checkMessage: "message",
      objectType: "PROG",
      objectName: "ZTEST",
      packageName: "ZPKG",
      personResponsible: "USER",
      noteNumber: "1912445",
      quickfixAvailability: "N/A",
      quickfixReleaseAssurance: "N/A",
      noteTitle: "note",
      applicationComponent: "N/A",
      referencedObjectType: "N/A",
      referencedObjectName: "N/A",
      simplificationItemState: "state",
      changeCategory: "Technical",
      additionalInformation: "N/A",
      checkClass: "CHECK",
      messageId: "MSG",
      findingCount: 1,
      noteUrl: "https://example.test/note",
      sourceCodeUrl: "https://example.test/source",
      usageInformation: "Unknown",
      scopeInformation: "In scope"
    });
    const source: FindingSource = {
      load: async () => [finding, finding]
    };

    const result = await useCase.execute(source);
    const stored = await repository.findAll();

    assert.equal(result.imported, 1);
    assert.equal(stored.length, 1);
  });
});
