import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Clock3, ShieldCheck, ChevronRight, ArrowRight, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ProductArt } from "@/components/marketplace/other-features/product-art";
import { ServiceCard } from "@/components/marketplace/other-features/service-card";
import { useSession } from "@/components/marketplace/login/session";
import { PageError, PageNotFound } from "@/components/marketplace/other-features/route-state";
import { servicesQuery } from "@/lib/queries";
import { categoryLabel, head } from "@/lib/marketplace";
import { formatMarketPrice } from "@/lib/markets";
import { useMarket } from "@/components/marketplace/other-features/market-provider";
import { placeOrder } from "@/lib/marketplace.functions";
export const Route = createFileRoute("/services_/$slug")({
  loader: async ({ context, params }) => {
    const services = await context.queryClient.ensureQueryData(servicesQuery);
    const s = services.find((s) => s.slug === params.slug);
    if (!s) throw notFound();
    return s;
  },
  head: ({ loaderData }) =>
    head(
      loaderData?.name ?? "Service details",
      loaderData?.description ?? "Professional GSM services from TECHFIXUNLOCKER HUB.",
    ),
  component: ServiceDetail,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});
function ServiceDetail() {
  const { data } = useSuspenseQuery(servicesQuery);
  const { slug } = Route.useParams();
  const s = data.find((s) => s.slug === slug);
  const { user } = useSession();
  const { market } = useMarket();
  const [imei, setImei] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const order = useServerFn(placeOrder);
  const navigate = useNavigate();
  const qc = useQueryClient();
  if (!s) return <PageNotFound />;
  const related = data
    .filter(
      (item) =>
        item.id !== s.id &&
        item.available &&
        (item.brand === s.brand || item.category === s.category),
    )
    .sort(
      (a, b) =>
        Number(b.brand === s.brand) - Number(a.brand === s.brand) ||
        a.name.localeCompare(b.name),
    )
    .slice(0, 4);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!s) return;
    setBusy(true);
    try {
      await order({ data: { serviceId: s.id, imei, note } });
      await qc.invalidateQueries({ queryKey: ["account"] });
      toast.success("Order placed. Awaiting fulfilment.");
      await navigate({ to: "/orders" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unable to place order");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="container page-content">
      <div className="page-intro">
        <div className="breadcrumbs">
          <Link to="/">Home</Link>
          <ChevronRight size={12} />
          <Link to="/services">Services</Link>
          <ChevronRight size={12} />
          {s.brand}
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-art">
          <ProductArt brand={s.brand} />
          <p className="notice mt-5">
            For devices you own or are authorized to service. Check compatibility before ordering.
          </p>
        </div>
        <div className="detail-info">
          <span className="badge">{categoryLabel(s.category)}</span>
          <h1>{s.name}</h1>
          <p>{s.description}</p>
          <div className="detail-price">{formatMarketPrice(s.price, market)}</div>
          <div className="detail-specs">
            <span>
              <Clock3 />
              {s.delivery_time} estimated
            </span>
            <span>
              <ShieldCheck />
              {s.available ? "Available" : "Unavailable"}
            </span>
          </div>
          {user ? (
            <form onSubmit={submit}>
              {s.requires_imei && (
                <div className="field">
                  <label htmlFor="imei">IMEI / serial number</label>
                  <input
                    id="imei"
                    required
                    minLength={8}
                    maxLength={40}
                    value={imei}
                    onChange={(e) => setImei(e.target.value)}
                    placeholder="Enter your device IMEI or serial"
                  />
                </div>
              )}
              <div className="field">
                <label htmlFor="note">
                  {s.category === "licenses"
                    ? "Account username / activation details"
                    : "Order details"}
                </label>
                <textarea
                  id="note"
                  maxLength={500}
                  required={s.category === "licenses"}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Your account username, device model or order instructions"
                />
              </div>
              <Button
                className="gold-button w-full h-11"
                disabled={busy || !s.available}
                type="submit"
              >
                {busy
                  ? "Placing order…"
                  : `Order now · ${formatMarketPrice(s.price, market)}`}
                <ArrowRight />
              </Button>
              <p className="text-xs">
                Your wallet will be charged when you place the order. Activation is fulfilled by our
                team.
              </p>
            </form>
          ) : (
            <>
              <Button asChild className="gold-button w-full h-11">
                <Link to="/auth">
                  Sign in to order
                  <ArrowRight />
                </Link>
              </Button>
              <p className="text-xs">
                New here?{" "}
                <Link className="text-primary" to="/register">
                  Create an account
                </Link>{" "}
                and add balance to get started.
              </p>
            </>
          )}
          <ul className="detail-trust">
            <li>
              <CheckCircle2 />
              {s.delivery_time === "Instant"
                ? "Instant delivery"
                : `Delivery in ${s.delivery_time}`}
            </li>
            <li>
              <CheckCircle2 />
              Wallet-protected checkout
            </li>
            <li>
              <CheckCircle2 />
              Human support on WhatsApp
            </li>
          </ul>
        </div>
      </div>
      {related.length > 0 && (
        <section className="detail-related">
          <div className="section-head">
            <div>
              <p className="section-eyebrow">YOU MAY ALSO NEED</p>
              <h2>Related services</h2>
            </div>
            <Link className="text-link" to="/services" search={{ category: s.category }}>
              View all
              <ArrowRight />
            </Link>
          </div>
          <div className="product-grid">
            {related.map((item) => (
              <ServiceCard key={item.id} service={item} market={market} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
