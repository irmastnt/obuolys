import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/app/empty-state";
import { contactName } from "@/components/contacts/contact-list";
import { toBoardDeal, type DealOptions } from "@/components/deals/board-state";
import { CompanyFilter } from "@/components/deals/company-filter";
import { DealForm } from "@/components/deals/deal-form";
import { KanbanBoard } from "@/components/deals/kanban-board";
import { buttonVariants } from "@/components/ui/button";
import { companyFilter } from "@/lib/deals";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Sandoriai | Mini CRM" };

const DEAL_COLUMNS =
  "id, title, amount, stage, position, contact_id, company_id, contacts(first_name, last_name), companies(name)";

type Db = Awaited<ReturnType<typeof createClient>>;

type DealsPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

// Contacts and companies for the deal form selects and the company filter.
async function loadOptions(supabase: Db): Promise<DealOptions> {
  const [companies, contacts] = await Promise.all([
    supabase.from("companies").select("id, name").order("name"),
    supabase.from("contacts").select("id, first_name, last_name").order("first_name"),
  ]);
  return {
    companies: companies.data ?? [],
    contacts: (contacts.data ?? []).map((c) => ({ id: c.id, name: contactName(c) })),
  };
}

async function loadDeals(supabase: Db, companyId: string | null) {
  let query = supabase.from("deals").select(DEAL_COLUMNS).order("position").order("created_at");
  if (companyId) query = query.eq("company_id", companyId);
  const { data, error } = await query;
  if (error) throw new Error("Nepavyko įkelti sandorių.");
  return data.map(toBoardDeal);
}

// The layout checks the user; RLS returns only the user's own deals, contacts and companies.
export default async function DealsPage({ searchParams }: DealsPageProps) {
  const supabase = await createClient();
  const options = await loadOptions(supabase);
  // Only one of the user's own companies filters the board; anything else shows all deals.
  const companyId = companyFilter((await searchParams).company, options.companies);
  const deals = await loadDeals(supabase, companyId);

  // A deal needs a contact or a company, so without either the form cannot be saved.
  const canCreate = options.companies.length > 0 || options.contacts.length > 0;
  const createButton = canCreate && <DealForm options={options} defaultCompanyId={companyId} />;
  const heading = <h1 className="text-2xl font-semibold tracking-tight">Sandoriai</h1>;

  if (deals.length === 0 && !companyId) {
    return (
      <div className="flex flex-col gap-6">
        {heading}
        <EmptyState
          title="Sandorių dar nėra"
          description={
            canCreate
              ? "Sukurkite pirmą sandorį ir sekite jį lentoje nuo pirmo skambučio iki laimėjimo."
              : "Sandoris susiejamas su kontaktu arba įmone, todėl pirmiausia sukurkite kontaktą arba įmonę."
          }
          action={
            createButton || (
              <Link href="/contacts" className={buttonVariants()}>
                Į kontaktus
              </Link>
            )
          }
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {heading}
        {createButton}
      </div>
      <CompanyFilter companies={options.companies} selected={companyId} />
      <KanbanBoard deals={deals} options={options} />
    </div>
  );
}
