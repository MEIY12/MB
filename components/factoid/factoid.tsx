/**
 * Factoid Component
 *
 * Renders a factoid entry with a large unit value and label.
 * Used for displaying key statistics and results on case studies.
 */
import { type TypedEntry, type WithClassName } from "@/components/rendering";
import { cn } from "@/lib/utils";
import type { TypeFactoidSkeleton } from "@/types/contentful";

type FactoidProps = WithClassName<TypedEntry<TypeFactoidSkeleton>>;

export function Factoid({ fields, className }: FactoidProps) {
  const { unit, label } = fields;

  return (
    <div className={cn("text-center", className)} data-component="factoid" data-variant="default">
      <p className="text-primary text-6xl font-bold">{unit}</p>
      <p className="text-muted-foreground">{label}</p>
    </div>
  );
}
