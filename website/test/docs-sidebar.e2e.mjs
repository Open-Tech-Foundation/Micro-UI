// Drives the built docs site in a real browser and checks that the docs
// sidebar stays pinned while the page scrolls.
//
// The website content suite (`test:website`) pins the sources statically —
// markup, styles, config. What it cannot check is the actual behaviour: the
// sidebar sticking depends on layout and scrolling, which no test DOM models.
// So this drives the real thing: esdev serves `website/dist/` (`runtime:http`)
// and speaks CDP to a browser already on the machine (`runtime:system` spawns
// it, the `WebSocket` global drives it). Skips with a clear message when there
// is no browser or the site has not been built (`tsr website:build`), so the
// task still passes on a box without either.
import { exists, file, makeTempDir, mkdir, remove } from "runtime:fs";
import { serve } from "runtime:http";
import {
  dirname,
  extname,
  fromFileURL,
  join,
  normalize,
} from "runtime:path";
import { env, exit } from "runtime:process";
import { Command } from "runtime:system";

const repoRoot = join(dirname(fromFileURL(import.meta.url)), "..");
const distRoot = join(repoRoot, "dist");

const envString = (key) => {
  const value = env[key];
  return typeof value === "string" && value !== "" ? value : undefined;
};

const browserCandidates = [
  envString("CHROME_BIN"),
  "google-chrome",
  "google-chrome-stable",
  "chromium",
  "chromium-browser",
].filter(Boolean);

async function findBrowser() {
  for (const candidate of browserCandidates) {
    if (candidate.includes("/")) {
      if (await exists(candidate)) return candidate;
      continue;
    }
    try {
      const result = await new Command(candidate, {
        args: ["--version"],
        stdout: "null",
        stderr: "null",
      }).output();
      if (result.success) return candidate;
    } catch {}
  }
  return null;
}

const MIME = {
  ".css": "text/css",
  ".html": "text/html",
  ".js": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
};

async function startServer() {
  const server = serve({ hostname: "127.0.0.1", port: 0 }, async (request) => {
    const requestPath = normalize(
      decodeURIComponent(new URL(request.url, "http://localhost").pathname),
    );
    if (requestPath.split("/").includes(".."))
      return new Response("forbidden", { status: 403 });

    const relativePath =
      requestPath === "/" || requestPath.endsWith("/")
        ? `${requestPath}index.html`
        : requestPath;
    const name = join(distRoot, relativePath);
    if (!(await exists(name))) return new Response("not found", { status: 404 });

    let body = await file(name).bytes();
    let contentType = MIME[extname(name)] ?? "application/octet-stream";
    if (extname(name) === ".html") {
      const html = new TextDecoder().decode(body);
      const stylesheetLink = html.match(
        /<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"[^>]*>/,
      );
      if (stylesheetLink) {
        const stylesheet = await file(
          join(distRoot, stylesheetLink[1]),
        ).text();
        // Keep this layout test independent of the test server's stylesheet MIME handling.
        body = new TextEncoder().encode(
          html.replace(stylesheetLink[0], `<style>${stylesheet}</style>`),
        );
        contentType = "text/html";
      }
    }
    return new Response(body, { headers: { "content-type": contentType } });
  });
  const { port } = await server.addr;
  return { server, port };
}

async function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = () => reject(new Error("could not connect to Chrome DevTools"));
  });

  let id = 0;
  const waiting = new Map();
  ws.onmessage = (event) => {
    const message = JSON.parse(event.data);
    const pending = waiting.get(message.id);
    if (!pending) return;
    waiting.delete(message.id);
    message.error
      ? pending.reject(new Error(message.error.message))
      : pending.resolve(message.result);
  };

  return {
    send(method, params = {}) {
      return new Promise((resolve, reject) => {
        const messageId = ++id;
        waiting.set(messageId, { resolve, reject });
        ws.send(JSON.stringify({ id: messageId, method, params }));
      });
    },
    close() {
      ws.close();
    },
  };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function main() {
  const browser = await findBrowser();
  if (!browser) {
    console.log(
      "docs e2e SKIPPED: browser E2E test requires Google Chrome or Chromium.",
    );
    return;
  }
  if (!(await exists(join(distRoot, "docs/api/mount/index.html")))) {
    console.log(
      "docs e2e SKIPPED: run `tsr website:build` before the docs browser test.",
    );
    return;
  }

  const { server, port: serverPort } = await startServer();
  // A unique profile per run, inside the repo's jail so it can be cleaned up.
  // (Chrome creates far worse than broken symlinks in a profile; the
  // gitignore keeps it out of the tree either way.)
  const profilesDir = join(repoRoot, "test", ".chrome-profiles");
  await mkdir(profilesDir, { recursive: true });
  const profile = await makeTempDir({
    dir: profilesDir,
    prefix: "micro-ui-docs-e2e-",
  });
  const debugPort = 9400 + Math.floor(Math.random() * 500);
  const chrome = await new Command(browser, {
    args: [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--no-first-run",
      "--disable-dev-shm-usage",
      "--window-size=1280,900",
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${profile}`,
      `http://127.0.0.1:${serverPort}/docs/api/mount/`,
    ],
    stdout: "null",
    stderr: "null",
  }).spawn();

  let connection;
  try {
    let target;
    for (let attempt = 0; attempt < 100 && !target; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      try {
        const targets = await (
          await fetch(`http://127.0.0.1:${debugPort}/json/list`)
        ).json();
        target = targets.find(
          (item) => item.type === "page" && item.webSocketDebuggerUrl,
        );
      } catch {}
    }
    assert(target, "Chrome did not expose the docs page");

    connection = await connect(target.webSocketDebuggerUrl);
    await connection.send("Emulation.setDeviceMetricsOverride", {
      width: 1280,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    let layout;
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const result = await connection.send("Runtime.evaluate", {
        expression: `(async () => {
          const sidebar = document.querySelector(".afwd-sidebar");
          const shell = document.querySelector(".site-shell");
          if (!sidebar || !shell) return { ready: false, url: location.href };
          const before = sidebar.getBoundingClientRect().top;
          window.scrollTo({ top: 400, behavior: "instant" });
          const after = sidebar.getBoundingClientRect().top;
          return {
            ready: true,
            before,
            after,
            position: getComputedStyle(sidebar).position,
            shellOverflow: getComputedStyle(shell).overflow,
            pageScrollY: window.scrollY,
          };
        })()`,
        awaitPromise: true,
        returnByValue: true,
      });
      layout = result.result.value;
      if (layout.ready) break;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    assert(
      layout.ready === true,
      `the docs layout did not render at ${layout.url}`,
    );
    assert(
      layout.position === "sticky",
      `sidebar position is ${layout.position}: ${JSON.stringify(layout)}`,
    );
    assert(layout.shellOverflow === "clip", JSON.stringify(layout));
    assert(
      layout.pageScrollY > 0,
      `the docs page did not scroll: ${JSON.stringify(layout)}`,
    );
    assert(
      Math.abs(layout.after - layout.before) <= 1,
      `sidebar moved from ${layout.before}px to ${layout.after}px`,
    );

    // The hero preview shares the CDN failure path. Forcing it must reveal the
    // fallback card even though the module evaluates before the page mounts.
    await connection.send("Page.navigate", {
      url: `http://127.0.0.1:${serverPort}/?failRuntime=1`,
    });
    let heroFailure;
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const result = await connection.send("Runtime.evaluate", {
        expression: `(() => {
          const box = document.querySelector(".hero-load-error");
          return box && !box.hidden ? { hidden: box.hidden, text: box.textContent.trim() } : null;
        })()`,
        returnByValue: true,
      });
      heroFailure = result.result.value;
      if (heroFailure) break;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    assert(heroFailure?.hidden === false, "the hero runtime failure card did not appear");
    assert(heroFailure.text.includes("could not load"), `hero failure card said ${heroFailure.text}`);

    // The installation page's package-manager tabs come from @opentf/afw-docs.
    // Check they hydrate and switch panels after the static HTML is adopted.
    await connection.send("Page.navigate", {
      url: `http://127.0.0.1:${serverPort}/docs/getting-started/installation/`,
    });
    let tabs;
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const result = await connection.send("Runtime.evaluate", {
        expression: `(async () => {
          const buttons = [...document.querySelectorAll('[role="tab"]')];
          const npm = buttons.find((b) => b.textContent.trim() === "npm");
          if (!npm) return { ready: false };
          npm.click();
          await new Promise((r) => setTimeout(r, 50));
          return {
            ready: true,
            selected: document.querySelector('[role="tab"][aria-selected="true"]')?.textContent.trim(),
            visible: [...document.querySelectorAll('[role="tabpanel"]')]
              .filter((p) => !p.hasAttribute("hidden"))
              .map((p) => p.textContent.trim()),
          };
        })()`,
        awaitPromise: true,
        returnByValue: true,
      });
      tabs = result.result.value;
      // The tabs are already in the prerendered HTML, so wait for hydration to
      // attach handlers — keep clicking until the selection actually changes.
      if (tabs?.selected === "npm") break;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    assert(tabs?.ready === true, "the AFW installation tabs did not render");
    assert(tabs.selected === "npm", `selected tab is ${tabs.selected}`);
    assert(
      tabs.visible.some((text) => text.includes("npm i @opentf/micro-ui")),
      `npm panel did not open: ${JSON.stringify(tabs.visible)}`,
    );

    // The recipes page embeds the real standalone demos. Check the built page
    // actually contains the live examples, not just source-level link text.
    await connection.send("Page.navigate", {
      url: `http://127.0.0.1:${serverPort}/docs/recipes/`,
    });
    let frames = 0;
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const result = await connection.send("Runtime.evaluate", {
        expression: `document.querySelectorAll('iframe[src^="/demos/"]').length`,
        returnByValue: true,
      });
      frames = result.result.value ?? 0;
      if (frames >= 3) break;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    assert(frames >= 3, `recipes page embedded ${frames} demo frames`);

    // Forcing a runtime failure must show the visible retry card, not a blank
    // iframe. The same state appears on a real CDN outage.
    await connection.send("Page.navigate", {
      url: `http://127.0.0.1:${serverPort}/demos/quiz.html?failRuntime=1`,
    });
    let failure;
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const result = await connection.send("Runtime.evaluate", {
        expression: `(() => {
          const box = document.querySelector(".demo-load-error");
          return box && !box.hidden ? { hidden: box.hidden, text: box.textContent.trim() } : null;
        })()`,
        returnByValue: true,
      });
      failure = result.result.value;
      if (failure) break;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    assert(failure?.hidden === false, "the runtime failure card did not appear");
    assert(failure.text.includes("could not load"), `failure card said ${failure.text}`);

    // Standalone gallery demos load Micro-UI from the CDN. Drive the quiz to
    // catch runtime/template errors that static source checks cannot see.
    await connection.send("Page.navigate", {
      url: `http://127.0.0.1:${serverPort}/demos/quiz.html`,
    });
    let quiz;
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const result = await connection.send("Runtime.evaluate", {
        expression: `(async () => {
          const options = [...document.querySelectorAll(".quiz-option")];
          if (options.length !== 4) return { ready: false };
          options[0].click();
          await new Promise((r) => setTimeout(r, 50));
          const feedback = document.querySelector(".quiz-feedback")?.textContent ?? "";
          document.querySelector(".quiz-feedback button")?.click();
          await new Promise((r) => setTimeout(r, 50));
          const top = document.querySelector(".quiz-top");
          return {
            ready: true,
            feedback,
            count: document.querySelector(".quiz-ring-inner strong")?.textContent.trim(),
            stacked: top && !top.contains(document.querySelector(".quiz-prompt")),
          };
        })()`,
        awaitPromise: true,
        returnByValue: true,
      });
      quiz = result.result.value;
      if (quiz?.ready && quiz.stacked && quiz.feedback.toLowerCase().includes("answer") && quiz.count?.includes("2/5")) break;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    assert(quiz?.ready === true, "the quiz demo did not render its options");
    assert(quiz.stacked === true, "the quiz header wrapped the question and options");
    assert(quiz.feedback.toLowerCase().includes("answer"), `quiz feedback was ${quiz.feedback}`);
    assert(quiz.count?.includes("2/5"), `quiz progress was ${quiz.count}`);

    // Finish the remaining questions: the progress ring must disappear and
    // the results view should take the full width.
    const finished = await connection.send("Runtime.evaluate", {
      expression: `(async () => {
        for (let i = 0; i < 4; i += 1) {
          document.querySelector(".quiz-option")?.click();
          await new Promise((r) => setTimeout(r, 50));
          document.querySelector(".quiz-feedback button")?.click();
          await new Promise((r) => setTimeout(r, 50));
        }
        return {
          results: !!document.querySelector(".quiz-results"),
          ring: !!document.querySelector(".quiz-ring"),
          done: document.querySelector(".quiz-layout")?.classList.contains("is-done"),
        };
      })()`,
      awaitPromise: true,
      returnByValue: true,
    });
    const results = finished.result.value;
    assert(results.results === true, "the quiz results screen did not render");
    assert(results.ring === false, "the progress ring stayed visible on results");
    assert(results.done === true, "the results layout did not expand to full width");

    // Weather uses preset data, so the e2e can switch cities and units without
    // depending on a live forecast API.
    await connection.send("Page.navigate", {
      url: `http://127.0.0.1:${serverPort}/demos/weather.html`,
    });
    let weather;
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const result = await connection.send("Runtime.evaluate", {
        expression: `(async () => {
          const cities = [...document.querySelectorAll(".weather-city")];
          if (cities.length !== 4) return { ready: false };
          cities[1].click();
          await new Promise((r) => setTimeout(r, 50));
          const place = document.querySelector(".weather-place")?.textContent.trim();
          const before = document.querySelector(".weather-temp")?.textContent.trim();
          document.querySelector(".weather-unit")?.click();
          await new Promise((r) => setTimeout(r, 50));
          return {
            ready: true,
            place,
            before,
            after: document.querySelector(".weather-temp")?.textContent.trim(),
          };
        })()`,
        awaitPromise: true,
        returnByValue: true,
      });
      weather = result.result.value;
      if (weather?.ready && weather.place === "Oslo" && weather.after === "48°") break;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    assert(weather?.ready === true, "the weather demo did not render its cities");
    assert(weather.place === "Oslo", `weather city was ${weather.place}`);
    assert(weather.before === "9°" && weather.after === "48°", `weather temperature went ${weather.before} → ${weather.after}`);
    console.log("docs e2e (sidebar, hero failure, tabs, recipes, demo failure, quiz, weather): 8 passed, 0 failed");
  } finally {
    connection?.close();
    try {
      await chrome.kill();
    } catch {}
    await server.stop();
    await remove(profile, { recursive: true });
  }
}

try {
  await main();
} catch (error) {
  console.error(`docs e2e FAILED: ${error.message}`);
  exit(1);
}
