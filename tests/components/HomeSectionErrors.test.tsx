import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ReactElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import HomeDisplayGamesList from "../../src/components/HomeDisplayGamesList";
import HomeGamesCarousel from "../../src/components/HomeGamesCarousel";
import AllProviders from "../AllProviders";

const display = vi.hoisted(() => ({
  error: null as Error | null,
  refetch: vi.fn(),
  isLoading: false,
  data: undefined as undefined,
}));

vi.mock("../../src/hooks/useGamesDisplay", () => ({
  default: () => display,
}));

const renderInApp = (ui: ReactElement) =>
  render(<MemoryRouter>{ui}</MemoryRouter>, { wrapper: AllProviders });

describe("home section errors", () => {
  beforeEach(() => {
    display.error = new Error("rawg down");
    display.refetch.mockReset();
    display.isLoading = false;
    display.data = undefined;
  });

  it("keeps the carousel heading and retries from Try again", async () => {
    const user = userEvent.setup();
    renderInApp(<HomeGamesCarousel />);

    expect(
      screen.getByRole("heading", { name: "Featured Games" })
    ).toBeInTheDocument();
    expect(screen.getByText("Couldn't load these games.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /try again/i }));
    expect(display.refetch).toHaveBeenCalledTimes(1);
  });

  it("keeps the list heading and retries from Try again", async () => {
    const user = userEvent.setup();
    renderInApp(<HomeDisplayGamesList displayMode="releasedThisMonth" />);

    expect(
      screen.getByRole("heading", { name: "New Releases This Month" })
    ).toBeInTheDocument();
    expect(screen.getByText("Couldn't load these games.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /try again/i }));
    expect(display.refetch).toHaveBeenCalledTimes(1);
  });
});
