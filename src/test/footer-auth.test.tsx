import type { AnchorHTMLAttributes, ReactNode } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Footer } from "@/components/marketplace/home-page/footer";
import { SessionProvider } from "@/components/marketplace/login/session";
import { askAssistant } from "@/lib/assistant.functions";

const auth = vi.hoisted(() => ({
  listener: null as null | ((event: string, session: unknown) => void),
  getUser: vi.fn(),
  unsubscribe: vi.fn(),
}));
const router = vi.hoisted(() => ({ invalidate: vi.fn(), navigate: vi.fn() }));
const queryClient = vi.hoisted(() => ({
  invalidateQueries: vi.fn(),
  cancelQueries: vi.fn(),
  clear: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getUser: auth.getUser,
      onAuthStateChange: (listener: typeof auth.listener) => {
        auth.listener = listener;
        return { data: { subscription: { unsubscribe: auth.unsubscribe } } };
      },
    },
  },
}));
type MockLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  to: string;
  params?: { policy?: string };
  search?: unknown;
  children?: ReactNode;
};
vi.mock("@tanstack/react-router", () => ({
  useRouter: () => router,
  Link: ({ to, params, search, children, ...props }: MockLinkProps) => {
    void search;
    return (
      <a href={params?.policy ? to.replace("$policy", params.policy) : to} {...props}>
        {children}
      </a>
    );
  },
}));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => queryClient,
  useQuery: () => ({ data: undefined }),
}));
vi.mock("@/lib/queries", () => ({ accountQuery: {} }));
vi.mock("@/components/marketplace/other-features/logo", () => ({ Logo: () => null }));
vi.mock("@/components/marketplace/other-features/product-art", () => ({ ProductArt: () => null }));
vi.mock("@/components/marketplace/login/auth-dialog", () => ({ AuthDialog: () => null }));
vi.mock("@/components/marketplace/home-page/footer/ToolDock", () => ({ ToolDock: () => null }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/assistant.functions", () => ({ askAssistant: vi.fn() }));
vi.mock("@/components/marketplace/other-features/market-provider", () => ({
  useMarket: () => ({ market: { name: "Tanzania", currency: "TZS" } }),
}));
vi.mock("@/components/marketplace/other-features/country-selector", () => ({ MarketSelector: () => null }));
vi.mock("@/components/marketplace/other-features/language-select", () => ({ LanguageSelect: () => null }));
vi.mock("@/components/ui/button", () => ({ Button: () => null }));

const user = { id: "footer-test-user", email: "footer-test@example.com" };
function mount() {
  return render(
    <SessionProvider>
      <Footer />
    </SessionProvider>,
  );
}
function emit(event: string, currentUser: typeof user | null) {
  act(() => auth.listener?.(event, currentUser ? { user: currentUser } : null));
}
function quickAccess() {
  return within(screen.getByRole("navigation", { name: "Quick access" }));
}
function expectGuest() {
  expect(quickAccess().getByRole("link", { name: "Login" })).toHaveAttribute("href", "/auth");
  expect(quickAccess().getByRole("link", { name: "Register" })).toHaveAttribute(
    "href",
    "/register",
  );
  expect(screen.queryByRole("navigation", { name: "Account" })).not.toBeInTheDocument();
  const whatsapp = screen.getByRole("link", { name: "Chat on WhatsApp" });
  expect(whatsapp).toHaveAttribute("href", "https://wa.me/255772940535");
  expect(screen.queryByRole("button", { name: "Open help menu" })).not.toBeInTheDocument();
}
function expectAccount() {
  const account = within(screen.getByRole("navigation", { name: "Account" }));
  expect(
    account.getAllByRole("link").map((link) => [link.textContent, link.getAttribute("href")]),
  ).toEqual([
    ["Dashboard", "/dashboard"],
    ["Add balance", "/wallet"],
    ["My orders", "/orders"],
    ["My transactions", "/transactions"],
  ]);
  expect(quickAccess().queryByRole("link", { name: "Login" })).not.toBeInTheDocument();
  expect(quickAccess().queryByRole("link", { name: "Register" })).not.toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Chat on WhatsApp" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Open help menu" })).toHaveAttribute(
    "aria-expanded",
    "false",
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  auth.listener = null;
  auth.getUser.mockResolvedValue({ data: { user: null } });
  window.sessionStorage.clear();
});
afterEach(cleanup);

describe("Footer follows the existing authentication session", () => {
  it("shows guest links and WhatsApp for a signed-out visitor", async () => {
    mount();
    await waitFor(expectGuest);
  });
  it("shows the four account links and the AI assistant after login", async () => {
    mount();
    await waitFor(expectGuest);
    emit("SIGNED_IN", user);
    expectAccount();
  });
  it("restores guest links and WhatsApp after logout", async () => {
    auth.getUser.mockResolvedValue({ data: { user } });
    mount();
    await waitFor(expectAccount);
    emit("SIGNED_OUT", null);
    expectGuest();
  });
  it("restores the signed-in footer on refresh using the existing getUser check", async () => {
    auth.getUser.mockResolvedValue({ data: { user } });
    const view = mount();
    await waitFor(expectAccount);
    view.unmount();
    mount();
    await waitFor(expectAccount);
    expect(auth.getUser).toHaveBeenCalledTimes(2);
  });
  it("restores the signed-out footer on refresh", async () => {
    const view = mount();
    await waitFor(expectGuest);
    view.unmount();
    mount();
    await waitFor(expectGuest);
    expect(auth.getUser).toHaveBeenCalledTimes(2);
  });
  it("opens the assistant panel and calls the existing askAssistant server function", async () => {
    vi.mocked(askAssistant).mockResolvedValue({ reply: "Test reply", suggestions: [], mode: "guide" });
    auth.getUser.mockResolvedValue({ data: { user } });
    mount();
    fireEvent.click(await screen.findByRole("button", { name: "Open help menu" }));
    fireEvent.click(screen.getByRole("button", { name: /AI assistant/ }));
    fireEvent.click(screen.getByRole("button", { name: /Track my order/ }));
    await waitFor(() =>
      expect(askAssistant).toHaveBeenCalledWith({
        data: { message: "Where is my latest order?" },
      }),
    );
    expect(await screen.findByText("Test reply")).toBeInTheDocument();
  });
  it("does not flash guest controls while the existing session is loading", async () => {
    let finish!: (result: { data: { user: typeof user } }) => void;
    auth.getUser.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    mount();
    expect(quickAccess().queryByRole("link", { name: "Login" })).not.toBeInTheDocument();
    expect(quickAccess().queryByRole("link", { name: "Register" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Chat on WhatsApp" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Open help menu" })).not.toBeInTheDocument();
    await act(async () => finish({ data: { user } }));
    expectAccount();
  });
});
