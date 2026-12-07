/**
 * Preview Props Hook (manual inspector-mode tagging)
 *
 * REMOVE WHEN SOURCE MAPS RETURN
 */

"use client";

import { useContentfulInspectorMode } from "@contentful/live-preview/react";
import { useCallback, useEffect, useMemo, useRef } from "react";

import {
  useDraftMode,
  useInspectorSyncGeneration,
  useLivePreviewConfig,
} from "./live-preview-provider";
import {
  type InspectorTagProps,
  peekStableInspectorProps,
  rememberStableInspectorProps,
} from "./stable-inspector-props";

type TaggableEntry = {
  sys: {
    id: string;
    space?: { sys?: { id?: string } };
    environment?: { sys?: { id?: string } };
  };
};

const EMPTY_INSPECTOR_BASE = { entryId: "__inactive__" };
const EMPTY_PROPS: InspectorTagProps = {};

export function usePreviewProps(entry?: TaggableEntry | null) {
  const isDraftMode = useDraftMode();
  const inspectorSyncGeneration = useInspectorSyncGeneration();
  const { locale, space: defaultSpace, environment: defaultEnvironment } = useLivePreviewConfig();

  const entryId = entry?.sys?.id;
  const space = entry?.sys?.space?.sys?.id ?? defaultSpace;
  const environment = entry?.sys?.environment?.sys?.id ?? defaultEnvironment;

  const inspectorBase = useMemo(() => {
    if (!entryId) return null;
    return { entryId, locale, space, environment };
  }, [entryId, locale, space, environment]);

  const getInspectorProps = useContentfulInspectorMode(inspectorBase ?? EMPTY_INSPECTOR_BASE);
  const lastFieldProps = useRef(new Map<string, InspectorTagProps>());

  useEffect(() => {
    lastFieldProps.current.clear();
  }, [entryId]);

  const getProps = useCallback(
    (fieldId: string): InspectorTagProps => {
      if (!isDraftMode || !entryId) return EMPTY_PROPS;

      const sticky =
        peekStableInspectorProps(entryId, fieldId, locale, space, environment) ??
        lastFieldProps.current.get(fieldId);

      const fromHook = getInspectorProps({ fieldId });
      const next = rememberStableInspectorProps(
        entryId,
        fieldId,
        locale,
        space,
        environment,
        (fromHook ?? EMPTY_PROPS) as InspectorTagProps
      );

      if (Object.keys(next).length > 0) {
        lastFieldProps.current.set(fieldId, next);
        return next;
      }

      return sticky ?? EMPTY_PROPS;
    },
    // inspectorSyncGeneration intentionally invalidates tags when the editor toggles inspector mode
    // eslint-disable-next-line react-hooks/exhaustive-deps -- inspectorSyncGeneration
    [isDraftMode, entryId, locale, space, environment, getInspectorProps, inspectorSyncGeneration]
  );

  return { getProps };
}
