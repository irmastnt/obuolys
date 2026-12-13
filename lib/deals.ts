// Order = kanban column order; values = Postgres enum deal_stage.
export const STAGES = [
  { value: "new", label: "Naujas" },
  { value: "contacted", label: "Susisiekta" },
  { value: "negotiation", label: "Derybos" },
  { value: "won", label: "Laimėtas" },
  { value: "lost", label: "Pralaimėtas" },
] as const;

export type DealStage = (typeof STAGES)[number]["value"];

export const STAGE_VALUES = STAGES.map((s) => s.value) as [
  DealStage,
  ...DealStage[],
];

const STAGE_LABELS = Object.fromEntries(
  STAGES.map((s) => [s.value, s.label]),
) as Record<DealStage, string>;

export function stageLabel(stage: DealStage): string {
  return STAGE_LABELS[stage];
}

// Position for a new or moved card: the end of the column.
export function nextPosition(
  deals: ReadonlyArray<{ stage: DealStage; position: number }>,
  stage: DealStage,
): number {
  const positions = deals.filter((d) => d.stage === stage).map((d) => d.position);
  return positions.length === 0 ? 0 : Math.max(...positions) + 1;
}

// Board ?company= filter: only an id of the user's own companies (list comes through RLS).
// Anything else (empty, not a UUID, foreign, repeated) is ignored and all deals are shown.
export function companyFilter(
  value: string | string[] | undefined,
  companies: ReadonlyArray<{ id: string }>,
): string | null {
  if (typeof value !== "string") return null;
  return companies.some((c) => c.id === value) ? value : null;
}
