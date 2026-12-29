import artworkImage from "../assets/auth-artwork.webp";
import styles from "../styles/AuthExperience.module.css";

/**
 * Left-hand artwork for the two-panel authentication experience.
 *
 * The image lives inside this feature (`assets/auth-artwork.webp`) so it is
 * bundled locally. It is the "TECHFIX UNLOCKER HUB – SERVICE PORTAL" artwork:
 * a technician servicing a phone at a laptop workstation. The file has light
 * background padding above and below the scene so `object-fit: cover` can fill
 * a portrait panel without cropping the title, the technician or the phone.
 */
export function AuthArtwork() {
  return (
    <div className={styles.artwork}>
      <img
        className={styles.artworkImage}
        src={artworkImage}
        alt="TECHFIX UNLOCKER HUB Service Portal artwork: a technician servicing a phone at a laptop workstation."
        draggable={false}
        decoding="async"
        fetchPriority="high"
      />
    </div>
  );
}
