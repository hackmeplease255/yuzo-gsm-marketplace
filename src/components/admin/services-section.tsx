import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  BadgeCheck,
  CircleDollarSign,
  Clock3,
  Eye,
  EyeOff,
  Filter,
  Pencil,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Wrench,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { categoryLabel, money, type Service } from "@/lib/marketplace";
import { saveService, updateServicePrice } from "@/lib/admin.functions";
import type { AdminSectionProps } from "./section-types";
import {
  ConfirmDialog,
  EmptyState,
  Modal,
  Pill,
  SectionHeading,
  type ConfirmRequest,
} from "./admin-ui";

type CategoryTab = "all" | "rental" | "licenses" | "imei" | "files";

const TABS: Array<{ id: CategoryTab; label: string; hint: string }> = [
  { id: "all", label: "All services", hint: "Every item on the storefront" },
  { id: "rental", label: "Tool Rental", hint: "3h, 6h, 24h and longer rentals" },
  { id: "licenses", label: "Activation", hint: "Activation codes & licenses" },
  { id: "imei", label: "IMEI / SN", hint: "IMEI and serial number services" },
  { id: "files", label: "Files", hint: "Firmware and file downloads" },
];

const PICK_OPTIONS = [
  { value: "", label: "Not featured" },
  { value: "unlocktool", label: "Our picks · UnlockTool" },
  { value: "chimera", label: "Our picks · Chimera" },
  { value: "rental", label: "Our picks · Tool rental" },
];

function durationLabel(service: Service): string {
  if (service.duration_hours == null) return "";
  if (service.duration_hours >= 24 && service.duration_hours % 24 === 0) {
    const days = service.duration_hours / 24;
    return `${days} day${days === 1 ? "" : "s"} (${service.duration_hours}h)`;
  }
  return `${service.duration_hours} hour${service.duration_hours === 1 ? "" : "s"}`;
}

type Draft = {
  id: string | null;
  slug: string;
  name: string;
  category: "imei" | "licenses" | "rental" | "files";
  brand: string;
  description: string;
  durationHours: string;
  deliveryTime: string;
  price: string;
  available: boolean;
  requiresImei: boolean;
  isNew: boolean;
  isPick: string;
  rank: string;
};

function draftFrom(service: Service | null): Draft {
  if (!service) {
    return {
      id: null,
      slug: "",
      name: "",
      category: "rental",
      brand: "",
      description: "",
      durationHours: "",
      deliveryTime: "",
      price: "",
      available: true,
      requiresImei: false,
      isNew: true,
      isPick: "",
      rank: "",
    };
  }
  return {
    id: service.id,
    slug: service.slug,
    name: service.name,
    category: service.category as Draft["category"],
    brand: service.brand,
    description: service.description ?? "",
    durationHours: service.duration_hours == null ? "" : String(service.duration_hours),
    deliveryTime: service.delivery_time,
    price: String(service.price),
    available: service.available,
    requiresImei: service.requires_imei,
    isNew: service.is_new,
    isPick: service.is_pick ?? "",
    rank: service.rank == null ? "" : String(service.rank),
  };
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function ServiceFormModal({
  service,
  onClose,
  refresh,
}: {
  service: Service | null;
  onClose: () => void;
  refresh: () => Promise<void>;
}) {
  const [draft, setDraft] = useState<Draft>(() => draftFrom(service));
  const [slugTouched, setSlugTouched] = useState(!!service);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const save = useServerFn(saveService);

  function patch(next: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...next }));
  }

  async function submit() {
    if (busy) return;
    setError("");
    const price = Number(draft.price);
    if (!Number.isFinite(price) || price <= 0) {
      setError("Enter a valid price greater than 0.");
      return;
    }
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(draft.slug.trim())) {
      setError("Slug must use lowercase letters, numbers and single hyphens.");
      return;
    }
    if (draft.category === "rental") {
      const duration = Number(draft.durationHours);
      if (!Number.isFinite(duration) || duration < 1) {
        setError("Rental services need a duration in hours (for example 3, 6 or 24).");
        return;
      }
    }
    setBusy(true);
    try {
      await save({
        data: {
          id: draft.id,
          slug: draft.slug.trim(),
          name: draft.name.trim(),
          category: draft.category,
          brand: draft.brand.trim(),
          description: draft.description.trim(),
          durationHours: draft.durationHours.trim() === "" ? null : Number(draft.durationHours),
          deliveryTime: draft.deliveryTime.trim(),
          price: Math.round(price),
          available: draft.available,
          requiresImei: draft.requiresImei,
          isNew: draft.isNew,
          isPick: (draft.isPick || null) as "unlocktool" | "chimera" | "rental" | null,
          rank: draft.rank.trim() === "" ? null : Number(draft.rank),
        },
      });
      toast.success(
        draft.id
          ? `${draft.name.trim()} saved. Changes are live on the storefront.`
          : `${draft.name.trim()} added to the catalogue.`,
      );
      await refresh();
      onClose();
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Unable to save this service.";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title={service ? `Edit ${service.name}` : "Add a new service"}
      subtitle={
        service
          ? "Update catalogue details, availability and pricing. Every change is recorded in the audit log."
          : "Create a new rental, activation, IMEI or file service for customers."
      }
      onClose={() => {
        if (!busy) onClose();
      }}
      size="wide"
      footer={
        <>
          <button type="button" className="adm-btn adm-btn-ghost" disabled={busy} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="adm-btn adm-btn-primary"
            disabled={busy}
            onClick={() => void submit()}
          >
            <Save aria-hidden="true" />
            {service ? "Save service" : "Add service"}
          </button>
        </>
      }
    >
      <form
        className="adm-form"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <div className="adm-form-grid">
          <label className="adm-field adm-field-wide">
            <span>Service name</span>
            <input
              required
              minLength={2}
              maxLength={160}
              value={draft.name}
              placeholder="e.g. UnlockTool Rental — 6 Hours"
              onChange={(event) =>
                patch({
                  name: event.target.value,
                  ...(slugTouched ? {} : { slug: slugify(event.target.value) }),
                })
              }
            />
          </label>
          <label className="adm-field">
            <span>Category</span>
            <select
              value={draft.category}
              onChange={(event) => patch({ category: event.target.value as Draft["category"] })}
            >
              <option value="rental">Tool Rental</option>
              <option value="licenses">Activation &amp; Licenses</option>
              <option value="imei">IMEI / SN Service</option>
              <option value="files">File Service</option>
            </select>
          </label>
          <label className="adm-field">
            <span>Brand / tool</span>
            <input
              required
              maxLength={60}
              value={draft.brand}
              placeholder="e.g. UnlockTool"
              onChange={(event) => patch({ brand: event.target.value })}
            />
          </label>
          <label className="adm-field">
            <span>URL slug</span>
            <input
              required
              maxLength={80}
              value={draft.slug}
              placeholder="unlocktool-rental-6-hours"
              onChange={(event) => {
                setSlugTouched(true);
                patch({ slug: slugify(event.target.value) });
              }}
            />
            <em>Used in /services/{draft.slug || "your-slug"}</em>
          </label>
          <label className="adm-field">
            <span>
              Duration in hours {draft.category === "rental" ? "(required)" : "(optional)"}
            </span>
            <input
              type="number"
              min={1}
              max={10000}
              value={draft.durationHours}
              placeholder="3, 6, 24…"
              onChange={(event) => patch({ durationHours: event.target.value })}
            />
          </label>
          <label className="adm-field">
            <span>Delivery time</span>
            <input
              required
              maxLength={40}
              value={draft.deliveryTime}
              placeholder="e.g. Instant or 5–30 minutes"
              onChange={(event) => patch({ deliveryTime: event.target.value })}
            />
          </label>
          <label className="adm-field">
            <span>Price (TZS)</span>
            <input
              required
              type="number"
              min={1}
              max={1000000000}
              step={1}
              value={draft.price}
              placeholder="10000"
              onChange={(event) => patch({ price: event.target.value })}
            />
          </label>
          <label className="adm-field adm-field-wide">
            <span>Description</span>
            <textarea
              rows={3}
              maxLength={2000}
              value={draft.description}
              placeholder="What the customer receives and what is included."
              onChange={(event) => patch({ description: event.target.value })}
            />
          </label>
          <label className="adm-field">
            <span>Featured group</span>
            <select
              value={draft.isPick}
              onChange={(event) => patch({ isPick: event.target.value })}
            >
              {PICK_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="adm-field">
            <span>Popular rank</span>
            <input
              type="number"
              min={1}
              max={9999}
              value={draft.rank}
              placeholder="Optional, 1 = top"
              onChange={(event) => patch({ rank: event.target.value })}
            />
          </label>
        </div>

        <div className="adm-check-grid">
          <label className="adm-check">
            <input
              type="checkbox"
              checked={draft.available}
              onChange={(event) => patch({ available: event.target.checked })}
            />
            <span>
              <strong>Available on storefront</strong>
              <em>Customers can view and order this service.</em>
            </span>
          </label>
          <label className="adm-check">
            <input
              type="checkbox"
              checked={draft.requiresImei}
              onChange={(event) => patch({ requiresImei: event.target.checked })}
            />
            <span>
              <strong>Requires IMEI / serial</strong>
              <em>Ask the customer for a device identifier at checkout.</em>
            </span>
          </label>
          <label className="adm-check">
            <input
              type="checkbox"
              checked={draft.isNew}
              onChange={(event) => patch({ isNew: event.target.checked })}
            />
            <span>
              <strong>Show “New” badge</strong>
              <em>Highlight this service as recently added.</em>
            </span>
          </label>
        </div>

        {error && (
          <p className="adm-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
  );
}

export function ServicesSection({ data, refresh }: AdminSectionProps) {
  const [tab, setTab] = useState<CategoryTab>("all");
  const [search, setSearch] = useState("");
  const [visible, setVisible] = useState<"all" | "live" | "disabled">("all");
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [editing, setEditing] = useState<Service | null | undefined>(undefined);
  const setPrice = useServerFn(updateServicePrice);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: data.services.length };
    for (const service of data.services) {
      map[service.category] = (map[service.category] ?? 0) + 1;
    }
    return map;
  }, [data.services]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data.services.filter((service) => {
      if (tab !== "all" && service.category !== tab) return false;
      if (visible === "live" && !service.available) return false;
      if (visible === "disabled" && service.available) return false;
      if (!query) return true;
      return [service.name, service.slug, service.brand, service.description ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [data.services, tab, visible, search]);

  const rentalCount = counts["rental"] ?? 0;
  const activationCount = counts["licenses"] ?? 0;
  const liveCount = data.services.filter((service) => service.available).length;

  function requestPriceChange(service: Service) {
    const raw = priceDrafts[service.id];
    const next = raw === undefined ? service.price : Number(raw);
    if (!Number.isFinite(next) || next < 1 || next > 1_000_000_000 || next !== Math.round(next)) {
      toast.error("Enter a valid whole-number price greater than 0.");
      return;
    }
    if (next === service.price) {
      toast.info("That is already the current price.");
      return;
    }
    setConfirm({
      title: `Change price for “${service.name}”?`,
      message:
        "The new price is published to the customer storefront immediately. Existing orders keep the price they were placed at.",
      details: [
        `Service: ${service.name}`,
        `Category: ${categoryLabel(service.category)}${durationLabel(service) ? ` · ${durationLabel(service)}` : ""}`,
        `Price: ${money(service.price)} → ${money(next)}`,
        "The change is recorded in the administrator audit log.",
      ],
      confirmLabel: "Save new price",
      tone: next < service.price ? "warning" : "primary",
      onConfirm: async () => {
        try {
          await setPrice({ data: { serviceId: service.id, price: next } });
          toast.success(`${service.name} price updated to ${money(next)}.`);
          setPriceDrafts((current) => {
            const copy = { ...current };
            delete copy[service.id];
            return copy;
          });
          await refresh();
        } catch (caught) {
          const message = caught instanceof Error ? caught.message : "Unable to update the price.";
          toast.error(message);
          throw caught;
        }
      },
    });
  }

  function requestAvailabilityChange(service: Service) {
    const next = !service.available;
    setConfirm({
      title: next ? `Enable “${service.name}”?` : `Disable “${service.name}”?`,
      message: next
        ? "The service becomes visible and orderable on the storefront immediately."
        : "Customers will no longer be able to view or order this service. Existing orders are not affected.",
      details: [
        `Service: ${service.name}`,
        `Category: ${categoryLabel(service.category)}`,
        `Status: ${service.available ? "Disabled" : "Enabled"} → ${next ? "Enabled" : "Disabled"}`,
      ],
      confirmLabel: next ? "Enable service" : "Disable service",
      tone: next ? "primary" : "warning",
      onConfirm: async () => {
        try {
          await setPrice({
            data: { serviceId: service.id, price: service.price, available: next },
          });
          toast.success(`${service.name} ${next ? "enabled" : "disabled"} on the storefront.`);
          await refresh();
        } catch (caught) {
          const message =
            caught instanceof Error ? caught.message : "Unable to update availability.";
          toast.error(message);
          throw caught;
        }
      },
    });
  }

  const activeTab = TABS.find((item) => item.id === tab) ?? TABS[0]!;

  return (
    <div className="adm-section">
      <SectionHeading
        title="Services & pricing"
        description="Set live prices and availability for every Tool Rental duration and Activation service, or add new offers to the catalogue."
        actions={
          <button
            type="button"
            className="adm-btn adm-btn-primary"
            onClick={() => setEditing(null)}
          >
            <Plus aria-hidden="true" /> Add service
          </button>
        }
      />

      <div className="adm-mini-stats">
        <div className="adm-mini-stat adm-tone-blue">
          <span>
            <Wrench aria-hidden="true" /> Total services
          </span>
          <strong>{data.services.length}</strong>
        </div>
        <div className="adm-mini-stat adm-tone-green">
          <span>
            <BadgeCheck aria-hidden="true" /> Live &amp; orderable
          </span>
          <strong>{liveCount}</strong>
        </div>
        <div className="adm-mini-stat adm-tone-indigo">
          <span>
            <Clock3 aria-hidden="true" /> Tool Rental items
          </span>
          <strong>{rentalCount}</strong>
        </div>
        <div className="adm-mini-stat adm-tone-gold">
          <span>
            <Sparkles aria-hidden="true" /> Activation items
          </span>
          <strong>{activationCount}</strong>
        </div>
      </div>

      <div className="adm-tabs" role="tablist" aria-label="Service categories">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={`adm-tab ${tab === item.id ? "is-active" : ""}`}
            onClick={() => setTab(item.id)}
          >
            {item.label}
            <span>{counts[item.id] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="adm-filter-row">
        <div className="adm-search adm-search-sm">
          <Search aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={`Search ${activeTab.label.toLowerCase()} by name, brand or slug`}
            aria-label="Search services"
          />
        </div>
        <div className="adm-filter-pills" role="group" aria-label="Filter services by availability">
          {(
            [
              ["all", "All"],
              ["live", "Enabled"],
              ["disabled", "Disabled"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`adm-pill-btn ${visible === value ? "is-active" : ""}`}
              onClick={() => setVisible(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="adm-card adm-table-card">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Filter aria-hidden="true" />}
            title="No services match"
            description="Try another category tab, clear the search box, or add a new service to the catalogue."
          />
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table adm-services-table">
              <thead>
                <tr>
                  <th scope="col">Service</th>
                  <th scope="col">Category</th>
                  <th scope="col">Price (TZS)</th>
                  <th scope="col">Status</th>
                  <th scope="col">Flags</th>
                  <th scope="col" className="adm-align-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((service) => {
                  const draft = priceDrafts[service.id];
                  const dirty = draft !== undefined && Number(draft) !== service.price;
                  return (
                    <tr key={service.id} className={service.available ? "" : "is-disabled"}>
                      <td>
                        <div className="adm-service-cell">
                          <strong>{service.name}</strong>
                          <span>
                            {service.brand} · {service.delivery_time}
                            {durationLabel(service) ? ` · ${durationLabel(service)}` : ""}
                          </span>
                          <em className="adm-mono">/services/{service.slug}</em>
                        </div>
                      </td>
                      <td>
                        <Pill tone={service.category === "rental" ? "gold" : "blue"}>
                          {categoryLabel(service.category)}
                        </Pill>
                      </td>
                      <td>
                        <div className="adm-price-editor">
                          <input
                            type="number"
                            min={1}
                            max={1_000_000_000}
                            step={1}
                            value={draft ?? String(service.price)}
                            aria-label={`Price for ${service.name}`}
                            onChange={(event) =>
                              setPriceDrafts((current) => ({
                                ...current,
                                [service.id]: event.target.value,
                              }))
                            }
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.preventDefault();
                                requestPriceChange(service);
                              }
                            }}
                          />
                          {dirty && (
                            <>
                              <button
                                type="button"
                                className="adm-btn adm-btn-primary adm-btn-sm"
                                onClick={() => requestPriceChange(service)}
                                title="Confirm and save new price"
                              >
                                <Save aria-hidden="true" /> Save
                              </button>
                              <button
                                type="button"
                                className="adm-icon-btn adm-icon-btn-sm"
                                aria-label="Discard price change"
                                onClick={() =>
                                  setPriceDrafts((current) => {
                                    const copy = { ...current };
                                    delete copy[service.id];
                                    return copy;
                                  })
                                }
                              >
                                <X aria-hidden="true" />
                              </button>
                            </>
                          )}
                        </div>
                        <span className="adm-cell-sub">Current: {money(service.price)}</span>
                      </td>
                      <td>
                        <div className="adm-pill-stack">
                          {service.available ? (
                            <Pill tone="green" dot>
                              Enabled
                            </Pill>
                          ) : (
                            <Pill tone="red" dot>
                              Disabled
                            </Pill>
                          )}
                          {service.duration_hours != null && (
                            <span className="adm-cell-sub">{service.duration_hours}h duration</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="adm-flag-list">
                          {service.is_new && (
                            <span className="adm-flag adm-flag-green">
                              <Sparkles aria-hidden="true" /> New
                            </span>
                          )}
                          {service.requires_imei && (
                            <span className="adm-flag adm-flag-blue">
                              <ShieldCheck aria-hidden="true" /> IMEI
                            </span>
                          )}
                          {service.is_pick && (
                            <span className="adm-flag adm-flag-gold">
                              <Star aria-hidden="true" /> {service.is_pick}
                            </span>
                          )}
                          {service.rank != null && (
                            <span className="adm-flag adm-flag-neutral">Rank {service.rank}</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="adm-row-actions adm-row-actions-end">
                          <button
                            type="button"
                            className="adm-btn adm-btn-outline adm-btn-sm"
                            onClick={() => setEditing(service)}
                          >
                            <Pencil aria-hidden="true" /> Edit
                          </button>
                          <button
                            type="button"
                            className={`adm-btn adm-btn-sm ${service.available ? "adm-btn-danger-outline" : "adm-btn-outline"}`}
                            onClick={() => requestAvailabilityChange(service)}
                          >
                            {service.available ? (
                              <>
                                <EyeOff aria-hidden="true" /> Disable
                              </>
                            ) : (
                              <>
                                <Eye aria-hidden="true" /> Enable
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="adm-footnote">
        <CircleDollarSign aria-hidden="true" /> Showing {filtered.length} of {data.services.length}{" "}
        services. Price and availability changes are validated on the server and published to the
        storefront immediately. Tool Rental prices are stored per duration row (3h, 6h, 24h, etc.),
        so each duration can be priced independently.
      </p>

      {editing !== undefined && (
        <ServiceFormModal
          service={editing}
          onClose={() => setEditing(undefined)}
          refresh={refresh}
        />
      )}

      <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
    </div>
  );
}
