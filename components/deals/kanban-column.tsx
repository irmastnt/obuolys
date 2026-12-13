"use client";

import { useDroppable } from "@dnd-kit/react";
import { stageLabel, type DealStage } from "@/lib/deals";
import { formatEuro } from "@/lib/format";
import { cn } from "@/lib/utils";
import { columnTotal, type BoardDeal, type DealOptions } from "./board-state";
import { DEAL_DRAG_TYPE, DealCard } from "./deal-card";

type Props = { stage: DealStage; deals: BoardDeal[]; options: DealOptions };

export function KanbanColumn({ stage, deals, options }: Props) {
  const { ref, isDropTarget } = useDroppable({ id: stage, accept: DEAL_DRAG_TYPE });
  const label = stageLabel(stage);

  return (
    <section
      ref={ref}
      aria-label={label}
      className={cn(
        "bg-muted/50 flex min-h-64 flex-col gap-3 rounded-xl p-3",
        isDropTarget && "ring-primary/40 ring-2",
      )}
    >
      <header className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold">
          {label} <span className="text-muted-foreground font-normal">({deals.length})</span>
        </h2>
        <span className="text-muted-foreground text-sm tabular-nums">
          {formatEuro(columnTotal(deals))}
        </span>
      </header>
      {deals.length === 0 ? (
        <p className="text-muted-foreground text-xs">Sandorių nėra</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {deals.map((deal) => (
            <DealCard key={deal.id} deal={deal} options={options} />
          ))}
        </ul>
      )}
    </section>
  );
}
