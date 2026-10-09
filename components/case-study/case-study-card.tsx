/**
 * Case Study Card Component
 *
 * Type-specific card (`layoutType="card"`) — image with customer logo overlay,
 * title, Read More button.
 */
import type { Entry } from "contentful";

import { useMicrocopy } from "@/components/global-settings";
import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { Button } from "@/components/ui/button";
import { Card, CardFooter, CardHeader, CardThumbnail, CardTitle } from "@/components/ui/card";
import { Link } from "@/components/ui/link";
import { findFirstOrganizationAttribution, resolveEntryUrl } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypeCaseStudySkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type CaseStudyCardProps = WithClassName<TypedEntry<TypeCaseStudySkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Type-specific case study card.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={caseStudyEntry} layoutType="card" />
 * ```
 */
export function CaseStudyCard(props: CaseStudyCardProps) {
  const { sys, fields, className } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { title, editorialThumbnail, customer } = fields;
  const { getByKey } = useMicrocopy();

  const firstCustomer = findFirstOrganizationAttribution(customer);

  return (
    <div className="@container h-full">
      <Card
        variant="simple"
        className={cn("h-full", className)}
        data-component="case-study"
        data-variant="card"
      >
        {editorialThumbnail && (
          <CardThumbnail className="rounded-lg" {...getProps("editorialThumbnail")}>
            {firstCustomer && (
              <div className="absolute top-0 left-0 z-10 max-w-1/3 p-4">
                <ComponentResolver
                  data={firstCustomer}
                  layoutType="avatar"
                  extraProps={{ className: "block" }}
                />
              </div>
            )}
            <ComponentResolver data={editorialThumbnail} />
          </CardThumbnail>
        )}
        <CardHeader className="p-0">
          <CardTitle {...getProps("title")}>{title}</CardTitle>
        </CardHeader>
        <CardFooter className="mt-auto p-0">
          <Button variant="default" size="responsive" asChild>
            <Link href={resolveEntryUrl(props as Entry)}>
              {getByKey("caseStudy.viewCaseStudyLabel", "View Case Study")}
            </Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
