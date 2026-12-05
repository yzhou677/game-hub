import { render, screen } from "@testing-library/react";
import type { User } from "firebase/auth";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { useAuthStore } from "../../src/authstore";
import Game from "../../src/entities/Game";
import HomePage from "../../src/pages/HomePage";
import AllProviders from "../AllProviders";

const favoritesState = vi.hoisted(() => ({
  list: [] as Game[],
}));

vi.mock("../../src/hooks/useFavorites", () => ({
  default: () => ({
    data: favoritesState.list,
    isLoading: false,
    error: null,
  }),
}));

vi.mock("../../src/hooks/useGamesDisplay", () => ({
  default: () => ({
    data: undefined,
    isLoading: true,
    error: null,
    refetch: vi.fn(),
  }),
}));

vi.mock("../../src/components/HomeRecommendationsSection", async () => {
  const React = await import("react");
  let nextId = 0;

  return {
    default: function MockRecommendations() {
      const [id] = React.useState(() => {
        nextId += 1;
        return nextId;
      });
      return React.createElement(
        "div",
        { "data-testid": "recs-instance" },
        String(id)
      );
    },
  };
});

const favorite = (id: number) => ({ id }) as Game;

describe("HomePage recommendation key", () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: { uid: "u1", email: "yzhou677@gmail.com" } as User,
      initializing: false,
    });
  });

  afterEach(() => {
    useAuthStore.setState({ user: null, initializing: true });
  });

  it("remounts the recommendations section only when the favorite ids change", () => {
    favoritesState.list = [favorite(2), favorite(1)];
    const { rerender } = render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
      { wrapper: AllProviders }
    );

    expect(screen.getByTestId("recs-instance")).toHaveTextContent("1");

    favoritesState.list = [favorite(1), favorite(2)];
    rerender(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );
    expect(screen.getByTestId("recs-instance")).toHaveTextContent("1");

    favoritesState.list = [favorite(9)];
    rerender(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );
    expect(screen.getByTestId("recs-instance")).toHaveTextContent("2");
  });
});
