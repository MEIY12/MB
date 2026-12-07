import type { IconWeight } from "@phosphor-icons/react";
import {
  ArrowsClockwiseIcon,
  BellIcon,
  CarIcon,
  CaretDownIcon,
  CaretRightIcon,
  CreditCardIcon,
  CurrencyCircleDollarIcon,
  FileTextIcon,
  LeafIcon,
  ListIcon,
  StarIcon,
  UserIcon,
} from "@phosphor-icons/react/ssr";

const PORTAL_ICONS = {
  ArrowsClockwise: ArrowsClockwiseIcon,
  Bell: BellIcon,
  Car: CarIcon,
  CaretDown: CaretDownIcon,
  CaretRight: CaretRightIcon,
  CreditCard: CreditCardIcon,
  CurrencyCircleDollar: CurrencyCircleDollarIcon,
  FileText: FileTextIcon,
  Leaf: LeafIcon,
  List: ListIcon,
  Star: StarIcon,
  User: UserIcon,
} as const;

export type PortalIconName = keyof typeof PORTAL_ICONS;

type PortalIconProps = {
  name: PortalIconName;
  size?: number;
  weight?: IconWeight;
  className?: string;
};

/** SSR-safe icons for portal UI (no client lazy-load flash). */
export function PortalIcon({ name, size = 20, weight = "regular", className }: PortalIconProps) {
  const Icon = PORTAL_ICONS[name];
  return <Icon size={size} weight={weight} className={className} aria-hidden />;
}
