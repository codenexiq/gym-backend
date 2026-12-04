/** True when a database write failed because of a UNIQUE constraint.
 *  Drizzle wraps the mysql2 error, so the real code lives on `cause`. */
export function isDuplicateKeyError(err: unknown): boolean {
  const codes = new Set(['ER_DUP_ENTRY', 'ER_DUP_ENTRY_WITH_KEY_NAME']);
  const direct = (err as { code?: string })?.code;
  const cause = (err as { cause?: { code?: string } })?.cause?.code;
  return (direct !== undefined && codes.has(direct)) || (cause !== undefined && codes.has(cause));
}
