import { test, expect } from "runtime:test";
import { file } from "runtime:fs";
import { dirname, resolve, fromFileURL } from "runtime:path";

const siteRoot = resolve(dirname(fromFileURL(import.meta.url)), "..");
const read = (path) =>
  file(resolve(siteRoot, path)).text();

const apps = [
  ["kanban", ["kanban-list", "dropCard", "x-kanban"]],
  ["sketchpad", ["sketch-canvas", "brushSize", "x-sketchpad"]],
  ["weather", ["weather-now", "toggleUnit", "weather-days", "x-weather-app"]],
  ["gravity", ["gravity-canvas", "stepWorld", "x-gravity-lab"]],
  ["poll", ["poll-track", "castVote", "x-poll-board"]],
  ["snake", ["snake-canvas", "stepSnake", "x-snake"]],
  ["compare", ["cmp-table", "position: sticky", "Build step", "sortBy", "x-compare-table"]],
  ["quiz", ["quiz-ring", "quiz-side", "quiz-results", "x-quiz-app"]],
];

test("the marketing homepage presents Micro-UI and the live app", async () => {
  const page = await read("app/page.jsx");
  const showcase = await read("app/components/MicroUiShowcase.jsx");
  const styles = await read("app/global.css");

  expect(page).toContain("MicroAppsGallery");
  expect(page).toContain("Build micro apps that feel");
  expect(page).toContain("a small functional runtime");
  expect(page).not.toContain("a tiny functional runtime");
  expect(page).toContain("standalone single HTML file");
  expect(showcase).toContain('const MICRO_UI_CDN = "https://esm.sh/@opentf/micro-ui?min";');
  expect(showcase).toContain("await import(MICRO_UI_CDN)");
  expect(showcase).toContain("x-micro-ui-hero-preview");
  expect(page).toContain("hero-load-error");
  expect(showcase).toContain("Micro-UI runtime failed to load");
  expect(page).not.toContain('role="img" aria-label="Micro-UI build queue micro-app preview"');
  expect(page).toContain('aria-hidden="true"');
  expect(showcase).not.toContain("x-micro-ui-kanban");
  expect(showcase).not.toContain("x-micro-ui-canvas-pad");
  expect(showcase).not.toContain("x-micro-ui-gradient-mixer");
  expect(showcase).not.toContain("x-micro-ui-gravity-lab");
  expect(showcase).not.toContain("x-micro-ui-poll-board");
  expect(showcase).not.toContain("x-micro-ui-snake");
  expect(showcase).not.toContain("x-micro-ui-map");
  expect(showcase).not.toContain("x-micro-ui-focus-timer");
  expect(showcase).not.toContain("x-micro-ui-motion-lab");
  expect(showcase).toContain("hero-mini-app");
  expect(showcase).toContain("Micro-UI micro-app · live preview");
  expect(showcase).toContain("toggleTask");
  expect(showcase).toContain("Kanban");
  expect(showcase).toContain("01 / Kanban");
  expect(showcase).toContain("Sketchpad");
  expect(showcase).toContain("Weather");
  expect(showcase).toContain("03 / Weather");
  expect(showcase).toContain("Gravity lab");
  expect(showcase).toContain("04 / Gravity lab");
  expect(showcase).toContain("Poll board");
  expect(showcase).toContain("05 / Poll board");
  expect(showcase).toContain("Snake");
  expect(showcase).toContain("06 / Snake");
  expect(showcase).not.toContain("Map explorer");
  expect(showcase).not.toContain("/demos/map.html");
  expect(showcase).toContain("Compare");
  expect(showcase).toContain("07 / Compare");
  expect(showcase).toContain("Interactive Quiz");
  expect(showcase).toContain("08 / Interactive Quiz");
  expect(showcase).toContain("os-window");
  expect(showcase).toContain("os-window-title");
  expect(showcase).not.toContain("Easing lab");
  expect(showcase).not.toContain("Focus timer");
  // Every gallery app is a standalone file in a sandboxed iframe.
  for (const name of ["kanban", "sketchpad", "weather", "gravity", "poll", "snake", "compare", "quiz"]) {
    expect(showcase).toContain(`/demos/${name}.html`);
  }
  expect(showcase).toContain('sandbox="allow-scripts allow-forms allow-popups"');
  expect(showcase).toContain("demo-frame");
  expect(page).toContain("Eight small apps");
  expect(page).not.toContain("Seven small apps");
  expect(styles).toContain(".os-window-bar");
  expect(styles).toContain(".micro-app-card--physics");
  expect(styles).toContain(".micro-app-card--poll");
  expect(styles).toContain(".micro-app-card--snake");
  expect(styles).toContain(".micro-app-card--compare");
  expect(styles).toContain(".micro-app-card--quiz");
  expect(styles).toContain(".demo-frame--quiz");
  expect(styles).toContain(".micro-app-card--weather");
  expect(styles).toContain(".demo-frame--weather");
  expect(styles).toContain(".micro-app-card--kanban");
  expect(styles).toContain(".demo-frame");
  expect(styles).toContain(".demo-frame--kanban");
  expect(styles).toContain(".demo-frame--snake");
  // Demo internals live in their own files now — never in global.css.
  expect(styles).not.toContain(".micro-demo-card");
  expect(styles).not.toContain(".kanban-list");
  expect(styles).not.toContain(".sketch-canvas");
  expect(styles).not.toContain(".gradient-preview");
  expect(styles).not.toContain(".micro-app-card--gradient");
  expect(styles).not.toContain(".gravity-canvas");
  expect(styles).not.toContain(".poll-track");
  expect(styles).not.toContain(".snake-canvas");
  expect(styles).not.toContain(".map-canvas");
  expect(styles).not.toContain(".micro-app-card--map");
  expect(styles).not.toContain(".demo-frame--map");
  expect(styles).not.toContain(".motion-speed");
  expect(styles).not.toContain(".timer-face");
});

test("every demo guard defines the tag it checked", async () => {
  // A guard/define index mismatch re-registers an existing tag and throws
  // "already defined" on every page load, so pin the pairing statically.
  const showcase = await read("app/components/MicroUiShowcase.jsx");
  const guards = [...showcase.matchAll(/customElements\.get\(DEMO_TAGS\[(\d+)\]\)/g)].map((m) => m[1]);
  const defines = [...showcase.matchAll(/define\(DEMO_TAGS\[(\d+)\]/g)].map((m) => m[1]);
  expect(guards.length).toBe(defines.length);
  expect(JSON.stringify(guards)).toBe(JSON.stringify(defines));
});

test("the Weather micro-app uses preset cities and a unit toggle", async () => {
  const weather = await read("public/demos/weather.html");
  expect(weather).toContain("const CITIES = [");
  expect(weather).toContain("const toggleUnit = () =>");
  expect(weather).toContain("const temp = (c) =>");
  expect(weather).toContain("weather-now");
  expect(weather).toContain("weather-hours");
  expect(weather).toContain("weather-days");
  expect(weather).toContain("Preset city data · unit toggle · keyed forecast rows.");
  expect(weather).toContain("#4f647c");
  expect(weather).not.toContain("fetch(");
});

test("every gallery app shows a retryable failure state", async () => {
  for (const [name] of apps) {
    const source = await read(`public/demos/${name}.html`);
    expect(source).toContain('id="load-error"');
    expect(source).toContain('id="retry-load"');
    expect(source).toContain("await import(MICRO_UI_CDN)");
    expect(source).toContain("failRuntime");
    expect(source).toContain("Micro-UI runtime failed to load");
  }
});

test("the Quiz micro-app covers questions, feedback and results", async () => {
  const quiz = await read("public/demos/quiz.html");

  expect(quiz).toContain("5 random questions");
  expect(quiz).toContain('<h3>Challenging quiz</h3></div>');
  expect(quiz).toContain("const BANK = [");
  expect((quiz.match(/question: "/g) ?? []).length).toBe(20);
  expect(quiz).toContain("Event horizon");
  expect(quiz).toContain("Schrödinger's cat");
  expect(quiz).toContain("Halting problem");
  expect(quiz).toContain("shuffle(BANK).slice(0, TOTAL)");
  expect(quiz).toContain("const choose = (i) =>");
  expect(quiz).toContain("const next = () =>");
  expect(quiz).toContain("const restart = () =>");
  expect(quiz).toContain("quiz-prompt");
  expect(quiz).toContain("quiz-feedback");
  expect(quiz).toContain("quiz-results");
  expect(quiz).toContain("quiz-score");
  expect(quiz).toContain("quiz-ring");
  expect(quiz).toContain('quiz-layout${done ? " is-done" : ""}');
  expect(quiz).toContain("? null");
  expect(quiz).toContain("conic-gradient");
  expect(quiz).not.toContain("quiz-progress");
  expect(quiz).not.toContain("quiz-side-meta");
  expect(quiz).not.toContain("quiz-dots");
  expect(quiz).toContain("Try again");
  expect(quiz).toContain("Keyed options · conditional views · derived score.");
  expect(quiz).toContain("#5b6b80");
});

test("the Compare micro-app uses a light palette", async () => {
  const compare = await read("public/demos/compare.html");
  expect(compare).toContain("background: #fffafc");
  expect(compare).toContain("color: #1f2430");
  expect(compare).toContain("background: #f7f1f9");
  expect(compare).toContain("#4b5563");
  expect(compare).not.toContain("background: #1d2229");
});

test("every gallery micro-app is a self-contained single file", async () => {
  // Own markup, styles, and logic; Micro-UI runtime from the documented CDN;
  // mounted standalone; nothing shared with the site shell.
  for (const [name, markers] of apps) {
    const source = await read(`public/demos/${name}.html`);
    expect(source).toContain("<style>");
    for (const marker of markers) expect(source).toContain(marker);
    expect(source).toContain("https://esm.sh/@opentf/micro-ui?min");
    expect(source).toContain('mount(document.getElementById("app")');
    expect(source).not.toContain("MicroUiShowcase");
    expect(source).not.toContain("global.css");
  }
});

test("the homepage links to dedicated docs and does not show the old source CTA", async () => {
  const page = await read("app/page.jsx");
  const layout = await read("app/layout.jsx");
  const docs = await read("app/docs/page.mdx");
  const installation = await read("app/docs/getting-started/installation/page.mdx");
  const installationTabs = await read("app/components/InstallationTabs.jsx");
  const docsMeta = await read("app/docs/_meta.js");
  const docsLayout = await read("app/docs/layout.jsx");
  const styles = await read("app/global.css");
  const index = await read("index.html");
  const config = await read("afw.config.js");

  expect(page).toContain('href="/docs"');
  expect(page).toContain("> Alpha</div>");
  expect(page).not.toContain("Open Tech Foundation</div>");
  expect(page).not.toContain("Read the source");
  expect(page).not.toContain("Start with one file");
  expect(page).not.toContain("Make the first version real.");
  expect(layout).toContain('from "@opentf/afw-docs"');
  expect(layout).toContain("<Navbar config={config.docs}");
  expect(docs).toContain("## Features");
  expect(installation).toContain("@opentf/micro-ui");
  expect(installation).toContain('import InstallationTabs from "../../../components/InstallationTabs.jsx";');
  expect(installation).toContain("<InstallationTabs />");
  expect(installationTabs).toContain('from "@opentf/afw-docs"');
  expect(installationTabs).toContain('label: "pnpm"');
  expect(installationTabs).toContain('label: "npm"');
  expect(installationTabs).toContain('label: "yarn"');
  expect(installationTabs).toContain('label: "bun"');
  expect(installationTabs).toContain('code="pnpm add @opentf/micro-ui"');
  expect(docsMeta).toContain('"getting-started": "Getting started"');
  expect(docsLayout).toContain('from "@opentf/afw-docs"');
  expect(docsLayout).toContain("<DocsLayout");
  expect(styles).toContain("position: fixed !important");
  expect(styles).toContain("padding-top: var(--afw-navbar-height)");
  expect(styles).toContain(".site-shell { min-height: 100vh; overflow: clip; }");
  expect(styles).not.toContain(".site-shell { min-height: 100vh; overflow: hidden; }");
  expect(styles).toContain('@import "@opentf/afw-docs/theme"');
  expect(styles).toContain('[data-theme="dark"]');
  expect(styles).toContain("micro-app-card--canvas");
  expect(index).toContain('localStorage.getItem("theme")');
  expect(index).toContain('src="./entry.js"');
  expect(config).not.toContain('label: "Live Apps"');
  expect(config).not.toContain('logo: "/favicon.svg"');
  expect(layout).toContain("<SiteFooter />");
  expect(layout).toContain('image: "/og-image.png"');
  expect(layout).toContain('locale: "en_US"');
  expect(layout).toContain('card: "summary_large_image"');
  expect(layout).toContain('property: "og:image:width"');
  expect(layout).toContain('property: "og:image:height"');
  expect(layout).toContain('className="skip-link" href="#main-content"');
  expect(layout).toContain('id="main-content"');
  expect(layout).toContain("afwd-shell");
  expect(layout).not.toContain("Last updated on September 9, 2026");
  expect(config).toContain('from "@opentf/afw-docs/config"');
});

test("the footer matches the shared OTF org-site chrome", async () => {
  const footer = await read("app/components/SiteFooter.jsx");
  const badge = await read("app/components/BuiltWithBadge.jsx");
  const styles = await read("app/global.css");

  expect(footer).toContain('className="afwd-footer site-footer"');
  expect(footer).toContain('src="/otf-logo.svg"');
  expect(footer).toContain("© Open Tech Foundation");
  expect(footer).toContain("· MIT");
  expect(footer).toContain('const OTF_POLICIES = `${OTF_ORG}/policies`');
  expect(footer).toContain("href={OTF_POLICIES}");
  expect(footer).toContain("Organization policies ↗");
  expect(footer).toContain("No trackers, no analytics.");
  expect(footer).toContain("<BuiltWithBadge />");
  expect(badge).toContain('const AFW_SITE = "https://afw.opentechf.org"');
  expect(badge).toContain('aria-label="Built with AFW"');
  expect(badge).toContain("site-footer-badge-mark");
  expect(styles).toContain(".skip-link:focus");
  expect(styles).toContain("--orange: #c2410c");
  expect(styles).toContain("--muted: #5f6670");
  expect(styles).toContain(".site-footer-badge-accent { color: #a85700; }");
  expect(styles).toContain(".site-footer-center");
  expect(styles).toContain(".site-footer-policy-link");
  expect(styles).toContain(".site-footer-bottomline");
  expect(styles).toContain(".site-footer-badge-accent");
});

test("the docs teach first-timers with a runnable starter", async () => {
  const overview = await read("app/docs/page.mdx");
  const quickStart = await read("app/docs/getting-started/quick-start/page.mdx");
  const troubleshooting = await read("app/docs/troubleshooting/page.mdx");
  const whenToUse = await read("app/docs/when-to-use/page.mdx");
  const recipes = await read("app/docs/recipes/page.mdx");
  const meta = await read("app/docs/_meta.js");
  const starter = await read("public/starter.html");

  expect(overview).toContain("Your first 60 seconds");
  expect(overview).toContain("What just happened");
  expect(overview).toContain("Start here");
  expect(overview).toContain("[starter.html](/starter.html)");
  expect(quickStart).toContain("Coming from React or Solid");
  expect(troubleshooting).toContain("already defined");
  expect(troubleshooting).toContain("unclosed");
  expect(whenToUse).toContain("A poor fit");
  expect(recipes).toContain('/demos/poll.html');
  expect(recipes).toContain('/demos/gravity.html');
  expect(recipes).toContain('/demos/compare.html');
  expect(meta).toContain('recipes: "Recipes"');
  expect(meta).toContain('troubleshooting: "Troubleshooting"');
  expect(meta).toContain('"when-to-use": "When to use Micro-UI"');
  expect(starter).toContain('https://esm.sh/@opentf/micro-ui?min');
  expect(starter).toContain('mount(document.getElementById("app"), "x-first-app")');
  expect(starter).toContain('aria-live="polite"');
  expect(starter).toContain('type="button"');
});

test("the standalone website uses the AFW toolchain", async () => {
  const pkg = JSON.parse(await read("package.json"));
  expect(pkg.dependencies["@opentf/afw"]).toBe("0.41.0");
  expect(pkg.dependencies["@opentf/afw-docs"]).toBe("0.40.0");
  expect(pkg.devDependencies["@opentf/afw-cli"]).toBe("1.40.0");
  expect(pkg.devDependencies["@opentf/esdev-plugin-afw"]).toBe("0.12.0");
  expect(pkg.dependencies["@opentf/web"]).toBe(undefined);
  expect(pkg.dependencies["@opentf/web-docs"]).toBe(undefined);
  expect(pkg.devDependencies["@opentf/web-cli"]).toBe(undefined);
  expect(pkg.scripts.build).toBe("esdev build");
  expect(pkg.scripts.dev).toBe("esdev start");
});

test("the AFW static build is configured for prerendering", async () => {
  const esdev = JSON.parse(await read("esdev.json"));
  const routeConfig = await read("app/_config.js");
  const entry = await read("entry.js");
  const workspace = await read("pnpm-workspace.yaml");

  // esdev loads configured plugins from inside the project root, so the site
  // installs its own dependencies instead of sharing the monorepo's store.
  expect(workspace).toContain("packages: []");
  expect(esdev.plugins[0].module).toBe("@opentf/esdev-plugin-afw");
  expect(esdev.plugins[1].module).toBe("@opentf/afw-docs/build");
  expect(esdev.plugins[2].module).toBe("@opentf/afw-cli/ssg");
  expect(esdev.build.targets.web.entry).toBe("index.html");
  expect(esdev.build.targets["site-ssg"].then).toBe("run");
  expect(routeConfig).toContain('from "@opentf/afw"');
  expect(routeConfig).toContain('render: "static"');
  expect(entry).toContain('from "@opentf/afw"');
  expect(entry).toContain("mountApp(");
  expect(entry).toContain("app/global.css");
});

test("the site ships a PNG social preview image", async () => {
  const bytes = await file(resolve(siteRoot, "public/og-image.png")).bytes();
  expect(bytes[0]).toBe(0x89);
  expect(bytes[1]).toBe(0x50);
  expect(bytes[2]).toBe(0x4e);
  expect(bytes[3]).toBe(0x47);
  expect(bytes.length > 10000).toBe(true);
});

test("the public shell declares its favicon", async () => {
  const index = await read("index.html");
  const favicon = await read("public/favicon.svg");

  expect(index).toContain('href="/favicon.svg"');
  expect(favicon).toContain("Open Tech Foundation logo");
  expect(favicon).toContain("rgb(255,133,27)");
});
