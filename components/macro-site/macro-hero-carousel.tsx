"use client";

import type { Entry } from "contentful";
import { useCallback, useEffect, useState } from "react";

import type { MacroHomeSlideView } from "@/lib/macro-home/contentful-map";

import { MacroCtaAnchor } from "./macro-cta-anchor";
import { useMacroInspect } from "./macro-use-inspect";

type Slide = MacroHomeSlideView;

type Props = {
  slides: Slide[];
  page: Entry | null;
};

function MacroHeroSlideImages({
  slide,
  page,
  index,
  isActive,
}: {
  slide: Slide;
  page: Entry | null;
  index: number;
  isActive: boolean;
}) {
  const { getProps } = useMacroInspect(slide.preview, page);
  return (
    <div
      className="macro-hero__slide"
      data-active={isActive ? "true" : "false"}
      aria-hidden={!isActive}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="macro-hero__bg macro-hero__bg--desktop"
        src={slide.desktop}
        alt=""
        width={1440}
        height={380}
        fetchPriority={index === 0 ? "high" : "low"}
        {...getProps("media")}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="macro-hero__bg macro-hero__bg--mobile"
        src={slide.mobile}
        alt=""
        width={390}
        height={380}
        fetchPriority={index === 0 ? "high" : "low"}
      />
    </div>
  );
}

export function MacroHeroCarousel({ slides, page }: Props) {
  const [index, setIndex] = useState(0);
  const count = slides.length;

  const go = useCallback(
    (next: number) => {
      setIndex((i) => (i + next + count) % count);
    },
    [count]
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;
    const id = window.setInterval(() => go(1), 7000);
    return () => window.clearInterval(id);
  }, [go]);

  const slide = slides[index] ?? slides[0];
  const { getProps } = useMacroInspect(slide?.preview, page);

  const stageBg =
    slide?.boxBg === "rgba(0, 0, 0, 0)" || slide?.boxBg === "transparent"
      ? "#f5f0e8"
      : (slide?.boxBg ?? "#f5f0e8");

  if (!slide) return null;

  return (
    <section
      className="macro-hero"
      aria-roledescription="carousel"
      aria-label="Destacados"
      style={{ backgroundColor: stageBg }}
    >
      <div className="macro-hero__stage">
        {slides.map((s, i) => (
          <MacroHeroSlideImages
            key={s.preview?.sys.id ?? s.title}
            slide={s}
            page={page}
            index={i}
            isActive={i === index}
          />
        ))}
        <button
          type="button"
          className="macro-hero__arrow macro-hero__arrow--prev"
          onClick={() => go(-1)}
          aria-label="Anterior"
        />
        <button
          type="button"
          className="macro-hero__arrow macro-hero__arrow--next"
          onClick={() => go(1)}
          aria-label="Siguiente"
        />
        <p className="sr-only" aria-live="polite">
          {slide.title}
        </p>
      </div>
      <div className="macro-hero__content">
        <div
          className="macro-hero__panel"
          style={{
            backgroundColor: slide.boxBg === "rgba(0, 0, 0, 0)" ? "transparent" : slide.boxBg,
            boxShadow: slide.boxBg === "rgba(0, 0, 0, 0)" ? "none" : undefined,
          }}
        >
          {slide.titleHtml ? (
            <h2
              className="macro-hero__panel-title macro-hero__panel-title--rich"
              {...getProps("heading")}
              dangerouslySetInnerHTML={{ __html: slide.titleHtml }}
            />
          ) : (
            <h2 className="macro-hero__panel-title" {...getProps("heading")}>
              {slide.title}
            </h2>
          )}
          <p
            className="macro-hero__lede"
            style={{ color: slide.paragraphColor }}
            {...getProps("body")}
          >
            {slide.paragraphs.join(" ")}
          </p>
          <div className="macro-hero__ctas">
            {slide.ctas.map((cta) => (
              <MacroCtaAnchor
                key={`${cta.label}-${cta.href}`}
                parentPreview={slide.preview}
                cta={cta}
                page={page}
                className="macro-cta"
                style={{
                  backgroundColor: cta.bg,
                  color: cta.color,
                  border: cta.border,
                }}
              />
            ))}
          </div>
        </div>
      </div>
      <div className="macro-hero__dots" role="tablist">
        {slides.map((s, i) => (
          <button
            key={s.preview?.sys.id ?? s.title}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={`Ir a slide ${i + 1}`}
            className="macro-hero__dot"
            data-active={i === index ? "true" : "false"}
            onClick={() => setIndex(i)}
          />
        ))}
      </div>
    </section>
  );
}
