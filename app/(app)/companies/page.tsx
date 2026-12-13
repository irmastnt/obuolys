import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/app/empty-state";
import { SearchForm } from "@/components/app/search-form";
import { CompanyForm } from "@/components/companies/company-form";
import { escapeLike, searchQuery } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Įmonės | Mini CRM" };

type CompaniesPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

// The layout checks the user; RLS returns only the user's own companies.
export default async function CompaniesPage({ searchParams }: CompaniesPageProps) {
  const q = searchQuery((await searchParams).q);
  const supabase = await createClient();

  let query = supabase.from("companies").select("id, name, website").order("name");
  if (q) query = query.ilike("name", `%${escapeLike(q)}%`);
  const { data: companies, error } = await query;
  if (error) throw new Error("Nepavyko įkelti įmonių.");

  const empty = companies.length === 0 && !q;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Įmonės</h1>
        {!empty && <CompanyForm />}
      </div>
      {empty ? (
        <EmptyState
          title="Įmonių dar nėra"
          description="Sukurkite pirmą įmonę, tada galėsite priskirti jai kontaktus ir sandorius."
          action={<CompanyForm />}
        />
      ) : (
        <>
          <SearchForm action="/companies" defaultValue={q} placeholder="Ieškoti pagal pavadinimą" />
          <CompanyList companies={companies} />
        </>
      )}
    </div>
  );
}

function CompanyList({
  companies,
}: {
  companies: { id: string; name: string; website: string | null }[];
}) {
  if (companies.length === 0) {
    return <p className="text-muted-foreground text-sm">Pagal šią paiešką įmonių nerasta.</p>;
  }
  return (
    <ul className="divide-y rounded-xl border">
      {companies.map((company) => (
        <li key={company.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
          <Link href={`/companies/${company.id}`} className="font-medium hover:underline">
            {company.name}
          </Link>
          {company.website && <span className="text-muted-foreground">{company.website}</span>}
        </li>
      ))}
    </ul>
  );
}
