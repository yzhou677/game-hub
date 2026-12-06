import "@testing-library/jest-dom";
import { cleanup, render, screen } from "@testing-library/react";
import type { User } from "firebase/auth";
import React from "react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { useAuthStore } from "../../src/authstore";
import Game from "../../src/entities/Game";
import HomePage from "../../src/pages/HomePage";
import AllProviders from "../AllProviders";
import {
  cleanDB,
  createGame,
  createGenre,
  createParentPlatform,
  createPublisher,
} from "../mocks/db";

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

describe("HomePage", () => {
  const games: Game[] = [];

  beforeAll(() => {
    for (let i = 0; i < 8; i++) {
      games.push(
        createGame(
          [createGenre()],
          [createPublisher()],
          [createParentPlatform()]
        )
      );
    }
  });

  afterAll(() => {
    games.forEach((game) => {
      cleanDB(game.id);
    });
  });

  beforeEach(() => {
    favoritesState.list = [];
    useAuthStore.setState({ user: null, initializing: false });
  });

  afterEach(() => {
    cleanup();
    useAuthStore.setState({ user: null, initializing: false });
  });

  const renderComponent = () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
      { wrapper: AllProviders }
    );
  };

  it("should render the home sections and games", async () => {
    renderComponent();

    expect(
      await screen.findByRole("heading", { name: /featured games/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /new releases this month/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /all-time top 100/i })
    ).toBeInTheDocument();
    const gameLinks = await screen.findAllByRole("link", {
      name: new RegExp(
        games[0].name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      ),
    });
    expect(gameLinks.length).toBeGreaterThan(0);
    expect(
      screen.queryByRole("heading", { name: /recommended for you/i })
    ).not.toBeInTheDocument();
  });

  it("should render recommendations when the owner has favorites", async () => {
    favoritesState.list = [games[0]];
    useAuthStore.setState({
      user: { email: "yzhou677@gmail.com" } as User,
      initializing: false,
    });

    renderComponent();

    expect(
      await screen.findByRole("heading", { name: /recommended for you/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /new releases this month/i })
    ).toBeInTheDocument();
  });

  it("should keep the home lists when recommendations are hidden", async () => {
    renderComponent();

    expect(
      await screen.findByRole("heading", { name: /all-time top 100/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^platforms$/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /order by/i })
    ).not.toBeInTheDocument();
  });
});
