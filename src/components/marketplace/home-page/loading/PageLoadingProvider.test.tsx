import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PageLoadingProvider, usePageLoading } from "./PageLoadingProvider";
import {
  INITIAL_MIN_VISIBLE_MS,
  OVERLAY_EXIT_MS,
  ROUTE_MIN_VISIBLE_MS,
  ROUTE_SHOW_DELAY_MS,
} from "./loading.constants";

type RouterListener = (event: { pathChanged?: boolean }) => void;

const routerMock = vi.hoisted(() => {
  const listeners = new Map<string, Set<RouterListener>>();
  return {
    listeners,
    status: "pending" as "pending" | "idle",
    subscribe(event: string, listener: RouterListener) {
      const set = listeners.get(event) ?? new Set<RouterListener>();
      set.add(listener);
      listeners.set(event, set);
      return () => set.delete(listener);
    },
    emit(event: string, payload: { pathChanged?: boolean } = {}) {
      for (const listener of listeners.get(event) ?? []) listener(payload);
    },
    reset() {
      listeners.clear();
      this.status = "pending";
    },
  };
});

const mockRouter = {
  subscribe: (event: string, listener: RouterListener) => routerMock.subscribe(event, listener),
};

vi.mock("@tanstack/react-router", () => ({
  useRouter: () => mockRouter,
  useRouterState: ({ select }: { select: (state: { status: string }) => unknown }) =>
    select({ status: routerMock.status }),
}));

vi.mock("@/components/marketplace/other-features/logo", () => ({
  Logo: () => <span>TECHFIX UNLOCKER HUB</span>,
}));

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function mount() {
  return render(
    <PageLoadingProvider>
      <main>Homepage</main>
    </PageLoadingProvider>,
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  routerMock.reset();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("PageLoadingProvider", () => {
  it("shows the glass overlay for the initial load and hides it after the minimum", () => {
    mount();
    expect(screen.getByRole("status", { name: "Loading TECHFIX UNLOCKER HUB" })).toBeInTheDocument();
    expect(screen.getByText("Your page is on the way.")).toBeInTheDocument();
    expect(screen.getByText("Homepage")).toBeInTheDocument();

    advance(INITIAL_MIN_VISIBLE_MS - 1);
    expect(screen.getByRole("status", { name: "Loading TECHFIX UNLOCKER HUB" })).toBeInTheDocument();

    advance(1 + OVERLAY_EXIT_MS);
    expect(screen.queryByRole("status", { name: "Loading TECHFIX UNLOCKER HUB" })).toBeNull();
  });

  it("does not flash the overlay for a quick route navigation", () => {
    mount();
    advance(INITIAL_MIN_VISIBLE_MS + OVERLAY_EXIT_MS);

    act(() => routerMock.emit("onBeforeLoad", { pathChanged: true }));
    advance(ROUTE_SHOW_DELAY_MS - 20);
    act(() => routerMock.emit("onResolved"));
    advance(ROUTE_SHOW_DELAY_MS + 600);

    expect(screen.queryByRole("status", { name: "Loading TECHFIX UNLOCKER HUB" })).toBeNull();
  });

  it("shows the overlay for a slow route navigation and releases it on completion", () => {
    mount();
    advance(INITIAL_MIN_VISIBLE_MS + OVERLAY_EXIT_MS);

    act(() => routerMock.emit("onBeforeLoad", { pathChanged: true }));
    advance(ROUTE_SHOW_DELAY_MS + 10);
    expect(screen.getByRole("status", { name: "Loading TECHFIX UNLOCKER HUB" })).toBeInTheDocument();

    act(() => routerMock.emit("onResolved"));
    advance(ROUTE_MIN_VISIBLE_MS - 60);
    expect(screen.getByRole("status", { name: "Loading TECHFIX UNLOCKER HUB" })).toBeInTheDocument();

    advance(100 + OVERLAY_EXIT_MS);
    expect(screen.queryByRole("status", { name: "Loading TECHFIX UNLOCKER HUB" })).toBeNull();
  });

  it("ignores search-only updates that do not change the path", () => {
    mount();
    advance(INITIAL_MIN_VISIBLE_MS + OVERLAY_EXIT_MS);

    act(() => routerMock.emit("onBeforeLoad", { pathChanged: false }));
    advance(ROUTE_SHOW_DELAY_MS + 100);

    expect(screen.queryByRole("status", { name: "Loading TECHFIX UNLOCKER HUB" })).toBeNull();
  });

  it("shows the offline message with a retry action and recovers on the online event", () => {
    mount();

    act(() => {
      window.dispatchEvent(new Event("offline"));
    });
    expect(
      screen.getByText("No internet connection. Check your network and try again."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new Event("online"));
    });
    expect(screen.getByText("Connection restored. Finishing loading...")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("supports manual loading with a failsafe release", () => {
    function ManualTrigger() {
      const { beginLoading, endLoading } = usePageLoading();
      return (
        <>
          <button type="button" onClick={() => beginLoading()}>
            Begin
          </button>
          <button type="button" onClick={() => endLoading()}>
            End
          </button>
        </>
      );
    }

    render(
      <PageLoadingProvider>
        <ManualTrigger />
      </PageLoadingProvider>,
    );
    advance(INITIAL_MIN_VISIBLE_MS + OVERLAY_EXIT_MS);
    expect(screen.queryByRole("status", { name: "Loading TECHFIX UNLOCKER HUB" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Begin" }));
    expect(screen.getByRole("status", { name: "Loading TECHFIX UNLOCKER HUB" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "End" }));
    advance(OVERLAY_EXIT_MS);
    expect(screen.queryByRole("status", { name: "Loading TECHFIX UNLOCKER HUB" })).toBeNull();
  });
});
