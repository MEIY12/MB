/**
 * Process-wide cache for manual inspector `data-contentful-*` attributes.
 * Keeps object identity stable so React and the Live Preview MutationObserver
 * do not thrash when parent components re-render during CPA updates.
 */
import { ContentfulLivePreview } from "@contentful/live-preview";

export type InspectorTagProps = Record<string, string>;

const EMPTY_PROPS: InspectorTagProps = {};
const cache = new Map<string, InspectorTagProps>();

function cacheKey(
  entryId: string,
  fieldId: string,
  locale: string,
  space: string,
  environment: string
): string {
  return `${entryId}\0${fieldId}\0${locale}\0${space}\0${environment}`;
}

function sameProps(a: InspectorTagProps, b: InspectorTagProps): boolean {
  const aKeys = Object.keys(a);
  if (aKeys.length !== Object.keys(b).length) return false;
  for (const key of aKeys) {
    if (a[key] !== b[key]) return false;
  }
  return true;
}

export function peekStableInspectorProps(
  entryId: string,
  fieldId: string,
  locale: string,
  space: string,
  environment: string
): InspectorTagProps | undefined {
  return cache.get(cacheKey(entryId, fieldId, locale, space, environment));
}

/**
 * Stores inspector tags when available; returns a stable object from cache.
 */
export function rememberStableInspectorProps(
  entryId: string,
  fieldId: string,
  locale: string,
  space: string,
  environment: string,
  candidate: InspectorTagProps
): InspectorTagProps {
  const key = cacheKey(entryId, fieldId, locale, space, environment);
  const cached = cache.get(key);
  if (cached) return cached;

  if (Object.keys(candidate).length > 0) {
    cache.set(key, candidate);
    return candidate;
  }

  const fromSdk =
    (ContentfulLivePreview.getProps({
      entryId,
      fieldId,
      locale,
      space,
      environment,
    }) as InspectorTagProps | null) ?? EMPTY_PROPS;

  if (Object.keys(fromSdk).length > 0) {
    cache.set(key, fromSdk);
    return fromSdk;
  }

  return EMPTY_PROPS;
}

export function mergeStableInspectorProps(
  prev: InspectorTagProps,
  next: InspectorTagProps
): InspectorTagProps {
  if (sameProps(prev, next)) return prev;
  if (Object.keys(next).length === 0 && Object.keys(prev).length > 0) return prev;
  return next;
}
