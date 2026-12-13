import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteContact } from "@/app/(app)/contacts/actions";
import { ActivityList } from "@/components/activity/activity-list";
import { ConfirmDelete } from "@/components/app/confirm-delete";
import { DealList } from "@/components/app/deal-list";
import { ContactForm } from "@/components/contacts/contact-form";
import { contactName } from "@/components/contacts/contact-list";
import { NotesSection } from "@/components/contacts/notes-section";
import { TasksSection } from "@/components/contacts/tasks-section";
import { createClient } from "@/lib/supabase/server";
import { todayInVilnius } from "@/lib/tasks";

export const metadata: Metadata = { title: "Kontaktas | Mini CRM" };

type ContactPageProps = { params: Promise<{ id: string }> };

async function loadContact(id: string) {
  const supabase = await createClient();
  return Promise.all([
    supabase
      .from("contacts")
      .select("id, first_name, last_name, email, phone, company_id, companies(id, name)")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("deals")
      .select("id, title, amount, stage")
      .eq("contact_id", id)
      .order("created_at"),
    supabase.from("companies").select("id, name").order("name"),
    supabase
      .from("notes")
      .select("id, body, created_at")
      .eq("contact_id", id)
      .order("created_at", { ascending: false }),
    // Open tasks first, each group by due date (no date last).
    supabase
      .from("tasks")
      .select("id, title, due_date, done")
      .eq("contact_id", id)
      .order("done")
      .order("due_date", { nullsFirst: false })
      .order("created_at"),
    supabase
      .from("activities")
      .select("id, action, summary, created_at")
      .eq("contact_id", id)
      .order("created_at", { ascending: false }),
  ]);
}

type Contact = NonNullable<Awaited<ReturnType<typeof loadContact>>[0]["data"]>;

function ContactDetails({ contact }: { contact: Contact }) {
  return (
    <dl className="grid max-w-md grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
      <dt className="text-muted-foreground">El. paštas</dt>
      <dd>{contact.email ?? "Nenurodyta"}</dd>
      <dt className="text-muted-foreground">Telefonas</dt>
      <dd>{contact.phone ?? "Nenurodyta"}</dd>
      <dt className="text-muted-foreground">Įmonė</dt>
      <dd>
        {contact.companies ? (
          <Link href={`/companies/${contact.companies.id}`} className="hover:underline">
            {contact.companies.name}
          </Link>
        ) : (
          "Be įmonės"
        )}
      </dd>
    </dl>
  );
}

// The layout checks the user; RLS hides other users' contacts, so a foreign id is "not found".
export default async function ContactPage({ params }: ContactPageProps) {
  const { id } = await params;
  const [contactResult, dealsResult, companiesResult, notesResult, tasksResult, activitiesResult] =
    await loadContact(id);
  // An invalid id (not a UUID) comes back as an error: treat it as not found too.
  const contact = contactResult.data;
  if (contactResult.error || !contact) notFound();

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <Link href="/contacts" className="text-muted-foreground text-sm hover:underline">
            ← Kontaktai
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight">{contactName(contact)}</h1>
        </div>
        <div className="flex gap-2">
          <ContactForm contact={contact} companies={companiesResult.data ?? []} />
          <ConfirmDelete
            title="Ištrinti kontaktą?"
            description="Kontaktas bus ištrintas kartu su jo užrašais ir užduotimis. Sandoriai liks, tik be kontakto."
            action={deleteContact.bind(null, contact.id)}
            successMessage="Kontaktas ištrintas."
            redirectTo="/contacts"
          />
        </div>
      </div>

      <ContactDetails contact={contact} />

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Sandoriai</h2>
        <DealList deals={dealsResult.data ?? []} />
      </section>

      <TasksSection
        contactId={contact.id}
        tasks={tasksResult.data ?? []}
        today={todayInVilnius()}
      />
      <NotesSection contactId={contact.id} notes={notesResult.data ?? []} />
      <ActivityList activities={activitiesResult.data ?? []} />
    </div>
  );
}
