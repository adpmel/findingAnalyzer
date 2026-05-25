import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ODataJsonFindingSource } from "../src/infrastructure/sources/odataJsonFindingSource.js";

describe("ODataJsonFindingSource", () => {
  it("maps exported OData findings into the domain model", async () => {
    const source = new ODataJsonFindingSource({
      d: {
        results: [
          {
            ID: ".1~8E315C949BC91FE18D94AC957BDD5693.2~F67CD8B27D551FE18D846D0661402829",
            item_id: "8e315c94-9bc9-1fe1-8d94-ac957bdd5693",
            project_id: "f67cd8b2-7d55-1fe1-8d84-6d0661402829",
            display_id: "5e54b27a-05f7-1fe1-95d4-0a58fe1483eb",
            priority: 3,
            crit_indicator: 0,
            check_title: "Search problematic statements",
            check_message: "SELECT SINGLE is possibly not unique",
            obj_type: "PROG",
            obj_name: "ZRGGBS000",
            package_name: "ZPGPT",
            person_responsible: "MMNIETO",
            note_number: "1912445",
            has_quickfixes: "Mass-Enabled Quick Fixes",
            qf_assured_for_release: "Not transferable",
            note_title: "ABAP custom code migration for SAP HANA",
            application_component: "N/A",
            referenced_object_type: "N/A",
            referenced_object_name: "N/A",
            simplification_item_state: "Database-specific finding",
            change_category: "Technical",
            additional_information: "N/A",
            check_class: "CL_CI_TEST_NO_ORDER_BY",
            message_id: "AMB_SINGLE",
            counter_fnd: "1",
            link_to_note: "https://me.sap.com/notes/1912445",
            link_to_source_code: "https://example.test/source",
            usage_information: "Unknown",
            scope_information: "In scope"
          }
        ]
      }
    });

    const findings = await source.load();

    assert.equal(findings.length, 1);
    assert.equal(findings[0]?.priority, 3);
    assert.equal(findings[0]?.objectName, "ZRGGBS000");
    assert.equal(findings[0]?.findingCount, 1);
  });

  it("rejects payloads without d.results", async () => {
    const source = new ODataJsonFindingSource({ value: [] });

    await assert.rejects(() => source.load(), /d\.results/);
  });
});
