export interface BackgroundPreset {
  /** Enable cursor-proximity glow & subtle depth parallax on fine-pointer devices */
  enablePointerField: boolean;
  /** Enable scroll-velocity neon surge on desktop margin rails */
  enableScrollPulse: boolean;
  /** Smoothing factor (0.01 - 0.25) for pointer interpolation */
  pointerDamping: number;
  /** Slower smoothing factor for the secondary trailing halo */
  pointerTrailDamping: number;
  /** Energy interpolation speed when fading/expanding in on pointer movement */
  pointerWakeDamping: number;
  /** Energy interpolation speed when fading/shrinking out on idle */
  pointerFadeDamping: number;
  /** Delay in ms after the pointer stops moving before the halo fades out */
  pointerIdleMs: number;
  /** Maximum SVG parallax shift in pixels */
  parallaxMaxPx: number;
  /** How fast scroll energy decays per animation frame (0.85 - 0.98) */
  scrollDecay: number;
  /** Scroll delta multiplier converting px scrolled into 0..1 energy */
  scrollSensitivity: number;
  /** Skip pointer tracking on touch / coarse-pointer devices */
  respectCoarsePointer: boolean;
}

export const defaultPreset: BackgroundPreset = {
  enablePointerField: true,
  enableScrollPulse: true,
  pointerDamping: 0.09,
  pointerTrailDamping: 0.04,
  pointerWakeDamping: 0.14,
  pointerFadeDamping: 0.045,
  pointerIdleMs: 350,
  parallaxMaxPx: 14,
  scrollDecay: 0.92,
  scrollSensitivity: 0.0045,
  respectCoarsePointer: true,
};
