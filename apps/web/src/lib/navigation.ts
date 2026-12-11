export interface NavItem {
  label: string;
  href: string;
  /** Milestone in which the page becomes functional; null when available now. */
  milestone: number | null;
}

/**
 * Sections are listed in their final order. Items with a milestone are shown
 * as disabled with their planned milestone instead of linking to an empty page.
 */
export const NAV_ITEMS: readonly NavItem[] = [
  { label: "Overview", href: "/", milestone: null },
  { label: "Live Traffic", href: "/traffic", milestone: 4 },
  { label: "Packet Explorer", href: "/packets", milestone: 4 },
  { label: "Protocol Analytics", href: "/protocols", milestone: 4 },
  { label: "Devices", href: "/devices", milestone: 5 },
  { label: "Endpoints", href: "/endpoints", milestone: 5 },
  { label: "Alerts", href: "/alerts", milestone: 6 },
  { label: "Historical Reports", href: "/reports", milestone: 5 },
  { label: "Settings", href: "/settings", milestone: 3 },
];
