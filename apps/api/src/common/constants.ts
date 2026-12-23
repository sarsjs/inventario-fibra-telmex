// Transaction-scoped PostgreSQL advisory locks used to serialize critical
// sections that mutate administrator state. Both the single-use bootstrap and
// the "keep at least one active administrator" rule rely on these.
export const ADMIN_ADVISORY_LOCK_ID = 727272;
export const BOOTSTRAP_ADVISORY_LOCK_ID = 727273;
