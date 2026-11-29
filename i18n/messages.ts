import en from "../messages/en.json";
import ar from "../messages/ar.json";
import type { Locale } from "./config";

export type Messages = typeof en;

export const MESSAGES = { en, ar } satisfies Record<Locale, Messages>;
