import { activityLabel, formatActivityDate, type ActivityAction } from "@/lib/activity";
import type { Tables } from "@/lib/supabase/database.types";

type Activity = Pick<Tables<"activities">, "id" | "action" | "summary" | "created_at">;

// Read-only history written by DB triggers (FR-6). The page decides the order (newest first).
export function ActivityList({ activities }: { activities: Activity[] }) {
  return (
    <section aria-label="Veiklos istorija" className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">Veiklos istorija</h2>
      {activities.length === 0 ? (
        <p className="text-muted-foreground text-sm">Veiklos įrašų dar nėra.</p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {activities.map((activity) => (
            <li key={activity.id} className="flex flex-col gap-1 px-4 py-3 text-sm">
              <div className="flex flex-wrap items-baseline gap-x-2">
                {/* The DB check constraint allows only the 4 ActivityAction values. */}
                <span className="font-medium">
                  {activityLabel(activity.action as ActivityAction)}:
                </span>
                <span>{activity.summary}</span>
              </div>
              <span className="text-muted-foreground text-xs">
                {formatActivityDate(activity.created_at)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
