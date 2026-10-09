/**
 * Flex Fragment Component
 *
 * A flexible content fragment with heading, body, and call-to-action buttons.
 * Similar to CallToAction but without media, ideal for feature highlights and content blocks.
 */
import { usePreviewProps } from "@/components/preview";
import type { TypedEntry, WithClassName } from "@/components/rendering";
import { ContentfulRichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { IconText } from "@/components/ui/icon-text";
import { Link } from "@/components/ui/link";
import { extractClickThroughButtons } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypeFlexFragmentSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type FlexFragmentProps = WithClassName<TypedEntry<TypeFlexFragmentSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a FlexFragment as an editorial card without media.
 *
 * Structure:
 * - Heading and rich text body
 * - Click-through buttons
 *
 * @example
 * ```tsx
 * <ComponentResolver data={flexFragmentEntry} />
 * ```
 */
export function FlexFragment(props: FlexFragmentProps) {
  const { sys, fields, className } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { heading, body, link } = fields;
  const buttons = extractClickThroughButtons(link);

  return (
    <div className="@container">
      <Card
        variant="simple"
        className={cn("grid grid-cols-1 overflow-hidden @lg:grid-cols-2", className)}
        data-component="flex-fragment"
        data-variant="generic"
      >
        <CardContent className="h-fit @lg:order-1 @lg:my-auto @lg:py-4">
          <CardHeader className="p-0">
            <CardTitle className="text-3xl" {...getProps("heading")}>
              {heading}
            </CardTitle>
          </CardHeader>
          <CardDescription>
            <ContentfulRichText document={body} {...getProps("body")} />
          </CardDescription>
          <CardFooter className="mt-auto gap-2 p-0 @lg:mt-4">
            {buttons.map((button, index) => (
              <Button
                key={button.id}
                variant={index === 0 ? "default" : "outline"}
                size="responsive"
                asChild
              >
                <Link href={button.href}>
                  <IconText icon={button.icon} size={16}>
                    {button.label}
                  </IconText>
                </Link>
              </Button>
            ))}
          </CardFooter>
        </CardContent>
      </Card>
    </div>
  );
}
