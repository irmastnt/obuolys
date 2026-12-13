import { describe, it, expect } from "vitest";
import { ACTIVITY_LABELS, activityLabel, formatActivityDate } from "@/lib/activity";

describe("activityLabel", () => {
  it("kiekvienam veiksmui grąžina lietuvišką pavadinimą", () => {
    expect(activityLabel("created")).toBe("Sukurta");
    expect(activityLabel("updated")).toBe("Atnaujinta");
    expect(activityLabel("deleted")).toBe("Ištrinta");
    expect(activityLabel("stage_changed")).toBe("Pakeistas etapas");
  });

  it("apima lygiai 4 dizaino 6.1 veiksmus", () => {
    expect(Object.keys(ACTIVITY_LABELS).sort()).toEqual(
      ["created", "deleted", "stage_changed", "updated"],
    );
  });
});

describe("formatActivityDate", () => {
  it("rodo Lietuvos laiką žiemą (UTC+2), nepriklausomai nuo kompiuterio laiko juostos", () => {
    expect(formatActivityDate("2026-12-13T12:05:00Z")).toBe("2026-12-13 14:05");
  });

  it("vasarą naudoja UTC+3 ir teisingai pereina į kitą dieną", () => {
    expect(formatActivityDate("2026-07-01T21:30:00Z")).toBe("2026-07-02 00:30");
  });

  it("supranta Supabase timestamptz formatą su +00:00", () => {
    expect(formatActivityDate("2026-12-13T12:05:00.123456+00:00")).toBe(
      "2026-12-13 14:05",
    );
  });
});
