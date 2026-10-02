/**
 * Person Page Component
 *
 * Renders a full person profile page with avatar, bio, and related posts.
 * Used automatically by ComponentResolver for "person" content type with layoutType="page".
 */
import { useMicrocopy } from "@/components/global-settings";
import { MediaWrapper } from "@/components/media-wrapper";
import { usePreviewProps } from "@/components/preview";
import {
  type CollectionItem,
  LayoutResolver,
  type TypedEntry,
  type WithClassName,
} from "@/components/rendering";
import { ContentfulRichText } from "@/components/rich-text";
import { PhosphorIcon } from "@/components/ui/phosphor-icon";
import { extractPersonDisplayData, isContentfulEntry } from "@/lib/contentful";
import type { TypeBlogPostSkeleton, TypePersonSkeleton } from "@/types/contentful";

import styles from "./person.module.css";

// =============================================================================
// Types
// =============================================================================

type PersonProps = WithClassName<TypedEntry<TypePersonSkeleton>> & {
  /** Related blog posts authored by this person */
  relatedContent?: TypedEntry<TypeBlogPostSkeleton>[];
};

/** Configuration for a social link with its icon and accessible label. */
type SocialLinkConfig = {
  key: keyof TypePersonSkeleton["fields"];
  icon: string;
  label: string;
  /** Whether to prepend mailto: to the URL */
  isEmail?: boolean;
};

// =============================================================================
// Configuration
// =============================================================================

/** Maps social fields to their Phosphor icon names and accessible labels. */
const SOCIAL_LINKS: SocialLinkConfig[] = [
  { key: "personalWebsite", icon: "GlobeSimple", label: "Personal website" },
  { key: "email", icon: "EnvelopeSimple", label: "Email", isEmail: true },
  { key: "linkedIn", icon: "LinkedinLogo", label: "LinkedIn" },
  { key: "youTube", icon: "YoutubeLogo", label: "YouTube" },
  { key: "instagram", icon: "InstagramLogo", label: "Instagram" },
  { key: "xFormallyTwitter", icon: "XLogo", label: "X (formerly Twitter)" },
  { key: "github", icon: "GithubLogo", label: "GitHub" },
  { key: "discord", icon: "DiscordLogo", label: "Discord" },
];

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Person Profile Page with bio and related posts.
 *
 * Structure:
 * - Centered header with avatar, name, role/company, and short bio
 * - Bio (rich text) + social links
 * - Related blog posts section
 *
 * @example
 * ```tsx
 * <ComponentResolver data={personEntry} layoutType="page" />
 * ```
 */
export function Person(props: PersonProps) {
  const { sys, fields, relatedContent, className } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { bio, avatar, shortBio } = fields;
  const { getByKey } = useMicrocopy();
  const { fullName, role, companyName } = extractPersonDisplayData(fields);

  const profileLine = [role, companyName].filter(Boolean).join(", ");

  // Filter to only social links that have a value
  const activeSocialLinks = SOCIAL_LINKS.filter(
    (link) => fields[link.key] && typeof fields[link.key] === "string"
  );

  return (
    <article className={className} data-component="person" data-variant="page">
      <header className="my-12 md:my-24">
        <div className="mx-auto max-w-2xl text-center">
          {isContentfulEntry(avatar) && (
            <div className="mb-6 flex justify-center" {...getProps("avatar")}>
              <MediaWrapper {...avatar} variant="avatar" size={96} />
            </div>
          )}

          <h1
            className="mb-4 text-4xl leading-tight font-bold md:text-5xl"
            {...getProps("firstName")}
          >
            {fullName}
          </h1>

          {profileLine && <p className="mb-2 font-medium">{profileLine}</p>}

          {shortBio && (
            <p className="text-muted-foreground mb-6" {...getProps("shortBio")}>
              {shortBio}
            </p>
          )}
        </div>
      </header>

      {(bio || activeSocialLinks.length > 0) && (
        <section className={`container ${styles.bio}`}>
          {bio && (
            <ContentfulRichText document={bio} className="readingMeasure" {...getProps("bio")} />
          )}
          {activeSocialLinks.length > 0 && (
            <nav aria-label="Social links" className={styles.socialLinks}>
              {activeSocialLinks.map(({ key, icon, label, isEmail }) => {
                const url = fields[key] as string;
                const href = isEmail ? `mailto:${url}` : url;
                return (
                  <a
                    key={key}
                    href={href}
                    target={isEmail ? undefined : "_blank"}
                    rel={isEmail ? undefined : "noopener noreferrer"}
                    aria-label={label}
                    className={styles.socialLink}
                  >
                    <PhosphorIcon name={icon} weight="regular" size={24} />
                  </a>
                );
              })}
            </nav>
          )}
        </section>
      )}

      {/* Related Content */}
      {relatedContent && relatedContent.length > 0 && (
        <div className="stack container">
          <hr className="border-border border-t" />
          <section>
            <h2 className="sectionHeading">{getByKey("person.articlesLabel", "Articles")}</h2>
            <LayoutResolver layout="Default" items={relatedContent as CollectionItem[]} />
          </section>
        </div>
      )}
    </article>
  );
}
