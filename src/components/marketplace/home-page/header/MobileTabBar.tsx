import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown, Globe, Moon, Sun, UserPlus, UserRound } from "lucide-react";
import { Logo } from "@/components/marketplace/other-features/logo";
import { useSession } from "@/components/marketplace/login/session";
import { markets } from "@/lib/markets";
import { useMarket } from "@/components/marketplace/other-features/market-provider";
import "./Header.module.css";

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
      <Link to="/" className="tabbar-brand" aria-label="TECHFIX UNLOCKER HUB home">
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
