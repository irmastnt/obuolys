"use client";

import { useDraggable } from "@dnd-kit/react";
import { formatEuro } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { BoardDeal, DealOptions } from "./board-state";
import { DealForm } from "./deal-form";

export const DEAL_DRAG_TYPE = "deal";

export function DealCard({ deal, options }: { deal: BoardDeal; options: DealOptions }) {
  const { ref, isDragging } = useDraggable({ id: deal.id, type: DEAL_DRAG_TYPE });
  const people = [deal.contactName, deal.companyName].filter(Boolean).join(" · ");

  return (
    <li
      ref={ref}
      data-testid={`deal-${deal.id}`}
      className={cn(
        "bg-card text-card-foreground ring-foreground/10 cursor-grab list-none rounded-lg p-3 text-sm shadow-xs ring-1",
        isDragging && "opacity-60",
      )}
    >
      <p className="font-medium">{deal.title}</p>
      {deal.amount !== null && <p className="mt-1 tabular-nums">{formatEuro(deal.amount)}</p>}
      {people && <p className="text-muted-foreground mt-1 text-xs">{people}</p>}
      {/* A button does not start a drag (dnd-kit skips interactive elements). */}
      <div className="mt-2">
        <DealForm deal={deal} options={options} />
      </div>
    </li>
  );
}
