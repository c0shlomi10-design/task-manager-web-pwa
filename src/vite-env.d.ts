/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  readonly VITE_BACKEND_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

// Type stubs for packages without bundled .d.ts files.
declare module 'stylis';
declare module 'stylis-plugin-rtl';
