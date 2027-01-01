import { useEffect, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ChevronDown,
  Gift,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  ShieldCheck,
  Sun,
  UserPlus,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/marketplace/other-features/logo";
import { useSession } from "@/components/marketplace/login/session";
import { accountLinks } from "@/components/marketplace/dashboard/account-layout";
import { categories, money } from "@/lib/marketplace";
import { accountQuery } from "@/lib/queries";
import { ProductArt } from "@/components/marketplace/other-features/product-art";
import { AuthDialog } from "@/components/marketplace/login/auth-dialog";
import { useMarket } from "@/components/marketplace/other-features/market-provider";
import { MarketSelector } from "@/components/marketplace/other-features/country-selector";
import { LanguageSelect } from "@/components/marketplace/other-features/language-select";
import { categoryIcon } from "@/components/marketplace/home-page/category-icons";
import { CustomerHeader } from "@/components/marketplace/customer-navigation";
import { useTheme } from "@/components/marketplace/theme";
import styles from "./Header.module.css";

/** Pages that use the authenticated customer header. The public home page keeps
 * its existing header, both for guests and signed-in customers. */
function isCustomerPage(pathname: string) {
  if (!pathname || pathname === "/") return false;
  return ![
    "/auth",
    "/register",
    "/forgot-password",
    "/reset-password",
    "/icloud-checker",
    "/admin",
    "/legal",
  ].some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

const drawerTools = ["TSM", "UnlockTool", "Chimera", "Phoenix"];

export function Header() {
  const { user, signOut } = useSession();
  const { market } = useMarket();
  const { data } = useQuery({ ...accountQuery, enabled: !!user });
  const [drawer, setDrawer] = useState(false);
  const [account, setAccount] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register" | null>(null);
  const { dark, toggleTheme } = useTheme();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const showCustomerHeader = !!user && isCustomerPage(pathname);
  const [scrolled, setScrolled] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    document.body.classList.toggle("customer-session", showCustomerHeader);
    return () => {
      document.body.classList.remove("customer-session");
    };
  }, [showCustomerHeader]);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 18);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  // The compact bottom bar on phones reuses this header's auth dialog and theme
  // switch instead of mounting a second copy of either.
  useEffect(() => {
    function onAuth(event: Event) {
      const mode = (event as CustomEvent<"login" | "register">).detail;
      if (mode === "login" || mode === "register") openAuth(mode);
    }
    window.addEventListener("tfx:auth", onAuth);
    return () => {
      window.removeEventListener("tfx:auth", onAuth);
    };
  }, []);
  useEffect(() => {
    if (!drawer) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function close(event: KeyboardEvent) {
      if (event.key === "Escape") setDrawer(false);
    }
    window.addEventListener("keydown", close);
    return () => {
      document.body.style.overflow = old;
      window.removeEventListener("keydown", close);
    };
  }, [drawer]);
  useEffect(() => {
    if (!account) return;
    function outside(event: PointerEvent) {
      if (!accountRef.current?.contains(event.target as Node)) setAccount(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") setAccount(false);
    }
    document.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", escape);
    };
  }, [account]);

  function openAuth(mode: "login" | "register") {
    setDrawer(false);
    setAccount(false);
    setAuthMode(mode);
  }

  // Authenticated customer pages share the reference header and account menu.
  // The public home page keeps the original header unchanged.
  if (showCustomerHeader) return <CustomerHeader />;

  return (
    <>
      <div className="topbar">
        <div className="container">
          <span>
            <i className="status-dot" /> Professional GSM services. Worldwide.
          </span>
          <span className="topbar-right">
            <ShieldCheck size={11} /> Secure orders<span> • </span>
            <Link to="/support">
              Need help? Contact support
              <ArrowRight size={11} />
            </Link>
          </span>
        </div>
      </div>
      <motion.header
        className={`navbar ${scrolled ? "navbar-scrolled" : ""} ${styles["headerRoot"]}`}
        initial={reduced ? false : { y: -18, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="container nav-inner">
          <Link to="/" aria-label="TECHFIX UNLOCKER HUB home">
            <Logo />
          </Link>
          <nav className="desktop-nav" aria-label="Services">
            {categories.map((category, index) => {
              const Icon = categoryIcon(index);
              if ((category as any).id === "imei") {
                return (
                  <Link
                    key={(category as any).id}
                    to="/imei"
                    className={`nav-category nav-category-${(category as any).id}`}
                  >
                    <Icon />
                    {(category as any).name}
                  </Link>
                );
              }
              if ((category as any).id === "licenses") {
                return (
                  <Link
                    key={(category as any).id}
                    to="/licenses"
                    className={`nav-category nav-category-${(category as any).id}`}
                  >
                    <Icon />
                    {(category as any).name}
                  </Link>
                );
              }
              if ((category as any).id === "rental") {
                return (
                  <Link
                    key={(category as any).id}
                    to="/rental"
                    className={`nav-category nav-category-${(category as any).id}`}
                  >
                    <Icon />
                    {(category as any).name}
                  </Link>
                );
              }
              return (
                <Link
                  key={(category as any).id}
                  to="/services"
                  search={{ category: (category as any).id }}
                  className={`nav-category nav-category-${(category as any).id}`}
                >
                  <Icon />
                  {(category as any).name}
                </Link>
              );
            })}
          </nav>
          <span className="nav-spacer" />
          <div className="nav-actions">
            <LanguageSelect />
            <Button
              className="nav-icon nav-theme"
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              title={dark ? "Light theme" : "Dark theme"}
              aria-label={dark ? "Light theme" : "Dark theme"}
            >
              {dark ? <Sun /> : <Moon />}
            </Button>
            <MarketSelector compact />
            <span className="nav-currency">{market.currency}</span>
            {user && (
              <Button
                asChild
                className="nav-icon nav-referral"
                variant="ghost"
                size="icon"
                title="Referral"
              >
                <Link to="/referral" aria-label="Referral">
                  <Gift />
                </Link>
              </Button>
            )}
            {user ? (
              <div className="account-menu" ref={accountRef}>
                <Button
                  className="outline-dark nav-login"
                  onClick={() => setAccount(!account)}
                  aria-expanded={account}
                  aria-haspopup="menu"
                >
                  <UserRound />
                  <span className="account-name">
                    {data?.profile?.display_name ?? "My account"}
                  </span>
                  <span className="nav-balance">{money(data?.wallet?.available ?? 0)}</span>
                  <ChevronDown />
                </Button>
                <AnimatePresence>
                  {account && (
                    <motion.div
                      className="account-dropdown"
                      role="menu"
                      initial={{ opacity: 0, y: -8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.98 }}
                      transition={{ duration: 0.2 }}
                    >
                      {accountLinks.map(({ to, name, Icon }) => (
                        <Link
                          to={to}
                          key={to}
                          role="menuitem"
                          className={to === "/wallet" ? "account-wallet" : ""}
                          onClick={() => setAccount(false)}
                        >
                          <Icon />
                          {name}
                          {to === "/wallet" && <span>TZS</span>}
                        </Link>
                      ))}
                      {data?.isAdmin && (
                        <Link to="/admin" role="menuitem" onClick={() => setAccount(false)}>
                          <ShieldCheck />
                          Administration
                        </Link>
                      )}
                      <Button
                        variant="ghost"
                        role="menuitem"
                        onClick={() => {
                          setAccount(false);
                          void signOut();
                        }}
                      >
                        <LogOut />
                        Sign out
                      </Button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="guest-actions">
                <Button className="outline-dark nav-login" onClick={() => openAuth("login")}>
                  <UserRound />
                  <span className="nav-label">Login</span>
                </Button>
                <Button className="nav-register" onClick={() => openAuth("register")}>
                  <UserPlus />
                  <span className="nav-label">Register</span>
                </Button>
              </div>
            )}
            <Button
              className="mobile-menu nav-icon"
              variant="ghost"
              size="icon"
              onClick={() => setDrawer(true)}
              aria-label="Open menu"
            >
              <motion.span animate={drawer ? { rotate: 90 } : { rotate: 0 }}>
                <Menu />
              </motion.span>
            </Button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {drawer && (
          <>
            <motion.div
              className="mobile-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawer(false)}
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
              className="mobile-drawer"
              initial={{ x: reduced ? 0 : 440 }}
              animate={{ x: 0 }}
              exit={{ x: reduced ? 0 : 440 }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
            >
              <div className="drawer-circuit" aria-hidden="true">
                <i />
                <i />
              </div>
              <div className="drawer-top">
                <span className="drawer-title">
                  Menu
                  <small>
                    {user
                      ? (data?.profile?.display_name ?? "MY ACCOUNT")
                      : "YOUR GSM SERVICES. FASTER."}
                  </small>
                </span>
                <Button
                  autoFocus
                  variant="outline"
                  size="icon"
                  onClick={() => setDrawer(false)}
                  aria-label="Close menu"
                >
                  <X />
                </Button>
              </div>
              {user && (
                <div className="drawer-balance">
                  <Wallet />
                  <div>
                    <span>AVAILABLE BALANCE</span>
                    <strong>{money(data?.wallet?.available ?? 0)}</strong>
                  </div>
                  {(data?.wallet?.available ?? 0) < 10000 && (
                    <em className="drawer-low">Low balance</em>
                  )}
                </div>
              )}
              <div className="drawer-services">
                <h4>SERVICES</h4>
                {categories.map((category, index) => {
                  const Icon = categoryIcon(index);
                  if ((category as any).id === "imei") {
                    return (
                      <Link to="/imei" key={(category as any).id} onClick={() => setDrawer(false)}>
                        <span className="drawer-service-icon">
                          <Icon />
                        </span>
                        <span>{(category as any).name}</span>
                        <ArrowRight />
                      </Link>
                    );
                  }
                  if ((category as any).id === "licenses") {
                    return (
                      <Link
                        to="/licenses"
                        key={(category as any).id}
                        onClick={() => setDrawer(false)}
                      >
                        <span className="drawer-service-icon">
                          <Icon />
                        </span>
                        <span>{(category as any).name}</span>
                        <ArrowRight />
                      </Link>
                    );
                  }
                  if ((category as any).id === "rental") {
                    return (
                      <Link
                        to="/rental"
                        key={(category as any).id}
                        onClick={() => setDrawer(false)}
                      >
                        <span className="drawer-service-icon">
                          <Icon />
                        </span>
                        <span>{(category as any).name}</span>
                        <ArrowRight />
                      </Link>
                    );
                  }
                  return (
                    <Link
                      to="/services"
                      search={{ category: (category as any).id }}
                      key={(category as any).id}
                      onClick={() => setDrawer(false)}
                    >
                      <span className="drawer-service-icon">
                        <Icon />
                      </span>
                      <span>{(category as any).name}</span>
                      <ArrowRight />
                    </Link>
                  );
                })}
              </div>
              <div className="drawer-tool-cloud" aria-label="Popular GSM tools">
                {drawerTools.map((tool, index) => (
                  <Link
                    to="/services"
                    search={{ q: tool }}
                    key={tool}
                    onClick={() => setDrawer(false)}
                    className={`drawer-tool drawer-tool-${index + 1}`}
                  >
                    <ProductArt brand={tool} small />
                    <span>{tool === "TSM" ? "TSM Tool" : tool}</span>
                  </Link>
                ))}
              </div>
              <Link className="drawer-support" to="/support" onClick={() => setDrawer(false)}>
                <span className="drawer-support-icon">
                  <MessageCircle />
                </span>
                <span className="drawer-support-copy">
                  <strong>Need help?</strong>
                  <small>Chat with our support team</small>
                </span>
                <ArrowRight />
              </Link>
              {user ? (
                <div className="drawer-section drawer-account">
                  <h4>MY ACCOUNT</h4>
                  {accountLinks.map(({ to, name, Icon }) => (
                    <Link
                      key={to}
                      to={to}
                      className={to === "/wallet" ? "drawer-wallet" : ""}
                      onClick={() => setDrawer(false)}
                    >
                      <Icon />
                      {name}
                      <ArrowRight />
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="drawer-auth-actions">
                  <Button variant="outline" onClick={() => openAuth("login")}>
                    <UserRound />
                    Login
                  </Button>
                  <Button onClick={() => openAuth("register")}>
                    <UserPlus />
                    Register
                  </Button>
                </div>
              )}
              <div className="drawer-promo">
                <span>NEED A TOOL NOW?</span>
                <strong>Rentals from 630 TZS</strong>
                <p>Instant access to TSM, AMT, DFT Pro and more.</p>
                <Link
                  to="/services"
                  search={{ category: "rental" }}
                  onClick={() => setDrawer(false)}
                >
                  Browse rentals
                  <ArrowRight />
                </Link>
              </div>
              <div className="drawer-preferences">
                <MarketSelector compact />
                <LanguageSelect className="drawer-language" />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={toggleTheme}
                  aria-label={dark ? "Use light theme" : "Use dark theme"}
                >
                  {dark ? <Sun /> : <Moon />}
                </Button>
              </div>
              {user && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setDrawer(false);
                    void signOut();
                  }}
                >
                  <LogOut />
                  Sign out
                </Button>
              )}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
      <AuthDialog mode={authMode} onModeChange={setAuthMode} onClose={() => setAuthMode(null)} />
    </>
  );
}
