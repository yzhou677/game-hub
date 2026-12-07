import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { User } from "firebase/auth";
import { PropsWithChildren } from "react";
import { vi } from "vitest";
import { useAuthStore } from "../../src/authstore";
import useRecommendations, {
  RecommendFavorite,
} from "../../src/hooks/useRecommendations";

const post = vi.hoisted(() => vi.fn());

vi.mock("axios", () => ({
  default: {
    create: () => ({
      post,
      interceptors: {
        request: { use: vi.fn() },
      },
    }),
    isAxiosError: () => false,
  },
}));

const favorite = (
  name: string,
  genres: { id: number; name: string }[] = []
): RecommendFavorite => ({ name, genres });

const renderRecommendations = (favorites: RecommendFavorite[]) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );

  return {
    client,
    ...renderHook(() => useRecommendations(favorites), { wrapper }),
  };
};

describe("useRecommendations", () => {
  beforeEach(() => {
    post.mockReset();
    post.mockResolvedValue({ data: { summary: "", recommendations: [] } });
    useAuthStore.setState({
      user: { uid: "user-1" } as User,
      initializing: false,
    });
  });

  afterEach(() => {
    useAuthStore.setState({ user: null, initializing: false });
  });

  it("sends the top 2 genres in rank order and keeps them out of the query key", async () => {
    const favorites = [
      favorite("Hades", [
        { id: 1, name: "Action" },
        { id: 2, name: "RPG" },
      ]),
      favorite("Celeste", [{ id: 1, name: "Action" }]),
      favorite("Portal", [{ id: 3, name: "Shooter" }]),
    ];
    const { client } = renderRecommendations(favorites);

    await waitFor(() => {
      expect(post).toHaveBeenCalledWith("/recommend", {
        favorites: ["Hades", "Celeste", "Portal"],
        topGenres: ["Action", "RPG"],
      });
    });

    expect(client.getQueryCache().getAll()[0]?.queryKey).toEqual([
      "recommendations",
      "user-1",
      JSON.stringify(["Celeste", "Hades", "Portal"]),
    ]);
  });

  it("omits topGenres when the favorites have no genres", async () => {
    renderRecommendations([favorite("Hades")]);

    await waitFor(() => {
      expect(post).toHaveBeenCalledWith("/recommend", {
        favorites: ["Hades"],
      });
    });

    expect(post.mock.calls[0][1]).not.toHaveProperty("topGenres");
  });
});
