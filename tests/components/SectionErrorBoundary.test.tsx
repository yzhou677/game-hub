import { render, screen } from "@testing-library/react";
import { vi } from "vitest";
import SectionErrorBoundary from "../../src/components/SectionErrorBoundary";
import AllProviders from "../AllProviders";

const Boom = () => {
  throw new Error("boom");
};

describe("SectionErrorBoundary", () => {
  it("renders SectionError for a thrown child and leaves a sibling section up", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <>
        <SectionErrorBoundary>
          <Boom />
        </SectionErrorBoundary>
        <p>sibling ok</p>
      </>,
      { wrapper: AllProviders }
    );

    expect(screen.getByText("Couldn't load these games.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /try again/i })).toBeInTheDocument();
    expect(screen.getByText("sibling ok")).toBeInTheDocument();

    consoleError.mockRestore();
  });
});
