// The landing gallery embeds every micro-app as a standalone single HTML
// file (website/public/demos/*.html) in a sandboxed iframe. Only the hero
// preview registers here — it lives directly in the page, not in a frame.
const DEMO_TAGS = ["x-micro-ui-hero-preview"];

const MICRO_UI_CDN = "https://esm.sh/@opentf/micro-ui?min";

async function registerMicroUiDemos() {
  if (DEMO_TAGS.every((tag) => customElements.get(tag))) return;

  try {
    if (new URLSearchParams(location.search).has("failRuntime")) {
      throw new Error("forced runtime failure");
    }
    const { define, html, update } = await import(MICRO_UI_CDN);

  if (!customElements.get(DEMO_TAGS[0])) {
    define(DEMO_TAGS[0], (el) => {
      let tasks = [
        { id: 1, label: "Keep the API clear", done: true },
        { id: 2, label: "Ship one interaction", done: true },
        { id: 3, label: "Let the browser work", done: false },
      ];

      const toggleTask = (id) => {
        tasks = tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task));
        update(el);
      };

      return () => {
        const completed = tasks.filter((task) => task.done).length;
        const progress = Math.round((completed / tasks.length) * 100);

        return html`
          <div class="hero-mini-app">
            <div class="hero-mini-app__header">
              <span class="hero-mini-app__window"><i /><i /><i /></span>
              <span>micro-app / queue</span>
              <strong>LIVE</strong>
            </div>
            <div class="hero-mini-app__title">Build queue</div>
            <div class="hero-mini-app__progress"><span style=${`width:${progress}%`} /></div>
            <div class="hero-mini-app__stats"><span>${tasks.length} tasks</span><strong>${progress}%</strong></div>
            <ul class="hero-mini-app__tasks">
              ${tasks.map((task) => html`
                <li key=${task.id}>
                  <button type="button" aria-label=${`${task.done ? "Mark incomplete" : "Complete"}: ${task.label}`} onclick=${() => toggleTask(task.id)}>
                    <span class=${task.done ? "is-done" : "is-active"}>${task.done ? "✓" : "•"}</span>
                    <span>${task.label}</span>
                  </button>
                </li>
              `)}
            </ul>
            <span class="hero-mini-app__caption">Micro-UI micro-app · live preview</span>
          </div>
        `;
      };
    });
  }
  } catch (error) {
    // This module is evaluated before mountApp() builds the page, so the
    // notice may not exist yet. Retry briefly until the shell is in place.
    let attempts = 0;
    const showFailure = () => {
      const notice = document.querySelector(".hero-load-error");
      if (notice) notice.hidden = false;
      else if (attempts++ < 50) setTimeout(showFailure, 50);
    };
    showFailure();
    console.error("Micro-UI runtime failed to load", error);
  }
}

// SSG renders the host elements without browser globals. The custom elements
// register only in the client and upgrade the already-rendered hosts.
if (typeof window !== "undefined") void registerMicroUiDemos();

// Every gallery app lives inside an OS-style window frame: traffic lights and
// a title bar drawn by the site, a sandboxed single-file iframe as the window
// body. One wrapper for all demos keeps the chrome identical.
export function AppWindow({ title, children }) {
  return (
    <div className="os-window" role="group" aria-label={`${title} micro-app window`}>
      <div className="os-window-bar" aria-hidden="true">
        <span className="os-window-lights"><i /><i /><i /></span>
        <span className="os-window-title">{title}</span>
      </div>
      <div className="os-window-body">{children}</div>
    </div>
  );
}

export default function MicroAppsGallery() {
  return (
    <div className="micro-apps-grid">
      <article className="micro-app-card micro-app-card--wide micro-app-card--kanban">
        <AppWindow title="Kanban">
          <iframe
            className="demo-frame demo-frame--kanban"
            src="/demos/kanban.html"
            title="Kanban micro-app"
            loading="lazy"
            sandbox="allow-scripts allow-forms allow-popups"
            allow="clipboard-write"
          />
        </AppWindow>
        <div className="micro-app-caption"><strong>01 / Kanban</strong><span>Keyed cards · columns · moves</span></div>
      </article>
      <article className="micro-app-card micro-app-card--canvas">
        <AppWindow title="Sketchpad">
          <iframe
            className="demo-frame demo-frame--sketchpad"
            src="/demos/sketchpad.html"
            title="Canvas sketchpad micro-app"
            loading="lazy"
            sandbox="allow-scripts allow-forms allow-popups"
            allow="clipboard-write"
          />
        </AppWindow>
        <div className="micro-app-caption"><strong>02 / Sketchpad</strong><span>Canvas · brushes · color palette</span></div>
      </article>
      <article className="micro-app-card micro-app-card--weather">
        <AppWindow title="Weather">
          <iframe
            className="demo-frame demo-frame--weather"
            src="/demos/weather.html"
            title="Weather micro-app"
            loading="lazy"
            sandbox="allow-scripts allow-forms allow-popups"
            allow="clipboard-write"
          />
        </AppWindow>
        <div className="micro-app-caption"><strong>03 / Weather</strong><span>City presets · unit toggle · forecast</span></div>
      </article>
      <article className="micro-app-card micro-app-card--physics">
        <AppWindow title="Gravity lab">
          <iframe
            className="demo-frame demo-frame--gravity"
            src="/demos/gravity.html"
            title="Gravity lab micro-app"
            loading="lazy"
            sandbox="allow-scripts allow-forms allow-popups"
            allow="clipboard-write"
          />
        </AppWindow>
        <div className="micro-app-caption"><strong>04 / Gravity lab</strong><span>Real physics · canvas loop · fling</span></div>
      </article>
      <article className="micro-app-card micro-app-card--poll">
        <AppWindow title="Poll board">
          <iframe
            className="demo-frame demo-frame--poll"
            src="/demos/poll.html"
            title="Poll board micro-app"
            loading="lazy"
            sandbox="allow-scripts allow-forms allow-popups"
            allow="clipboard-write"
          />
        </AppWindow>
        <div className="micro-app-caption"><strong>05 / Poll board</strong><span>Votes · live bars · ranks</span></div>
      </article>
      <article className="micro-app-card micro-app-card--snake">
        <AppWindow title="Snake">
          <iframe
            className="demo-frame demo-frame--snake"
            src="/demos/snake.html"
            title="Snake micro-app"
            loading="lazy"
            sandbox="allow-scripts allow-forms allow-popups"
            allow="clipboard-write"
          />
        </AppWindow>
        <div className="micro-app-caption"><strong>06 / Snake</strong><span>Canvas loop · classic + inverted</span></div>
      </article>
      <article className="micro-app-card micro-app-card--compare">
        <AppWindow title="Compare">
          <iframe
            className="demo-frame demo-frame--compare"
            src="/demos/compare.html"
            title="Framework comparison micro-app"
            loading="lazy"
            sandbox="allow-scripts allow-forms allow-popups"
            allow="clipboard-write"
          />
        </AppWindow>
        <div className="micro-app-caption"><strong>07 / Compare</strong><span>Sortable · filter · keyed rows</span></div>
      </article>
      <article className="micro-app-card micro-app-card--wide micro-app-card--quiz">
        <AppWindow title="Quiz">
          <iframe
            className="demo-frame demo-frame--quiz"
            src="/demos/quiz.html"
            title="Interactive quiz micro-app"
            loading="lazy"
            sandbox="allow-scripts allow-forms allow-popups"
            allow="clipboard-write"
          />
        </AppWindow>
        <div className="micro-app-caption"><strong>08 / Interactive Quiz</strong><span>Conditional views · scoring</span></div>
      </article>
    </div>
  );
}
