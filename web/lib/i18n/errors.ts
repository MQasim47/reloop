import { RepoError } from "@/lib/data/repository";
import { TransitionError } from "@/lib/domain/status";
import type { TKey, TParams } from "./core";
import { en } from "./en";

type T = (key: TKey, params?: TParams) => string;

/** Turns anything a repository call throws into a translated, human sentence. */
export function errorMessage(t: T, e: unknown): string {
  if (e instanceof TransitionError) return t("errors.illegal_transition");
  if (e instanceof RepoError && e.code in en.errors) return t(`errors.${e.code}` as TKey, e.params);
  return t("errors.generic");
}
