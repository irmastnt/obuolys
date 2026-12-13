import type { Metadata } from "next";
import { EmptyState } from "@/components/app/empty-state";
import { SearchForm } from "@/components/app/search-form";
import { ContactForm } from "@/components/contacts/contact-form";
import { ContactList } from "@/components/contacts/contact-list";
import { ilikeAnyFilter, searchQuery } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Kontaktai | Mini CRM" };

const SEARCH_COLUMNS = ["first_name", "last_name", "email"] as const;

type ContactsPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

// The layout checks the user; RLS returns only the user's own contacts and companies.
export default async function ContactsPage({ searchParams }: ContactsPageProps) {
  const q = searchQuery((await searchParams).q);
  const supabase = await createClient();

  let query = supabase
    .from("contacts")
    .select("id, first_name, last_name, email, companies(name)")
    .order("first_name");
  // ilikeAnyFilter quotes the user's text, so it cannot change the or=(...) filter.
  if (q) query = query.or(ilikeAnyFilter(SEARCH_COLUMNS, q));

  const [contactsResult, companiesResult] = await Promise.all([
    query,
    supabase.from("companies").select("id, name").order("name"),
  ]);
  if (contactsResult.error) throw new Error("Nepavyko įkelti kontaktų.");
  const contacts = contactsResult.data;
  const companies = companiesResult.data ?? [];

  const empty = contacts.length === 0 && !q;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Kontaktai</h1>
        {!empty && <ContactForm companies={companies} />}
      </div>
      {empty ? (
        <EmptyState
          title="Kontaktų dar nėra"
          description="Sukurkite pirmą kontaktą: užteks vardo, kitus duomenis galėsite papildyti vėliau."
          action={<ContactForm companies={companies} />}
        />
      ) : (
        <>
          <SearchForm
            action="/contacts"
            defaultValue={q}
            placeholder="Ieškoti pagal vardą, pavardę ar el. paštą"
          />
          <ContactList contacts={contacts} emptyText="Pagal šią paiešką kontaktų nerasta." />
        </>
      )}
    </div>
  );
}
