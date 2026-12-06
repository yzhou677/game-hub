import "@testing-library/jest-dom";
import {
  render,
  screen,
  waitForElementToBeRemoved,
} from "@testing-library/react";
import { HttpResponse, http } from "msw";
import React from "react";
import { MemoryRouter } from "react-router-dom";
import * as ReactRouterDom from "react-router-dom";
import { vi } from "vitest";
import GameDetailPage from "../../src/pages/GameDetailPage";
import AllProviders from "../AllProviders";
import Game, {
  createGame,
  createGenre,
  createParentPlatform,
  createPublisher,
} from "../mocks/db";
import { server } from "../mocks/server";
import { simulateDelay, simulateError } from "../utils";

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useParams: vi.fn(),
  };
});

describe("GameDetailPage", () => {
  let game: Game;
  let slug: string;

  beforeAll(() => {
    game = createGame(
      [createGenre()],
      [createPublisher()],
      [createParentPlatform()]
    );
    slug = game.slug;
  });

  const renderComponent = () => {
    vi.spyOn(ReactRouterDom, "useParams").mockReturnValue({ slug: slug });
    render(<GameDetailPage />, { wrapper: AllProviders });

    const getLoadingSkeleton = () =>
      screen.getByRole("status", { name: "Loading" });
    return {
      getLoadingSkeleton,
    };
  };

  it("should render a loading spinner when fetching game details", () => {
    simulateDelay("https://api.rawg.io/api/games/" + slug);

    const { getLoadingSkeleton } = renderComponent();

    expect(getLoadingSkeleton()).toBeInTheDocument();
  });

  it("should show an inline error when fetching game details fails", async () => {
    simulateError("https://api.rawg.io/api/games/" + slug);
    vi.spyOn(ReactRouterDom, "useParams").mockReturnValue({ slug: slug });
    render(<GameDetailPage />, { wrapper: AllProviders });

    expect(await screen.findByText(/couldn't load this game/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /try again/i })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /oops/i })).not.toBeInTheDocument();
  });

  it("should show game not found inside the page when RAWG returns 404", async () => {
    server.use(
      http.get("https://api.rawg.io/api/games/" + slug, () => {
        return HttpResponse.json({ detail: "Not found." }, { status: 404 });
      })
    );
    vi.spyOn(ReactRouterDom, "useParams").mockReturnValue({ slug: slug });
    render(
      <MemoryRouter>
        <GameDetailPage />
      </MemoryRouter>,
      { wrapper: AllProviders }
    );

    expect(
      await screen.findByRole("heading", { name: /game not found/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /home/i })).toHaveAttribute("href", "/");
    expect(screen.queryByRole("heading", { name: /oops/i })).not.toBeInTheDocument();
  });

  it("should render heading, description and attributes", async () => {
    const { getLoadingSkeleton } = renderComponent();

    await waitForElementToBeRemoved(getLoadingSkeleton);

    expect(
      screen.getByRole("heading", {
        name: new RegExp(game.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"),
      })
    ).toBeInTheDocument();
    expect(screen.getByText(game.description_raw)).toBeInTheDocument();
    expect(screen.getByText(/platforms/i)).toBeInTheDocument();
    expect(
      screen.getByText(game.parent_platforms[0].platform.name)
    ).toBeInTheDocument();
    expect(screen.getByText(/metascore/i)).toBeInTheDocument();
    expect(screen.getByText(game.metacritic)).toBeInTheDocument();
    expect(screen.getByText(/genres/i)).toBeInTheDocument();
    expect(screen.getByText(game.genres[0].name)).toBeInTheDocument();
    expect(screen.getByText(game.publishers[0].name)).toBeInTheDocument();
  });
});
