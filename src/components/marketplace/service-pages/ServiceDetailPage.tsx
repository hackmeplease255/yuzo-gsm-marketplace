import { useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowLeft,
  BadgeCheck,
  ChevronRight,
  Clipboard,
  Info,
  Loader2,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/components/marketplace/login/session";
import { AuthDialog } from "@/components/marketplace/login/auth-dialog";
import { PageNotFound } from "@/components/marketplace/other-features/route-state";
import { servicesQuery, accountQuery } from "@/lib/queries";
import { categoryLabel, isVerifiedService, money } from "@/lib/marketplace";
import { formatMarketPrice } from "@/lib/markets";
import { useMarket } from "@/components/marketplace/other-features/market-provider";
import { placeOrder } from "@/lib/marketplace.functions";
import {
  buildOrderNote,
  buildServicePageSpec,
  deliveryBars,
  getToolProfile,
  pickRelatedServices,
  splitPriceLabel,
  validateOrder,
} from "./servicePage.logic";
import type { ServicePageField, ServicePageFormValues } from "./types";
import { ProductArtwork } from "./ProductBox";
import { ServiceTabs } from "./ServiceTabs";
import { ServiceResources } from "./ServiceResources";
import { ProviderFulfilment } from "./ProviderFulfilment";
import { cx } from "./classNames";

const EMPTY_VALUES: ServicePageFormValues = {
  imei: "",
  note: "",
  email: "",
  username: "",
  deviceModel: "",
  preferredTime: "",
  softwareVersion: "",
};

function OrderFields({
  idPrefix,
  fields,
  values,
  onChange,
}: {
  idPrefix: string;
  fields: ServicePageField[];
  values: ServicePageFormValues;
  onChange: (id: ServicePageField["id"], value: string) => void;
}) {
  async function paste(id: ServicePageField["id"]) {
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (text) onChange(id, text);
    } catch {
      toast.error("Clipboard access was blocked. Type the value instead.");
    }
  }

  return (
    <div className={cx("fields")}>
      {fields.map((field) => {
        const value = values[field.id] ?? "";
        return (
          <div className={cx("field")} key={field.id}>
            <label className={cx("fieldLabel")} htmlFor={`${idPrefix}-${field.id}`}>
              {field.label}
            </label>
            <div className={cx("control")}>
              <span className={cx("node")} aria-hidden="true" />
              <div className={cx("inputBox", field.multiline && "inputBoxArea")}>
                {field.multiline ? (
                  <textarea
                    id={`${idPrefix}-${field.id}`}
                    value={value}
                    onChange={(event) => onChange(field.id, event.target.value)}
                    placeholder={field.placeholder}
                    required={field.required}
                    minLength={field.minLength > 0 ? field.minLength : undefined}
                    maxLength={field.maxLength}
                    inputMode={field.inputMode}
                    autoComplete={field.autoComplete}
                    rows={3}
                  />
                ) : (
                  <input
                    id={`${idPrefix}-${field.id}`}
                    value={value}
                    onChange={(event) => onChange(field.id, event.target.value)}
                    placeholder={field.placeholder}
                    required={field.required}
                    minLength={field.minLength > 0 ? field.minLength : undefined}
                    maxLength={field.maxLength}
                    inputMode={field.inputMode}
                    autoComplete={field.autoComplete}
                  />
                )}
                {!field.multiline && (
                  <button type="button" className={cx("pasteBtn")} onClick={() => paste(field.id)}>
                    <Clipboard size={14} aria-hidden="true" />
                    Paste
                  </button>
                )}
              </div>
            </div>
            {field.hint && (
              <p className={cx("hint")}>
                <Info size={14} aria-hidden="true" />
                <span>{field.hint}</span>
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function ServiceDetailPage({ slug }: { slug: string }) {
  const { data } = useSuspenseQuery(servicesQuery);
  const { user } = useSession();
  const { market } = useMarket();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const place = useServerFn(placeOrder);

  const [values, setValues] = useState<ServicePageFormValues>(EMPTY_VALUES);
  const [authMode, setAuthMode] = useState<"login" | "register" | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const service = useMemo(() => data.find((s) => s.slug === slug) ?? null, [data, slug]);
  const brandServices = useMemo(
    () =>
      data
        .filter((item) => item.brand === service?.brand && item.available)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [data, service?.brand],
  );
  const signedIn = Boolean(user);

  const profile = service ? getToolProfile(service) : null;
  const spec = service ? buildServicePageSpec(service) : null;
  const bars = service ? deliveryBars(service.delivery_time) : 0;
  const priceText = service ? formatMarketPrice(service.price, market) : "";
  const { amount, currency } = splitPriceLabel(priceText);
  const verified = service ? isVerifiedService(service) : false;
  const related = service ? pickRelatedServices(data, service, 2) : [];

  const account = useQuery({ ...accountQuery, enabled: signedIn });

  // All hooks are declared above; safe to return early now.
  if (!service || !profile || !spec) return <PageNotFound />;

  const activeService = service;
  const activeSpec = spec;
  const accountAvailable = account.data?.wallet?.available;

  function changeField(id: ServicePageField["id"], value: string) {
    setValues((current) => ({ ...current, [id]: value }));
    if (error) setError("");
  }

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !activeService.available) return;
    const issue = validateOrder(activeService, activeSpec, values);
    if (issue) {
      setError(issue);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const noteValue = buildOrderNote(activeService, values);
      await place({
        data: { serviceId: activeService.id, imei: values.imei.trim(), note: noteValue },
      });
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["account"] }),
        qc.invalidateQueries({ queryKey: ["order-stats"] }),
      ]);
      toast.success("Order placed. Awaiting fulfilment.");
      await navigate({ to: "/orders" });
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Unable to place order";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  function handleGuestSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const issue = validateOrder(activeService, activeSpec, values);
    if (issue) {
      setError(issue);
      return;
    }
    setError("");
    setAuthMode("login");
  }

  return (
    <div className={cx("page")}>
      <div className={cx("shell")}>
        {/* Breadcrumb */}
        <nav className={cx("crumbs")} aria-label="Breadcrumb">
          <Link to="/" className={cx("crumb")}>
            Home
          </Link>
          <ChevronRight size={12} aria-hidden="true" />
          <Link to="/services" className={cx("crumb")}>
            Services
          </Link>
          <ChevronRight size={12} aria-hidden="true" />
          <span className={cx("crumb")}>{service.brand}</span>
          <ChevronRight size={12} aria-hidden="true" />
          <span className={cx("crumbCurrent")}>{service.name}</span>
        </nav>

        <div className={cx("grid")}>
          {/* Main column */}
          <main className={cx("mainCol")}>
            {/* Header / order card */}
            <section className={cx("card", "headerCard")}>
              <div className={cx("headerRow")}>
                <div className={cx("artWrap")}>
                  <ProductArtwork service={service} />
                </div>
                <div className={cx("headerInfo")}>
                  <Link
                    to="/services"
                    search={{ q: service.brand }}
                    className={cx("categoryLink")}
                  >
                    <ArrowLeft size={14} aria-hidden="true" />
                    {categoryLabel(service.category) ?? service.category}
                  </Link>
                  <h1 className={cx("title")}>
                    {service.name}
                    {verified && (
                      <span className={cx("verifiedBadge")} role="img" aria-label="Verified service">
                        <BadgeCheck size={12} strokeWidth={3.2} aria-hidden="true" />
                      </span>
                    )}
                  </h1>
                </div>
              </div>

              {/* Info bar */}
              <div className={cx("infoBar")} role="group" aria-label="Price, delivery and availability">
                <div className={cx("infoItem")}>
                  <span className={cx("infoLabel")}>Price</span>
                  <span className={cx("infoPrice")}>
                    {amount}
                    {currency && <small>{currency}</small>}
                  </span>
                </div>
                <div className={cx("infoItem")}>
                  <span className={cx("infoLabel")}>Delivery</span>
                  <span className={cx("infoDelivery")}>
                    <span className={cx("deliveryBars")} aria-hidden="true">
                      {[0, 1, 2, 3].map((i) => (
                        <i key={i} className={i < bars ? cx("deliveryBarOn") : undefined} />
                      ))}
                    </span>
                    <span className={cx("deliveryText")}>{service.delivery_time}</span>
                  </span>
                </div>
                <div className={cx("infoItem")}>
                  <span className={cx("infoLabel")}>Status</span>
                  <span className={cx("infoStatus", service.available ? "statusOn" : "statusOff")}>
                    <i aria-hidden="true" />
                    {service.available ? "Available" : "Unavailable"}
                  </span>
                </div>
              </div>

              {/* Order area */}
              <div className={cx("orderArea")}>
                {signedIn ? (
                  <form onSubmit={submitOrder} noValidate aria-busy={busy} className={cx("form")}>
                    <OrderFields
                      idPrefix="sp"
                      fields={spec.fields}
                      values={values}
                      onChange={changeField}
                    />

                    {error && (
                      <div className={cx("errorBox")} role="alert">
                        <span>{error}</span>
                        {/insufficient/i.test(error) && (
                          <>
                            {" "}
                            <Link to="/wallet" className={cx("inlineLink")}>
                              Add balance
                            </Link>
                          </>
                        )}
                      </div>
                    )}

                    <button
                      type="submit"
                      className={cx("submitBtn")}
                      disabled={busy || !service.available}
                    >
                      {busy && <Loader2 className={cx("spinner")} size={18} aria-hidden="true" />}
                      {!busy && <Lock size={16} aria-hidden="true" />}
                      {busy
                        ? "Placing order…"
                        : !service.available
                          ? "Currently unavailable"
                          : "Place order"}
                    </button>

                    <p className={cx("payNote")}>
                      {typeof accountAvailable === "number" ? (
                        <>
                          Wallet balance: <strong>{money(accountAvailable)}</strong> ·{" "}
                          <Link to="/wallet" className={cx("inlineLink")}>
                            Add balance
                          </Link>
                        </>
                      ) : (
                        <>
                          Wallet-protected checkout ·{" "}
                          <Link to="/wallet" className={cx("inlineLink")}>
                            Add balance
                          </Link>
                        </>
                      )}
                    </p>
                  </form>
                ) : (
                  <form onSubmit={handleGuestSubmit} noValidate className={cx("form")}>
                    <OrderFields
                      idPrefix="guest"
                      fields={spec.fields}
                      values={values}
                      onChange={changeField}
                    />

                    {error && (
                      <div className={cx("errorBox")} role="alert">
                        <span>{error}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      className={cx("submitBtn")}
                      disabled={!service.available}
                    >
                      {!service.available ? "Currently unavailable" : "Login to order"}
                    </button>

                    <p className={cx("payNote")}>
                      Sign in with your TECHFIX UNLOCKER HUB account to place this order. No account
                      yet?{" "}
                      <button
                        type="button"
                        className={cx("inlineLink")}
                        onClick={() => setAuthMode("register")}
                      >
                        Create a free account
                      </button>
                    </p>
                  </form>
                )}
              </div>

              {/* Resources */}
              <ServiceResources service={service} resources={profile.resources} />
            </section>

            {/* Description card with tabs */}
            <section className={cx("card", "descCard")}>
              <div className={cx("descHead")}>
                <h2 className={cx("descTitle")}>Service description</h2>
                <p className={cx("descSub")}>{spec.summary}</p>
              </div>
              <ServiceTabs
                service={service}
                profile={profile}
                brandServices={brandServices}
                market={market}
              />
            </section>
          </main>

          {/* Sidebar */}
          <aside className={cx("sideCol")}>
            <ProviderFulfilment service={service} profile={profile} />

            {related.length > 0 && (
              <section className={cx("card", "relatedCard")}>
                <h3 className={cx("relatedTitle")}>Related services</h3>
                <div className={cx("relatedGrid")}>
                  {related.map((item) => {
                    const itemPrice = formatMarketPrice(item.price, market);
                    const itemBars = deliveryBars(item.delivery_time);
                    return (
                      <Link
                        key={item.id}
                        to="/services/$slug"
                        params={{ slug: item.slug }}
                        className={cx("relatedItem")}
                      >
                        <div className={cx("relatedArt")}>
                          <ProductArtwork service={item} variant="card" />
                        </div>
                        <div className={cx("relatedBody")}>
                          <span className={cx("relatedName")}>{item.name}</span>
                          <span className={cx("relatedPrice")}>{itemPrice}</span>
                          <span className={cx("relatedDelivery")}>
                            <span className={cx("deliveryBars")} aria-hidden="true">
                              {[0, 1, 2, 3].map((i) => (
                                <i
                                  key={i}
                                  className={i < itemBars ? cx("deliveryBarOn") : undefined}
                                />
                              ))}
                            </span>
                            <span className={cx("deliveryText")}>{item.delivery_time}</span>
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}
          </aside>
        </div>
      </div>
      <AuthDialog
        mode={authMode}
        returnTo={authMode ? `/services/${slug}` : undefined}
        onModeChange={(mode) => setAuthMode(mode)}
        onClose={() => setAuthMode(null)}
      />
    </div>
  );
}
