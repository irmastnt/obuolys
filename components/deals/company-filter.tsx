import Form from "next/form";
import { Button } from "@/components/ui/button";

type CompanyFilterProps = {
  companies: { id: string; name: string }[];
  // The active ?company= value, or null for all deals.
  selected: string | null;
};

// GET form: puts the company into the URL (?company=...), the page filters on the server.
export function CompanyFilter({ companies, selected }: CompanyFilterProps) {
  return (
    <Form action="/deals" className="flex max-w-md items-center gap-2">
      <label htmlFor="company-filter" className="text-sm font-medium whitespace-nowrap">
        Įmonės filtras
      </label>
      {/* key: another filter (e.g. back navigation) remounts the uncontrolled select. */}
      <select
        key={selected ?? "all"}
        id="company-filter"
        name="company"
        defaultValue={selected ?? ""}
        className="border-input focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 h-8 w-full min-w-0 rounded-lg border bg-transparent px-2.5 text-sm outline-none focus-visible:ring-3"
      >
        <option value="">Visos įmonės</option>
        {companies.map((company) => (
          <option key={company.id} value={company.id}>
            {company.name}
          </option>
        ))}
      </select>
      <Button type="submit" variant="outline">
        Rodyti
      </Button>
    </Form>
  );
}
