// Labels for activities.action (design 6.1).
export const ACTIVITY_LABELS = {
  created: "Sukurta",
  updated: "Atnaujinta",
  deleted: "Ištrinta",
  stage_changed: "Pakeistas etapas",
} as const;

export type ActivityAction = keyof typeof ACTIVITY_LABELS;

export function activityLabel(action: ActivityAction): string {
  return ACTIVITY_LABELS[action];
}

// Explicit time zone: the server (UTC) and the browser show the same time.
const dateFormatter = new Intl.DateTimeFormat("lt-LT", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Vilnius",
});

export function formatActivityDate(iso: string): string {
  return dateFormatter.format(new Date(iso));
}
