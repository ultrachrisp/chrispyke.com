import { SpinningSVGs } from "@ultrachrisp/spinning-svgs";
import type { ExperimentCleanup, ExperimentContext, ThemeMode } from "../types";

const PALETTES: Record<ThemeMode, string[]> = {
  light: ["#11131A", "#007699", "#C60052", "#FF1E7A", "#FFB703", "#6B21A8"],
  dark: ["#ECF0F8", "#00F0FF", "#FF2A85", "#FFE600", "#B366FF", "#00D4FF"],
};

const SVG_TEMPLATE =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 115 115" width="75px" height="75px"><defs><style>.cls-1,.cls-2,.cls-3{fill:none;}.cls-1,.cls-2,.cls-3,.cls-4{stroke:%COLOUR%;stroke-miterlimit:10;}.cls-1,.cls-2{stroke-linecap:round;}.cls-2,.cls-3,.cls-4{stroke-width:5px;}.cls-4{fill:%FILL%;}</style></defs><g><path class="cls-2" d="M33.18,26.1a40,40,0,0,1,54,4.8"/><path class="cls-3" d="M87.15,30.9A40,40,0,0,1,94.23,74"/><circle class="cls-4" cx="94.38" cy="73.73" r="8"/><path class="cls-2" d="M82.38,89.47a40,40,0,0,1-54-4.8"/><path class="cls-3" d="M28.41,84.67a40.09,40.09,0,0,1-7.08-43.15"/><circle class="cls-4" cx="21.18" cy="41.84" r="8"/></g></svg>';

let instanceCounter = 0;

export function mount(
  container: HTMLElement,
  ctx: ExperimentContext,
): ExperimentCleanup {
  const hostId = `spinning-svgs-host-${++instanceCounter}`;

  const renderForTheme = (theme: ThemeMode) => {
    container.innerHTML = "";
    const host = document.createElement("div");
    host.id = hostId;
    host.style.width = "100%";
    host.style.height = "100%";
    host.style.minHeight = "inherit";
    container.appendChild(host);

    const nodeFill = theme === "dark" ? "#0a0b12" : "#fffdf7";
    const svg = SVG_TEMPLATE.replace("%FILL%", nodeFill);

    SpinningSVGs({
      settings: {
        tag: `#${hostId}`,
        svg,
        svgQuery: "%COLOUR%",
        svgWidth: 60,
        colours: PALETTES[theme],
      },
    });
  };

  renderForTheme(ctx.theme);
  const unsubscribe = ctx.onThemeChange((nextTheme) => {
    renderForTheme(nextTheme);
  });

  return () => {
    unsubscribe();
    container.innerHTML = "";
  };
}
