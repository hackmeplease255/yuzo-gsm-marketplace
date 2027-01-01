import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  Archive,
  ArchiveRestore,
  BadgeCheck,
  CircleDollarSign,
  Eye,
  EyeOff,
  Filter,
  Pencil,
  Plus,
  Save,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { categoryLabel, money } from "@/lib/marketplace";
import {
  archiveService,
  deleteService,
  saveService,
  updateServicePrice,
  type AdminService,
} from "@/lib/admin/admin.functions";
import type { AdminSectionProps } from "../../types";
import {
  ConfirmDialog,
  EmptyState,
  Modal,
  Pill,
  SectionHeading,
  type ConfirmRequest,
} from "../../components/primitives";
import { AdminPagination } from "../../components/AdminPagination";
import { AdminSearch } from "../../components/AdminSearch";
import { ServiceForm } from "../../forms/ServiceForm";

const PAGE_SIZE = 8;
const TABS = [
  { id: "all", label: "All services" },
  { id: "rental", label: "Tool Rental" },
  { id: "licenses", label: "Licenses & Credits" },
  { id: "imei", label: "IMEI / SN" },
  { id: "files", label: "File Services" },
] as const;
type CategoryTab = (typeof TABS)[number]["id"];
type AvailabilityFilter = "all" | "live" | "disabled" | "archived";

function durationLabel(service: AdminService): string {
  if (service.duration_hours == null) return "";
  if (service.duration_hours >= 24 && service.duration_hours % 24 === 0) {
    const days = service.duration_hours / 24;
    return `${days} day${days === 1 ? "" : "s"} (${service.duration_hours}h)`;
  }
  return `${service.duration_hours} hour${service.duration_hours === 1 ? "" : "s"}`;
}

function isArchived(service: AdminService): boolean {
  return Boolean(service.archived_at);
}

function ServicePreview({ service, onClose }: { service: AdminService; onClose: () => void }) {
  const artwork = service.artwork_url ?? "";
  const logo = service.brand_logo_url ?? "";
  return (
    <Modal
      title={service.name}
      subtitle={`/${"services"}/${service.slug}`}
      onClose={onClose}
      size="wide"
      footer={
        <button type="button" className="adm-btn adm-btn-ghost" onClick={onClose}>
          Close preview
        </button>
      }
    >
      <div className="adm-service-preview">
        <div className="adm-service-preview-art">
          {artwork ? (
            <img src={artwork} alt={`${service.name} artwork`} />
          ) : (
            <div className="adm-service-preview-fallback">
              {logo ? (
                <img src={logo} alt={`${service.brand} logo`} />
              ) : (
                <Wrench aria-hidden="true" />
              )}
              <strong>{service.brand}</strong>
              <span>No artwork uploaded</span>
            </div>
          )}
        </div>
        <div className="adm-service-preview-info">
          <div className="adm-pill-row">
            <Pill tone={isArchived(service) ? "red" : service.available ? "green" : "amber"} dot>
              {isArchived(service) ? "Archived" : service.available ? "Enabled" : "Disabled"}
            </Pill>
            <Pill tone={service.category === "rental" ? "gold" : "blue"}>
              {categoryLabel(service.category) ?? service.category}
            </Pill>
            {logo && <Pill tone="neutral">Custom brand logo</Pill>}
          </div>
          <strong className="adm-order-amount">{money(service.price)}</strong>
          <p>{service.description || "No description provided for this service."}</p>
          <div className="adm-detail-grid">
            <div>
              <span>Brand / tool</span>
              <strong>{service.brand}</strong>
            </div>
            <div>
              <span>Delivery time</span>
              <strong>{service.delivery_time}</strong>
            </div>
            <div>
              <span>Duration</span>
              <strong>{durationLabel(service) || "One-time service"}</strong>
            </div>
            <div>
              <span>IMEI / serial required</span>
              <strong>{service.requires_imei ? "Yes" : "No"}</strong>
            </div>
            <div>
              <span>Featured placement</span>
              <strong>{service.is_pick || "Not featured"}</strong>
            </div>
            <div>
              <span>Popularity rank</span>
              <strong>{service.rank ?? "—"}</strong>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export function ServicesSection({ data, refresh }: AdminSectionProps) {
  const [tab, setTab] = useState<CategoryTab>("all");
  const [search, setSearch] = useState("");
  const [visible, setVisible] = useState<AvailabilityFilter>("all");
  const [brand, setBrand] = useState("all");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [editing, setEditing] = useState<AdminService | null | undefined>(undefined);
  const [preview, setPreview] = useState<AdminService | null>(null);
  const setPrice = useServerFn(updateServicePrice);
  const archive = useServerFn(archiveService);
  const remove = useServerFn(deleteService);
  const saveFeature = useServerFn(saveService);
  const capabilities = data.capabilities;

  const brands = useMemo(
    () =>
      Array.from(new Set(data.services.map((service) => service.brand))).sort((a, b) =>
        a.localeCompare(b),
      ),
    [data.services],
  );

  useEffect(() => {
    setPage(1);
  }, [tab, search, visible, brand]);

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
      if (visible === "archived" && !isArchived(service)) return false;
      if (visible !== "archived" && isArchived(service)) return false;
      if (visible === "live" && !service.available) return false;
      if (visible === "disabled" && service.available) return false;
      if (brand !== "all" && service.brand !== brand) return false;
      if (!query) return true;
      return [service.name, service.slug, service.brand, service.description ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [data.services, tab, visible, brand, search]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const visibleRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const liveCount = data.services.filter((s) => s.available && !isArchived(s)).length;
  const archivedCount = data.services.filter(isArchived).length;
  const disabledCount = data.services.filter((s) => !s.available && !isArchived(s)).length;
  const allVisibleSelected =
    visibleRows.length > 0 && visibleRows.every((service) => selectedIds.includes(service.id));

  function toggleSelected(id: string) {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  function toggleAllVisible() {
    if (allVisibleSelected) {
      setSelectedIds((current) =>
        current.filter((id) => !visibleRows.some((row) => row.id === id)),
      );
    } else {
      setSelectedIds((current) =>
        Array.from(new Set([...current, ...visibleRows.map((row) => row.id)])),
      );
    }
  }

  function requestPriceChange(service: AdminService) {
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
        `Price: ${money(service.price)} → ${money(next)}`,
        "The change is recorded in the administrator audit log.",
      ],
      confirmLabel: "Save new price",
      tone: next < service.price ? "warning" : "primary",
      onConfirm: async () => {
        await setPrice({ data: { serviceId: service.id, price: next } });
        toast.success(`${service.name} price updated to ${money(next)}.`);
        setPriceDrafts((current) => {
          const copy = { ...current };
          delete copy[service.id];
          return copy;
        });
        await refresh();
      },
    });
  }

  function requestAvailabilityChange(service: AdminService) {
    const next = !service.available;
    setConfirm({
      title: next ? `Enable “${service.name}”?` : `Disable “${service.name}”?`,
      message: next
        ? "The service becomes visible and orderable on the storefront immediately."
        : "Customers will see this service as unavailable and cannot order it. Existing orders are not affected. Archive retired services to remove them from the storefront.",
      details: [
        `Service: ${service.name}`,
        `Category: ${categoryLabel(service.category) ?? service.category}`,
        `Status: ${service.available ? "Enabled" : "Disabled"} → ${next ? "Enabled" : "Disabled"}`,
      ],
      confirmLabel: next ? "Enable service" : "Disable service",
      tone: next ? "primary" : "warning",
      onConfirm: async () => {
        await setPrice({ data: { serviceId: service.id, price: service.price, available: next } });
        toast.success(`${service.name} ${next ? "enabled" : "disabled"} on the storefront.`);
        await refresh();
      },
    });
  }

  function requestArchive(service: AdminService, restore: boolean) {
    if (!capabilities.serviceArchive) {
      toast.error("Service archiving needs deploy/admin-upgrade.sql.");
      return;
    }
    setConfirm({
      title: restore ? `Restore “${service.name}” from archive?` : `Archive “${service.name}”?`,
      message: restore
        ? "The service returns to the catalogue but stays disabled until you enable it. Historical orders remain unchanged."
        : "Archived services are removed from the storefront and cannot be ordered. Existing orders and their history are preserved.",
      details: [
        `Service: ${service.name}`,
        `Action: ${restore ? "Archived → Restored (disabled)" : "Removed from active catalogue"}`,
        "Recorded in the administrator audit log.",
      ],
      confirmLabel: restore ? "Restore service" : "Archive service",
      tone: restore ? "primary" : "warning",
      onConfirm: async () => {
        await archive({ data: { serviceId: service.id, archive: !restore } });
        toast.success(`${service.name} ${restore ? "restored" : "archived"}.`);
        setSelectedIds((current) => current.filter((id) => id !== service.id));
        await refresh();
      },
    });
  }

  function requestDelete(service: AdminService) {
    if (!capabilities.serviceArchive) {
      toast.error("Permanent deletion needs deploy/admin-upgrade.sql.");
      return;
    }
    setConfirm({
      title: `Permanently delete “${service.name}”?`,
      message:
        "This cannot be undone. Deletion is only allowed when the service has no historical orders. If any order references it, the server refuses and you must keep it archived.",
      details: [
        `Service: ${service.name}`,
        `Slug: /services/${service.slug}`,
        "The database preserves order history and blocks deletion when orders exist.",
      ],
      confirmLabel: "Delete permanently",
      tone: "danger",
      onConfirm: async () => {
        await remove({ data: { serviceId: service.id } });
        toast.success(`${service.name} permanently deleted.`);
        setSelectedIds((current) => current.filter((id) => id !== service.id));
        await refresh();
      },
    });
  }

  function requestBulkAvailability(nextAvailable: boolean) {
    const selected = data.services.filter((service) => selectedIds.includes(service.id));
    if (selected.length === 0) {
      toast.info("Select at least one service first.");
      return;
    }
    setConfirm({
      title: `${nextAvailable ? "Enable" : "Disable"} ${selected.length} selected service(s)?`,
      message: nextAvailable
        ? "These services become visible and orderable on the storefront immediately. Archived services in the selection are restored first."
        : "These services stop accepting new orders immediately. Existing orders are not affected.",
      details: selected.slice(0, 8).map((service) => `• ${service.name}`),
      confirmLabel: nextAvailable ? "Enable selected" : "Disable selected",
      tone: nextAvailable ? "primary" : "warning",
      onConfirm: async () => {
        const failures: string[] = [];
        for (const service of selected) {
          try {
            if (nextAvailable && isArchived(service)) {
              if (!capabilities.serviceArchive)
                throw new Error("Archive restore is not available.");
              await archive({ data: { serviceId: service.id, archive: false } });
            }
            await setPrice({
              data: { serviceId: service.id, price: service.price, available: nextAvailable },
            });
          } catch (caught) {
            failures.push(
              `${service.name}: ${caught instanceof Error ? caught.message : "failed"}`,
            );
          }
        }
        if (failures.length > 0) {
          await refresh();
          throw new Error(
            `${selected.length - failures.length} updated, ${failures.length} failed. ${failures[0]}`,
          );
        }
        toast.success(`${selected.length} service(s) ${nextAvailable ? "enabled" : "disabled"}.`);
        setSelectedIds([]);
        await refresh();
      },
    });
  }

  function requestBulkArchive() {
    if (!capabilities.serviceArchive) {
      toast.error("Bulk archive needs deploy/admin-upgrade.sql.");
      return;
    }
    const selected = data.services.filter((s) => selectedIds.includes(s.id) && !isArchived(s));
    if (selected.length === 0) {
      toast.info("Select at least one active service to archive.");
      return;
    }
    setConfirm({
      title: `Archive ${selected.length} selected service(s)?`,
      message:
        "Archived services are hidden from the storefront and cannot be ordered. Historical orders remain intact and can be restored later.",
      details: selected.slice(0, 8).map((service) => `• ${service.name}`),
      confirmLabel: "Archive selected",
      tone: "warning",
      onConfirm: async () => {
        for (const service of selected) {
          await archive({ data: { serviceId: service.id, archive: true } });
        }
        toast.success(`${selected.length} service(s) archived.`);
        setSelectedIds([]);
        await refresh();
      },
    });
  }

  function requestFeature(service: AdminService) {
    const nextPick = service.is_pick ? null : "rental";
    setConfirm({
      title: nextPick
        ? `Feature “${service.name}” in Our Picks?`
        : `Remove “${service.name}” from Featured?`,
      message: nextPick
        ? "The service will be placed in the Tool Rental featured group with its current details and artwork."
        : "The service stays live in the catalogue but no longer appears in a featured group.",
      confirmLabel: nextPick ? "Add to featured" : "Remove from featured",
      tone: "primary",
      onConfirm: async () => {
        await saveFeature({
          data: {
            id: service.id,
            slug: service.slug,
            name: service.name,
            category: service.category as "imei" | "licenses" | "rental" | "files",
            brand: service.brand,
            description: service.description ?? "",
            durationHours: service.duration_hours,
            deliveryTime: service.delivery_time,
            price: service.price,
            available: service.available,
            requiresImei: service.requires_imei,
            isNew: service.is_new,
            isPick: nextPick,
            rank: service.rank,
            artworkUrl: service.artwork_url ?? "",
            brandLogoUrl: service.brand_logo_url ?? "",
          },
        });
        toast.success(
          nextPick
            ? `${service.name} added to featured.`
            : `${service.name} removed from featured.`,
        );
        await refresh();
      },
    });
  }

  return (
    <div className="adm-section">
      <SectionHeading
        title="Services & catalogue"
        description="Create and edit services, control pricing and availability, upload product artwork, feature items and archive retired services without breaking order history."
        actions={
          <button
            type="button"
            className="adm-btn adm-btn-primary"
            onClick={() => setEditing(null)}
          >
            <Plus aria-hidden="true" /> Add new service
          </button>
        }
      />

      {!capabilities.upgrade && (
        <div className="adm-note adm-note-amber">
          <ShieldAlert aria-hidden="true" />
          <p>
            Service editing and pricing work now. Artwork upload, archiving and permanent deletion
            stay locked until <code>deploy/admin-upgrade.sql</code> is applied to Supabase.
          </p>
        </div>
      )}

      <div className="adm-mini-stats">
        <div className="adm-mini-stat adm-tone-blue">
          <span>
            <Wrench aria-hidden="true" /> Total services
          </span>
          <strong>{data.services.length}</strong>
          <em>{archivedCount} archived</em>
        </div>
        <div className="adm-mini-stat adm-tone-green">
          <span>
            <BadgeCheck aria-hidden="true" /> Live &amp; orderable
          </span>
          <strong>{liveCount}</strong>
          <em>Visible on the storefront</em>
        </div>
        <div className="adm-mini-stat adm-tone-amber">
          <span>
            <EyeOff aria-hidden="true" /> Disabled
          </span>
          <strong>{disabledCount}</strong>
          <em>Hidden but not archived</em>
        </div>
        <div className="adm-mini-stat adm-tone-purple">
          <span>
            <CircleDollarSign aria-hidden="true" /> Catalogue price range
          </span>
          <strong>
            {data.services.length === 0
              ? "—"
              : `${money(Math.min(...data.services.map((s) => s.price)))} – ${money(
                  Math.max(...data.services.map((s) => s.price)),
                )}`}
          </strong>
          <em>Active and disabled services</em>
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
            {item.label} <span>{counts[item.id] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="adm-filter-row">
        <AdminSearch
          small
          value={search}
          onChange={setSearch}
          placeholder="Search services by name, brand or slug"
          label="Search services"
        />
        <div className="adm-filter-pills" role="group" aria-label="Filter services by availability">
          {(
            [
              ["all", "All active"],
              ["live", "Enabled"],
              ["disabled", "Disabled"],
              ["archived", `Archived${archivedCount ? ` (${archivedCount})` : ""}`],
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
        <label className="adm-select-wrap">
          <span className="adm-filter-label">Brand</span>
          <select
            value={brand}
            onChange={(event) => setBrand(event.target.value)}
            aria-label="Filter by brand"
          >
            <option value="all">All brands</option>
            {brands.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
      </div>

      {selectedIds.length > 0 && (
        <div className="adm-bulk-bar" role="region" aria-label="Bulk service actions">
          <span>
            <strong>{selectedIds.length}</strong> service(s) selected
          </span>
          <div className="adm-row-actions">
            <button
              type="button"
              className="adm-btn adm-btn-outline adm-btn-sm"
              onClick={() => requestBulkAvailability(true)}
            >
              <Eye aria-hidden="true" /> Enable selected
            </button>
            <button
              type="button"
              className="adm-btn adm-btn-outline adm-btn-sm"
              onClick={() => requestBulkAvailability(false)}
            >
              <EyeOff aria-hidden="true" /> Disable selected
            </button>
            <button
              type="button"
              className="adm-btn adm-btn-warning adm-btn-sm"
              disabled={!capabilities.serviceArchive}
              title={capabilities.serviceArchive ? undefined : "Requires deploy/admin-upgrade.sql"}
              onClick={requestBulkArchive}
            >
              <Archive aria-hidden="true" /> Archive selected
            </button>
            <button
              type="button"
              className="adm-btn adm-btn-ghost adm-btn-sm"
              onClick={() => setSelectedIds([])}
            >
              Clear
            </button>
          </div>
        </div>
      )}

      <div className="adm-card adm-table-card">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Filter aria-hidden="true" />}
            title="No services match"
            description="Try another category, brand or availability filter, clear the search box, or add a new service."
          />
        ) : (
          <>
            <div className="adm-table-wrap">
              <table className="adm-table adm-services-table">
                <thead>
                  <tr>
                    <th scope="col" className="adm-check-col">
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={toggleAllVisible}
                        aria-label="Select all visible services"
                      />
                    </th>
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
                  {visibleRows.map((service) => {
                    const draft = priceDrafts[service.id];
                    const dirty = draft !== undefined && Number(draft) !== service.price;
                    const archived = isArchived(service);
                    return (
                      <tr
                        key={service.id}
                        className={
                          archived ? "is-archived" : service.available ? "" : "is-disabled"
                        }
                      >
                        <td className="adm-check-col">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(service.id)}
                            onChange={() => toggleSelected(service.id)}
                            aria-label={`Select ${service.name}`}
                          />
                        </td>
                        <td>
                          <div className="adm-service-cell adm-service-cell-rich">
                            <div className="adm-service-thumb" aria-hidden="true">
                              {service.artwork_url ? (
                                <img src={service.artwork_url} alt="" />
                              ) : service.brand_logo_url ? (
                                <img src={service.brand_logo_url} alt="" />
                              ) : (
                                <Wrench />
                              )}
                            </div>
                            <div>
                              <strong>{service.name}</strong>
                              <span>
                                {service.brand} · {service.delivery_time}
                                {durationLabel(service) ? ` · ${durationLabel(service)}` : ""}
                              </span>
                              <em className="adm-mono">/services/{service.slug}</em>
                            </div>
                          </div>
                        </td>
                        <td>
                          <Pill tone={service.category === "rental" ? "gold" : "blue"}>
                            {categoryLabel(service.category) ?? service.category}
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
                              disabled={archived}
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
                                  if (!archived) requestPriceChange(service);
                                }
                              }}
                            />
                            {dirty && !archived && (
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
                            {archived ? (
                              <Pill tone="red" dot>
                                Archived
                              </Pill>
                            ) : service.available ? (
                              <Pill tone="green" dot>
                                Enabled
                              </Pill>
                            ) : (
                              <Pill tone="amber" dot>
                                Disabled
                              </Pill>
                            )}
                            {service.duration_hours != null && (
                              <span className="adm-cell-sub">
                                {service.duration_hours}h duration
                              </span>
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
                            {service.artwork_url && (
                              <span className="adm-flag adm-flag-purple">Artwork</span>
                            )}
                          </div>
                        </td>
                        <td>
                          <div className="adm-row-actions adm-row-actions-end">
                            <button
                              type="button"
                              className="adm-icon-btn adm-icon-btn-sm"
                              onClick={() => setPreview(service)}
                              aria-label={`Preview ${service.name}`}
                              title="Preview service"
                            >
                              <Eye aria-hidden="true" />
                            </button>
                            {archived ? (
                              <>
                                <button
                                  type="button"
                                  className="adm-btn adm-btn-outline adm-btn-sm"
                                  disabled={!capabilities.serviceArchive}
                                  onClick={() => requestArchive(service, true)}
                                >
                                  <ArchiveRestore aria-hidden="true" /> Restore
                                </button>
                                <button
                                  type="button"
                                  className="adm-btn adm-btn-danger-outline adm-btn-sm"
                                  disabled={!capabilities.serviceArchive}
                                  onClick={() => requestDelete(service)}
                                >
                                  <Trash2 aria-hidden="true" /> Delete
                                </button>
                              </>
                            ) : (
                              <>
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
                                <button
                                  type="button"
                                  className="adm-btn adm-btn-outline adm-btn-sm"
                                  onClick={() => requestFeature(service)}
                                  title={
                                    service.is_pick ? "Remove from featured" : "Add to featured"
                                  }
                                >
                                  <Star aria-hidden="true" />{" "}
                                  {service.is_pick ? "Unfeature" : "Feature"}
                                </button>
                                <button
                                  type="button"
                                  className="adm-icon-btn adm-icon-btn-sm"
                                  disabled={!capabilities.serviceArchive}
                                  title={
                                    capabilities.serviceArchive
                                      ? "Archive service"
                                      : "Requires deploy/admin-upgrade.sql"
                                  }
                                  aria-label={`Archive ${service.name}`}
                                  onClick={() => requestArchive(service, false)}
                                >
                                  <Archive aria-hidden="true" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <AdminPagination
              page={safePage}
              pageCount={pageCount}
              total={filtered.length}
              label="services"
              onPage={setPage}
            />
          </>
        )}
      </div>

      <p className="adm-footnote">
        <CircleDollarSign aria-hidden="true" /> Showing {filtered.length} of {data.services.length}{" "}
        services. Price and availability changes are validated on the server and published live.
        Archived services keep all historical orders; permanent deletion is only allowed for
        services with no orders.
        {capabilities.upgrade && capabilities.assetsBucket
          ? " Artwork uploads use the admin-only site-assets storage bucket."
          : ""}
      </p>

      {editing !== undefined && (
        <ServiceForm
          service={editing}
          capabilities={capabilities}
          onClose={() => setEditing(undefined)}
          refresh={refresh}
        />
      )}
      {preview && <ServicePreview service={preview} onClose={() => setPreview(null)} />}
      <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
    </div>
  );
}
