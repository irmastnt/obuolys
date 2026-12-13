import Form from "next/form";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type SearchFormProps = {
  // Page that receives ?q=, e.g. "/contacts".
  action: string;
  defaultValue: string;
  placeholder: string;
};

// GET form: puts the query into the URL (?q=...), the page filters on the server.
export function SearchForm({ action, defaultValue, placeholder }: SearchFormProps) {
  return (
    <Form action={action} role="search" className="flex max-w-md gap-2">
      {/* key: a new query (e.g. back navigation) remounts the uncontrolled input. */}
      <Input
        key={defaultValue}
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder={placeholder}
        aria-label="Paieška"
      />
      <Button type="submit" variant="outline">
        <Search aria-hidden />
        Ieškoti
      </Button>
    </Form>
  );
}
