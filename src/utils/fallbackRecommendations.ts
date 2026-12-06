import { sectionCopy } from "../constants/sectionCopy";
import Game from "../entities/Game";
import APIClient from "../services/api-client";

export const FALLBACK_RESULT_COUNT = 8;
const FALLBACK_PAGE_SIZE = 20;
const NSFW_PAGE_MULTIPLIER = 4;

const apiClient = new APIClient<Game>("/games");

export interface RankedGenre {
  id: number;
  name: string;
  count: number;
}

export interface GenreSource {
  genres?: { id: number; name: string }[] | null;
}

export function rankGenres(favorites: GenreSource[]): RankedGenre[] {
  const counts = new Map<number, RankedGenre>();

  for (const game of favorites) {
    const seenInGame = new Set<number>();
    for (const genre of game.genres ?? []) {
      if (genre?.id == null || seenInGame.has(genre.id)) continue;
      seenInGame.add(genre.id);

      const existing = counts.get(genre.id);
      if (existing) {
        existing.count += 1;
        continue;
      }

      counts.set(genre.id, {
        id: genre.id,
        name: genre.name ?? "",
        count: 1,
      });
    }
  }

  return [...counts.values()].sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    const byName = a.name.localeCompare(b.name);
    if (byName !== 0) return byName;
    return a.id - b.id;
  });
}

export function selectFallbackGames<T extends { id: number }>(
  favoriteIds: Iterable<number>,
  pools: T[][],
  limit = FALLBACK_RESULT_COUNT
): T[] {
  const picked: T[] = [];
  const seen = new Set(favoriteIds);

  for (const pool of pools) {
    for (const game of pool) {
      if (picked.length >= limit) return picked;
      if (game?.id == null || seen.has(game.id)) continue;
      seen.add(game.id);
      picked.push(game);
    }
  }

  return picked;
}

export async function collectFallbackGames<T extends { id: number }>(
  favoriteIds: Iterable<number>,
  sources: Array<() => Promise<T[]>>,
  limit = FALLBACK_RESULT_COUNT
): Promise<T[]> {
  const pools: T[][] = [];

  for (const source of sources) {
    try {
      pools.push(await source());
    } catch (error) {
      const selected = selectFallbackGames(favoriteIds, pools, limit);
      if (selected.length === 0) throw error;
      return selected;
    }

    const selected = selectFallbackGames(favoriteIds, pools, limit);
    if (selected.length >= limit) return selected;
  }

  return selectFallbackGames(favoriteIds, pools, limit);
}

export function buildFallbackSummary(genreName: string | null): string {
  if (!genreName) return sectionCopy.fallbackSummaryNoGenre;
  return sectionCopy.fallbackSummary(genreName);
}

export interface FallbackRecommendations {
  summary: string;
  games: Game[];
  genreName: string | null;
}

const pageSizeFor = (hideNsfw: boolean) =>
  hideNsfw ? FALLBACK_PAGE_SIZE * NSFW_PAGE_MULTIPLIER : FALLBACK_PAGE_SIZE;

async function fetchGames(
  params: Record<string, string | number>,
  hideNsfw: boolean
): Promise<Game[]> {
  const data = await apiClient.getAll({ params }, { hideNsfw });
  return data.results ?? [];
}

export async function fetchFallbackRecommendations(
  favorites: Game[],
  hideNsfw: boolean
): Promise<FallbackRecommendations> {
  const ranked = rankGenres(favorites);
  const top = ranked[0];
  const second = ranked[1];
  const pageSize = pageSizeFor(hideNsfw);

  const sources: Array<() => Promise<Game[]>> = [];

  if (top) {
    sources.push(() =>
      fetchGames(
        {
          genres: top.id,
          ordering: "-metacritic",
          metacritic: "75,100",
          page_size: pageSize,
        },
        hideNsfw
      )
    );
  }

  if (second) {
    sources.push(() =>
      fetchGames(
        {
          genres: second.id,
          ordering: "-metacritic",
          metacritic: "75,100",
          page_size: pageSize,
        },
        hideNsfw
      )
    );
  }

  sources.push(() =>
    fetchGames(
      {
        ordering: "-metacritic",
        metacritic: "80,100",
        page_size: pageSize,
      },
      hideNsfw
    )
  );

  const games = await collectFallbackGames(
    favorites.map((game) => game.id),
    sources
  );

  return {
    summary: buildFallbackSummary(top?.name ?? null),
    games,
    genreName: top?.name ?? null,
  };
}
