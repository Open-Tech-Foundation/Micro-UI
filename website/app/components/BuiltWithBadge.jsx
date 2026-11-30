// Footer badge linking to AFW. Mirrors the shared OTF org-site badge: crisp
// HTML typography with the AFW mark as the only SVG.
const AFW_SITE = "https://afw.opentechf.org";

function AfwMark() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="22"
      height="22"
      viewBox="0 0 22 22"
      aria-hidden="true"
      className="site-footer-badge-mark"
    >
      <rect width="22" height="22" rx="6" fill="var(--afw-accent-soft)" />
      <path
        d="M6.5 6.5h3.75v9H6.5v-9zm5.25 0H15.5v9h-3.75v-9z"
        fill="none"
        stroke="#000000"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path
        d="M10.25 6.5v9M6.5 9.25h3.75M11.75 9.25H15.5M6.5 12h3.75M11.75 12H15.5"
        fill="none"
        stroke="#000000"
        strokeWidth="1.1"
        strokeLinecap="round"
        opacity="0.55"
      />
    </svg>
  );
}

export default function BuiltWithBadge() {
  return (
    <a
      href={AFW_SITE}
      target="_blank"
      rel="noreferrer"
      className="site-footer-badge"
      aria-label="Built with AFW"
    >
      <AfwMark />
      <span className="site-footer-badge-copy">
        <span className="site-footer-badge-muted">Built with</span>
        <span className="site-footer-badge-brand">
          <span className="site-footer-badge-accent">AFW</span>
        </span>
      </span>
    </a>
  );
}
