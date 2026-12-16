// Webpack's import.meta.webpackContext (Remotion bundles with webpack): every file under a folder that
// matches a pattern, picked up again when files are added (src/lib/registry.ts lists channels/ with it).
interface WebpackContext {
  keys(): string[];
  (id: string): unknown;
}

interface ImportMeta {
  webpackContext(request: string, options?: { recursive?: boolean; regExp?: RegExp; mode?: "sync" | "eager" | "weak" | "lazy" | "lazy-once" }): WebpackContext;
}
