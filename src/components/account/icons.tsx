/**
 * The dashboard rows' pictures (Section `icon`): one stroke weight, 20 px, the row's colour. Plain SVG so a server
 * or a client component can use them.
 */
import type { ReactNode } from "react";

const I = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>
);

export const BellIcon = () => <I><path d="M6 17V11a6 6 0 1 1 12 0v6l1.5 2h-15z" /><path d="M10 21h4" /></I>;
export const PhoneIcon = () => <I><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M11 18.5h2" /></I>;
export const StoreIcon = () => <I><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></I>;
export const CardIcon = () => <I><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="M3 10h18M7 15h3" /></I>;
export const BoltIcon = () => <I><path d="M13 2.5 5 13.5h6l-1 8 8-11h-6z" /></I>;
export const ClockIcon = () => <I><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></I>;
export const TimelineIcon = () => <I><path d="M7 4v16" /><circle cx="7" cy="7" r="1.6" fill="currentColor" stroke="none" /><circle cx="7" cy="12" r="1.6" fill="currentColor" stroke="none" /><circle cx="7" cy="17" r="1.6" fill="currentColor" stroke="none" /><path d="M11 7h8M11 12h6M11 17h8" /></I>;
export const HourglassIcon = () => <I><path d="M7 3h10M7 21h10M8 3v3.5a4 4 0 0 0 1.6 3.2L12 12l2.4-2.3A4 4 0 0 0 16 6.5V3M8 21v-3.5a4 4 0 0 1 1.6-3.2L12 12l2.4 2.3a4 4 0 0 1 1.6 3.2V21" /></I>;
export const GlobeIcon = () => <I><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.5 2.6 2.5 14.4 0 17M12 3.5c-2.5 2.6-2.5 14.4 0 17" /></I>;
export const InboxIcon = () => <I><path d="M4 13.5 6.3 5.5h11.4L20 13.5V18a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18z" /><path d="M4 13.5h4.5l1 2.5h5l1-2.5H20" /></I>;
export const MailIcon = () => <I><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="m4 7.5 8 6 8-6" /></I>;
export const TrashIcon = () => <I><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 11.2A1.5 1.5 0 0 0 8.8 19.6h6.4a1.5 1.5 0 0 0 1.5-1.4L17.5 7M10 11v5M14 11v5" /></I>;
