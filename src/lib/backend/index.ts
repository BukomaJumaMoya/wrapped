import { createDemoBackend } from './demo';
import { createSupabaseBackend } from './supabase';
import type { Backend } from './types';

export * from './types';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const forceDemo = typeof location !== 'undefined' && new URLSearchParams(location.search).has('demo');

/** Supabase when configured, otherwise the in-browser demo backend. Add ?demo to any URL to force demo mode. */
export const backend: Backend = url && key && !forceDemo ? createSupabaseBackend(url, key) : createDemoBackend();

export const publicUrl = (): string => {
  const env = import.meta.env.VITE_PUBLIC_URL as string | undefined;
  return (env && env.trim()) || `${location.origin}/`;
};
