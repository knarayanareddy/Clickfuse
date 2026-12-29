import type { IncidentBoard, IncidentCase } from "./types.ts";

export function incidentCaseFromVerdict(board: IncidentBoard, now = new Date()): IncidentCase {
  const createdAt = now.toISOString();
  const topSuspect = board.suspects.suspects[0]?.service ?? board.deploy.service;
  const actionItems = [
    board.verdict.recommendedAction,
    `Page ${board.deploy.service} owner and attach evidence from ${board.verdict.evidence.taskId}.`,
    `Watch checkout p95 and payment-service spans until burn rate falls below 1x.`
  ];

  return {
    id: `INC-${createdAt.slice(0, 10).replaceAll("-", "")}-${createdAt.slice(11, 19).replaceAll(":", "")}`,
    title: `Checkout latency spike after ${board.deploy.service} ${board.deploy.version}`,
    status: "open",
    assignee: "on-call-sre",
    createdAt,
    updatedAt: createdAt,
    source: "verdict-promotion",
    rootCause: board.verdict.rootCause,
    confidence: board.verdict.confidence,
    recommendedAction: board.verdict.recommendedAction,
    actionItems,
    linkedAnalytics: {
      deployService: board.deploy.service,
      deployedAt: board.deploy.deployedAt,
      deployVersion: board.deploy.version,
      topSuspect,
      errorBudgetConsumedPct: board.errorBudget.consumedPct,
      burnRate: board.errorBudget.burnRate,
      evidenceTaskIds: [
        board.timeline.evidence.taskId,
        board.heatmap.evidence.taskId,
        board.diff.evidence.taskId,
        board.suspects.evidence.taskId,
        board.errorBudget.evidence.taskId,
        board.verdict.evidence.taskId
      ].filter((taskId): taskId is string => Boolean(taskId))
    }
  };
}

export function isIncidentCase(value: unknown): value is IncidentCase {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  const analytics = candidate.linkedAnalytics;
  return Boolean(
    typeof candidate.id === "string" &&
      typeof candidate.title === "string" &&
      typeof candidate.status === "string" &&
      ["open", "acknowledged", "mitigating", "resolved"].includes(candidate.status) &&
      typeof candidate.assignee === "string" &&
      typeof candidate.createdAt === "string" &&
      typeof candidate.updatedAt === "string" &&
      typeof candidate.rootCause === "string" &&
      typeof candidate.recommendedAction === "string" &&
      typeof candidate.confidence === "number" &&
      Array.isArray(candidate.actionItems) &&
      candidate.actionItems.every((item) => typeof item === "string") &&
      Boolean(analytics && typeof analytics === "object" && !Array.isArray(analytics)) &&
      typeof (analytics as Record<string, unknown>).topSuspect === "string" &&
      Array.isArray((analytics as Record<string, unknown>).evidenceTaskIds) &&
      ((analytics as Record<string, unknown>).evidenceTaskIds as unknown[]).every((id) => typeof id === "string")
  );
}
