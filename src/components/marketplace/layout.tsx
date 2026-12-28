import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ChevronDown,
  Cloud,
  FileText,
  Gift,
  Globe,
  Headphones,
  PackageSearch,
  KeyRound,
  Layers,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  UserPlus,
  UserRound,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "./logo";
import { useSession } from "./session";
import { accountLinks } from "./account-layout";
import { categories, money, whatsapp } from "@/lib/marketplace";
import { markets } from "@/lib/markets";
import { accountQuery } from "@/lib/queries";
import { ProductArt } from "./product-art";
import { AuthDialog } from "./auth-dialog";
import { ToolDock } from "./tool-carousel";
import { useMarket } from "./market-provider";
import { MarketSelector } from "./country-selector";
import { LanguageSelect } from "./language-select";

const categoryIcons = [Smartphone, KeyRound, Layers];
const drawerTools = ["TSM", "UnlockTool", "Chimera", "Phoenix"];

export function Header() {
  const { user, signOut } = useSession();
  const { market } = useMarket();
  const { data } = useQuery({ ...accountQuery, enabled: !!user });
  const [drawer, setDrawer] = useState(false);
  const [account, setAccount] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register" | null>(null);
  const [dark, setDark] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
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
    function onTheme() {
      setDark((value) => !value);
    }
    window.addEventListener("tfx:auth", onAuth);
    window.addEventListener("tfx:theme-toggle", onTheme);
    return () => {
      window.removeEventListener("tfx:auth", onAuth);
      window.removeEventListener("tfx:theme-toggle", onTheme);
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
        className={`navbar ${scrolled ? "navbar-scrolled" : ""}`}
        initial={reduced ? false : { y: -18, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="container nav-inner">
          <Link to="/" aria-label="TECHFIXUNLOCKER HUB home">
            <Logo />
          </Link>
          <nav className="desktop-nav" aria-label="Services">
            {categories.map((category, index) => {
              const Icon = categoryIcons[index] ?? Smartphone;
              return (
                <Link
                  key={category.id}
                  to="/services"
                  search={{ category: category.id }}
                  className={`nav-category nav-category-${category.id}`}
                >
                  <Icon />
                  {category.name}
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
              onClick={() => setDark(!dark)}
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
                  const Icon = categoryIcons[index] ?? Smartphone;
                  return (
                    <Link
                      to="/services"
                      search={{ category: category.id }}
                      key={category.id}
                      onClick={() => setDrawer(false)}
                    >
                      <span className="drawer-service-icon">
                        <Icon />
                      </span>
                      <span>{category.name}</span>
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
                <span>
                  <Globe />
                  {market.currency}
                </span>
                <LanguageSelect className="drawer-language" />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setDark(!dark)}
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

function WhatsAppIcon({ size = 24 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884a9.82 9.82 0 0 1 6.988 2.898 9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413" />
    </svg>
  );
}

export function Footer() {
  const { user, ready } = useSession();
  const signedIn = ready && !!user;
  const { market } = useMarket();
  const year = new Date().getFullYear();

  const quickAccess: {
    to: string;
    search?: Record<string, string>;
    name: string;
    Icon: typeof Smartphone;
  }[] = [
    ...categories.map((category, index) => ({
      to: "/services",
      search: { category: category.id },
      name: category.name,
      Icon: categoryIcons[index] ?? Smartphone,
    })),
    { to: "/services", name: "GSM tools", Icon: Layers },
    { to: "/support", name: "Pricing & support", Icon: Headphones },
    { to: "/icloud-checker", name: "iCloud checker", Icon: Cloud },
  ];

  return (
    <>
      <ToolDock />

      <footer
        className="site-footer"
        data-auth-state={!ready ? "loading" : signedIn ? "signed-in" : "signed-out"}
      >
        <div className="footer-wrap footer-inner">
          <div className="footer-columns" style={{ ["--footer-cols" as string]: signedIn ? 3 : 2 }}>
            <section aria-labelledby="footerContactTitle">
              <strong id="footerContactTitle" className="footer-column-title">
                <Headphones className="size-4 shrink-0 footer-accent-icon" aria-hidden="true" />
                Contact
              </strong>
              <div className="footer-contact-rows">
                <a
                  className="footer-contact-item"
                  href={`https://wa.me/${whatsapp}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <span className="footer-contact-icon" aria-hidden="true">
                    <MessageCircle className="size-[17px]" />
                  </span>
                  <span className="min-w-0">
                    <small>WhatsApp</small>
                    <span>+255 772 940 535</span>
                  </span>
                </a>
                <Link className="footer-contact-item" to="/support">
                  <span className="footer-contact-icon" aria-hidden="true">
                    <Headphones className="size-[17px]" />
                  </span>
                  <span className="min-w-0">
                    <small>Support</small>
                    <span>Support &amp; FAQ</span>
                  </span>
                </Link>
                <Link className="footer-contact-item" to="/orders">
                  <span className="footer-contact-icon" aria-hidden="true">
                    <PackageSearch className="size-[17px]" />
                  </span>
                  <span className="min-w-0">
                    <small>Orders</small>
                    <span>Track an order</span>
                  </span>
                </Link>
              </div>
            </section>

            <nav className="footer-nav" aria-label="Quick access">
              <strong className="footer-column-title">
                <Zap className="size-4 shrink-0 footer-accent-icon" aria-hidden="true" />
                Quick access
              </strong>
              {quickAccess.map(({ to, search, name, Icon }) => (
                <Link key={`${to}-${name}`} to={to} {...(search ? { search } : {})}>
                  <Icon className="footer-link-icon size-3.5" aria-hidden="true" />
                  {name}
                </Link>
              ))}
              {ready && !signedIn && (
                <>
                  <Link to="/auth">
                    <KeyRound className="footer-link-icon size-3.5" aria-hidden="true" />
                    Login
                  </Link>
                  <Link to="/register">
                    <UserPlus className="footer-link-icon size-3.5" aria-hidden="true" />
                    Register
                  </Link>
                </>
              )}
            </nav>

            {signedIn && (
              <nav className="footer-nav" aria-label="Account">
                <strong className="footer-column-title">
                  <UserRound className="size-4 shrink-0 footer-accent-icon" aria-hidden="true" />
                  Account
                </strong>
                {accountLinks
                  .filter(({ to }) =>
                    ["/dashboard", "/wallet", "/orders", "/transactions"].includes(to),
                  )
                  .map(({ to, name, Icon }) => (
                    <Link key={to} to={to}>
                      <Icon className="footer-link-icon size-3.5" aria-hidden="true" />
                      {name}
                    </Link>
                  ))}
              </nav>
            )}

            <nav className="footer-nav" aria-label="Legal">
              <strong className="footer-column-title">
                <FileText className="size-4 shrink-0 footer-accent-icon" aria-hidden="true" />
                Legal
              </strong>
              <Link to="/demo">
                <Sparkles className="footer-link-icon size-3.5" aria-hidden="true" />
                Explore account demo
              </Link>
              {["terms", "privacy", "refund", "delivery"].map((policy) => (
                <Link key={policy} to="/legal/$policy" params={{ policy }}>
                  <FileText className="footer-link-icon size-3.5" aria-hidden="true" />
                  {
                    (
                      {
                        terms: "Terms of Service",
                        privacy: "Privacy Policy",
                        refund: "Refund Policy",
                        delivery: "Delivery Policy",
                      } as Record<string, string>
                    )[policy]
                  }
                </Link>
              ))}
            </nav>
          </div>

          <div className="footer-bottom">
            <span>© {year} TECHFIXUNLOCKER HUB. All rights reserved.</span>
            <span className="footer-bottom-right">
              Secure payments · Tracked orders · Professional support
            </span>
          </div>

          <div className="footer-langs" aria-label="Market and language">
            <Globe className="size-3.5 shrink-0 opacity-70" aria-hidden="true" />
            <strong aria-current="true">{market.name}</strong>
            <span aria-hidden="true" className="opacity-45">
              ·
            </span>
            <span>English</span>
            <span aria-hidden="true" className="opacity-45">
              ·
            </span>
            <span>{market.currency}</span>
          </div>
        </div>

        {ready && !signedIn && (
          <a
            className="corner-fab corner-fab-whatsapp"
            href={`https://wa.me/${whatsapp}`}
            target="_blank"
            rel="noreferrer"
            aria-label="WhatsApp support"
            title="WhatsApp support"
          >
            <WhatsAppIcon size={28} />
          </a>
        )}

        {signedIn && (
          <Link
            to="/assistant"
            className="corner-fab corner-fab-ai"
            aria-label="Ask the AI assistant"
            title="Ask the AI assistant"
          >
            <Sparkles size={24} />
          </Link>
        )}
      </footer>

      <Link
        to="/icloud-checker"
        className="icloud-float"
        aria-label="Check iCloud FMI status"
        title="Check iCloud FMI status"
      >
        <Cloud size={15} />
        <span>Check iCloud</span>
      </Link>
    </>
  );
}

/**
 * Compact bar pinned to the bottom of phone screens: brand, country/currency,
 * language, theme, and sign-in actions. It is hidden on tablet and desktop and
 * delegates auth/theme to the main header so nothing is duplicated.
 */
export function MobileTabBar() {
  const { user } = useSession();
  const { market, selectMarket } = useMarket();
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const sync = () => setDark(document.documentElement.classList.contains("dark"));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  function openAuth(mode: "login" | "register") {
    window.dispatchEvent(new CustomEvent("tfx:auth", { detail: mode }));
  }

  return (
    <nav className="mobile-tabbar" aria-label="Quick navigation">
      <Link to="/" className="tabbar-brand" aria-label="TECHFIXUNLOCKER HUB home">
        <Logo compact />
      </Link>
      <label className="tabbar-market" title={`${market.name} · prices in ${market.currency}`}>
        <img src={`/flags/${market.code}.svg`} alt="" width={16} height={11} aria-hidden="true" />
        <select
          value={market.code}
          onChange={(event) => selectMarket(event.target.value)}
          aria-label={`Country and currency: ${market.name}, prices in ${market.currency}`}
        >
          {markets.map((option) => (
            <option key={option.code} value={option.code}>
              {option.currency}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden="true" />
      </label>
      <span className="tabbar-lang" title="Language: English">
        <Globe aria-hidden="true" />
        <strong>EN</strong>
      </span>
      <button
        type="button"
        className="tabbar-icon tabbar-theme"
        onClick={() => window.dispatchEvent(new CustomEvent("tfx:theme-toggle"))}
        aria-label={dark ? "Use light theme" : "Use dark theme"}
        title={dark ? "Light theme" : "Dark theme"}
      >
        {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
      </button>
      {user ? (
        <Link to="/dashboard" className="tabbar-btn tabbar-account">
          <UserRound aria-hidden="true" />
          <span>Account</span>
        </Link>
      ) : (
        <div className="tabbar-auth">
          <button
            type="button"
            className="tabbar-btn tabbar-login"
            onClick={() => openAuth("login")}
          >
            <UserRound aria-hidden="true" />
            <span>Login</span>
          </button>
          <button
            type="button"
            className="tabbar-btn tabbar-register"
            onClick={() => openAuth("register")}
          >
            <UserPlus aria-hidden="true" />
            <span>Register</span>
          </button>
        </div>
      )}
    </nav>
  );
}
