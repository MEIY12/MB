"use client";

import { type HTMLAttributes, type ReactNode, useRef } from "react";

type Props = {
  children: ReactNode;
  className?: string;
  ariaLabel: string;
} & Omit<HTMLAttributes<HTMLDivElement>, "children" | "className" | "aria-label">;

export function MacroHorizontalScroll({ children, className, ariaLabel, ...rest }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  return (
    <div className={className}>
      <button
        type="button"
        className="macro-scroll__arrow macro-scroll__arrow--prev"
        aria-label="Anterior"
        onClick={() => ref.current?.scrollBy({ left: -320, behavior: "smooth" })}
      />
      <div ref={ref} className="macro-scroll__track" aria-label={ariaLabel} {...rest}>
        {children}
      </div>
      <button
        type="button"
        className="macro-scroll__arrow macro-scroll__arrow--next"
        aria-label="Siguiente"
        onClick={() => ref.current?.scrollBy({ left: 320, behavior: "smooth" })}
      />
    </div>
  );
}
