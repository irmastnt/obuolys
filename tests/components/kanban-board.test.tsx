import { act, render, screen, within } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";

// jsdom cannot do real pointer dragging, so the dnd-kit provider is replaced by one that
// hands us its onDragEnd; the test then "drops" a card by calling it like dnd-kit would.
type DragEnd = (event: {
  canceled: boolean;
  operation: { source: { id: string } | null; target: { id: string } | null };
}) => void;
let dragEnd: DragEnd = () => {};
vi.mock("@dnd-kit/react", () => ({
  DragDropProvider: ({
    children,
    onDragEnd,
  }: {
    children: React.ReactNode;
    onDragEnd: DragEnd;
  }) => {
    dragEnd = onDragEnd;
    return children;
  },
  useDraggable: () => ({ ref: () => {}, isDragging: false }),
  useDroppable: () => ({ ref: () => {}, isDropTarget: false }),
}));

const moveDeal = vi.fn();
vi.mock("@/app/(app)/deals/actions", () => ({
  moveDeal: (...args: unknown[]) => moveDeal(...args),
  createDeal: vi.fn(),
  updateDeal: vi.fn(),
  deleteDeal: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
const toastError = vi.fn();
vi.mock("sonner", () => ({ toast: { error: (msg: string) => toastError(msg) } }));

import { KanbanBoard, type BoardDeal, type DealOptions } from "@/components/deals/kanban-board";

const options: DealOptions = { contacts: [], companies: [] };

const deals: BoardDeal[] = [
  {
    id: "d1",
    title: "Svetainė",
    amount: 2400,
    stage: "new",
    position: 0,
    contactId: "k1",
    companyId: "c1",
    contactName: "Jonas Jonaitis",
    companyName: "UAB Obuolys",
  },
  {
    id: "d2",
    title: "Logotipas",
    amount: 150.5,
    stage: "new",
    position: 1,
    contactId: null,
    companyId: "c2",
    contactName: null,
    companyName: "UAB Kriaušė",
  },
  {
    id: "d3",
    title: "Konsultacija",
    amount: null,
    stage: "negotiation",
    position: 4,
    contactId: "k2",
    companyId: null,
    contactName: "Ona",
    companyName: null,
  },
];

const column = (label: string) => within(screen.getByRole("region", { name: label }));

function drop(dealId: string, stage: string) {
  dragEnd({ canceled: false, operation: { source: { id: dealId }, target: { id: stage } } });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("KanbanBoard", () => {
  it("shows 5 Lithuanian columns with count, € sum and card details", () => {
    render(<KanbanBoard deals={deals} options={options} />);
    for (const label of ["Naujas", "Susisiekta", "Derybos", "Laimėtas", "Pralaimėtas"]) {
      expect(screen.getByRole("region", { name: label })).toBeInTheDocument();
    }
    const naujas = column("Naujas");
    expect(naujas.getByRole("heading")).toHaveTextContent("Naujas (2)");
    expect(naujas.getByText("2 550,50 €")).toBeInTheDocument();
    expect(naujas.getByText("2 400 €")).toBeInTheDocument();
    expect(naujas.getByText("Jonas Jonaitis · UAB Obuolys")).toBeInTheDocument();
    expect(column("Laimėtas").getByText("Sandorių nėra")).toBeInTheDocument();
    expect(column("Laimėtas").getByText("0 €")).toBeInTheDocument();
    // A deal without an amount counts as 0 and shows no amount on its card.
    expect(column("Derybos").getByRole("heading")).toHaveTextContent("Derybos (1)");
    expect(column("Derybos").getAllByText(/€$/).map((el) => el.textContent)).toEqual(["0 €"]);
  });

  it("moves the card at once and keeps it there when moveDeal succeeds", async () => {
    let finish: (v: { ok: true }) => void = () => {};
    moveDeal.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    render(<KanbanBoard deals={deals} options={options} />);

    act(() => drop("d1", "negotiation"));
    // Optimistic: already in "Derybos" while the server is still working.
    expect(column("Derybos").getByText("Svetainė")).toBeInTheDocument();
    expect(moveDeal).toHaveBeenCalledWith("d1", "negotiation", 5);

    await act(async () => finish({ ok: true }));
    expect(column("Derybos").getByText("Svetainė")).toBeInTheDocument();
    expect(column("Naujas").queryByText("Svetainė")).not.toBeInTheDocument();
    expect(toastError).not.toHaveBeenCalled();
  });

  it("puts the card back and shows an error when moveDeal fails", async () => {
    moveDeal.mockResolvedValue({ error: "Sandoris nerastas." });
    render(<KanbanBoard deals={deals} options={options} />);

    await act(async () => drop("d1", "won"));
    expect(column("Naujas").getByText("Svetainė")).toBeInTheDocument();
    expect(column("Laimėtas").queryByText("Svetainė")).not.toBeInTheDocument();
    expect(toastError).toHaveBeenCalledWith("Sandoris nerastas.");
  });

  it("puts the card back with a Lithuanian message when the request itself fails", async () => {
    moveDeal.mockRejectedValue(new Error("network"));
    render(<KanbanBoard deals={deals} options={options} />);

    await act(async () => drop("d2", "lost"));
    expect(column("Naujas").getByText("Logotipas")).toBeInTheDocument();
    expect(toastError).toHaveBeenCalledWith("Nepavyko perkelti sandorio. Bandykite dar kartą.");
  });

  it("ignores cancelled drags, drops in the same column and unknown targets", async () => {
    render(<KanbanBoard deals={deals} options={options} />);
    await act(async () => {
      dragEnd({ canceled: true, operation: { source: { id: "d1" }, target: { id: "won" } } });
      drop("d1", "new");
      drop("d1", "d2");
      dragEnd({ canceled: false, operation: { source: { id: "d1" }, target: null } });
    });
    expect(moveDeal).not.toHaveBeenCalled();
    expect(column("Naujas").getByText("Svetainė")).toBeInTheDocument();
  });

  it("shows fresh server data when new deals arrive as props", () => {
    const { rerender } = render(<KanbanBoard deals={deals} options={options} />);
    rerender(<KanbanBoard deals={[{ ...deals[0], stage: "won" }]} options={options} />);
    expect(column("Laimėtas").getByText("Svetainė")).toBeInTheDocument();
    expect(screen.queryByText("Logotipas")).not.toBeInTheDocument();
  });
});
