/** Local SETF portal imagery (no remote hotlinks). */
export const SETF_PORTAL_IMAGES = {
  logo: "/setf/dashboard/portal-logo.png",
  /** Wide banner shot — full vehicle in frame (dashboard comp art) */
  hero: "/setf/dashboard/hero-coastal-rav4.jpg",
  vehicleCard: "/setf/dashboard/hero-coastal-rav4.jpg",
  vehicleThumb: "/setf/dashboard/vehicle-thumb.jpg",
  helpAutopay: "/setf/dashboard/help-autopay.jpg",
  tradeIn: "/setf/dashboard/trade-in-family.jpg",
  dealer: "/setf/dashboard/dealer-exterior.jpg",
} as const;

/** Marketing / legacy paths used by help & site chrome */
export const SETF_ASSETS = {
  logoHeader: "/setf/site/setf-logo-header.svg",
  logoFooter: "/setf/site/setf-logo-footer.svg",
  homepageHero: "/setf/site/homepage-hero.jpg",
  headerLogo: "/setf/site/setf-logo-header.svg",
  leaseEndFooter: "/setf/site/setf-logo-footer.svg",
} as const;

/** @deprecated Use SETF_PORTAL_IMAGES */
export const PORTAL_DASHBOARD_ASSETS = SETF_PORTAL_IMAGES;
