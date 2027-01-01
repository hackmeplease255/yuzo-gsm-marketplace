import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ImagePlus, Save, ShieldAlert, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { money } from "@/lib/marketplace";
import {
  saveService,
  type AdminCapabilities,
  type AdminService,
} from "@/lib/admin/admin.functions";
import { Modal } from "../components/primitives";
import { AdminButton } from "../components/AdminButton";
import { useAssetUpload } from "../hooks/useAssetUpload";

const PICK_OPTIONS = [
  { value: "", label: "Not featured" },
  { value: "unlocktool", label: "Our picks · UnlockTool" },
  { value: "chimera", label: "Our picks · Chimera" },
  { value: "rental", label: "Our picks · Tool rental" },
];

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
  artworkUrl: string;
  brandLogoUrl: string;
};

function draftFrom(service: AdminService | null): Draft {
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
      artworkUrl: "",
      brandLogoUrl: "",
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
    artworkUrl: service.artwork_url ?? "",
    brandLogoUrl: service.brand_logo_url ?? "",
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

export function ServiceForm({
  service,
  capabilities,
  onClose,
  refresh,
}: {
  service: AdminService | null;
  capabilities: AdminCapabilities;
  onClose: () => void;
  refresh: () => Promise<void>;
}) {
  const [draft, setDraft] = useState<Draft>(() => draftFrom(service));
  const [slugTouched, setSlugTouched] = useState(!!service);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const artworkInput = useRef<HTMLInputElement>(null);
  const logoInput = useRef<HTMLInputElement>(null);
  const artworkUpload = useAssetUpload();
  const logoUpload = useAssetUpload();
  const save = useServerFn(saveService);
  const canArtwork = capabilities.serviceArtwork;
  const canUpload = capabilities.assetsBucket;

  function patch(next: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...next }));
  }

  async function pickAsset(
    kind: "artwork" | "logo",
    file: File | undefined,
    uploader: ReturnType<typeof useAssetUpload>,
  ) {
    if (!file || !canArtwork) return;
    setError("");
    try {
      if (!canUpload) {
        throw new Error(
          "The site-assets storage bucket is not available. Run deploy/admin-upgrade.sql first.",
        );
      }
      const url = await uploader.upload(file, "services");
      if (kind === "artwork") patch({ artworkUrl: url });
      else patch({ brandLogoUrl: url });
      toast.success("Image uploaded. Save the service to publish it.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to upload this image.");
    }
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
    if (draft.name.trim().length < 2) {
      setError("Enter a service name of at least 2 characters.");
      return;
    }
    if (draft.brand.trim().length < 1) {
      setError("Enter a brand or tool name.");
      return;
    }
    if (draft.deliveryTime.trim().length < 1) {
      setError("Enter a delivery time.");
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
          artworkUrl: draft.artworkUrl,
          brandLogoUrl: draft.brandLogoUrl,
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

  const uploadBusy = artworkUpload.busy || logoUpload.busy;

  return (
    <Modal
      title={service ? `Edit ${service.name}` : "Add a new service"}
      subtitle={
        service
          ? "Update catalogue details, artwork, availability and pricing. Every change is recorded in the audit log."
          : "Create a new rental, activation, IMEI or file service for customers."
      }
      onClose={() => {
        if (!busy && !uploadBusy) onClose();
      }}
      size="wide"
      footer={
        <>
          <AdminButton variant="ghost" disabled={busy || uploadBusy} onClick={onClose}>
            Cancel
          </AdminButton>
          <AdminButton
            variant="primary"
            icon={<Save aria-hidden="true" />}
            loading={busy}
            disabled={uploadBusy}
            onClick={() => void submit()}
          >
            {service ? "Save service" : "Add service"}
          </AdminButton>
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
              <option value="licenses">Licenses &amp; Credits</option>
              <option value="imei">IMEI / SN Service</option>
              <option value="files">File Services</option>
            </select>
          </label>
          <label className="adm-field">
            <span>Tool or brand name</span>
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
            <em>Storefront path: /services/{draft.slug || "your-slug"}</em>
          </label>
          <label className="adm-field">
            <span>
              Rental duration in hours {draft.category === "rental" ? "(required)" : "(optional)"}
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
            <em>
              {Number.isFinite(Number(draft.price)) && Number(draft.price) > 0
                ? `Preview: ${money(Math.round(Number(draft.price)))}`
                : "Prices are stored in TZS and converted by the storefront market switcher."}
            </em>
          </label>
          <label className="adm-field adm-field-wide">
            <span>Service description</span>
            <textarea
              rows={3}
              maxLength={2000}
              value={draft.description}
              placeholder="What the customer receives and what is included."
              onChange={(event) => patch({ description: event.target.value })}
            />
            <em>{draft.description.length}/2000 characters</em>
          </label>
          <label className="adm-field">
            <span>Featured placement</span>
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
            <span>Popularity rank</span>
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

        <div className="adm-asset-grid">
          <div className="adm-asset-field">
            <div className="adm-asset-preview">
              {draft.artworkUrl ? (
                <img src={draft.artworkUrl} alt="Service artwork preview" />
              ) : (
                <ImagePlus aria-hidden="true" />
              )}
            </div>
            <div>
              <strong>Service artwork</strong>
              <span>PNG, JPEG or WebP · max 2 MB. Shown on service cards and detail pages.</span>
              <div className="adm-row-actions">
                <AdminButton
                  size="sm"
                  variant="outline"
                  icon={<ImagePlus aria-hidden="true" />}
                  loading={artworkUpload.busy}
                  disabled={!canArtwork || !canUpload || busy}
                  onClick={() => artworkInput.current?.click()}
                >
                  {draft.artworkUrl ? "Replace artwork" : "Upload artwork"}
                </AdminButton>
                {draft.artworkUrl && (
                  <AdminButton
                    size="sm"
                    variant="ghost"
                    icon={<Trash2 aria-hidden="true" />}
                    disabled={busy}
                    onClick={() => patch({ artworkUrl: "" })}
                  >
                    Remove
                  </AdminButton>
                )}
              </div>
              <input
                ref={artworkInput}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                hidden
                onChange={(event) => {
                  void pickAsset("artwork", event.target.files?.[0], artworkUpload);
                  event.target.value = "";
                }}
              />
            </div>
          </div>
          <div className="adm-asset-field">
            <div className="adm-asset-preview adm-asset-preview-logo">
              {draft.brandLogoUrl ? (
                <img src={draft.brandLogoUrl} alt="Brand logo preview" />
              ) : (
                <ImagePlus aria-hidden="true" />
              )}
            </div>
            <div>
              <strong>Brand / tool logo</strong>
              <span>Optional logo for the tool or brand shown with this service.</span>
              <div className="adm-row-actions">
                <AdminButton
                  size="sm"
                  variant="outline"
                  icon={<ImagePlus aria-hidden="true" />}
                  loading={logoUpload.busy}
                  disabled={!canArtwork || !canUpload || busy}
                  onClick={() => logoInput.current?.click()}
                >
                  {draft.brandLogoUrl ? "Replace logo" : "Upload logo"}
                </AdminButton>
                {draft.brandLogoUrl && (
                  <AdminButton
                    size="sm"
                    variant="ghost"
                    icon={<Trash2 aria-hidden="true" />}
                    disabled={busy}
                    onClick={() => patch({ brandLogoUrl: "" })}
                  >
                    Remove
                  </AdminButton>
                )}
              </div>
              <input
                ref={logoInput}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                hidden
                onChange={(event) => {
                  void pickAsset("logo", event.target.files?.[0], logoUpload);
                  event.target.value = "";
                }}
              />
            </div>
          </div>
        </div>

        {!canArtwork && (
          <div className="adm-note adm-note-amber">
            <ShieldAlert aria-hidden="true" />
            <p>
              Artwork upload is locked until <code>deploy/admin-upgrade.sql</code> is applied. You
              can still create and edit all text, pricing and availability fields.
            </p>
          </div>
        )}
        {canArtwork && !canUpload && (
          <div className="adm-note adm-note-amber">
            <ShieldAlert aria-hidden="true" />
            <p>
              Branding storage bucket <code>site-assets</code> is missing. Re-run
              <code>deploy/admin-upgrade.sql</code> to enable uploads.
            </p>
          </div>
        )}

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
