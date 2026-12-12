import type { BackgroundPreset } from "../presets";

export interface BackgroundEffect {
  /** Advance one animation frame. Returns true if still animating (non-idle). */
  tick(): boolean;
  destroy(): void;
}

export function createPointerField(
  root: HTMLElement,
  preset: BackgroundPreset,
  wake: () => void,
): BackgroundEffect {
  let targetX = window.innerWidth * 0.5;
  let targetY = window.innerHeight * 0.35;
  let currentX = targetX;
  let currentY = targetY;
  let trailX = targetX;
  let trailY = targetY;

  let targetEnergy = 0;
  let currentEnergy = 0;
  let idleTimer: number | null = null;

  const clearIdleTimer = () => {
    if (idleTimer !== null) {
      window.clearTimeout(idleTimer);
      idleTimer = null;
    }
  };

  const scheduleIdleFade = () => {
    clearIdleTimer();
    idleTimer = window.setTimeout(() => {
      idleTimer = null;
      targetEnergy = 0;
      wake();
    }, preset.pointerIdleMs);
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    targetX = event.clientX;
    targetY = event.clientY;

    // When waking from fully faded-out idle, bloom from the new cursor position
    if (currentEnergy < 0.01) {
      currentX = targetX;
      currentY = targetY;
      trailX = targetX;
      trailY = targetY;
    }

    targetEnergy = 1;
    scheduleIdleFade();
    wake();
  };

  const onPointerLeave = () => {
    clearIdleTimer();
    targetEnergy = 0;
    wake();
  };

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onPointerLeave, {
    passive: true,
  });

  const tick = (): boolean => {
    const ease = preset.pointerDamping;
    const trailEase = preset.pointerTrailDamping;
    const energyEase =
      targetEnergy > currentEnergy
        ? preset.pointerWakeDamping
        : preset.pointerFadeDamping;

    currentX += (targetX - currentX) * ease;
    currentY += (targetY - currentY) * ease;
    trailX += (currentX - trailX) * trailEase;
    trailY += (currentY - trailY) * trailEase;
    currentEnergy += (targetEnergy - currentEnergy) * energyEase;

    if (targetEnergy === 0 && currentEnergy < 0.004) {
      currentEnergy = 0;
    }

    const normX = window.innerWidth > 0 ? currentX / window.innerWidth - 0.5 : 0;
    const normY =
      window.innerHeight > 0 ? currentY / window.innerHeight - 0.5 : 0;

    const shiftX = (-normX * preset.parallaxMaxPx).toFixed(2);
    const shiftY = (-normY * preset.parallaxMaxPx).toFixed(2);

    root.style.setProperty("--bg-pointer-x", `${currentX.toFixed(1)}px`);
    root.style.setProperty("--bg-pointer-y", `${currentY.toFixed(1)}px`);
    root.style.setProperty("--bg-trail-x", `${trailX.toFixed(1)}px`);
    root.style.setProperty("--bg-trail-y", `${trailY.toFixed(1)}px`);
    root.style.setProperty("--bg-pointer-energy", currentEnergy.toFixed(3));
    root.style.setProperty("--bg-parallax-x", `${shiftX}px`);
    root.style.setProperty("--bg-parallax-y", `${shiftY}px`);

    const moving =
      Math.abs(targetX - currentX) > 0.25 ||
      Math.abs(targetY - currentY) > 0.25 ||
      Math.abs(currentX - trailX) > 0.25 ||
      Math.abs(currentY - trailY) > 0.25 ||
      Math.abs(targetEnergy - currentEnergy) > 0.004;

    return moving;
  };

  const destroy = () => {
    clearIdleTimer();
    window.removeEventListener("pointermove", onPointerMove);
    document.documentElement.removeEventListener("pointerleave", onPointerLeave);
  };

  return { tick, destroy };
}
