"use client";

import { DragDropProvider } from "@dnd-kit/react";
import { startTransition, useOptimistic, useState } from "react";
import { toast } from "sonner";
import { moveDeal } from "@/app/(app)/deals/actions";
import { nextPosition, STAGES, type DealStage } from "@/lib/deals";
import {
  applyMove,
  columnDeals,
  isStage,
  type DealMove,
  type KanbanBoardProps,
} from "./board-state";
import { KanbanColumn } from "./kanban-column";

export type { BoardDeal, DealOptions, KanbanBoardProps } from "./board-state";

const MOVE_FAILED = "Nepavyko perkelti sandorio. Bandykite dar kartą.";

export function KanbanBoard({ deals, options }: KanbanBoardProps) {
  // Local copy keeps a saved move even before the server sends fresh props;
  // new props (after revalidatePath or a filter change) replace it.
  const [board, setBoard] = useState(deals);
  const [prevDeals, setPrevDeals] = useState(deals);
  if (deals !== prevDeals) {
    setPrevDeals(deals);
    setBoard(deals);
  }
  // Shows the move at once; when the transition ends without setBoard, the card goes back.
  const [shown, showMove] = useOptimistic(board, applyMove);

  function handleDrop(dealId: string, stage: DealStage) {
    const deal = board.find((d) => d.id === dealId);
    if (!deal || deal.stage === stage) return;
    const move: DealMove = { id: dealId, stage, position: nextPosition(board, stage) };

    startTransition(async () => {
      showMove(move);
      const result = await moveDeal(move.id, move.stage, move.position).catch(() => ({
        error: MOVE_FAILED,
      }));
      if (result.error) {
        toast.error(result.error);
        return;
      }
      startTransition(() => setBoard((current) => applyMove(current, move)));
    });
  }

  return (
    <DragDropProvider
      onDragEnd={(event) => {
        const { source, target } = event.operation;
        if (event.canceled || !source || !target || !isStage(target.id)) return;
        handleDrop(String(source.id), target.id);
      }}
    >
      <div className="grid auto-cols-[minmax(15rem,1fr)] grid-flow-col gap-4 overflow-x-auto pb-2">
        {STAGES.map(({ value }) => (
          <KanbanColumn
            key={value}
            stage={value}
            deals={columnDeals(shown, value)}
            options={options}
          />
        ))}
      </div>
    </DragDropProvider>
  );
}
