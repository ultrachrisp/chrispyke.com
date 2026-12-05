export type ThemeMode = "light" | "dark";

export interface ExperimentContext {
  /** Current resolved colour theme */
  readonly theme: ThemeMode;
  /** Whether the user prefers reduced motion */
  readonly reducedMotion: boolean;
  /** Subscribe to live theme switches (returns an unsubscribe function) */
  onThemeChange(callback: (theme: ThemeMode) => void): () => void;
}

export type ExperimentCleanup = () => void;

export interface ExperimentModule {
  mount(
    container: HTMLElement,
    context: ExperimentContext,
  ): ExperimentCleanup | void | Promise<ExperimentCleanup | void>;
}
