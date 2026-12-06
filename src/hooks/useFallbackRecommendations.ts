import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useAuthStore } from "../authstore";
import Game from "../entities/Game";
import { useSettingsStore } from "../settingsstore";
import {
  FallbackRecommendations,
  fetchFallbackRecommendations,
} from "../utils/fallbackRecommendations";

const TEN_MINUTES = 10 * 60 * 1000;

const useFallbackRecommendations = (favorites: Game[], enabled: boolean) => {
  const uid = useAuthStore((s) => s.user?.uid);
  const hideNsfw = useSettingsStore((s) => s.hideNsfw);

  const favoriteIds = useMemo(
    () => favorites.map((game) => game.id).slice().sort((a, b) => a - b),
    [favorites]
  );

  return useQuery<FallbackRecommendations, Error>({
    queryKey: ["fallbackRecommendations", uid, favoriteIds, hideNsfw],
    queryFn: () => fetchFallbackRecommendations(favorites, hideNsfw),
    enabled: enabled && favoriteIds.length > 0,
    staleTime: TEN_MINUTES,
    cacheTime: TEN_MINUTES,
    refetchOnWindowFocus: false,
  });
};

export default useFallbackRecommendations;
