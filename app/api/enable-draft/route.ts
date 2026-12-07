/**
 * Enable Draft Mode API
 *
 * Enables Next.js draft mode for previewing unpublished Contentful content.
 * This is called by Contentful's "Open Preview" button.
 *
 * Route: GET /api/enable-draft?secret=...&slug=...&locale=...&ctype=...&timeline=...
 *        GET /api/enable-draft?secret=...&id=...&locale=...&ctype=...&timeline=...
 *
 * Query Parameters:
 * - secret: Must match CONTENTFUL_PREVIEW_SECRET env var
 * - slug: The content slug to preview (for content types with prefixes)
 * - id: The entry ID to preview (for components without prefixes)
 * - locale: The locale to preview (defaults to en-US)
 * - ctype: The content type (uniquePage, blogPost, etc.)
 * - timeline: Optional Contentful Timeline preview token for a scheduled Release
 * - channel: Optional. `mobile` redirects into the phone preview (/{locale}/mobile/...)
 *   when the target route has a mobile twin; anything else uses the normal web route.
 */
import type { Entry } from "contentful";
import { cookies, draftMode } from "next/headers";
import { NextResponse } from "next/server";

// Import data helpers directly — the `@/lib/contentful` barrel re-exports
// ContentSlugPage, which pulls React UI into this Route Handler's module graph.
import { CONTENT_TYPES, DEFAULT_LOCALE } from "@/lib/contentful/config";
import { getContentById, getContentBySlug } from "@/lib/contentful/queries";
import { buildPathFromParentChain, getSlug } from "@/lib/contentful/utils";
import { hasMobileView, toMobilePath } from "@/lib/mobile-path";

// =============================================================================
// Route Handler
// =============================================================================

export async function GET(request: Request) {
  // 1. Parse query string parameters
  const { searchParams } = new URL(request.url);
  const secret = searchParams.get("secret");
  const slug = searchParams.get("slug");
  const id = searchParams.get("id");
  const locale = searchParams.get("locale") ?? DEFAULT_LOCALE;
  const bypass = searchParams.get("x-vercel-protection-bypass") ?? "";
  const contentType = searchParams.get("ctype");
  const timeline = searchParams.get("timeline") ?? undefined;
  const channel = searchParams.get("channel");

  // 2. Validate required parameters
  if (!secret || !locale || !contentType) {
    return new Response("Missing parameters", { status: 400 });
  }

  // Routed types live in CONTENT_TYPES (including uniquePage/contentHub with "").
  // Embedded/registry types (alert, CTA, collections, …) are absent from that map — or use
  // the synthetic "component" prefix — and preview by id at /component/[id].
  const pathPrefix = CONTENT_TYPES[contentType]?.prefix;
  const isEmbedded = pathPrefix === undefined || pathPrefix === "/component";

  // Embedded types require id; routed types require slug
  if (isEmbedded && !id) {
    return new Response("Missing id parameter for embedded content type", { status: 400 });
  }
  if (!isEmbedded && !slug) {
    return new Response("Missing slug parameter", { status: 400 });
  }

  // 3. Verify the secret matches (prevents unauthorized preview access)
  if (secret !== process.env.CONTENTFUL_PREVIEW_SECRET) {
    return new Response("Invalid token", { status: 401 });
  }

  // 4. Fetch the entry to verify it exists
  // For components, use getContentById with the id parameter
  // For other content types, use getContentBySlug
  let entry;
  let path: string;

  if (isEmbedded) {
    entry = await getContentById(id!, locale, true, timeline);
    path = id!; // Use the entry ID as the path
  } else {
    entry = await getContentBySlug(contentType, slug!, locale, true, timeline);

    // 5. Build the path based on content type
    // For uniquePage, traverse the parent chain to get the full path
    // For other content types, use the slug field
    if (contentType === "uniquePage" || contentType === "contentHub") {
      path = entry ? buildPathFromParentChain(entry as unknown as Entry) : "";
    } else {
      path = getSlug(entry as unknown as Entry) ?? "";
    }
  }

  if (!entry) {
    const identifier = isEmbedded ? `id ${id}` : `slug ${slug}`;
    return new Response(`Entry not found for ${contentType} with ${identifier}`, { status: 404 });
  }

  if (!path) {
    const identifier = isEmbedded ? `id ${id}` : `slug ${slug}`;
    return new Response(`Could not resolve path for ${contentType} with ${identifier}`, {
      status: 404,
    });
  }

  // 6. Enable draft mode
  const draft = await draftMode();
  draft.enable();

  // 7. Build redirect URL with Vercel bypass params, forwarding the timeline
  // token so proxy.ts can re-set x-contentful-timeline on the redirected request.
  const params = new URLSearchParams();
  params.set("x-vercel-protection-bypass", bypass);
  params.set("x-vercel-set-bypass-cookie", "samesitenone");
  if (timeline) {
    params.set("timeline", timeline);
  }

  const queryString = params.toString();
  const origin = new URL(request.url).origin;

  // Embedded → /component/{id}; uniquePage → parent path (home → root);
  // other routed types → prefix + slug
  const redirectPath = isEmbedded
    ? `/component/${path}`
    : contentType === "uniquePage"
      ? path === "home"
        ? "/home-page"
        : path === "home-page"
          ? "/home-page"
          : `/${path}`
      : `${pathPrefix}/${path}`;
  // channel=mobile → same page inside the phone preview (only when a mobile twin exists)
  const channelPath =
    channel === "mobile" && hasMobileView(redirectPath || "/")
      ? toMobilePath(redirectPath || "/")
      : redirectPath;
  const redirectUrl = `${origin}/${locale}${channelPath === "/" ? "" : channelPath}${queryString ? `?${queryString}` : ""}`;

  const response = NextResponse.redirect(redirectUrl);

  // 8. Re-set draft cookie with SameSite=None for iframe compatibility
  const cookieStore = await cookies();
  const draftCookie = cookieStore.get("__prerender_bypass");

  if (draftCookie) {
    response.cookies.set("__prerender_bypass", draftCookie.value, {
      httpOnly: true,
      sameSite: "none",
      secure: true,
      path: "/",
    });
  }

  return response;
}
