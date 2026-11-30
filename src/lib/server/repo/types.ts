/**
 * Storage-agnostic document store contract.
 *
 * Every server service talks to this interface only. Today it is backed by
 * Firestore (firestore.ts); the Supabase migration adds a second adapter
 * (e.g. one table per collection with the same column names) and flips the
 * export in ./index.ts. Dates are always returned as ISO-8601 strings.
 */
export type FilterOp = "==" | "in" | "array-contains";

export interface Filter {
  field: string;
  op: FilterOp;
  value: unknown;
}

export interface DocStore {
  get<T>(collection: string, id: string): Promise<T | null>;
  list<T>(collection: string, filters?: Filter[]): Promise<T[]>;
  /** Creates a document with a generated id (also stored as `id`). Returns the id. */
  create(collection: string, data: Record<string, unknown>): Promise<string>;
  /** Creates or replaces a document with a caller-chosen id. */
  set(collection: string, id: string, data: Record<string, unknown>, options?: { merge?: boolean }): Promise<void>;
  update(collection: string, id: string, patch: Record<string, unknown>): Promise<void>;
  increment(collection: string, id: string, field: string, by: number): Promise<void>;
  arrayUnion(collection: string, id: string, field: string, value: unknown): Promise<void>;
  delete(collection: string, id: string): Promise<void>;
}
