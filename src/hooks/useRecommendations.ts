import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "../authstore";
import { RecommendationResponse } from "../entities/RecommendedGame";
import { RecommendError } from "../services/recommend-error";
import recommendationClient from "../services/recommendation-service";
import { GenreSource, rankGenres } from "../utils/fallbackRecommendations";

export interface RecommendFavorite extends GenreSource {
    name: string;
}

const useRecommendations = (favorites: RecommendFavorite[]) => {
    const user = useAuthStore((s) => s.user);
    const names = favorites.map((game) => game.name);
    const stableKey = JSON.stringify([...names].sort());
    const topGenres = rankGenres(favorites)
        .slice(0, 2)
        .map((genre) => genre.name);

    return useQuery<RecommendationResponse, RecommendError>({
        queryKey: ["recommendations", user?.uid, stableKey],
        queryFn: async () => {
            if (!user || !names.length)
                return { summary: "", recommendations: [] };

            const res = await recommendationClient.recommend(names, topGenres);
            return res;
        },
        enabled: !!user && favorites.length > 0,
        staleTime: Infinity,
        cacheTime: Infinity,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        refetchOnMount: false,
        retry: false,
    });
}

export default useRecommendations;