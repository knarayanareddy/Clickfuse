import { z } from "zod";
import type { IncidentBoard } from "./types.ts";

const evidenceSchema = z.object({
  query: z.string().max(20_000),
  rowCount: z.number().int().nonnegative(),
  timeWindow: z.object({ start: z.string(), end: z.string() }),
  confidence: z.number().min(0).max(1),
  taskId: z.string().max(120).optional(),
  durationMs: z.number().nonnegative().optional(),
  runId: z.string().max(120).optional(),
  note: z.string().max(1000).optional()
});

const serviceSchema = z.enum([
  "checkout-api",
  "payment-service",
  "retry-worker",
  "inventory-api",
  "shipping-api"
]);

const timelineSchema = z.object({
  points: z.array(
    z.object({
      minute: z.string(),
      service: serviceSchema,
      p95_ms: z.number(),
      rolling_avg: z.number(),
      upper_band: z.number(),
      lower_band: z.number(),
      is_anomaly: z.boolean()
    })
  ),
  evidence: evidenceSchema
});

const heatmapSchema = z.object({
  services: z.array(serviceSchema),
  times: z.array(z.string()),
  values: z.record(serviceSchema, z.array(z.number())),
  evidence: evidenceSchema
});

const diffSchema = z.object({
  rows: z.array(
    z.object({
      service: serviceSchema,
      before_ms: z.number(),
      after_ms: z.number(),
      amplification: z.number()
    })
  ),
  evidence: evidenceSchema
});

const suspectsSchema = z.object({
  suspects: z.array(
    z.object({
      service: serviceSchema,
      rank: z.number(),
      confidence: z.number(),
      status: z.enum(["confirmed", "supporting", "weakened", "ruled_out"]),
      supportingSignals: z.array(z.string()),
      contradictingSignals: z.array(z.string())
    })
  ),
  reasoning: z.array(
    z.object({
      step: z.number(),
      action: z.string(),
      finding: z.string(),
      confidence: z.number()
    })
  ),
  evidence: evidenceSchema
});

const errorBudgetSchema = z.object({
  consumedPct: z.number(),
  burnRate: z.number(),
  exhaustionEstimate: z.string(),
  evidence: evidenceSchema
});

const verdictSchema = z.object({
  rootCause: z.string().min(1).max(2000),
  confidence: z.number().min(0).max(1),
  signals: z.array(z.string()),
  recommendedAction: z.string(),
  evidence: evidenceSchema
});

export const incidentBoardSchema = z.object({
  timeline: timelineSchema,
  deploy: z.object({
    service: serviceSchema,
    version: z.string(),
    deployedAt: z.string(),
    diff: z.string()
  }),
  heatmap: heatmapSchema,
  diff: diffSchema,
  suspects: suspectsSchema,
  errorBudget: errorBudgetSchema,
  verdict: verdictSchema
});

export function parseIncidentBoard(value: unknown): IncidentBoard {
  const serialized = JSON.stringify(value);
  if (serialized.length > 200_000) {
    throw new Error("Incident board payload exceeds 200 KB.");
  }
  return incidentBoardSchema.parse(value);
}

export function timelineSchemaGuard(value: unknown): value is IncidentBoard["timeline"] {
  return timelineSchema.safeParse(value).success;
}
export function heatmapSchemaGuard(value: unknown): value is IncidentBoard["heatmap"] {
  return heatmapSchema.safeParse(value).success;
}
export function diffSchemaGuard(value: unknown): value is IncidentBoard["diff"] {
  return diffSchema.safeParse(value).success;
}
export function suspectsSchemaGuard(value: unknown): value is IncidentBoard["suspects"] {
  return suspectsSchema.safeParse(value).success;
}
export function errorBudgetSchemaGuard(value: unknown): value is IncidentBoard["errorBudget"] {
  return errorBudgetSchema.safeParse(value).success;
}
export function verdictSchemaGuard(value: unknown): value is IncidentBoard["verdict"] {
  return verdictSchema.safeParse(value).success;
}
