import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteCompany } from "@/app/(app)/companies/actions";
import { ActivityList } from "@/components/activity/activity-list";
import { ConfirmDelete } from "@/components/app/confirm-delete";
import { DealList } from "@/components/app/deal-list";
import { CompanyForm } from "@/components/companies/company-form";
import { ContactList } from "@/components/contacts/contact-list";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Įmonė | Mini CRM" };

type CompanyPageProps = { params: Promise<{ id: string }> };

async function loadCompany(id: string) {
  const supabase = await createClient();
  return Promise.all([
    supabase.from("companies").select("id, name, website, notes").eq("id", id).maybeSingle(),
    supabase
      .from("contacts")
      .select("id, first_name, last_name, email")
      .eq("company_id", id)
      .order("first_name"),
    supabase
      .from("deals")
      .select("id, title, amount, stage")
      .eq("company_id", id)
      .order("created_at"),
    supabase
      .from("activities")
      .select("id, action, summary, created_at")
      .eq("company_id", id)
      .order("created_at", { ascending: false }),
  ]);
}

// The layout checks the user; RLS hides other users' companies, so a foreign id is "not found".
export default async function CompanyPage({ params }: CompanyPageProps) {
  const { id } = await params;
  const [companyResult, contactsResult, dealsResult, activitiesResult] = await loadCompany(id);
  // An invalid id (not a UUID) comes back as an error: treat it as not found too.
  const company = companyResult.data;
  if (companyResult.error || !company) notFound();

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <Link href="/companies" className="text-muted-foreground text-sm hover:underline">
            ← Įmonės
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight">{company.name}</h1>
          {company.website && <p className="text-muted-foreground text-sm">{company.website}</p>}
        </div>
        <div className="flex gap-2">
          <CompanyForm company={company} />
          <ConfirmDelete
            title="Ištrinti įmonę?"
            description="Įmonė bus ištrinta visam laikui. Jos kontaktai ir sandoriai liks, tik be įmonės."
            action={deleteCompany.bind(null, company.id)}
            successMessage="Įmonė ištrinta."
            redirectTo="/companies"
          />
        </div>
      </div>

      {company.notes && <p className="max-w-prose text-sm whitespace-pre-line">{company.notes}</p>}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Kontaktai</h2>
        <ContactList
          contacts={contactsResult.data ?? []}
          emptyText="Šiai įmonei kontaktų dar nepriskirta."
        />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Sandoriai</h2>
        <DealList deals={dealsResult.data ?? []} />
      </section>

      <ActivityList activities={activitiesResult.data ?? []} />
    </div>
  );
}
