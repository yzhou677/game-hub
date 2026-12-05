import { useQuery, useQueryClient } from "@tanstack/react-query";
import APIClient from "../services/api-client";
import Game from "../entities/Game";
import { isNotFoundError } from "../utils/isNotFoundError";

const apiClient = new APIClient<Game>("/games");

const useGame = (slug: string) => {
  const queryClient = useQueryClient();
  const defaultRetry = queryClient.getDefaultOptions().queries?.retry;

  return useQuery({
    queryKey: ["games", slug],
    queryFn: () => apiClient.get(slug),
    retry: (failureCount, error) => {
      if (isNotFoundError(error)) return false;
      if (typeof defaultRetry === "function") return defaultRetry(failureCount, error);
      if (typeof defaultRetry === "number") return failureCount < defaultRetry;
      if (defaultRetry === false) return false;
      return failureCount < 3;
    },
  });
};

export default useGame;
