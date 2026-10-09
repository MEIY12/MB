/**
 * Case Study Editorial Card Component
 *
 * 50/50 promo card (`layoutType="editorial"`) — image, title, customer avatars,
 * metrics, CTA. `layout` prop controls which side the image renders on for
 * Alternating Stack collections.
 */
import type { Entry } from "contentful";

import { useMicrocopy } from "@/components/global-settings";
import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardThumbnail,
  CardTitle,
} from "@/components/ui/card";
import { Link } from "@/components/ui/link";
import { resolveEntryUrl } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypeCaseStudySkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type CaseStudyEditorialCardProps = WithClassName<TypedEntry<TypeCaseStudySkeleton>> & {
  /** Which side the thumbnail renders on; overridden by Alternating Stack collections */
  layout?: "Left" | "Right";
};

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Case Study as a 50/50 editorial card with customer avatars, metrics,
 * and a Read More button.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={caseStudyEntry} layoutType="editorial" />
 * ```
 */
export function CaseStudyEditorialCard(props: CaseStudyEditorialCardProps) {
  const { sys, fields, className, layout = "Right" } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { title, editorialThumbnail, customer, metrics } = fields;
  const { getByKey } = useMicrocopy();

  const hasCustomers = customer && customer.length > 0;
  const hasMetrics = metrics && metrics.length > 0;

  return (
    <div className="@container container h-full">
      <Card
        variant="simple"
        className={cn(
          "grid grid-cols-1 grid-rows-[auto_1fr] @lg:grid-cols-2 @lg:grid-rows-1",
          className
        )}
        data-component="case-study"
        data-variant="editorial"
      >
        {editorialThumbnail && (
          <CardThumbnail
            className={cn(layout === "Left" && "@lg:order-2")}
            {...getProps("editorialThumbnail")}
          >
            <ComponentResolver data={editorialThumbnail} />
          </CardThumbnail>
        )}
        <CardHeader className="h-fit @lg:my-auto @lg:py-4">
          {hasCustomers && (
            <CardAction className="text-sm">
              <div className="flex max-w-[150px] flex-wrap gap-2">
                {customer.map((org) => (
                  <ComponentResolver key={org.sys.id} data={org} layoutType="avatar" />
                ))}
              </div>
            </CardAction>
          )}
          <CardTitle {...getProps("title")}>{title}</CardTitle>
          <CardDescription>
            {hasMetrics && (
              <div className="my-8">
                <h3 className="mb-8 text-lg font-bold">
                  {getByKey("caseStudy.metricsLabel", "Key Results")}
                </h3>
                <div className="grid gap-6 md:grid-cols-2">
                  {metrics.map((metric) => (
                    <ComponentResolver key={metric.sys.id} data={metric} layoutType="generic" />
                  ))}
                </div>
              </div>
            )}
          </CardDescription>
          <div className="flex gap-2">
            <Button variant="default" size="responsive" asChild>
              <Link href={resolveEntryUrl(props as Entry)}>
                {getByKey("caseStudy.viewCaseStudyLabel", "View Case Study")}
              </Link>
            </Button>
          </div>
        </CardHeader>
      </Card>
    </div>
  );
}
