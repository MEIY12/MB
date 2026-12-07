/**
 * Contentful Image Loader
 *
 * Custom Next.js image loader that appends Contentful Images API params
 * (format, width, quality) to ctfassets.net URLs.
 *
 * Wired in next.config.ts via images.loaderFile.
 *
 * @see https://nextjs.org/docs/app/api-reference/next-config-js/images#contentful
 * @see https://www.contentful.com/developers/docs/references/images-api/
 */
export default function contentfulImageLoader({
  src,
  quality,
  width,
}: {
  src: string;
  quality?: number;
  width: number;
}) {
  // Only transform Contentful CDN URLs — SETF / local assets pass through unchanged.
  if (!src.includes("ctfassets.net")) {
    return src;
  }
  const url = new URL(src);
  url.searchParams.set("fm", "webp");
  url.searchParams.set("w", width.toString());
  url.searchParams.set("q", quality?.toString() || "75");
  return url.href;
}
