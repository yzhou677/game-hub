import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React, { useState } from "react";
import { vi } from "vitest";
import SortSelector from "../../src/components/SortSelector";
import { sortOrders } from "../../src/constants/sortOrders";
import AllProviders from "../AllProviders";

describe("SortSelector", () => {
  const renderComponent = (value = "") => {
    render(<SortSelector value={value} onChange={vi.fn()} />, {
      wrapper: AllProviders,
    });
  };

  it("should render default button label when no order is selected", () => {
    renderComponent();

    expect(
      screen.getByRole("button", { name: /order by: relevance/i })
    ).toBeInTheDocument();
  });

  it("should render a list of orders", async () => {
    renderComponent();

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /order by/i }));

    for (const orderItem of sortOrders) {
      expect(
        await screen.findByRole("menuitem", { name: orderItem.label })
      ).toBeInTheDocument();
    }
  });

  it("should render menu button label as selected menu item", async () => {
    render(<SortSelectorHarness />, { wrapper: AllProviders });

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /order by/i }));
    await user.click(
      await screen.findByRole("menuitem", { name: sortOrders[1].label })
    );

    expect(
      screen.getByRole("button", { name: new RegExp(sortOrders[1].label, "i") })
    ).toBeInTheDocument();
  });
});

const SortSelectorHarness = () => {
  const [value, setValue] = useState("");
  return <SortSelector value={value} onChange={setValue} />;
};
