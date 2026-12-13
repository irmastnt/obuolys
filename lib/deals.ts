// Tvarka = kanban stulpelių tvarka; reikšmės = Postgres enum deal_stage.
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

// Pozicija naujai ar perkeltai kortelei stulpelio gale.
export function nextPosition(
  deals: ReadonlyArray<{ stage: DealStage; position: number }>,
  stage: DealStage,
): number {
  const positions = deals.filter((d) => d.stage === stage).map((d) => d.position);
  return positions.length === 0 ? 0 : Math.max(...positions) + 1;
}
