export const FEATURES = {
  aiDrafts: false,
} as const;

export const IS_DEMO_MODE =
  (import.meta as { env?: { VITE_DEMO_MODE?: string } }).env?.VITE_DEMO_MODE === 'true';
