"use client";

import type { Entry } from "contentful";
import type { CSSProperties } from "react";

import type { MacroHomeInspectableCta, MacroPreviewEntry } from "@/lib/macro-home/contentful-map";

import { useMacroInspect } from "./macro-use-inspect";

type Props = {
  parentPreview?: MacroPreviewEntry;
  cta: MacroHomeInspectableCta;
  page: Entry | null;
  className?: string;
  style?: CSSProperties;
};

/** Button label is on the linked `link` entry (`label`); parent CTA/banner owns `link` references. */
export function MacroCtaAnchor({ parentPreview, cta, page, className, style }: Props) {
  const { getProps: parentProps } = useMacroInspect(parentPreview, page);
  const { getProps: linkProps } = useMacroInspect(cta.linkPreview, page);

  if (cta.linkPreview?.sys?.id) {
    return (
      <a href={cta.href} className={className} style={style}>
        <span {...linkProps("label")}>{cta.label}</span>
      </a>
    );
  }

  return (
    <a href={cta.href} className={className} style={style} {...parentProps("link")}>
      {cta.label}
    </a>
  );
}
