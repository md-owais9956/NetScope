import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { Sidebar } from "./Sidebar";
import { NAV_ITEMS } from "@/lib/navigation";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

describe("Sidebar", () => {
  it("lists every dashboard section", () => {
    render(<Sidebar />);
    for (const item of NAV_ITEMS) {
      expect(screen.getByText(item.label)).toBeInTheDocument();
    }
  });

  it("links only to available sections and marks the current page", () => {
    render(<Sidebar />);
    const links = screen.getAllByRole("link");
    const available = NAV_ITEMS.filter((i) => i.milestone === null);
    expect(links).toHaveLength(available.length);
    expect(screen.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
  });

  it("renders unavailable sections as disabled, non-interactive text", () => {
    render(<Sidebar />);
    const devices = screen.getByText("Devices").closest("[aria-disabled]");
    expect(devices).toHaveAttribute("aria-disabled", "true");
    expect(devices?.tagName).toBe("SPAN");
    expect(screen.queryByRole("button")).toBeNull();
  });
});
