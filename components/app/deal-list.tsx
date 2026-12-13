import { stageLabel, type DealStage } from "@/lib/deals";
import { formatEuro } from "@/lib/format";

type DealListProps = {
  deals: { id: string; title: string; amount: number | null; stage: DealStage }[];
};

// Read-only list of deals for company and contact pages; editing happens on /deals.
export function DealList({ deals }: DealListProps) {
  if (deals.length === 0) {
    return <p className="text-sm text-muted-foreground">Sandorių nėra.</p>;
  }
  return (
    <ul className="divide-y rounded-xl border">
      {deals.map((deal) => (
        <li key={deal.id} className="flex items-center justify-between gap-4 px-4 py-2 text-sm">
          <span className="font-medium">{deal.title}</span>
          <span className="flex gap-4 text-muted-foreground">
            <span>{stageLabel(deal.stage)}</span>
            {deal.amount !== null && <span>{formatEuro(deal.amount)}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
