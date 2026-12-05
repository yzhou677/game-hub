import { vi } from "vitest";
import {
  buildFallbackSummary,
  collectFallbackGames,
  rankGenres,
  selectFallbackGames,
} from "../../src/utils/fallbackRecommendations";

const ids = (start: number, count: number) =>
  Array.from({ length: count }, (_, index) => ({ id: start + index }));

describe("rankGenres", () => {
  it("counts each genre once per game and ranks by count", () => {
    const ranked = rankGenres([
      {
        genres: [
          { id: 1, name: "Action" },
          { id: 1, name: "Action" },
          { id: 2, name: "Shooter" },
        ],
      },
      { genres: [{ id: 2, name: "Shooter" }] },
      { genres: null },
      {},
    ]);

    expect(ranked).toEqual([
      { id: 2, name: "Shooter", count: 2 },
      { id: 1, name: "Action", count: 1 },
    ]);
  });

  it("breaks count ties alphabetically, then by id", () => {
    const ranked = rankGenres([
      { genres: [{ id: 2, name: "Shooter" }, { id: 1, name: "Action" }] },
      { genres: [{ id: 2, name: "Shooter" }, { id: 1, name: "Action" }] },
      { genres: [{ id: 3, name: "Adventure" }] },
    ]);

    expect(ranked.map((genre) => genre.name)).toEqual([
      "Action",
      "Shooter",
      "Adventure",
    ]);
  });
});

describe("selectFallbackGames", () => {
  it("excludes favorites, dedupes, and fills from later pools up to 8", () => {
    const picked = selectFallbackGames(
      [1],
      [
        [{ id: 1 }, { id: 2 }, { id: 3 }],
        [{ id: 2 }, { id: 4 }, { id: 5 }],
        [{ id: 6 }, { id: 7 }, { id: 8 }, { id: 9 }, { id: 10 }],
      ]
    );

    expect(picked.map((game) => game.id)).toEqual([2, 3, 4, 5, 6, 7, 8, 9]);
  });
});

describe("collectFallbackGames", () => {
  it("does not call later sources once 8 games are picked", async () => {
    const first = vi.fn(async () => ids(1, 10));
    const second = vi.fn(async () => ids(100, 8));

    const picked = await collectFallbackGames([], [first, second]);

    expect(picked).toHaveLength(8);
    expect(picked.map((game) => game.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(second).not.toHaveBeenCalled();
  });

  it("fills from the next source when the first pool is short", async () => {
    const picked = await collectFallbackGames(
      [1],
      [async () => [{ id: 1 }, { id: 2 }], async () => ids(3, 10)]
    );

    expect(picked.map((game) => game.id)).toEqual([2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it("keeps games already picked when a later source fails", async () => {
    const picked = await collectFallbackGames([1], [
      async () => [{ id: 2 }, { id: 3 }],
      async () => {
        throw new Error("rawg down");
      },
    ]);

    expect(picked.map((game) => game.id)).toEqual([2, 3]);
  });

  it("throws when the first source fails and nothing was picked", async () => {
    await expect(
      collectFallbackGames([], [
        async () => {
          throw new Error("rawg down");
        },
      ])
    ).rejects.toThrow("rawg down");
  });
});

describe("buildFallbackSummary", () => {
  it("names the picked genre", () => {
    expect(buildFallbackSummary("Action")).toBe(
      "Top-rated Action games, picked from your favorites."
    );
  });

  it("omits the genre when favorites have none", () => {
    expect(buildFallbackSummary(null)).toBe(
      "Top-rated games, picked from your favorites."
    );
  });
});
