"use client";

import { createContact, updateContact } from "@/app/(app)/contacts/actions";
import { FormDialog } from "@/components/app/form-dialog";
import { FormField } from "@/components/app/form-field";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Tables } from "@/lib/supabase/database.types";

type ContactFormProps = {
  // Without a contact the dialog creates a new one.
  contact?: Pick<
    Tables<"contacts">,
    "id" | "first_name" | "last_name" | "email" | "phone" | "company_id"
  >;
  // The user's companies for the select (RLS returns only theirs).
  companies: { id: string; name: string }[];
};

export function ContactForm({ contact, companies }: ContactFormProps) {
  const editing = Boolean(contact);

  return (
    <FormDialog
      title={editing ? "Redaguoti kontaktą" : "Naujas kontaktas"}
      triggerLabel={editing ? "Redaguoti" : "Naujas kontaktas"}
      triggerVariant={editing ? "outline" : "default"}
      successMessage={editing ? "Kontaktas atnaujintas." : "Kontaktas sukurtas."}
      action={contact ? updateContact.bind(null, contact.id) : createContact}
    >
      <FormField label="Vardas" name="first_name" defaultValue={contact?.first_name} autoFocus />
      <FormField label="Pavardė" name="last_name" defaultValue={contact?.last_name ?? ""} />
      <FormField label="El. paštas" name="email" type="email" defaultValue={contact?.email ?? ""} />
      <FormField label="Telefonas" name="phone" type="tel" defaultValue={contact?.phone ?? ""} />
      <CompanySelect companies={companies} defaultValue={contact?.company_id ?? null} />
    </FormDialog>
  );
}

function CompanySelect({
  companies,
  defaultValue,
}: {
  companies: ContactFormProps["companies"];
  defaultValue: string | null;
}) {
  // A null item lets the user remove the company; the hidden input then sends "" (→ null).
  const items = [
    { value: null, label: "Be įmonės" },
    ...companies.map((company) => ({ value: company.id, label: company.name })),
  ];

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="field-company_id">Įmonė</Label>
      <Select name="company_id" items={items} defaultValue={defaultValue}>
        <SelectTrigger id="field-company_id" className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value ?? "none"} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
