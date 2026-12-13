"use client";

import { createDeal, deleteDeal, updateDeal } from "@/app/(app)/deals/actions";
import { ConfirmDelete } from "@/components/app/confirm-delete";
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
import { STAGES } from "@/lib/deals";
import type { BoardDeal, DealOptions } from "./board-state";

type DealFormProps = {
  // Without a deal the dialog creates a new one.
  deal?: BoardDeal;
  options: DealOptions;
  // New deals start with this company (the board's ?company= filter).
  defaultCompanyId?: string | null;
};

type Item = { value: string | null; label: string };

export function DealForm({ deal, options, defaultCompanyId = null }: DealFormProps) {
  const editing = Boolean(deal);
  const toItems = (list: { id: string; name: string }[], none: string): Item[] => [
    { value: null, label: none },
    ...list.map((o) => ({ value: o.id, label: o.name })),
  ];

  return (
    <FormDialog
      title={editing ? "Redaguoti sandorį" : "Naujas sandoris"}
      triggerLabel={editing ? "Redaguoti" : "Naujas sandoris"}
      triggerVariant={editing ? "outline" : "default"}
      triggerAriaLabel={deal ? `Redaguoti sandorį „${deal.title}“` : undefined}
      successMessage={editing ? "Sandoris atnaujintas." : "Sandoris sukurtas."}
      action={deal ? updateDeal.bind(null, deal.id) : createDeal}
    >
      <FormField label="Pavadinimas" name="title" defaultValue={deal?.title} autoFocus />
      {/* Text, not number: Lithuanian users type a comma ("150,50"); the server accepts both. */}
      <FormField
        label="Suma, €"
        name="amount"
        inputMode="decimal"
        defaultValue={deal?.amount == null ? "" : String(deal.amount).replace(".", ",")}
      />
      <OptionSelect
        label="Etapas"
        name="stage"
        items={STAGES.map((s) => ({ value: s.value, label: s.label }))}
        defaultValue={deal?.stage ?? "new"}
      />
      <OptionSelect
        label="Kontaktas"
        name="contact_id"
        items={toItems(options.contacts, "Be kontakto")}
        defaultValue={deal ? deal.contactId : null}
      />
      <OptionSelect
        label="Įmonė"
        name="company_id"
        items={toItems(options.companies, "Be įmonės")}
        defaultValue={deal ? deal.companyId : defaultCompanyId}
      />
      <p className="text-muted-foreground text-xs">
        Pasirinkite kontaktą, įmonę arba abu. Jei nurodysite tik kontaktą, įmonė bus nustatyta pagal kontakto duomenis.
      </p>
      {deal && (
        <ConfirmDelete
          title="Ištrinti sandorį?"
          description="Sandoris bus ištrintas visam laikui. Kontaktas ir įmonė liks."
          action={() => deleteDeal(deal.id)}
          successMessage="Sandoris ištrintas."
          triggerLabel="Ištrinti sandorį"
        />
      )}
    </FormDialog>
  );
}

type OptionSelectProps = {
  label: string;
  name: string;
  items: Item[];
  defaultValue: string | null;
};

// Select that sends its value with the form; a null item sends "" (→ null on the server).
function OptionSelect({ label, name, items, defaultValue }: OptionSelectProps) {
  const id = `field-${name}`;
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Select name={name} items={items} defaultValue={defaultValue}>
        <SelectTrigger id={id} className="w-full">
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
