import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const ALLOWED = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
} as const;

const MAX_BYTES = 2 * 1024 * 1024;

/**
 * Uploads a branding/catalogue image to the public "site-assets" bucket.
 * Storage RLS only allows authenticated administrators to write. SVG is
 * rejected on purpose because untrusted SVG can carry active content.
 */
export function useAssetUpload() {
  const [busy, setBusy] = useState(false);

  async function upload(file: File, folder: "branding" | "services"): Promise<string> {
    const extension = ALLOWED[file.type as keyof typeof ALLOWED];
    if (!extension) throw new Error("Use a PNG, JPEG or WebP image. SVG uploads are not allowed.");
    if (file.size <= 0) throw new Error("The selected file is empty.");
    if (file.size > MAX_BYTES) throw new Error("Image is larger than 2 MB. Choose a smaller file.");

    setBusy(true);
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!sessionData.session)
        throw new Error("Your administrator session has expired. Sign in again.");
      if (!/^[0-9a-f-]{36}$/i.test(sessionData.session.user.id)) {
        throw new Error("Invalid administrator session.");
      }

      const random =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID().slice(0, 8)
          : Math.random().toString(36).slice(2, 10);
      const path = `${folder}/${Date.now()}-${random}.${extension}`;
      const { error } = await supabase.storage.from("site-assets").upload(path, file, {
        cacheControl: "31536000",
        contentType: file.type,
        upsert: false,
      });
      if (error) {
        if (/bucket|not found|does not exist/i.test(error.message)) {
          throw new Error(
            "Asset storage is not configured yet. Run deploy/admin-upgrade.sql to create the site-assets bucket.",
          );
        }
        if (/policy|permission|unauthorized|row-level/i.test(error.message)) {
          throw new Error(
            "Storage rejected this upload. Your account may no longer be an administrator.",
          );
        }
        throw new Error(error.message);
      }
      const { data } = supabase.storage.from("site-assets").getPublicUrl(path);
      if (!data.publicUrl) throw new Error("Upload finished but no public URL was returned.");
      return data.publicUrl;
    } finally {
      setBusy(false);
    }
  }

  return { upload, busy };
}
