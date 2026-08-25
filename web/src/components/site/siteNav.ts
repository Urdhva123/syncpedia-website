export type SiteNavLink = {
  href: string;
  label: string;
};

/** Shared primary menu — header pill + footer. Matches reference order. */
export const SITE_NAV_LINKS: SiteNavLink[] = [
  { href: "/courses", label: "Courses" },
  { href: "/about", label: "About" },
  { href: "/testimonypage", label: "Testimonial" },
  { href: "/contact", label: "Contact" },
  { href: "/blogs", label: "Blogs" },
];

/** Simple links only (no Courses dropdown). Used in footer Company. */
export const SITE_FOOTER_LINKS: SiteNavLink[] = [
  { href: "/courses", label: "Courses" },
  { href: "/about", label: "About" },
  { href: "/testimonypage", label: "Testimonial" },
  { href: "/contact", label: "Contact" },
  { href: "/blogs", label: "Blogs" },
];
