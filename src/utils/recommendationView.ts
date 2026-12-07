export const HIDDEN_RECOMMEND_CODES = new Set(["FORBIDDEN", "INVALID_INPUT"]);
export const SIGN_IN_RECOMMEND_CODE = "UNAUTHENTICATED";
export const DAILY_LIMIT_CODES = new Set([
  "DAILY_LIMIT_USER",
  "DAILY_LIMIT_GLOBAL",
]);

export type RecommendationMode =
  | "hidden"
  | "signin"
  | "skeletons"
  | "ai"
  | "fallback"
  | "unavailable";

export interface RecommendationViewInput {
  hasFavorites: boolean;
  hideSection: boolean;
  needsSignIn: boolean;
  aiReady: boolean;
  aiPending: boolean;
  aiFetching: boolean;
  fallbackOn: boolean;
  fallbackHasGames: boolean;
  fallbackFetching: boolean;
  fallbackSettled: boolean;
  seen: boolean;
  forceAi: boolean;
  lockedAi: boolean;
}

export interface RecommendationView {
  mode: RecommendationMode;
  showBanner: boolean;
  lockAi: boolean;
}

export function shouldEnableFallback(input: {
  aiReady: boolean;
  delayElapsed: boolean;
  errorCode?: string | null;
  aiSettledEmpty: boolean;
}): boolean {
  if (input.aiReady) return false;
  if (
    input.errorCode === SIGN_IN_RECOMMEND_CODE ||
    HIDDEN_RECOMMEND_CODES.has(input.errorCode ?? "")
  ) {
    return false;
  }
  if (input.errorCode) return true;
  if (input.aiSettledEmpty) return true;
  return input.delayElapsed;
}

export function resolveRecommendationMode(
  input: RecommendationViewInput
): RecommendationView {
  if (!input.hasFavorites || input.hideSection) {
    return { mode: "hidden", showBanner: false, lockAi: input.lockedAi };
  }

  if (input.needsSignIn) {
    return { mode: "signin", showBanner: false, lockAi: input.lockedAi };
  }

  const keepFallback =
    input.fallbackOn &&
    input.seen &&
    !input.forceAi &&
    !input.lockedAi &&
    input.fallbackHasGames &&
    input.aiReady;

  if (input.aiReady && !keepFallback) {
    return { mode: "ai", showBanner: false, lockAi: true };
  }

  if (input.fallbackOn && input.fallbackHasGames) {
    return { mode: "fallback", showBanner: keepFallback, lockAi: input.lockedAi };
  }

  const showUnavailable =
    input.fallbackOn &&
    !input.aiPending &&
    !input.aiFetching &&
    !input.fallbackFetching &&
    input.fallbackSettled &&
    !input.fallbackHasGames;

  if (showUnavailable) {
    return { mode: "unavailable", showBanner: false, lockAi: input.lockedAi };
  }

  return { mode: "skeletons", showBanner: false, lockAi: input.lockedAi };
}
