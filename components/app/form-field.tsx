import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type FormFieldProps = ComponentProps<"input"> & { label: string; name: string };

// Label + text input; the input id is derived from its name.
export function FormField({ label, name, ...inputProps }: FormFieldProps) {
  const id = `field-${name}`;
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={name} {...inputProps} />
    </div>
  );
}

type TextAreaFieldProps = ComponentProps<"textarea"> & { label: string; name: string };

export function TextAreaField({ label, name, className, ...props }: TextAreaFieldProps) {
  const id = `field-${name}`;
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <textarea
        id={id}
        name={name}
        rows={3}
        className={cn(
          "border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 w-full min-w-0 rounded-lg border bg-transparent px-2.5 py-1.5 text-base outline-none focus-visible:ring-3 md:text-sm",
          className,
        )}
        {...props}
      />
    </div>
  );
}
