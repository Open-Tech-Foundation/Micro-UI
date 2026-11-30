import { DocsLayout } from "@opentf/afw-docs";
import config from "../../afw.config.js";

export default function DocsSectionLayout({ children }) {
  return (
    <DocsLayout config={config.docs} siteUrl={config.site?.url} frame={false}>
      {children}
    </DocsLayout>
  );
}
