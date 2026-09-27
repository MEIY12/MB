/**
 * Alert — Rendering Config
 *
 * Registers per-layoutType component mappings for the `alert` content type.
 * See `AGENTS.md` for the page ladder (page / generic / card / hero / editorial).
 */
import { Alert } from "@/components/alert";
import type { TypeAlertSkeleton } from "@/types/contentful";

import type { ContentTypeRenderConfig } from "../component-registry-types";

const alertConfig: ContentTypeRenderConfig<TypeAlertSkeleton> = {
  typename: "alert",
  layouts: {
    generic: Alert,
  },
};

export default alertConfig;
