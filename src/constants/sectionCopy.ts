export const FALLBACK_DELAY_MS = 3000;

/** Seen = at least this much of the section is visible, for SECTION_SEEN_MS. */
export const SECTION_SEEN_RATIO = 0.5;
export const SECTION_SEEN_MS = 1000;

export const sectionCopy = {
  quickPicks: "Quick picks",
  aiReady: "AI picks are ready",
  showAi: "Show",
  signInAgain: "Please sign in again to see recommendations.",
  recommendationsUnavailable: "Recommendations are unavailable right now.",
  tryAgain: "Try again",
  couldntLoadGames: "Couldn't load these games.",
  couldntLoadGame: "Couldn't load this game.",
  mediaUnavailable: "Media unavailable",
  gameNotFound: "Game not found",
  backHome: "Home",
  whyTheseGames: "Why these games",
  recommendedForYou: "Recommended for you",
  aiLimitReached:
    "AI picks are used up for today. These are picked from your favorite genres.",
  featuredGames: "Featured Games",
  fallbackSummaryNoGenre: "Top-rated games, picked from your favorites.",
  fallbackSummary: (genre: string) =>
    `Top-rated ${genre} games, picked from your favorites.`,
};
