import Image from "next/image";

import { SETF_ASSETS } from "./portal-assets";

/** Header brand lockup from the approved comp (Toyota mark + SETF). */
export function PortalToyotaMark({ compact }: { compact?: boolean }) {
  if (compact) {
    return (
      <Image
        src={SETF_ASSETS.headerLogo}
        alt="Toyota"
        width={48}
        height={32}
        className="h-8 w-auto"
        priority
      />
    );
  }

  return (
    <Image
      src={SETF_ASSETS.headerLogo}
      alt="Southeast Toyota Finance"
      width={220}
      height={40}
      className="h-9 w-auto max-w-[220px]"
      priority
    />
  );
}
