import { defaultPreset, type BackgroundPreset } from "./presets";
import { createPointerField, type BackgroundEffect } from "./effects/pointer-field";
import { createScrollPulse } from "./effects/scroll-pulse";

function initBackground(preset: BackgroundPreset = defaultPreset): void {
  const root = document.querySelector<HTMLElement>(".site-bg");
  if (!root) return;

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarsePointerQuery = window.matchMedia("(pointer: coarse)");

  if (reducedMotionQuery.matches) {
    root.classList.add("is-paused");
    return;
  }

  let rafId: number | null = null;
  let pausedByExperiment = false;
  const effects: BackgroundEffect[] = [];

  const isPaused = () =>
    document.hidden || reducedMotionQuery.matches || pausedByExperiment;

  const step = () => {
    rafId = null;
    if (isPaused()) return;

    let keepRunning = false;
    for (const effect of effects) {
      if (effect.tick()) {
        keepRunning = true;
      }
    }

    if (keepRunning) {
      rafId = window.requestAnimationFrame(step);
    }
  };

  const wake = () => {
    if (rafId !== null || isPaused()) return;
    rafId = window.requestAnimationFrame(step);
  };

  const syncPauseState = () => {
    const paused = isPaused();
    root.classList.toggle("is-paused", paused);
    if (paused && rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    } else if (!paused) {
      wake();
    }
  };

  if (
    preset.enablePointerField &&
    !(preset.respectCoarsePointer && coarsePointerQuery.matches)
  ) {
    effects.push(createPointerField(root, preset, wake));
  }

  if (preset.enableScrollPulse) {
    effects.push(createScrollPulse(root, preset, wake));
  }

  root.classList.add("is-interactive");

  document.addEventListener("visibilitychange", syncPauseState);
  reducedMotionQuery.addEventListener("change", syncPauseState);

  // Pause background rAF & CSS pulses when a heavy experiment claims fullscreen/focus
  window.addEventListener("experiment:active", (event: Event) => {
    const detail = (event as CustomEvent<{ active?: boolean }>).detail;
    pausedByExperiment = Boolean(detail?.active);
    syncPauseState();
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => initBackground(), {
    once: true,
  });
} else {
  initBackground();
}
