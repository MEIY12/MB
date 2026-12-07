"use client";

import { useEffect, useRef } from "react";

import type { MacroHomeAccesoView } from "@/lib/macro-home/contentful-map";

type Props = {
  items: MacroHomeAccesoView[];
  renderTile?: (item: MacroHomeAccesoView, key: string) => React.ReactNode;
};

const LOOP_COPIES = 3;
const AUTO_ADVANCE_MS = 4000;

function tileStep(track: HTMLDivElement): number {
  const tile = track.querySelector<HTMLElement>(".macro-acceso-tile");
  if (!tile) return 226;
  const gap = 16;
  return tile.offsetWidth + gap;
}

export function MacroAccesosCarousel({ items, renderTile }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);

  const loopItems = Array.from({ length: LOOP_COPIES }, () => items).flat();
  const itemsSignature = items.map((a) => a.preview?.sys.id ?? `${a.label}:${a.href}`).join("|");

  useEffect(() => {
    const track = trackRef.current;
    if (!track || items.length === 0) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches) return;

    const onMotionChange = (e: MediaQueryListEvent) => {
      if (e.matches) pausedRef.current = true;
    };
    reducedMotion.addEventListener("change", onMotionChange);

    const setWidth = () => tileStep(track) * items.length;

    let rewindTimer: number | undefined;

    const id = window.setInterval(() => {
      if (pausedRef.current) return;
      const loopWidth = setWidth();
      if (loopWidth <= 0) return;

      const next = track.scrollLeft + tileStep(track);
      track.scrollTo({ left: next, behavior: "smooth" });

      if (rewindTimer) window.clearTimeout(rewindTimer);
      rewindTimer = window.setTimeout(() => {
        if (track.scrollLeft >= loopWidth - 4) {
          track.scrollLeft -= loopWidth;
        }
      }, 500);
    }, AUTO_ADVANCE_MS);

    return () => {
      window.clearInterval(id);
      if (rewindTimer) window.clearTimeout(rewindTimer);
      reducedMotion.removeEventListener("change", onMotionChange);
    };
  }, [items.length, itemsSignature]);

  return (
    <div
      className="macro-accesos-carousel"
      onMouseEnter={() => {
        pausedRef.current = true;
      }}
      onMouseLeave={() => {
        pausedRef.current = false;
      }}
      onFocusCapture={() => {
        pausedRef.current = true;
      }}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          pausedRef.current = false;
        }
      }}
    >
      <div
        ref={trackRef}
        className="macro-scroll__track macro-scroll__track--marquee"
        aria-label="Accesos rápidos"
      >
        {loopItems.map((a, i) => {
          const key = `${a.label}-${a.href}-${i}`;
          if (renderTile) {
            return (
              <div key={key} className="macro-acceso-tile-wrap" aria-hidden={i >= items.length}>
                {renderTile(a, key)}
              </div>
            );
          }
          return (
            <a
              key={key}
              href={a.href}
              className="macro-acceso-tile"
              tabIndex={i < items.length ? 0 : -1}
              aria-hidden={i >= items.length}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={a.icon} alt="" width={48} height={48} />
              <span>{a.label}</span>
            </a>
          );
        })}
      </div>
    </div>
  );
}
