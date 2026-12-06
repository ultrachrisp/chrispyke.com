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

  let targetEnergy = 0;
  let currentEnergy = 0;

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    targetX = event.clientX;
    targetY = event.clientY;
    targetEnergy = 1;
    wake();
  };

  const onPointerLeave = () => {
    targetEnergy = 0;
    wake();
  };

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onPointerLeave, {
    passive: true,
  });

  const tick = (): boolean => {
    const ease = preset.pointerDamping;
    currentX += (targetX - currentX) * ease;
    currentY += (targetY - currentY) * ease;
    currentEnergy += (targetEnergy - currentEnergy) * ease;

    const normX = window.innerWidth > 0 ? currentX / window.innerWidth - 0.5 : 0;
    const normY =
      window.innerHeight > 0 ? currentY / window.innerHeight - 0.5 : 0;

    const shiftX = (-normX * preset.parallaxMaxPx).toFixed(2);
    const shiftY = (-normY * preset.parallaxMaxPx).toFixed(2);

    root.style.setProperty("--bg-pointer-x", `${currentX.toFixed(1)}px`);
    root.style.setProperty("--bg-pointer-y", `${currentY.toFixed(1)}px`);
    root.style.setProperty("--bg-pointer-energy", currentEnergy.toFixed(3));
    root.style.setProperty("--bg-parallax-x", `${shiftX}px`);
    root.style.setProperty("--bg-parallax-y", `${shiftY}px`);

    const moving =
      Math.abs(targetX - currentX) > 0.25 ||
      Math.abs(targetY - currentY) > 0.25 ||
      Math.abs(targetEnergy - currentEnergy) > 0.005;

    return moving;
  };

  const destroy = () => {
    window.removeEventListener("pointermove", onPointerMove);
    document.documentElement.removeEventListener("pointerleave", onPointerLeave);
  };

  return { tick, destroy };
}
