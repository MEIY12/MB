/**
 * Component Registry
 *
 * Maps Contentful content types to React components. Each type lives in
 * `configs/<name>.ts` with `: ContentTypeRenderConfig<…Skeleton>` so layout
 * wiring is checked against the correct Contentful skeleton.
 *
 * How to add a new content type:
 * 1. Add the id to `content-type-ids.ts`.
 * 2. Add `configs/your-type.ts` (copy an existing config).
 * 3. Register its default export in `configs/index.ts`.
 */
import type { RenderMode } from "@/lib/render-mode";

import type {
  ComponentRegistry,
  LayoutMapping,
  LayoutType,
  RegistryComponent,
} from "./component-registry-types";
import { contentTypeConfigs } from "./configs";
import type { ContentTypeId } from "./content-type-ids";

export type { ContentTypeId } from "./content-type-ids";
export { REGISTERED_CONTENT_TYPE_IDS } from "./content-type-ids";
export type {
  ComponentRegistry,
  ContentTypeRenderConfig,
  LayoutMapping,
  LayoutType,
  PageLayoutType,
  SpecialtyLayoutType,
  RegisteredComponentProps,
  RegistryComponent,
} from "./component-registry-types";

export { contentTypeConfigs } from "./configs";

export const componentRegistry: ComponentRegistry = Object.fromEntries(
  contentTypeConfigs.map((config) => [config.typename, config.layouts as LayoutMapping])
) as ComponentRegistry;

/** Mobile-only overrides, keyed like `componentRegistry`. Missing types have no mobile variants. */
export const mobileComponentRegistry: ComponentRegistry = Object.fromEntries(
  contentTypeConfigs.flatMap((config) =>
    config.mobile ? [[config.typename, config.mobile as LayoutMapping]] : []
  )
) as ComponentRegistry;

/**
 * Resolves the component for a given content type and layout.
 * Returns undefined if not found.
 *
 * In `mobile` mode the lookup order is:
 *   mobile[layout] → web[layout] → mobile.generic → web.generic
 * so a mobile `generic` never overrides a layout the web config defines explicitly.
 */
export function resolveComponent(
  contentType: string,
  layout: LayoutType = "generic",
  mode: RenderMode = "web"
): RegistryComponent | undefined {
  const mapping = componentRegistry[contentType as ContentTypeId];
  if (!mapping) {
    return undefined;
  }
  const mobile = mode === "mobile" ? mobileComponentRegistry[contentType] : undefined;
  return mobile?.[layout] ?? mapping[layout] ?? mobile?.generic ?? mapping.generic;
}

/** Checks if a content type is registered in the component registry. */
export function isRegisteredContentType(contentType: string): contentType is ContentTypeId {
  return contentType in componentRegistry;
}

/**
 * Gets the available layout types for a given content type.
 * Returns an array of layout type keys registered for that content type.
 */
export function getAvailableLayouts(contentType: string): LayoutType[] {
  const mapping = componentRegistry[contentType as ContentTypeId];
  if (!mapping) {
    return [];
  }
  return Object.keys(mapping) as LayoutType[];
}
