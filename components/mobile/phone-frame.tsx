/**
 * Phone Frame
 *
 * Wraps the mobile route in an iPhone mockup (`public/iphone-mockup.png`) so
 * demos look like a real device. The screen is laid out at a true 390px CSS
 * width so content sees a phone-sized box, then the whole device is scaled
 * down to fit short browser windows.
 *
 * The screen div carries `data-render-mode="mobile"`, which is the hook for
 * the scoped mobile styles in `app/globals.css` (smaller type scale, tighter
 * spacing, `mobile:` Tailwind variant). It is also the scroll container, so
 * sticky children (the tab bar) pin to the bottom of the screen.
 */

"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

// The mockup PNG is 1812x3553 with a transparent screen cutout covering 82% of its width.
const SCREEN_W = 390;
const DEVICE_W = Math.round(SCREEN_W / 0.82);
const DEVICE_H = Math.round((DEVICE_W * 3553) / 1812);
const PAGE_PADDING = 32;

export function PhoneFrame({ children }: { children: React.ReactNode }) {
  const [scale, setScale] = useState(1);

  // Shrink the device (never enlarge) so it always fits the window height.
  useEffect(() => {
    const update = () => setScale(Math.min(1, (window.innerHeight - PAGE_PADDING) / DEVICE_H));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return (
    <div className="bg-muted flex min-h-screen items-start justify-center py-4">
      <div style={{ width: DEVICE_W * scale, height: DEVICE_H * scale }}>
        <div
          className="relative origin-top-left"
          style={{ width: DEVICE_W, height: DEVICE_H, transform: `scale(${scale})` }}
        >
          <div
            data-render-mode="mobile"
            className="bg-background absolute overflow-x-hidden overflow-y-auto"
            style={{ left: "9%", top: "4.3%", width: "82%", height: "91.2%", borderRadius: 56 }}
          >
            {children}
          </div>
          <Image
            src="/iphone-mockup.png"
            alt=""
            fill
            priority
            // The project's custom image loader only accepts Contentful URLs; this is a local file.
            unoptimized
            sizes={`${DEVICE_W}px`}
            className="pointer-events-none z-20 object-contain select-none"
          />
        </div>
      </div>
    </div>
  );
}
