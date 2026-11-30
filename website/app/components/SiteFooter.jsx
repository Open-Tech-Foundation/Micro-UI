import BuiltWithBadge from "./BuiltWithBadge.jsx";

const OTF_ORG = "https://opentechf.org";
const OTF_POLICIES = `${OTF_ORG}/policies`;

// Shared OTF org-site footer: org link + license on the left, centered policy
// link, built-with badge on the right, and a privacy bottomline.
export default function SiteFooter() {
  return (
    <footer className="afwd-footer site-footer">
      <div className="afwd-footer-inner site-footer-inner">
        <div className="site-footer-org">
          <a
            href={OTF_ORG}
            target="_blank"
            rel="noreferrer"
            className="site-footer-org-link"
          >
            <img
              src="/otf-logo.svg"
              alt=""
              width="24"
              height="24"
              className="site-footer-org-logo"
            />
            <span>© Open Tech Foundation</span>
          </a>
          <span className="site-footer-license">· MIT</span>
        </div>
        <div className="site-footer-center">
          <a
            href={OTF_POLICIES}
            target="_blank"
            rel="noopener noreferrer"
            className="site-footer-policy-link"
            aria-label="Open organization policies in a new tab"
          >
            Organization policies ↗
          </a>
        </div>
        <BuiltWithBadge />
      </div>
      <div className="site-footer-bottomline">No trackers, no analytics.</div>
    </footer>
  );
}
