import Link from "next/link";
import { EmptyState } from "@/components/app/empty-state";
import { buttonVariants } from "@/components/ui/button";

// Shown when a page calls notFound(): the record does not exist or belongs to another user.
export default function NotFound() {
  return (
    <EmptyState
      title="Įrašas nerastas"
      description="Galbūt jis ištrintas arba nuoroda neteisinga."
      action={
        <Link href="/deals" className={buttonVariants()}>
          Grįžti į pradžią
        </Link>
      }
    />
  );
}
