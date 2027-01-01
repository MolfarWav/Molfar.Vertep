/** The bridge host script (client/public/app-bridge-host.js) is loaded by
 *  index.html before the bundle; this is its contract. */
declare global {
  interface Window {
    MolfarBridgeHost: {
      frameSrc(appId: string, username: string): string;
      /** Open (or reopen) an app frame: the snapshot in the URL's hash, or through the engine when that URL would be too long (#755). Resolves true when seeded through the engine. */
      loadFrame(iframe: HTMLIFrameElement, appId: string, username: string, hashOnly?: boolean): Promise<boolean>;
      serve(iframe: HTMLIFrameElement, appId: string, username: string, trusted?: boolean, shell?: () => boolean): () => void;
      allowedRequest(appId: string, method: string, path: string, trusted?: boolean): boolean;
      eventAllowed(appId: string, trusted: boolean, raw: string): boolean;
      storageKey(username: string, appId: string): string;
      /** Tell every app frame the shell's colour theme (called after a theme change). */
      pushTheme?(): void;
      /** Hand an app's frame the name of a view it declared (manifest `settingsView`); held until the frame is ready. */
      openView?(appId: string, view: string): void;
      /** The shell's theme as an app sees it. */
      shellTheme?(): { id: string; scheme: "dark" | "light"; vars: Record<string, string> | null };
      /** The bridge's allowlist for app-to-shell actions: the cleaned request, or null. */
      shellRequest(trusted: boolean, d: unknown): ShellRequest | null;
      /** What an app may ask of its window over the others: the cleaned request, or null. */
      overRequest?(d: unknown): object | null;
      /** Set by the shell: answers an app's allowed shell action (throw to refuse). */
      onShellRequest?: (appId: string, req: ShellRequest) => unknown;
    };
    /** In-browser app builder (src/builder/browser/host.ts, /client/builder/host.js). */
    MolfarBuilder?: {
      watch(
        appId: string,
        onStatus: (s: AppBuildStatus) => void,
        onReload: (why: string) => void,
      ): { ready: Promise<void>; dispose(): void };
      rebuild(appId: string): Promise<void>;
    };
  }
  type ShellRequest = { op: "notify"; count: number | null; title: string; text: string; picture?: string } | { op: "ask-molfar"; text: string } | { op: "apps" } | { op: "open-home" } | { op: "open-app"; appId: string; view?: string } | { op: "open-settings"; model?: string; tab?: "api" | "models" | "memory" | "backup" } | { op: "locale" } | { op: "can-over" } | { op: "open-over" };
  interface AppBuildStatus {
    phase: "checking" | "building" | "ready" | "error" | "waiting";
    message?: string;
    errors?: Array<{ text: string; file?: string; line?: number; column?: number; lineText?: string }>;
    /** on an error: false when no build of the app ever finished */
    built?: boolean;
    /** while building: when this build started (ms since the epoch) and which part it is on */
    since?: number;
    step?: "app" | "packages";
  }
}

export {};
