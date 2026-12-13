import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";

const actions = vi.hoisted(() => ({
  createNote: vi.fn(),
  updateNote: vi.fn(),
  deleteNote: vi.fn(),
  createTask: vi.fn(),
  updateTask: vi.fn(),
  deleteTask: vi.fn(),
  toggleTaskDone: vi.fn(),
}));
vi.mock("@/app/(app)/contacts/[id]/actions", () => actions);
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

import { NotesSection } from "@/components/contacts/notes-section";
import { TasksSection } from "@/components/contacts/tasks-section";
import { TaskDoneToggle } from "@/components/contacts/task-done-toggle";

const CONTACT = "contact-1";
const TODAY = "2026-12-13";

beforeEach(() => vi.clearAllMocks());

describe("NotesSection", () => {
  it("shows an empty message and a create button", () => {
    render(<NotesSection contactId={CONTACT} notes={[]} />);
    expect(screen.getByRole("heading", { name: "Užrašai" })).toBeInTheDocument();
    expect(screen.getByText("Užrašų dar nėra.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Naujas užrašas" })).toBeInTheDocument();
  });

  it("lists notes and opens the edit form with the text filled in", async () => {
    const note = { id: "n1", body: "Skambinti pirmadienį", created_at: "2026-12-13T10:00:00Z" };
    render(<NotesSection contactId={CONTACT} notes={[note]} />);
    const item = screen.getByRole("listitem");
    expect(item).toHaveTextContent("Skambinti pirmadienį");
    fireEvent.click(within(item).getByRole("button", { name: "Redaguoti" }));
    await screen.findByRole("dialog", { name: "Redaguoti užrašą" });
    expect(screen.getByLabelText("Tekstas")).toHaveValue("Skambinti pirmadienį");
  });
});

describe("TasksSection", () => {
  const tasks = [
    { id: "t1", title: "Vėluojanti", due_date: "2026-12-01", done: false },
    { id: "t2", title: "Atlikta sena", due_date: "2026-12-01", done: true },
    { id: "t3", title: "Ateities", due_date: "2026-12-20", done: false },
    { id: "t4", title: "Be termino", due_date: null, done: false },
  ];

  it("shows an empty message", () => {
    render(<TasksSection contactId={CONTACT} tasks={[]} today={TODAY} />);
    expect(screen.getByText("Užduočių dar nėra.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nauja užduotis" })).toBeInTheDocument();
  });

  it("marks only open tasks past their due date as overdue", () => {
    render(<TasksSection contactId={CONTACT} tasks={tasks} today={TODAY} />);
    const rows = screen.getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent("Vėluoja");
    expect(rows[0]).toHaveTextContent("2026-12-01");
    expect(rows[1]).not.toHaveTextContent("Vėluoja");
    expect(rows[2]).not.toHaveTextContent("Vėluoja");
    expect(rows[3]).toHaveTextContent("Be termino");
    expect(screen.getByRole("checkbox", { name: "Atlikta: Atlikta sena" })).toBeChecked();
  });

  it("opens the edit form with title and due date filled in", async () => {
    render(<TasksSection contactId={CONTACT} tasks={[tasks[2]]} today={TODAY} />);
    fireEvent.click(screen.getByRole("button", { name: "Redaguoti" }));
    await screen.findByRole("dialog", { name: "Redaguoti užduotį" });
    expect(screen.getByLabelText("Pavadinimas")).toHaveValue("Ateities");
    expect(screen.getByLabelText("Terminas")).toHaveValue("2026-12-20");
  });
});

describe("TaskDoneToggle", () => {
  it("ticks at once and calls the action with the new value", async () => {
    let finish: (value: { ok: true }) => void = () => {};
    actions.toggleTaskDone.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    render(<TaskDoneToggle contactId={CONTACT} id="t1" title="Paskambinti" done={false} />);
    const box = screen.getByRole("checkbox", { name: "Atlikta: Paskambinti" });
    fireEvent.click(box);
    // Still saving, but the checkbox already shows the new state.
    await waitFor(() => expect(box).toBeChecked());
    expect(actions.toggleTaskDone).toHaveBeenCalledWith(CONTACT, "t1", true);
    finish({ ok: true });
    await waitFor(() => expect(box).toBeEnabled());
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("shows the error when saving fails", async () => {
    actions.toggleTaskDone.mockResolvedValue({ error: "Nepavyko išsaugoti." });
    render(<TaskDoneToggle contactId={CONTACT} id="t1" title="Paskambinti" done />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Atlikta: Paskambinti" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Nepavyko išsaugoti."));
    expect(actions.toggleTaskDone).toHaveBeenCalledWith(CONTACT, "t1", false);
    // Saving failed, so it goes back to the saved value.
    await waitFor(() =>
      expect(screen.getByRole("checkbox", { name: "Atlikta: Paskambinti" })).toBeChecked(),
    );
  });
});
