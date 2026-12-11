import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Overview } from "./Overview";
import { degradedHealthFixture, healthFixture, jsonResponse } from "@/test/fixtures";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Overview", () => {
  it("shows a loading state, then healthy component details", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(healthFixture())));
    render(<Overview />);

    expect(screen.getByRole("status")).toHaveTextContent("Checking system status");

    const engine = await screen.findByRole("region", { name: "Capture engine" });
    expect(within(engine).getByText("clang 22.1.8 · C++20")).toBeInTheDocument();
    expect(within(engine).getAllByText("Not in this build")).toHaveLength(2);
    expect(screen.getByText("All components healthy")).toBeInTheDocument();
  });

  it("does not show live capture as supported just because an SDK is linked", async () => {
    const health = healthFixture();
    const info = health.components.engine.info!;
    info.capabilities = { pcap_backend: "npcap", live_capture: false, offline_capture: false };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(health)));
    render(<Overview />);

    const engine = await screen.findByRole("region", { name: "Capture engine" });
    expect(within(engine).getByText("npcap")).toBeInTheDocument();
    expect(within(engine).queryByText("Supported")).toBeNull();
  });

  it("explains a missing engine instead of hiding it", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(degradedHealthFixture())));
    render(<Overview />);

    const engine = await screen.findByRole("region", { name: "Capture engine" });
    expect(within(engine).getByText(/Engine not found/)).toBeInTheDocument();
    expect(within(engine).getByText(/NETSCOPE_ENGINE_PATH/)).toBeInTheDocument();
    expect(screen.getByText("Degraded: capture engine unavailable")).toBeInTheDocument();
  });

  it("shows an error state when the API is unreachable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    render(<Overview />);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Backend unavailable");
    expect(alert).toHaveTextContent("Cannot reach the NetScope API");
  });

  it("always shows the honest empty state and no fake traffic numbers", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(healthFixture())));
    render(<Overview />);

    const traffic = screen.getByRole("region", { name: "Traffic" });
    expect(within(traffic).getByText("No capture data has been collected.")).toBeInTheDocument();
    expect(within(traffic).queryByText(/Mbps|packets\/s/i)).toBeNull();
    // Let the pending health request settle so no state update escapes act().
    await screen.findByRole("region", { name: "Capture engine" });
  });

  it("refresh button re-fetches health", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(healthFixture()));
    vi.stubGlobal("fetch", fetchMock);
    render(<Overview />);
    await screen.findByRole("region", { name: "Capture engine" });

    await userEvent.click(screen.getByRole("button", { name: "Refresh status" }));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
