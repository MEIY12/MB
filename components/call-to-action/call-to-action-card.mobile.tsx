/**
 * Call to Action Card — Mobile Variant
 *
 * Full-width stacked card with a full-width button, the usual thumb-friendly
 * mobile CTA. Registered in the `mobile` map of
 * `components/rendering/configs/call-to-action.ts`.
 */
import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/link";
import { extractClickThroughButtons } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypeCallToActionSkeleton } from "@/types/contentful";

type CallToActionCardMobileProps = WithClassName<TypedEntry<TypeCallToActionSkeleton>>;

export function CallToActionCardMobile({ sys, fields, className }: CallToActionCardMobileProps) {
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { heading, editorialThumbnail, link } = fields;
  const firstButton = extractClickThroughButtons(link)[0];

  return (
    <div
      className={cn("container flex flex-col gap-3", className)}
      data-component="call-to-action"
      data-variant="card-mobile"
    >
      {editorialThumbnail && (
        <div className="overflow-hidden rounded-lg" {...getProps("editorialThumbnail")}>
          <ComponentResolver data={editorialThumbnail} />
        </div>
      )}
      <h3 className="text-lg font-semibold" {...getProps("heading")}>
        {heading}
      </h3>
      {firstButton && (
        <Button className="w-full" asChild>
          <Link href={firstButton.href}>{firstButton.label}</Link>
        </Button>
      )}
    </div>
  );
}
