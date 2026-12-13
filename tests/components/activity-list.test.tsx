import { render, screen, within } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { ActivityList } from "@/components/activity/activity-list";

const activity = (id: string, action: string, summary: string, created_at: string) => ({
  id,
  action,
  summary,
  created_at,
});

describe("ActivityList", () => {
  it("shows a heading and an empty message when there is no history", () => {
    render(<ActivityList activities={[]} />);
    expect(screen.getByRole("heading", { name: "Veiklos istorija" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Veiklos istorija" })).toBeInTheDocument();
    expect(screen.getByText("Veiklos įrašų dar nėra.")).toBeInTheDocument();
  });

  it("shows each entry with its Lithuanian action, summary and Vilnius time, in the given order", () => {
    render(
      <ActivityList
        activities={[
          activity(
            "2",
            "stage_changed",
            "Sandoris „Svetainė“: Naujas → Derybos",
            "2026-12-13T16:45:00Z",
          ),
          activity("1", "created", "Kontaktas „Jonas Jonaitis“", "2026-12-13T12:05:00Z"),
        ]}
      />,
    );
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(within(items[0]).getByText("Pakeistas etapas:")).toBeInTheDocument();
    expect(within(items[0]).getByText("Sandoris „Svetainė“: Naujas → Derybos")).toBeInTheDocument();
    expect(within(items[0]).getByText("2026-12-13 18:45")).toBeInTheDocument();
    expect(within(items[1]).getByText("Sukurta:")).toBeInTheDocument();
    expect(within(items[1]).getByText("2026-12-13 14:05")).toBeInTheDocument();
    expect(screen.queryByText("Veiklos įrašų dar nėra.")).not.toBeInTheDocument();
  });

  it("shows the deleted action label", () => {
    render(
      <ActivityList
        activities={[activity("3", "deleted", "Užrašas: Skambutis", "2026-12-13T10:00:00Z")]}
      />,
    );
    expect(screen.getByText("Ištrinta:")).toBeInTheDocument();
  });
});
