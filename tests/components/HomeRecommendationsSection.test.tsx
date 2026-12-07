import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import HomeRecommendationsSection from "../../src/components/HomeRecommendationsSection";
import { sectionCopy } from "../../src/constants/sectionCopy";
import Game from "../../src/entities/Game";
import AllProviders from "../AllProviders";

const harness = vi.hoisted(() => ({
  ai: {
    data: undefined as
      | { summary: string; recommendations: Game[]; cached?: boolean }
      | undefined,
    error: null as { code: string; status: number; message: string } | null,
    isError: false,
    isFetching: true,
    refetch: vi.fn(),
  },
  fallback: {
    data: undefined as
      | { summary: string; games: Game[]; genreName: string | null }
      | undefined,
    isError: false,
    isSuccess: false,
    isFetching: false,
    refetch: vi.fn(),
    enabledCalls: [] as boolean[],
  },
  seen: { value: false },
}));

vi.mock("../../src/hooks/useRecommendations", () => ({
  default: () => harness.ai,
}));

vi.mock("../../src/hooks/useFallbackRecommendations", () => ({
  default: (_favorites: unknown, enabled: boolean) => {
    harness.fallback.enabledCalls.push(enabled);
    return harness.fallback;
  },
}));

vi.mock("../../src/hooks/useSectionSeen", () => ({
  default: () => ({
    seen: harness.seen.value,
    markSeen: () => {
      harness.seen.value = true;
    },
  }),
}));

const game = (id: number, name: string): Game =>
  ({
    id,
    name,
    slug: name.toLowerCase().replace(/\s+/g, "-"),
    background_image: "",
    metacritic: 90,
    rating: 0,
    genres: [],
  }) as Game;

const favorites = [game(1, "Fav")];

const sectionUi = () => (
  <AllProviders>
    <MemoryRouter>
      <HomeRecommendationsSection favorites={favorites} />
    </MemoryRouter>
  </AllProviders>
);

const renderSection = () => render(sectionUi());

const failAi = (code: string, status: number) => {
  harness.ai.isError = true;
  harness.ai.isFetching = false;
  harness.ai.error = { code, status, message: code };
};

const advance = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};

const resetHarness = () => {
  harness.ai.data = undefined;
  harness.ai.error = null;
  harness.ai.isError = false;
  harness.ai.isFetching = true;
  harness.ai.refetch.mockReset();
  harness.fallback.data = {
    summary: "Top-rated Action games, picked from your favorites.",
    games: [game(20, "Celeste")],
    genreName: "Action",
  };
  harness.fallback.isError = false;
  harness.fallback.isSuccess = true;
  harness.fallback.isFetching = false;
  harness.fallback.refetch.mockReset();
  harness.fallback.enabledCalls = [];
  harness.seen.value = false;
};

describe("HomeRecommendationsSection", () => {
  beforeEach(() => {
    resetHarness();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows AI cards and never enables the fallback when AI resolves before 3s", () => {
    const { rerender } = renderSection();

    harness.ai.data = {
      summary: "Because you like rogues",
      recommendations: [game(10, "Hades")],
    };
    harness.ai.isFetching = false;
    rerender(sectionUi());
    advance(3000);

    expect(screen.getByRole("heading", { name: /hades/i })).toBeInTheDocument();
    expect(screen.getByText(/because you like rogues/i)).toBeInTheDocument();
    expect(screen.queryByText(sectionCopy.aiLimitReached)).not.toBeInTheDocument();
    expect(screen.queryByTestId("quick-picks")).not.toBeInTheDocument();
    expect(screen.queryByTestId("ai-ready-banner")).not.toBeInTheDocument();
    expect(harness.fallback.enabledCalls.every((enabled) => enabled === false)).toBe(
      true
    );
  });

  it("shows Quick picks after 3s, then swaps to AI with no banner when unseen", () => {
    const { rerender } = renderSection();

    advance(3000);

    expect(screen.getByTestId("quick-picks")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /celeste/i })).toBeInTheDocument();
    expect(harness.fallback.enabledCalls).toContain(true);

    harness.ai.data = {
      summary: "Because you like rogues",
      recommendations: [game(10, "Hades")],
    };
    harness.ai.isFetching = false;
    harness.seen.value = false;
    rerender(sectionUi());

    expect(screen.getByRole("heading", { name: /hades/i })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /celeste/i })).not.toBeInTheDocument();
    expect(screen.queryByTestId("quick-picks")).not.toBeInTheDocument();
    expect(screen.queryByTestId("ai-ready-banner")).not.toBeInTheDocument();
  });

  it("keeps Quick picks and swaps only after Show when the section was seen", () => {
    const { rerender } = renderSection();

    advance(3000);
    harness.seen.value = true;
    harness.ai.data = {
      summary: "Because you like rogues",
      recommendations: [game(10, "Hades")],
    };
    harness.ai.isFetching = false;
    rerender(sectionUi());

    expect(screen.getByTestId("ai-ready-banner")).toBeInTheDocument();
    expect(screen.getByTestId("quick-picks")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /celeste/i })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /hades/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Show" }));

    expect(screen.getByRole("heading", { name: /hades/i })).toBeInTheDocument();
    expect(screen.queryByTestId("ai-ready-banner")).not.toBeInTheDocument();
    expect(screen.queryByTestId("quick-picks")).not.toBeInTheDocument();
  });

  it("shows Quick picks immediately for AI_UNAVAILABLE", () => {
    failAi("AI_UNAVAILABLE", 503);

    renderSection();

    expect(screen.getByTestId("quick-picks")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /celeste/i })).toBeInTheDocument();
    expect(screen.queryByText(sectionCopy.aiLimitReached)).not.toBeInTheDocument();
    expect(harness.fallback.enabledCalls[0]).toBe(true);
  });

  it.each(["DAILY_LIMIT_USER", "DAILY_LIMIT_GLOBAL"])(
    "shows fallback games and the daily limit note for %s",
    (code) => {
      failAi(code, 429);

      renderSection();

      expect(screen.getByRole("heading", { name: /celeste/i })).toBeInTheDocument();
      expect(screen.getByText(sectionCopy.aiLimitReached)).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /try again/i })).not.toBeInTheDocument();
      expect(harness.ai.refetch).not.toHaveBeenCalled();
    }
  );

  it("does not refetch AI when the daily limit fallback also fails", () => {
    failAi("DAILY_LIMIT_USER", 429);
    harness.fallback.data = undefined;
    harness.fallback.isSuccess = false;
    harness.fallback.isError = true;

    renderSection();

    fireEvent.click(screen.getByRole("button", { name: /try again/i }));

    expect(harness.ai.refetch).not.toHaveBeenCalled();
    expect(harness.fallback.refetch).toHaveBeenCalledTimes(1);
  });

  it("asks the user to sign in again when unauthenticated", () => {
    harness.ai.isError = true;
    harness.ai.isFetching = false;
    harness.ai.error = {
      code: "UNAUTHENTICATED",
      status: 401,
      message: "sign in",
    };

    renderSection();

    expect(screen.getByTestId("recommend-signin")).toHaveTextContent(
      "Please sign in again to see recommendations."
    );
    expect(screen.queryByTestId("quick-picks")).not.toBeInTheDocument();
    expect(harness.fallback.enabledCalls.every((enabled) => enabled === false)).toBe(
      true
    );
  });

  it("renders nothing for FORBIDDEN", () => {
    harness.ai.isError = true;
    harness.ai.isFetching = false;
    harness.ai.error = {
      code: "FORBIDDEN",
      status: 403,
      message: "no",
    };

    renderSection();

    expect(screen.queryByTestId("recommendations-section")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /recommended for you/i })).not.toBeInTheDocument();
    expect(harness.fallback.enabledCalls.every((enabled) => enabled === false)).toBe(
      true
    );
  });

  it("asks to try again and refetches both queries when AI and the fallback fail", () => {
    harness.ai.isError = true;
    harness.ai.isFetching = false;
    harness.ai.error = {
      code: "NETWORK",
      status: 0,
      message: "offline",
    };
    harness.fallback.data = undefined;
    harness.fallback.isSuccess = false;
    harness.fallback.isError = true;
    harness.fallback.isFetching = false;

    renderSection();

    expect(
      screen.getByText("Recommendations are unavailable right now.")
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /try again/i }));

    expect(harness.ai.refetch).toHaveBeenCalledTimes(1);
    expect(harness.fallback.refetch).toHaveBeenCalledTimes(1);
  });
});
