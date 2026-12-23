// Canonical user roles. Kept as a const array + derived union so both the
// web (bundler) and the api (commonjs) can consume the exact same contract.
export const ROLES = ['administrator', 'warehouse_manager', 'installer'] as const;

export type Role = (typeof ROLES)[number];
