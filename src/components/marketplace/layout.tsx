import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ChevronDown,
  Cloud,
  Cpu,
  File,
  Gift,
  Globe,
  Headphones,
  type LucideIcon,
  PackageSearch,
  KeyRound,
  Layers,
  LogIn,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  Shield,
  ShieldCheck,
  Smartphone,
  Sun,
  Tag,
  User,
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
import { AssistantWidget } from "./assistant-widget";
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

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
      <path
        transform="translate(7.6 6.6) scale(0.4)"
        fill="currentColor"
        stroke="none"
        d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
      />
    </svg>
  );
}

function FooterNav({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <nav className="footer-nav" aria-label={title}>
      <strong className="footer-column-title">
        <Icon className="size-4 shrink-0 text-footer-accent" />
        {title}
      </strong>
      {children}
    </nav>
  );
}

export function Footer() {
  const { user, ready } = useSession();
  const signedIn = ready && !!user;
  const { market } = useMarket();
  const year = new Date().getFullYear();
  const whatsappUrl = `https://wa.me/${whatsapp}`;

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
    { to: "/services", name: "GSM tools", Icon: Cpu },
    { to: "/support", name: "Pricing & support", Icon: Tag },
    { to: "/icloud-checker", name: "iCloud checker", Icon: Cloud },
  ];

  const legalLinks: { policy: "terms" | "privacy" | "refund" | "delivery"; label: string }[] = [
    { policy: "terms", label: "Terms of Service" },
    { policy: "privacy", label: "Privacy Policy" },
    { policy: "refund", label: "Refund Policy" },
    { policy: "delivery", label: "Delivery Policy" },
  ];

  return (
    <footer
      className="site-footer font-sans"
      data-auth-state={!ready ? "loading" : signedIn ? "signed-in" : "signed-out"}
    >
      <ToolDock />

      <div className="footer-wrap footer-inner">
        <div
          className="footer-columns"
          style={{ "--footer-cols": signedIn ? 3 : 2 } as CSSProperties}
        >
          <section aria-labelledby="footerContactTitle">
            <strong id="footerContactTitle" className="footer-column-title">
              <Headphones className="size-4 shrink-0 text-footer-accent" />
              Contact
            </strong>
            <div className="grid gap-2.5">
              <a
                className="footer-contact-item"
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className="footer-contact-icon">
                  <WhatsAppIcon className="size-[17px]" />
                </span>
                <span className="min-w-0 break-words">
                  <small>WhatsApp</small>+255 772 940 535
                </span>
              </a>
              <Link className="footer-contact-item" to="/support">
                <span className="footer-contact-icon">
                  <Headphones className="size-[17px]" />
                </span>
                <span className="min-w-0 break-words">
                  <small>Support</small>Support &amp; FAQ
                </span>
              </Link>
              <Link className="footer-contact-item" to="/orders">
                <span className="footer-contact-icon">
                  <PackageSearch className="size-[17px]" />
                </span>
                <span className="min-w-0 break-words">
                  <small>Orders</small>Track an order
                </span>
              </Link>
            </div>
          </section>

          <FooterNav title="Quick access" icon={Zap}>
            {quickAccess.map(({ to, search, name, Icon }) => (
              <Link key={`${to}-${name}`} to={to} {...(search ? { search } : {})}>
                <Icon className="footer-link-icon size-3.5" />
                {name}
              </Link>
            ))}
            {ready && !signedIn && (
              <>
                <Link to="/auth">
                  <LogIn className="footer-link-icon size-3.5" />
                  Login
                </Link>
                <Link to="/register">
                  <UserPlus className="footer-link-icon size-3.5" />
                  Register
                </Link>
              </>
            )}
          </FooterNav>

          {signedIn && (
            <FooterNav title="Account" icon={User}>
              {accountLinks
                .filter(({ to }) =>
                  ["/dashboard", "/wallet", "/orders", "/transactions"].includes(to),
                )
                .map(({ to, name, Icon }) => (
                  <Link key={to} to={to}>
                    <Icon className="footer-link-icon size-3.5" />
                    {name}
                  </Link>
                ))}
            </FooterNav>
          )}

          <FooterNav title="Legal" icon={Shield}>
            <Link to="/demo">
              <File className="footer-link-icon size-3.5" />
              Explore account demo
            </Link>
            {legalLinks.map(({ policy, label }) => (
              <Link key={policy} to="/legal/$policy" params={{ policy }}>
                <File className="footer-link-icon size-3.5" />
                {label}
              </Link>
            ))}
          </FooterNav>
        </div>

        <div className="footer-bottom">
          <span>&copy; {year} TECHFIXUNLOCKER HUB. All rights reserved.</span>
          <span className="max-w-[62ch] md:text-right">
            Secure payments, tracked orders and professional support.
          </span>
        </div>

        <div className="footer-langs" aria-label="Market and language">
          <Globe className="size-3.5 shrink-0 opacity-70" aria-hidden="true" />
          <strong aria-current="true" className="font-bold text-footer-foreground">
            {market.name}
          </strong>
          <span aria-hidden="true" className="opacity-45">
            &bull;
          </span>
          <span>English</span>
          <span aria-hidden="true" className="opacity-45">
            &bull;
          </span>
          <span>{market.currency}</span>
        </div>
      </div>

      {signedIn ? (
        <AssistantWidget whatsappUrl={whatsappUrl} />
      ) : ready ? (
        <a
          className="corner-fab"
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
        >
          <WhatsAppIcon className="size-7" />
        </a>
      ) : null}
    </footer>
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
