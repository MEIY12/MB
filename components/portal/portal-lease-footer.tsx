"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";

import { SETF_ASSETS } from "./portal-assets";

/** Lease-end promo strip — pixel-matched to design comp footer art. */
export function PortalLeaseFooter() {
  const locale = (useParams().locale as string) ?? "en-US";

  return (
    <div className="mt-auto border-t border-slate-200/80 bg-[#eceef2] px-4 py-6 lg:px-6">
      <div className="relative mx-auto max-w-[1200px] overflow-hidden rounded-lg shadow-sm">
        <Image
          src={SETF_ASSETS.leaseEndFooter}
          alt="Your Lease-End Journey — Learn more about end-of-lease options"
          width={1552}
          height={144}
          className="h-auto w-full"
          sizes="(max-width: 1200px) 100vw, 1200px"
        />
        <Link
          href={`/${locale}/account`}
          className="absolute inset-0"
          aria-label="Your Lease-End Journey — Learn more"
        />
      </div>
    </div>
  );
}
