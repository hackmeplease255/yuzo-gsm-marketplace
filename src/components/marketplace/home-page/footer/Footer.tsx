import { type CSSProperties, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  Cloud,
  Cpu,
  File,
  Globe,
  Headphones,
  type LucideIcon,
  LogIn,
  PackageSearch,
  Shield,
  Tag,
  User,
  UserPlus,
  Zap,
} from "lucide-react";
import { useSession } from "@/components/marketplace/login/session";
import { accountLinks } from "@/components/marketplace/dashboard/account-layout";
import { categories, whatsapp } from "@/lib/marketplace";
import { useMarket } from "@/components/marketplace/other-features/market-provider";
import { categoryIcon } from "@/components/marketplace/home-page/category-icons";
import { ToolDock } from "./ToolDock";
import { AssistantWidget } from "./AssistantWidget";
import styles from "./Footer.module.css";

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
    Icon: LucideIcon;
  }[] = [
    ...categories.map((category, index) =>
      category.id === "imei"
        ? {
            to: "/imei",
            name: category.name,
            Icon: categoryIcon(index),
          }
        : category.id === "licenses"
          ? {
              to: "/licenses",
              name: category.name,
              Icon: categoryIcon(index),
            }
          : category.id === "rental"
            ? {
                to: "/rental",
                name: category.name,
                Icon: categoryIcon(index),
              }
            : {
                to: "/services",
                search: { category: (category as any).id },
                name: (category as any).name,
                Icon: categoryIcon(index),
              },
    ),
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
      className={`site-footer ${styles["footerRoot"]} font-sans`}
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
          <span>&copy; {year} TECHFIX UNLOCKER HUB. All rights reserved.</span>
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
