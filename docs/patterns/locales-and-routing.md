# Locales and Routing

This document explains how localization and routing work in this project.

## Overview

This project supports multiple locales (languages/regions) using Next.js App Router's built-in internationalization features combined with Contentful's locale system.

## URL Structure

All routes are prefixed with a locale code:

```
/en-US/blog/my-post     → English (US)
/es-ES/blog/my-post     → Spanish (Spain)
/fr-FR/blog/my-post     → French (France)
```

The locale is extracted from the URL and passed to Contentful queries to fetch content in the correct language.

## Route Configuration

### The Locale Layout

Locale setup is split across two layouts:

- **`app/[locale]/layout.tsx`** — fetches settings + microcopy, mounts the providers, and renders `PreviewBar` in draft mode. No site chrome.
- **`app/[locale]/(site)/layout.tsx`** — a route-group layout that adds nav, announcements, and footer. The `(site)` prefix does not appear in the URL. This split lets the isolated component-preview route (`/[locale]/component/[id]`) mount providers without site chrome.

```typescript
// app/[locale]/layout.tsx
export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;
  const { isEnabled } = await draftMode();

  // Fetch settings and microcopy for this locale
  const [settings, microcopy] = await Promise.all([
    getSettingsByName(DEFAULT_SETTINGS_NAME, locale, isEnabled),
    getMicrocopy(locale, isEnabled),
  ]);

  return (
    <LivePreviewProvider locale={locale} isEnabled={isEnabled}>
      <GlobalSettingsProvider settings={settings} microcopy={microcopy}>
        {isEnabled && <PreviewBar />}
        {children}
      </GlobalSettingsProvider>
    </LivePreviewProvider>
  );
}
```

```typescript
// app/[locale]/(site)/layout.tsx
export default async function SiteLayout({ children, params }: SiteLayoutProps) {
  const { locale } = await params;
  const { isEnabled } = await draftMode();

  // Same query as the parent — React cache() returns the same result, no extra API call.
  const settings = await getSettingsByName(DEFAULT_SETTINGS_NAME, locale, isEnabled);

  return (
    <>
      <NavBar settings={settings} />
      <main>{children}</main>
      <Footer settings={settings} />
    </>
  );
}
```

`DEFAULT_SETTINGS_NAME` is exported from `lib/contentful/config.ts` — always use the constant instead of hardcoding the entry name.

### The Catch-All Route

The `[[...slug]]` route handles all dynamic pages:

```
app/
  [locale]/
    layout.tsx              # Locale-specific layout
    [[...slug]]/
      page.tsx              # Catches all paths under /[locale]/
    blog/
      [slug]/
        page.tsx            # Blog post pages
```

The catch-all `[[...slug]]` means:

- `/en-US` → slug is undefined (home page)
- `/en-US/about` → slug is `["about"]`
- `/en-US/products/featured` → slug is `["products", "featured"]`

## Fetching Localized Content

All query functions accept a `locale` parameter:

```typescript
// Fetch content in a specific locale
const post = await getContentBySlug("blogPost", "my-post", "en-US");
const postEs = await getContentBySlug("blogPost", "my-post", "es-ES");

// Fetch settings for the current locale
const settings = await getSettingsByName(DEFAULT_SETTINGS_NAME, locale);

// Fetch microcopy (UI strings) for the current locale
const microcopy = await getMicrocopy(locale);
```

## Default Locale

The default locale is configured in `lib/contentful/config.ts`:

```typescript
export const DEFAULT_LOCALE = "en-US";
```

This is used as a fallback when no locale is specified.

## Locale List Freshness

`getLocales()` fetches the locale list from Contentful at request time (with React `cache()` dedup within a single page load). There is no Next.js cache between page loads by default — **new locales added in Contentful are available on the next request**.

## Automatic Locale Redirection

The `proxy.ts` file contains middleware logic that automatically redirects URLs without a locale prefix to the default locale.

### How It Works

When a user visits `/blog/my-post` (without a locale):

1. Middleware checks if the URL has a locale prefix
2. If not, redirects to `/{DEFAULT_LOCALE}/blog/my-post`
3. The user ends up at `/en-US/blog/my-post`

```typescript
// proxy.ts
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Fetch available locales from /api/locales (Edge Runtime can't use Contentful SDK directly)
  const locales = await getLocales(request.nextUrl.origin);

  const localeFromPath = getLocaleFromPathname(pathname, locales);
  if (localeFromPath) {
    return nextWithLocale(request, localeFromPath); // Sets x-locale for <html lang>
  }

  // Redirect to default locale
  request.nextUrl.pathname = `/${DEFAULT_LOCALE}${pathname}`;
  return NextResponse.redirect(request.nextUrl);
}
```

### The Locales API Route

Since Next.js middleware runs in Edge Runtime (which doesn't support the Contentful SDK), there's an API route that provides available locales:

```typescript
// app/api/locales/route.ts
export async function GET() {
  const locales = await getLocales(); // Fetches from Contentful
  return NextResponse.json(locales);
}
```

The middleware calls this API to get the list of valid locales.

### Matcher Configuration

The middleware only runs on relevant paths:

```typescript
export const config = {
  matcher: [
    // Match all paths except:
    // - /api, /trpc, /_next, /_vercel
    // - Files with extensions (favicon.ico, etc.)
    "/((?!api|trpc|_next|_vercel|.*\\..*).*)",
  ],
};
```

This ensures the middleware doesn't interfere with API routes, static files, or Next.js internals.

## Path helpers (sitemap and multi-locale)

Sitemap generation is the only place we enumerate all paths across locales — routes themselves resolve slugs at request time under `force-dynamic`, so `generateStaticParams` is intentionally not used.

| Function                                | Description                                                        |
| --------------------------------------- | ------------------------------------------------------------------ |
| `getLocales()`                          | Get all available locales from Contentful                          |
| `getSitemapEntriesForContentType(type)` | Dynamic-content entries (all locales) with slug + SEO data         |
| `getSitemapPageEntries()`               | uniquePage + contentHub entries (all locales) with path + SEO data |

## Contentful Locale Configuration

In Contentful, locales are configured at the space level:

1. Go to Settings → Locales in Contentful
2. Add locales you need (e.g., en-US, es-ES, fr-FR)
3. Set a default locale
4. Configure fallback chains if needed

### Locale Fallbacks

Contentful supports locale fallbacks. For example:

- `es-MX` (Spanish Mexico) → falls back to `es-ES` (Spanish Spain)
- `en-GB` (English UK) → falls back to `en-US` (English US)

If content isn't translated, it uses the fallback locale's content.

## Accessing the Current Locale

### In Server Components

The locale comes from route params:

```typescript
export default async function Page({ params }) {
  const { locale } = await params;

  const content = await getContentBySlug("blogPost", slug, locale);
}
```

### In Client Components

Pass the locale down via props or context:

```typescript
// Option 1: Props
function LocalizedButton({ locale }: { locale: string }) {
  // Use locale
}

// Option 2: From global settings (microcopy is already localized)
function LocalizedButton() {
  const { getByKey } = useMicrocopy();
  return <button>{getByKey("button.submit", "Submit")}</button>;
}
```

## Linking Between Locales

When creating links, include the locale:

```typescript
import Link from "next/link";

function LocaleLink({ locale, href, children }) {
  return <Link href={`/${locale}${href}`}>{children}</Link>;
}

// Usage
<LocaleLink locale="en-US" href="/blog/my-post">Read More</LocaleLink>
```

## Locale Switcher

A locale switcher would work by:

1. Getting available locales
2. Keeping the same path but changing the locale prefix

```typescript
function LocaleSwitcher({ currentLocale, currentPath }) {
  const locales = ["en-US", "es-ES", "fr-FR"];

  return (
    <nav>
      {locales.map((locale) => (
        <Link
          key={locale}
          href={`/${locale}${currentPath}`}
          className={locale === currentLocale ? "active" : ""}
        >
          {locale}
        </Link>
      ))}
    </nav>
  );
}
```

## Microcopy and Localization

UI strings are managed via microcopy entries in Contentful. Each microcopy entry can be translated:

```typescript
// In Contentful:
// key: "button.submit"
// value (en-US): "Submit"
// value (es-ES): "Enviar"
// value (fr-FR): "Soumettre"

// In your component:
function SubmitButton() {
  const { getByKey } = useMicrocopy();
  return <button>{getByKey("button.submit", "Submit")}</button>;
}
```

The microcopy is fetched for the current locale in the layout, so components automatically get the right language.

See [Global Settings and Microcopy](./global-settings.md) for more details.

## Common Patterns

### Fetching Page Data with Locale

```typescript
export default async function Page({ params }) {
  const { locale, slug } = await params;
  const { isEnabled: preview } = await draftMode();
  const pathSegments = slug?.length ? slug : ["home"];

  const result = await getPageByPath(pathSegments, locale, preview);

  if (!result) {
    notFound();
  }

  return <ComponentResolver data={result.entry} layoutType="page" />;
}
```

### Date Formatting with Locale

The utility functions accept a locale for proper formatting:

```typescript
import { formatPublishDate } from "@/lib/utils";

// In en-US: "January 22, 2026"
// In de-DE: "22. Januar 2026"
// In fr-FR: "22 janvier 2026"
formatPublishDate("2026-01-22", locale);
```

## Common Pitfalls

### Forgetting to Pass Locale

Always pass the locale to query functions:

```typescript
// Wrong - uses default locale
const post = await getContentBySlug("blogPost", slug);

// Correct - uses current locale
const post = await getContentBySlug("blogPost", slug, locale);
```

### Hardcoding Locale in Links

```typescript
// Wrong - always goes to en-US
<Link href="/en-US/blog">Blog</Link>

// Correct - uses current locale
<Link href={`/${locale}/blog`}>Blog</Link>
```

### Missing Locale in Static Params

This project does not use `generateStaticParams`. Routes under `force-dynamic` resolve slugs at request time.

## Next Steps

- [Queries](../contentful/queries.md) - Data fetching functions
- [Global Settings](./global-settings.md) - Localized settings and microcopy
