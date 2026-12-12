import type {
  ExperimentCleanup,
  ExperimentContext,
  ExperimentModule,
  ThemeMode,
} from "./types";

function resolveTheme(): ThemeMode {
  const attr = document.documentElement.dataset.theme;
  if (attr === "light" || attr === "dark") return attr;

  const lightRadio = document.getElementById("theme-light") as HTMLInputElement | null;
  if (lightRadio?.checked) return "light";
  const darkRadio = document.getElementById("theme-dark") as HTMLInputElement | null;
  if (darkRadio?.checked) return "dark";

  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

class ExperimentStageElement extends HTMLElement {
  private observer: IntersectionObserver | null = null;
  private idleHandle: number | null = null;
  private cleanup: ExperimentCleanup | null = null;
  private mountEl: HTMLElement | null = null;
  private statusEl: HTMLElement | null = null;
  private launchBtn: HTMLButtonElement | null = null;
  private resetBtn: HTMLButtonElement | null = null;
  private fsBtn: HTMLButtonElement | null = null;
  private loaded = false;
  private loading = false;
  private themeListeners = new Set<(theme: ThemeMode) => void>();
  private currentTheme: ThemeMode = resolveTheme();
  private darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

  private readonly handleThemeUpdate = () => {
    const next = resolveTheme();
    if (next === this.currentTheme) return;
    this.currentTheme = next;
    for (const cb of this.themeListeners) {
      cb(next);
    }
  };

  private readonly handleFullscreenChange = () => {
    const isFs = document.fullscreenElement === this;
    this.classList.toggle("is-fullscreen", isFs);
    if (this.fsBtn) {
      this.fsBtn.setAttribute("aria-pressed", String(isFs));
      this.fsBtn.textContent = isFs ? "Exit Fullscreen" : "Fullscreen";
    }
    window.dispatchEvent(
      new CustomEvent("experiment:active", { detail: { active: isFs } }),
    );
  };

  connectedCallback(): void {
    const moduleUrl = this.dataset.moduleUrl;
    if (!moduleUrl) return;

    this.currentTheme = resolveTheme();
    this.setupChrome();

    window.addEventListener("theme:change", this.handleThemeUpdate);
    this.darkQuery.addEventListener("change", this.handleThemeUpdate);
    document.addEventListener("fullscreenchange", this.handleFullscreenChange);

    const loadMode = this.dataset.load || "click";
    if (loadMode === "visible") {
      this.observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            this.observer?.disconnect();
            this.observer = null;
            this.scheduleIdleLoad();
          }
        },
        { rootMargin: "160px" },
      );
      this.observer.observe(this);
    }
  }

  disconnectedCallback(): void {
    this.observer?.disconnect();
    this.observer = null;
    this.cancelIdleLoad();
    window.removeEventListener("theme:change", this.handleThemeUpdate);
    this.darkQuery.removeEventListener("change", this.handleThemeUpdate);
    document.removeEventListener("fullscreenchange", this.handleFullscreenChange);
    this.teardownExperiment();
    this.themeListeners.clear();
  }

  private scheduleIdleLoad(): void {
    this.cancelIdleLoad();
    if (typeof window.requestIdleCallback === "function") {
      this.idleHandle = window.requestIdleCallback(
        () => {
          this.idleHandle = null;
          void this.loadAndMount();
        },
        { timeout: 400 },
      );
    } else {
      this.idleHandle = window.setTimeout(() => {
        this.idleHandle = null;
        void this.loadAndMount();
      }, 150);
    }
  }

  private cancelIdleLoad(): void {
    if (this.idleHandle === null) return;
    if (typeof window.cancelIdleCallback === "function") {
      window.cancelIdleCallback(this.idleHandle);
    } else {
      window.clearTimeout(this.idleHandle);
    }
    this.idleHandle = null;
  }

  private setupChrome(): void {
    if (this.mountEl) return;

    const toolbar = document.createElement("div");
    toolbar.className = "experiment-stage__toolbar";

    const status = document.createElement("span");
    status.className = "experiment-stage__status";
    status.textContent =
      this.dataset.load === "visible" ? "READY // AUTO" : "READY // CLICK TO RUN";
    this.statusEl = status;

    const actions = document.createElement("div");
    actions.className = "experiment-stage__controls";

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "btn btn--ghost experiment-stage__btn";
    resetBtn.textContent = "Reset";
    resetBtn.hidden = true;
    resetBtn.addEventListener("click", () => void this.remount());
    this.resetBtn = resetBtn;

    const fsBtn = document.createElement("button");
    fsBtn.type = "button";
    fsBtn.className = "btn btn--ghost experiment-stage__btn";
    fsBtn.textContent = "Fullscreen";
    fsBtn.setAttribute("aria-pressed", "false");
    fsBtn.hidden = !document.fullscreenEnabled;
    fsBtn.addEventListener("click", () => void this.toggleFullscreen());
    this.fsBtn = fsBtn;

    actions.append(resetBtn, fsBtn);
    toolbar.append(status, actions);

    const canvasHost = document.createElement("div");
    canvasHost.className = "experiment-stage__canvas";
    canvasHost.hidden = this.dataset.load !== "visible";
    this.mountEl = canvasHost;

    if (this.dataset.load !== "visible") {
      const launchBtn = document.createElement("button");
      launchBtn.type = "button";
      launchBtn.className = "btn experiment-stage__launch";
      launchBtn.textContent = "Launch Experiment";
      launchBtn.addEventListener("click", () => void this.loadAndMount());
      this.launchBtn = launchBtn;
      const fallback = this.querySelector(".experiment-stage__fallback");
      if (fallback) {
        fallback.appendChild(launchBtn);
      } else {
        this.appendChild(launchBtn);
      }
    }

    this.prepend(toolbar);
    this.appendChild(canvasHost);
  }

  private async loadAndMount(): Promise<void> {
    if (this.loaded || this.loading || !this.mountEl) return;
    const moduleUrl = this.dataset.moduleUrl;
    if (!moduleUrl) return;

    this.loading = true;
    if (this.statusEl) this.statusEl.textContent = "LOADING MODULE...";
    if (this.launchBtn) this.launchBtn.disabled = true;

    try {
      const imported = (await import(moduleUrl)) as Partial<ExperimentModule> & {
        default?: ExperimentModule | ExperimentModule["mount"];
      };

      const mountFn =
        typeof imported.mount === "function"
          ? imported.mount
          : typeof imported.default === "function"
            ? imported.default
            : typeof imported.default?.mount === "function"
              ? imported.default.mount
              : null;

      if (!mountFn) {
        throw new Error(`Module ${moduleUrl} does not export a mount() function.`);
      }

      const fallback = this.querySelector<HTMLElement>(".experiment-stage__fallback");
      if (fallback) fallback.hidden = true;
      this.mountEl.hidden = false;
      this.mountEl.innerHTML = "";

      // Wait one animation frame so CSS layout & getBoundingClientRect() are settled
      await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));

      const ctx: ExperimentContext = {
        get theme() {
          return resolveTheme();
        },
        reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        onThemeChange: (cb) => {
          this.themeListeners.add(cb);
          return () => this.themeListeners.delete(cb);
        },
      };

      const maybeCleanup = await mountFn(this.mountEl, ctx);
      this.cleanup = typeof maybeCleanup === "function" ? maybeCleanup : null;
      this.loaded = true;
      this.classList.add("is-loaded");
      if (this.resetBtn) this.resetBtn.hidden = false;
      if (this.statusEl) this.statusEl.textContent = "LIVE // INTERACTIVE";
    } catch (error) {
      console.error("[experiment-stage] Failed to load experiment:", error);
      if (this.statusEl) this.statusEl.textContent = "ERROR // FALLBACK ACTIVE";
      if (this.launchBtn) {
        this.launchBtn.disabled = false;
        this.launchBtn.textContent = "Retry Experiment";
      }
      if (this.mountEl) this.mountEl.hidden = true;
    } finally {
      this.loading = false;
    }
  }

  private async remount(): Promise<void> {
    this.teardownExperiment();
    this.loaded = false;
    await this.loadAndMount();
  }

  private teardownExperiment(): void {
    try {
      this.cleanup?.();
    } catch (error) {
      console.error("[experiment-stage] Cleanup error:", error);
    }
    this.cleanup = null;
    if (this.mountEl) {
      this.mountEl.innerHTML = "";
    }
  }

  private async toggleFullscreen(): Promise<void> {
    if (document.fullscreenElement === this) {
      await document.exitFullscreen();
    } else if (this.requestFullscreen) {
      await this.requestFullscreen();
    }
  }
}

if (!customElements.get("experiment-stage")) {
  customElements.define("experiment-stage", ExperimentStageElement);
}
