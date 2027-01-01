import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  BadgeCheck,
  ChevronRight,
  Eye,
  EyeOff,
  Info,
  Loader2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ProductArt } from "@/components/marketplace/other-features/product-art";
import { useSession } from "@/components/marketplace/login/session";
import { useMarket } from "@/components/marketplace/other-features/market-provider";
import { accountQuery } from "@/lib/queries";
import { placeOrder } from "@/lib/marketplace.functions";
import { isVerifiedService, money, type Service } from "@/lib/marketplace";
import { formatMarketPrice } from "@/lib/markets";
import { supabase } from "@/integrations/supabase/client";
import {
  buildQuickOrderSpec,
  deliveryBars,
  friendlyAuthError,
  splitPriceLabel,
  validateGuestLogin,
  validateOrderForm,
} from "./quickOrder.logic";
import styles from "./QuickOrderModal.module.css";

const cx = (...names: Array<string | false | null | undefined>) =>
  names
    .filter(Boolean)
    .map((name) => styles[name as string])
    .join(" ");

/** True below the reference desktop breakpoint, where the order flow is a bottom sheet. */
function useCompactSheet() {
  const [compact, setCompact] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(max-width: 1023px)").matches
      : false,
  );

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const media = window.matchMedia("(max-width: 1023px)");
    const sync = () => setCompact(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  return compact;
}

function useFocusTrap(
  panelRef: RefObject<HTMLFormElement | null>,
  onClose: () => void,
  reduced: boolean | null,
) {
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(
      () => {
        panelRef.current?.focus({ preventScroll: true });
      },
      reduced ? 0 : 110,
    );

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const items = Array.from(
        panel.querySelectorAll<HTMLElement>(
          "a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])",
        ),
      ).filter((element) => element.offsetParent !== null);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previous?.focus({ preventScroll: true });
    };
  }, [onClose, panelRef, reduced]);
}

function rise(delay: number, reduced: boolean | null) {
  if (reduced) return {};
  return {
    initial: { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.4, delay, ease: "easeOut" as const },
  };
}

/** Horizontal branch and round node drawn beside every field. Decorative only. */
function FieldWire({ index, reduced }: { index: number; reduced: boolean | null }) {
  return (
    <>
      <motion.span
        className={cx("branch")}
        aria-hidden="true"
        initial={reduced ? false : { scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.3, delay: 0.3 + index * 0.1, ease: "easeOut" }}
      />
      <motion.span
        className={cx("node")}
        aria-hidden="true"
        initial={reduced ? false : { scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{
          type: "spring",
          stiffness: 420,
          damping: 22,
          delay: reduced ? 0 : 0.34 + index * 0.1,
        }}
      />
    </>
  );
}

function QuickOrderDialog({ service, onClose }: { service: Service; onClose: () => void }) {
  const { user } = useSession();
  const { market } = useMarket();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const place = useServerFn(placeOrder);
  const reduced = useReducedMotion();
  const compact = useCompactSheet();
  const panelRef = useRef<HTMLFormElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);

  const [descriptionOpen, setDescriptionOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [imei, setImei] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const signedIn = Boolean(user);
  const verified = isVerifiedService(service);
  const spec = useMemo(() => buildQuickOrderSpec(service), [service]);
  const bars = deliveryBars(service.delivery_time);
  const priceText = formatMarketPrice(service.price, market);
  const { amount, currency } = splitPriceLabel(priceText);

  const account = useQuery({ ...accountQuery, enabled: signedIn });
  const walletAvailable = account.data?.wallet?.available;

  useFocusTrap(panelRef, onClose, reduced);

  // When the customer signs in or out inside the modal, clear old messages.
  useEffect(() => {
    setError("");
  }, [user]);

  // Keep validation messages visible on the compact sheet, where the form scrolls.
  useEffect(() => {
    if (!error) return;
    const frame = requestAnimationFrame(() => {
      errorRef.current?.scrollIntoView({
        block: "nearest",
        behavior: reduced ? "auto" : "smooth",
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [error, reduced]);

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const issue = validateGuestLogin(email, password);
    if (issue) {
      setError(issue);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (signInError) throw signInError;
      const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (assurance?.nextLevel === "aal2" && assurance.currentLevel !== "aal2") {
        toast("Complete two-step verification to finish signing in.");
        onClose();
        await navigate({ to: "/auth" });
        return;
      }
      setPassword("");
      toast.success("Signed in. Complete your order below.");
    } catch (caught) {
      setError(friendlyAuthError(caught));
    } finally {
      setBusy(false);
    }
  }

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !service.available) return;
    const issue = validateOrderForm(spec, { imei, note });
    if (issue) {
      setError(issue);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await place({
        data: { serviceId: service.id, imei: imei.trim(), note: note.trim() },
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["account"] }),
        queryClient.invalidateQueries({ queryKey: ["order-stats"] }),
      ]);
      toast.success("Order placed. Awaiting fulfilment.");
      onClose();
      await navigate({ to: "/orders" });
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Unable to place order";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  const submitLabel = busy
    ? signedIn
      ? "Placing order…"
      : "Signing in…"
    : !service.available
      ? "Currently unavailable"
      : signedIn
        ? "Order now"
        : "Login to order";

  return (
    <motion.div
      className={cx("layer")}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{
        opacity: 0,
        transition: { duration: reduced ? 0 : 0.28, ease: [0.25, 0.1, 0.25, 1] },
      }}
      transition={{ duration: reduced ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.form
        ref={panelRef}
        className={cx("panel")}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-order-title"
        tabIndex={-1}
        onSubmit={signedIn ? submitOrder : submitLogin}
        noValidate
        initial={
          reduced
            ? false
            : compact
              ? { y: "104%", opacity: 1, scale: 1 }
              : { opacity: 0, y: 10, scale: 0.96 }
        }
        animate={{ opacity: 1, y: compact ? "0%" : 0, scale: 1 }}
        exit={
          reduced
            ? { opacity: 0, transition: { duration: 0 } }
            : compact
              ? {
                  y: "104%",
                  transition: {
                    duration: 0.28,
                    ease: [0.32, 0.72, 0, 1],
                  },
                }
              : {
                  opacity: 0,
                  y: 10,
                  scale: 0.96,
                  transition: { duration: 0.2, ease: [0.25, 0.1, 0.25, 1] },
                }
        }
        transition={
          reduced
            ? { duration: 0 }
            : compact
              ? { duration: 0.34, ease: [0.22, 1, 0.36, 1] }
              : { duration: 0.34, ease: [0.2, 1, 0.3, 1] }
        }
      >
        <div className={cx("top")}>
          <span className={cx("topLabel")}>New order</span>
          <div className={cx("topActions")}>
            <Link
              to="/services/$slug"
              params={{ slug: service.slug }}
              className={cx("fullPage")}
              onClick={onClose}
            >
              Full page
            </Link>
            <button
              type="button"
              className={cx("closeBtn")}
              onClick={onClose}
              aria-label="Close quick order"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className={cx("body")}>
          <div className={cx("productCol")}>
            <motion.div className={cx("media")} {...rise(0.06, reduced)}>
              <ProductArt brand={service.brand} artworkUrl={service.artwork_url ?? undefined} brandLogoUrl={service.brand_logo_url ?? undefined} />
            </motion.div>
            <motion.div {...rise(0.1, reduced)}>
              <h2 id="quick-order-title" className={cx("title")}>
                {service.name}
                {verified && (
                  <span className={cx("titleBadge")} role="img" aria-label="Verified service">
                    <BadgeCheck size={12} strokeWidth={3.2} aria-hidden="true" />
                  </span>
                )}
              </h2>
              <div className={cx("metaRow")}>
                <span className={cx("signal")} aria-hidden="true">
                  {[1, 2, 3, 4].map((bar) => (
                    <i key={bar} className={bar <= bars ? cx("barOn") : undefined} />
                  ))}
                </span>
                <span className={cx("metaText")}>{service.delivery_time}</span>
                <span className={service.available ? cx("online") : cx("offline")}>
                  <i aria-hidden="true" />
                  {service.available ? "Online" : "Unavailable"}
                </span>
              </div>
            </motion.div>

            <motion.div className={cx("descBox")} {...rise(0.14, reduced)}>
              <button
                type="button"
                className={cx("descToggle")}
                onClick={() => setDescriptionOpen((open) => !open)}
                aria-expanded={descriptionOpen}
                aria-controls="quick-order-description"
              >
                <span className={cx("descCopy")}>
                  <strong className={cx("descTitle")}>Service description</strong>
                  <small className={cx("descSub")}>{spec.summary}</small>
                </span>
                <ChevronRight
                  size={18}
                  className={cx("chev", descriptionOpen && "chevOpen")}
                  aria-hidden="true"
                />
              </button>
              <AnimatePresence initial={false}>
                {descriptionOpen && (
                  <motion.div
                    id="quick-order-description"
                    className={cx("descBody")}
                    initial={reduced ? false : { height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    transition={{ duration: 0.28, ease: "easeOut" }}
                  >
                    <div className={cx("descInner")}>
                      <p>{service.description}</p>
                      <div className={cx("metaGrid")}>
                        {spec.meta.map((item) => (
                          <div className={cx("metaItem")} key={item.label}>
                            <small>{item.label}</small>
                            <strong>{item.value}</strong>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>

          <div className={cx("formCol")}>
            <motion.span
              className={cx("wireTop")}
              aria-hidden="true"
              initial={reduced ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.42, delay: 0.2, ease: "easeOut" }}
            />
            <motion.span
              className={cx("spine")}
              aria-hidden="true"
              initial={reduced ? false : { scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ duration: 0.5, delay: 0.32, ease: "easeOut" }}
            />

            <motion.div className={cx("fields")} {...rise(0.12, reduced)}>
              {signedIn ? (
                spec.fields.map((field, index) =>
                  field.id === "imei" ? (
                    <div className={cx("field")} key={field.id}>
                      <div className={cx("control")}>
                        <FieldWire index={index} reduced={reduced} />
                        <label className={cx("srOnly")} htmlFor="quick-order-imei">
                          {field.label}
                        </label>
                        <div className={cx("inputBox")}>
                          <input
                            id="quick-order-imei"
                            value={imei}
                            onChange={(event) => {
                              setImei(event.target.value);
                              if (error) setError("");
                            }}
                            placeholder={field.placeholder}
                            aria-label={field.label}
                            required={field.required}
                            minLength={field.minLength}
                            maxLength={field.maxLength}
                            inputMode={field.inputMode}
                            autoComplete={field.autoComplete}
                          />
                        </div>
                      </div>
                      {field.hint && (
                        <p className={cx("hint")}>
                          <Info size={14} aria-hidden="true" />
                          <span>{field.hint}</span>
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className={cx("field")} key={field.id}>
                      <div className={cx("control")}>
                        <FieldWire index={index} reduced={reduced} />
                        <label className={cx("srOnly")} htmlFor="quick-order-note">
                          {field.label}
                        </label>
                        <div className={cx("inputBox", "textareaBox")}>
                          <textarea
                            id="quick-order-note"
                            value={note}
                            onChange={(event) => {
                              setNote(event.target.value);
                              if (error) setError("");
                            }}
                            placeholder={field.placeholder}
                            aria-label={field.label}
                            required={field.required}
                            minLength={field.required ? field.minLength : undefined}
                            maxLength={field.maxLength}
                            rows={3}
                          />
                        </div>
                      </div>
                      {field.hint && (
                        <p className={cx("hint")}>
                          <Info size={14} aria-hidden="true" />
                          <span>{field.hint}</span>
                        </p>
                      )}
                    </div>
                  ),
                )
              ) : (
                <>
                  <div className={cx("field")}>
                    <div className={cx("control")}>
                      <FieldWire index={0} reduced={reduced} />
                      <label className={cx("srOnly")} htmlFor="quick-order-email">
                        Email address
                      </label>
                      <div className={cx("inputBox")}>
                        <input
                          id="quick-order-email"
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          placeholder="Enter Email"
                          aria-label="Email address"
                          value={email}
                          maxLength={254}
                          onChange={(event) => {
                            setEmail(event.target.value);
                            if (error) setError("");
                          }}
                        />
                      </div>
                    </div>
                    <p className={cx("hint")}>
                      <Info size={14} aria-hidden="true" />
                      <span>
                        Sign in with your TECHFIX UNLOCKER HUB account to place this order.{" "}
                        <Link
                          to="/forgot-password"
                          className={cx("inlineLink")}
                          onClick={onClose}
                        >
                          Forgot password?
                        </Link>
                      </span>
                    </p>
                  </div>
                  <div className={cx("field")}>
                    <div className={cx("control")}>
                      <FieldWire index={1} reduced={reduced} />
                      <label className={cx("srOnly")} htmlFor="quick-order-password">
                        Password
                      </label>
                      <div className={cx("inputBox")}>
                        <input
                          id="quick-order-password"
                          type={showPassword ? "text" : "password"}
                          autoComplete="current-password"
                          placeholder="Enter Password"
                          aria-label="Password"
                          value={password}
                          maxLength={200}
                          onChange={(event) => {
                            setPassword(event.target.value);
                            if (error) setError("");
                          }}
                        />
                        <button
                          type="button"
                          className={cx("eyeBtn")}
                          onClick={() => setShowPassword((value) => !value)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          aria-pressed={showPassword}
                        >
                          {showPassword ? (
                            <EyeOff size={17} aria-hidden="true" />
                          ) : (
                            <Eye size={17} aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {error && (
                <div ref={errorRef} className={cx("errorBox")} role="alert">
                  <AlertCircle size={16} aria-hidden="true" />
                  <span>
                    {error}
                    {/insufficient/i.test(error) && (
                      <>
                        {" "}
                        <Link to="/wallet" className={cx("inlineLink")} onClick={onClose}>
                          Add balance
                        </Link>
                      </>
                    )}
                  </span>
                </div>
              )}
            </motion.div>
          </div>
        </div>

        <div className={cx("payBar")}>
          <motion.span
            className={cx("wireTail")}
            aria-hidden="true"
            initial={reduced ? false : { scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ duration: 0.35, delay: 0.42, ease: "easeOut" }}
          />
          <span className={cx("plug")} aria-hidden="true">
            <i className={cx("plugBlue")} />
            <span className={cx("plugBody")}>
              <i />
              <i />
              <i />
            </span>
            <i className={cx("plugAmber")} />
          </span>

          <motion.div className={cx("payLeft")} {...rise(0.2, reduced)}>
            <div className={cx("payAmount")}>
              <span className={cx("payLabel")}>To pay</span>
              <strong className={cx("payValue")}>
                {amount}
                {currency && <span>{currency}</span>}
              </strong>
            </div>
          </motion.div>

          <motion.div className={cx("payRight")} {...rise(0.24, reduced)}>
            <button
              type="submit"
              className={cx("submitBtn")}
              disabled={busy || !service.available}
            >
              {busy && <Loader2 className={cx("spinner")} size={18} aria-hidden="true" />}
              {submitLabel}
            </button>

            {signedIn ? (
              <p className={cx("payNote")}>
                {typeof walletAvailable === "number" ? (
                  <>
                    Wallet balance: <strong>{money(walletAvailable)}</strong> ·{" "}
                    <Link to="/wallet" className={cx("inlineLink")} onClick={onClose}>
                      Add balance
                    </Link>
                  </>
                ) : (
                  <>
                    Wallet-protected checkout ·{" "}
                    <Link to="/wallet" className={cx("inlineLink")} onClick={onClose}>
                      Add balance
                    </Link>
                  </>
                )}
              </p>
            ) : (
              <p className={cx("payNote")}>
                No account yet?{" "}
                <Link to="/register" className={cx("inlineLink")} onClick={onClose}>
                  Create a free account
                </Link>
              </p>
            )}
          </motion.div>
        </div>
      </motion.form>
    </motion.div>
  );
}

/**
 * Single modal mounted by the QuickOrderProvider. The selected service is the
 * same catalogue row the cards render, so prices, images and fields are real.
 */
export function QuickOrderModal({
  service,
  onClose,
}: {
  service: Service | null;
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {service ? <QuickOrderDialog key={service.id} service={service} onClose={onClose} /> : null}
    </AnimatePresence>,
    document.body,
  );
}
