import "server-only";

import { firestoreStore } from "./firestore";
import type { DocStore } from "./types";

/** Single swap point: replace with the Supabase adapter at migration time. */
export const repo: DocStore = firestoreStore;
export type { DocStore, Filter } from "./types";
