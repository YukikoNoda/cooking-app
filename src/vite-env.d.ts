/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GAS_TOKEN?: string;
  readonly VITE_GAS_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module '*.module.css' {
  const classes: Record<string, string>;
  export default classes;
}
