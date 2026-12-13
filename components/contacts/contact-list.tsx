import Link from "next/link";

export type ContactRow = {
  id: string;
  first_name: string;
  last_name: string | null;
  email: string | null;
  companies?: { name: string } | null;
};

export function contactName(contact: { first_name: string; last_name: string | null }): string {
  return [contact.first_name, contact.last_name].filter(Boolean).join(" ");
}

type ContactListProps = { contacts: ContactRow[]; emptyText: string };

// Contacts with a link to each one; shows the company when it was selected in the query.
export function ContactList({ contacts, emptyText }: ContactListProps) {
  if (contacts.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyText}</p>;
  }
  return (
    <ul className="divide-y rounded-xl border">
      {contacts.map((contact) => (
        <li key={contact.id} className="flex flex-wrap items-center justify-between gap-x-4 px-4 py-3 text-sm">
          <Link href={`/contacts/${contact.id}`} className="font-medium hover:underline">
            {contactName(contact)}
          </Link>
          <span className="flex gap-4 text-muted-foreground">
            {contact.email && <span>{contact.email}</span>}
            {contact.companies && <span>{contact.companies.name}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
