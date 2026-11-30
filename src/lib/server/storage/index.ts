import "server-only";

import { firebaseFileStore } from "./firebase";
import type { FileStore } from "./types";

/** Single swap point: replace with Supabase Storage at migration time. */
export const files: FileStore = firebaseFileStore;
export type { FileStore } from "./types";
