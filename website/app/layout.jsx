import { Navbar } from "@opentf/afw-docs";
import SiteFooter from "./components/SiteFooter.jsx";
import config from "../afw.config.js";

export const metadata = {
  titleTemplate: "%s — Micro-UI",
  description:
    "A small, fault-tolerant UI runtime for AI-generated micro-apps.",
  openGraph: {
    siteName: "Micro-UI",
    type: "website",
  },
  jsonLd: {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Open Tech Foundation",
    url: "https://micro-ui.opentechf.org",
    logo: "https://micro-ui.opentechf.org/otf-logo.svg",
  },
  links: [
    { rel: "icon", href: "/favicon.svg" },
    { rel: "apple-touch-icon", href: "/favicon.svg" },
  ],
};

export default function WebsiteLayout({ children }) {
  return (
    <div className="afwd-shell site-shell">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Navbar config={config.docs} />

      <main id="main-content" className="afwd-shell-body">{children}</main>

      <SiteFooter />
    </div>
  );
}
