import {
  resolveRecommendationMode,
  shouldEnableFallback,
  RecommendationViewInput,
} from "../../src/utils/recommendationView";

const pending = (): RecommendationViewInput => ({
  hasFavorites: true,
  hideSection: false,
  needsSignIn: false,
  aiReady: false,
  aiPending: true,
  aiFetching: true,
  fallbackOn: false,
  fallbackHasGames: false,
  fallbackFetching: false,
  fallbackSettled: false,
  seen: false,
  forceAi: false,
  lockedAi: false,
});

describe("shouldEnableFallback", () => {
  it("waits out the delay while AI is still pending", () => {
    expect(
      shouldEnableFallback({
        aiReady: false,
        delayElapsed: false,
        aiSettledEmpty: false,
      })
    ).toBe(false);

    expect(
      shouldEnableFallback({
        aiReady: false,
        delayElapsed: true,
        aiSettledEmpty: false,
      })
    ).toBe(true);
  });

  it("does not start a fallback after a successful AI result", () => {
    expect(
      shouldEnableFallback({
        aiReady: true,
        delayElapsed: true,
        aiSettledEmpty: false,
      })
    ).toBe(false);
  });

  it("starts immediately for AI failures and stays off for auth errors", () => {
    expect(
      shouldEnableFallback({
        aiReady: false,
        delayElapsed: false,
        errorCode: "AI_UNAVAILABLE",
        aiSettledEmpty: false,
      })
    ).toBe(true);

    expect(
      shouldEnableFallback({
        aiReady: false,
        delayElapsed: false,
        errorCode: "NETWORK",
        aiSettledEmpty: false,
      })
    ).toBe(true);

    expect(
      shouldEnableFallback({
        aiReady: false,
        delayElapsed: true,
        errorCode: "UNAUTHENTICATED",
        aiSettledEmpty: false,
      })
    ).toBe(false);

    expect(
      shouldEnableFallback({
        aiReady: false,
        delayElapsed: true,
        errorCode: "FORBIDDEN",
        aiSettledEmpty: false,
      })
    ).toBe(false);

    expect(
      shouldEnableFallback({
        aiReady: false,
        delayElapsed: true,
        errorCode: "INVALID_INPUT",
        aiSettledEmpty: false,
      })
    ).toBe(false);
  });

  it("starts immediately when AI succeeds with no games", () => {
    expect(
      shouldEnableFallback({
        aiReady: false,
        delayElapsed: false,
        aiSettledEmpty: true,
      })
    ).toBe(true);
  });
});

describe("resolveRecommendationMode", () => {
  it("shows skeletons before anything settles", () => {
    expect(resolveRecommendationMode(pending()).mode).toBe("skeletons");
  });

  it("shows AI results without a banner when AI wins", () => {
    const view = resolveRecommendationMode({
      ...pending(),
      aiReady: true,
      aiPending: false,
      aiFetching: false,
    });

    expect(view).toMatchObject({ mode: "ai", showBanner: false, lockAi: true });
  });

  it("keeps an unseen fallback only until AI arrives, then swaps silently", () => {
    const view = resolveRecommendationMode({
      ...pending(),
      aiReady: true,
      aiPending: false,
      aiFetching: false,
      fallbackOn: true,
      fallbackHasGames: true,
      fallbackSettled: true,
      seen: false,
    });

    expect(view.mode).toBe("ai");
    expect(view.showBanner).toBe(false);
  });

  it("keeps a seen fallback and asks before showing AI", () => {
    const view = resolveRecommendationMode({
      ...pending(),
      aiReady: true,
      aiPending: false,
      aiFetching: false,
      fallbackOn: true,
      fallbackHasGames: true,
      fallbackSettled: true,
      seen: true,
    });

    expect(view).toMatchObject({ mode: "fallback", showBanner: true });
  });

  it("swaps to AI when the user asks, and stays there after they were seen", () => {
    const shown = resolveRecommendationMode({
      ...pending(),
      aiReady: true,
      aiPending: false,
      aiFetching: false,
      fallbackOn: true,
      fallbackHasGames: true,
      fallbackSettled: true,
      seen: true,
      forceAi: true,
    });

    expect(shown.mode).toBe("ai");

    const locked = resolveRecommendationMode({
      ...pending(),
      aiReady: true,
      aiPending: false,
      aiFetching: false,
      fallbackOn: true,
      fallbackHasGames: true,
      fallbackSettled: true,
      seen: true,
      lockedAi: true,
    });

    expect(locked.mode).toBe("ai");
  });

  it("shows the inline failure only after AI and the fallback have both settled", () => {
    expect(
      resolveRecommendationMode({
        ...pending(),
        aiPending: false,
        aiFetching: false,
        fallbackOn: true,
        fallbackFetching: false,
        fallbackSettled: true,
      }).mode
    ).toBe("unavailable");

    expect(
      resolveRecommendationMode({
        ...pending(),
        aiPending: true,
        aiFetching: true,
        fallbackOn: true,
        fallbackFetching: false,
        fallbackSettled: true,
      }).mode
    ).toBe("skeletons");
  });

  it("hides forbidden input and asks the user to sign in", () => {
    expect(
      resolveRecommendationMode({ ...pending(), hideSection: true }).mode
    ).toBe("hidden");

    expect(
      resolveRecommendationMode({
        ...pending(),
        needsSignIn: true,
        aiPending: false,
        aiFetching: false,
      }).mode
    ).toBe("signin");
  });
});
