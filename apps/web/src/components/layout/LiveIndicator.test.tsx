import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LiveIndicator } from "./LiveIndicator";

/** Minimal controllable WebSocket stand-in. */
class FakeSocket {
  static instances: FakeSocket[] = [];
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;
  onmessage: ((e: MessageEvent) => void) | null = null;
  closed = false;
  constructor(readonly url: string) {
    FakeSocket.instances.push(this);
  }
  close() {
    this.closed = true;
  }
}

beforeEach(() => {
  FakeSocket.instances = [];
  vi.useFakeTimers();
  vi.stubGlobal("WebSocket", FakeSocket);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("LiveIndicator", () => {
  it("goes connecting → connected → offline → reconnecting", () => {
    render(<LiveIndicator />);
    expect(screen.getByText("Connecting…")).toBeInTheDocument();
    expect(FakeSocket.instances[0]?.url).toBe("ws://127.0.0.1:8000/ws/live");

    act(() => FakeSocket.instances[0]?.onopen?.());
    expect(screen.getByText("Live channel connected")).toBeInTheDocument();

    act(() => FakeSocket.instances[0]?.onclose?.());
    expect(screen.getByText("Live channel offline")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(FakeSocket.instances).toHaveLength(2);
  });

  it("closes the socket on unmount", () => {
    const { unmount } = render(<LiveIndicator />);
    unmount();
    expect(FakeSocket.instances[0]?.closed).toBe(true);
  });
});
