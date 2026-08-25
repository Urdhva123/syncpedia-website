import Image from "next/image";
import Link from "next/link";
import { SITE_FOOTER_LINKS } from "./siteNav";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div className="footer-brand">
          <Image src="/assets/brand/lockup-orange-dark.png" alt="Syncpedia" width={180} height={52} />
          <p>
            Ideas become skills here. Learn with expert-led courses and a community ready to grow
            together.
          </p>
          <a href="mailto:hr@syncpedia.in">
            <strong>hr@syncpedia.in</strong>
          </a>
          <address className="footer-address">
            4th Floor, Plot No. 853, Road No. 45,
            <br />
            Madhapur, Hyderabad, Telangana 500081
            <br />
            <a href="tel:9032452123">
              <strong>9032452123</strong>
            </a>
          </address>
        </div>
        <div>
          <h3>Company</h3>
          {SITE_FOOTER_LINKS.map((link) => (
            <Link key={`${link.label}-${link.href}`} href={link.href}>
              <strong>{link.label}</strong>
            </Link>
          ))}
        </div>
        <div>
          <h3>Resources</h3>
          <Link href="/payments">
            <strong>Payments</strong>
          </Link>
          <Link href="/refunds">
            <strong>Refunds</strong>
          </Link>
          <Link href="/course-policy">
            <strong>Course Policy</strong>
          </Link>
        </div>
        <div>
          <h3>Social</h3>
          <a href="https://www.instagram.com/syncpedia.technologies" target="_blank" rel="noopener">
            <strong>Instagram</strong>
          </a>
          <a href="https://www.linkedin.com/" target="_blank" rel="noopener">
            <strong>LinkedIn</strong>
          </a>
          <a href="https://www.facebook.com/" target="_blank" rel="noopener">
            <strong>Facebook</strong>
          </a>
          <a href="https://x.com/" target="_blank" rel="noopener">
            <strong>X / Twitter</strong>
          </a>
        </div>
      </div>
      <div className="footer-bottom">
        <span className="footer-copy">
          © {new Date().getFullYear()} Syncpedia. All rights reserved.{" "}
          <em>Made with love, Groot Digitals</em>
        </span>
        <div>
          <Link href="/terms">
            <strong>Terms &amp; Conditions</strong>
          </Link>
          <Link href="/privacy">
            <strong>Privacy Policy</strong>
          </Link>
          <Link href="/payments">
            <strong>Payments</strong>
          </Link>
          <Link href="/refunds">
            <strong>Refunds</strong>
          </Link>
          <Link href="/license">
            <strong>License</strong>
          </Link>
        </div>
      </div>
    </footer>
  );
}
