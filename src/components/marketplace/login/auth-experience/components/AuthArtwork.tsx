import artworkImage from "../assets/auth-artwork.webp";
import styles from "../styles/AuthExperience.module.css";
import { useBranding } from "@/components/marketplace/other-features/branding";

/**
 * Left-hand artwork for the two-panel authentication experience. Uses the
 * admin-published promotional artwork when set, otherwise the bundled image.
 */
export function AuthArtwork() {
  const branding = useBranding();
  const src = branding.authArtworkUrl || artworkImage;
  return (
    <div className={styles.artwork}>
      <img
        className={styles.artworkImage}
        src={src}
        alt="TECHFIX UNLOCKER HUB Service Portal artwork"
        draggable={false}
        decoding="async"
        fetchPriority="high"
      />
    </div>
  );
}
