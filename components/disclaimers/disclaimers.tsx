/**
 * Disclaimers Component
 *
 * Renders the numbered list of disclaimer entries at the page footer.
 * Used once per page below the main content when disclaimers are present.
 */
"use client";
import { useMicrocopyOptional } from "@/components/global-settings";
import { ContentfulRichText } from "@/components/rich-text";
import { formatPublishDate } from "@/lib/utils";

import { useDisclaimersOptional } from "./disclaimers-provider";

/**
 * Renders the ordered list of disclaimers collected from a page.
 *
 * Uses optional microcopy so a missing GlobalSettingsProvider (e.g. flaky HMR)
 * returns null / falls back instead of 500ing the whole page — ContentSlugPage
 * always mounts this component.
 */
export function Disclaimers() {
  const context = useDisclaimersOptional();
  const microcopy = useMicrocopyOptional();

  if (!context || !context.disclaimers.length) {
    return null;
  }

  const effectiveLabel = microcopy?.getByKey("disclaimer.effective", "Effective") ?? "Effective";
  const { disclaimers } = context;
  return (
    <section id="disclaimers" className="container py-12">
      <hr className="border-border border-t" />
      <ol>
        {disclaimers.map((disclaimer, index) => (
          <li key={disclaimer.sys.id} className="flex gap-2">
            <span className="text-sm">{index + 1}.</span>
            <div>
              <ContentfulRichText document={disclaimer.fields.message} />
              {disclaimer.fields.start && (
                <p className="text-muted-foreground text-sm">
                  {`${effectiveLabel}: ${formatPublishDate(disclaimer.fields.start)}`}
                  {disclaimer.fields.end && ` - ${formatPublishDate(disclaimer.fields.end)}`}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
