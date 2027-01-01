import { useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ImagePlus, Save, ShieldAlert, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  updateBranding,
  type AdminCapabilities,
  type AdminBranding,
} from "@/lib/admin/admin.functions";
import { ConfirmDialog, type ConfirmRequest } from "../components/primitives";
import { AdminButton } from "../components/AdminButton";
import { useAssetUpload } from "../hooks/useAssetUpload";

type AssetKey = keyof Pick<
  AdminBranding,
  "logoUrl" | "compactLogoUrl" | "faviconUrl" | "adminLogoUrl" | "authArtworkUrl"
>;

const ASSETS: Array<{ key: AssetKey; label: string; hint: string; previewClass: string }> = [
  {
    key: "logoUrl",
    label: "Main website logo",
    hint: "Full storefront header logo. PNG, JPEG or WebP, max 2 MB.",
    previewClass: "adm-branding-preview-logo",
  },
  {
    key: "compactLogoUrl",
    label: "Compact / mobile logo",
    hint: "Small logo for compact headers and mobile areas.",
    previewClass: "adm-branding-preview-compact",
  },
  {
    key: "faviconUrl",
    label: "Favicon",
    hint: "Browser tab icon. Use a square PNG or WebP for best results.",
    previewClass: "adm-branding-preview-favicon",
  },
  {
    key: "adminLogoUrl",
    label: "Admin panel logo",
    hint: "Replaces the console mark in the sidebar. Does not change storefront branding.",
    previewClass: "adm-branding-preview-logo",
  },
  {
    key: "authArtworkUrl",
    label: "Login / register promotional artwork",
    hint: "Artwork shown on the customer authentication screen. Use a portrait or square image.",
    previewClass: "adm-branding-preview-art",
  },
];

function AssetEditor({
  label,
  hint,
  previewClass,
  value,
  onChange,
  canEdit,
  canUpload,
  onBusy,
}: {
  label: string;
  hint: string;
  previewClass: string;
  value: string;
  onChange: (value: string) => void;
  canEdit: boolean;
  canUpload: boolean;
  onBusy: (busy: boolean) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const uploader = useAssetUpload();
  const [error, setError] = useState("");

  async function pick(file: File | undefined) {
    if (!file || !canEdit) return;
    setError("");
    try {
      if (!canUpload) {
        throw new Error(
          "The site-assets storage bucket is not available. Run deploy/admin-upgrade.sql first.",
        );
      }
      onBusy(true);
      const url = await uploader.upload(file, "branding");
      onChange(url);
      toast.success(`${label} uploaded. Save branding to publish it.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to upload this asset.");
    } finally {
      onBusy(false);
    }
  }

  return (
    <article className="adm-card adm-branding-card">
      <div className={`adm-branding-preview ${previewClass}`}>
        {value ? (
          <img src={value} alt={`${label} preview`} />
        ) : (
          <span>
            <ImagePlus aria-hidden="true" />
            Default asset
          </span>
        )}
      </div>
      <div className="adm-branding-body">
        <div>
          <h3>{label}</h3>
          <p>{hint}</p>
        </div>
        <label className="adm-field">
          <span>Asset URL</span>
          <input
            value={value}
            disabled={uploader.busy || !canEdit}
            placeholder="Upload a file or paste an https image URL"
            onChange={(event) => onChange(event.target.value)}
          />
        </label>
        {error && (
          <p className="adm-error" role="alert">
            {error}
          </p>
        )}
        <div className="adm-row-actions">
          <AdminButton
            size="sm"
            variant="outline"
            icon={<ImagePlus aria-hidden="true" />}
            loading={uploader.busy}
            disabled={!canEdit || !canUpload}
            onClick={() => inputRef.current?.click()}
          >
            {value ? "Replace image" : "Upload image"}
          </AdminButton>
          {value && (
            <AdminButton
              size="sm"
              variant="ghost"
              icon={<Trash2 aria-hidden="true" />}
              disabled={uploader.busy || !canEdit}
              onClick={() => onChange("")}
            >
              Remove
            </AdminButton>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          hidden
          onChange={(event) => {
            void pick(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>
    </article>
  );
}

export function BrandingForm({
  branding,
  capabilities,
  refresh,
}: {
  branding: AdminBranding;
  capabilities: AdminCapabilities;
  refresh: () => Promise<void>;
}) {
  const save = useServerFn(updateBranding);
  const [draft, setDraft] = useState<AdminBranding>(branding);
  const [uploading, setUploading] = useState<AssetKey[]>([]);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const canEdit = capabilities.branding;
  const canUpload = capabilities.assetsBucket;
  const anyUploading = uploading.length > 0;

  const dirty = useMemo(
    () =>
      ASSETS.some(
        (asset) => (draft[asset.key] ?? "").trim() !== (branding[asset.key] ?? "").trim(),
      ),
    [draft, branding],
  );

  function patch(key: AssetKey, value: string) {
    setError("");
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function setBusy(key: AssetKey, busy: boolean) {
    setUploading((current) =>
      busy ? Array.from(new Set([...current, key])) : current.filter((item) => item !== key),
    );
  }

  function validateUrl(value: string): boolean {
    return value === "" || /^(https?:\/\/|\/)/i.test(value.trim());
  }

  function prepare() {
    setError("");
    if (!canEdit) {
      setError("Branding management needs deploy/admin-upgrade.sql. No changes were made.");
      return;
    }
    if (anyUploading) {
      setError("Wait for the current image upload to finish before saving.");
      return;
    }
    if (ASSETS.some((asset) => !validateUrl(draft[asset.key] ?? ""))) {
      setError("Asset URLs must start with https://, http:// or a site path like /brand/logo.png.");
      return;
    }
    if (!dirty) {
      setError("There are no unsaved branding changes.");
      return;
    }
    setConfirm({
      title: "Publish these branding changes?",
      message:
        "The new assets become the live website identity for storefront visitors and administrators. The previous assets remain on disk until you remove them, so you can revert by restoring the old URL.",
      details: ASSETS.filter(
        (asset) => (draft[asset.key] ?? "").trim() !== (branding[asset.key] ?? "").trim(),
      ).map((asset) => `${asset.label}: ${draft[asset.key]?.trim() || "removed (use default)"}`),
      confirmLabel: "Publish branding",
      tone: "primary",
      onConfirm: async () => {
        await save({
          data: {
            logoUrl: (draft.logoUrl ?? "").trim(),
            compactLogoUrl: (draft.compactLogoUrl ?? "").trim(),
            faviconUrl: (draft.faviconUrl ?? "").trim(),
            adminLogoUrl: (draft.adminLogoUrl ?? "").trim(),
            authArtworkUrl: (draft.authArtworkUrl ?? "").trim(),
          },
        });
        toast.success("Website branding published. Storefront assets refresh on next load.");
        await refresh();
      },
    });
  }

  return (
    <div className="adm-form">
      {!canEdit && (
        <div className="adm-note adm-note-amber">
          <ShieldAlert aria-hidden="true" />
          <p>
            Branding management is locked until <code>deploy/admin-upgrade.sql</code> is applied.
            The storefront keeps using its bundled default assets.
          </p>
        </div>
      )}
      {canEdit && !canUpload && (
        <div className="adm-note adm-note-amber">
          <ShieldAlert aria-hidden="true" />
          <p>
            The <code>site-assets</code> storage bucket was not found. Re-run
            <code>deploy/admin-upgrade.sql</code> to enable image uploads. URL fields remain
            available for previously hosted assets.
          </p>
        </div>
      )}
      <div className="adm-note adm-note-blue">
        <ShieldAlert aria-hidden="true" />
        <p>
          Only PNG, JPEG and WebP files up to 2 MB are accepted. SVG uploads are rejected because
          they can contain active content. Uploads go to versioned paths in the public
          <code>site-assets</code> bucket; only administrators can write. Nothing changes on the
          live site until you publish.
        </p>
      </div>

      <div className="adm-branding-grid">
        {ASSETS.map((asset) => (
          <AssetEditor
            key={asset.key}
            label={asset.label}
            hint={asset.hint}
            previewClass={asset.previewClass}
            value={draft[asset.key] ?? ""}
            onChange={(value) => patch(asset.key, value)}
            canEdit={canEdit}
            canUpload={canUpload}
            onBusy={(busy) => setBusy(asset.key, busy)}
          />
        ))}
      </div>

      {error && (
        <p className="adm-error" role="alert">
          {error}
        </p>
      )}
      <div className="adm-branding-save">
        <div>
          <strong>{dirty ? "Unsaved branding changes" : "Branding is up to date"}</strong>
          <span>
            {branding.updatedAt
              ? `Last published ${new Date(branding.updatedAt).toLocaleString("en-GB")}`
              : "Using bundled default assets"}
          </span>
        </div>
        <div className="adm-row-actions">
          <AdminButton
            variant="ghost"
            disabled={!dirty || anyUploading}
            onClick={() => {
              setError("");
              setDraft(branding);
            }}
          >
            Discard changes
          </AdminButton>
          <AdminButton
            variant="primary"
            icon={<Save aria-hidden="true" />}
            disabled={!canEdit || !dirty || anyUploading}
            onClick={prepare}
          >
            Publish branding
          </AdminButton>
        </div>
      </div>
      <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
    </div>
  );
}
