import type { BackgroundPreset } from "../presets";
import type { BackgroundEffect } from "./pointer-field";

export function createScrollPulse(
  root: HTMLElement,
  preset: BackgroundPreset,
  wake: () => void,
): BackgroundEffect {
  let lastScrollY = window.scrollY;
  let energy = 0;

  const updateProgress = () => {
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight,
    );
    const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    root.style.setProperty("--bg-scroll-progress", progress.toFixed(4));
  };

  const onScroll = () => {
    const currentY = window.scrollY;
    const delta = Math.abs(currentY - lastScrollY);
    lastScrollY = currentY;
    energy = Math.min(1, energy + delta * preset.scrollSensitivity);
    updateProgress();
    wake();
  };

  updateProgress();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", updateProgress, { passive: true });

  const tick = (): boolean => {
    energy *= preset.scrollDecay;
    if (energy < 0.003) {
      energy = 0;
    }
    root.style.setProperty("--bg-scroll-energy", energy.toFixed(3));
    return energy > 0;
  };

  const destroy = () => {
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", updateProgress);
  };

  return { tick, destroy };
}
