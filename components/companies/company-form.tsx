"use client";

import { createCompany, updateCompany } from "@/app/(app)/companies/actions";
import { FormDialog } from "@/components/app/form-dialog";
import { FormField, TextAreaField } from "@/components/app/form-field";
import type { Tables } from "@/lib/supabase/database.types";

type CompanyFormProps = {
  // Without a company the dialog creates a new one.
  company?: Pick<Tables<"companies">, "id" | "name" | "website" | "notes">;
};

export function CompanyForm({ company }: CompanyFormProps) {
  const editing = Boolean(company);

  return (
    <FormDialog
      title={editing ? "Redaguoti įmonę" : "Nauja įmonė"}
      triggerLabel={editing ? "Redaguoti" : "Nauja įmonė"}
      triggerVariant={editing ? "outline" : "default"}
      successMessage={editing ? "Įmonė atnaujinta." : "Įmonė sukurta."}
      action={company ? updateCompany.bind(null, company.id) : createCompany}
    >
      <FormField label="Pavadinimas" name="name" defaultValue={company?.name} autoFocus />
      <FormField label="Svetainė" name="website" defaultValue={company?.website ?? ""} />
      <TextAreaField label="Pastabos" name="notes" defaultValue={company?.notes ?? ""} />
    </FormDialog>
  );
}
