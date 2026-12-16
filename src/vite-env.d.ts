/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_PUBLIC_URL?: string;
  readonly VITE_CARDS_BASE_URL?: string;
  readonly VITE_ENTRY?: string;
}
