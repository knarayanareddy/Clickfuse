import test from "node:test";
import assert from "node:assert/strict";
import { buildIncidentBoard } from "../src/lib/investigation.ts";
import { parseIncidentBoard } from "../src/lib/board-validation.ts";
import { incidentCaseFromVerdict, isIncidentCase } from "../src/lib/incident-case-model.ts";

test("fixture board passes validation and promotes to an incident case", () => {
  const board = parseIncidentBoard(buildIncidentBoard());
  const incident = incidentCaseFromVerdict(board, new Date("2026-07-22T15:05:00.000Z"));
  assert.equal(isIncidentCase(incident), true);
  assert.equal(incident.linkedAnalytics.topSuspect, "payment-service");
});

test("isIncidentCase rejects malformed stored records", () => {
  assert.equal(isIncidentCase(null), false);
  assert.equal(isIncidentCase({ id: "INC-1", status: "open" }), false);
  assert.equal(
    isIncidentCase({ id: "INC-1", title: "x", status: "bogus", actionItems: [1], linkedAnalytics: {} }),
    false
  );
});

test("parseIncidentBoard rejects invalid and oversized payloads", () => {
  assert.throws(() => parseIncidentBoard({}), /Invalid input|expected/i);
  const board = buildIncidentBoard();
  board.verdict.rootCause = "x".repeat(210_000);
  assert.throws(() => parseIncidentBoard(board), /exceeds 200 KB/);
});
