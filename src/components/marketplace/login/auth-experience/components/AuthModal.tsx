import type { ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ShieldCheck, X } from "lucide-react";
import { AuthArtwork } from "./AuthArtwork";
import styles from "../styles/AuthExperience.module.css";

export type AuthModalProps = {
  open?: boolean | undefined;
  presentation?: "modal" | "page" | undefined;
  title: string;
  description?: string | undefined;
  onRequestClose?: (() => void) | undefined;
  children: ReactNode;
};

const DEFAULT_DESCRIPTION =
  "Access your TECHFIX UNLOCKER HUB wallet, orders and GSM services.";

/**
 * Shared two-panel shell for the login and registration experience. In modal
 * presentation it uses a Radix dialog portal for focus trapping, Escape and
 * outside-click handling; the page presentation keeps the same composition on
 * the standalone /auth and /register routes.
 */
export function AuthModal({
  open = true,
  presentation = "modal",
  title,
  description = DEFAULT_DESCRIPTION,
  onRequestClose,
  children,
}: AuthModalProps) {
  if (presentation === "page") {
    return (
      <main className={styles.pageCanvas} aria-label={title}>
        <span className={styles.pageGlow} aria-hidden="true" />
        <div className={styles.pageCard}>
          <div className={styles.card}>
            <AuthArtwork />
            <div className={styles.panel} data-auth-panel="">
              {children}
            </div>
          </div>
        </div>
        <p className={styles.pageSecurity}>
          <ShieldCheck aria-hidden="true" />
          Secure account access · TECHFIX UNLOCKER HUB
        </p>
      </main>
    );
  }

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onRequestClose?.();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className={styles.overlay} />
        <DialogPrimitive.Content
          className={styles.modal}
          tabIndex={-1}
          onOpenAutoFocus={(event) => {
            // Focus the panel container instead of the first input so phones do
            // not pop the keyboard over the artwork the moment the modal opens.
            event.preventDefault();
            const content = event.currentTarget as HTMLElement | null;
            content?.focus({ preventScroll: true });
          }}
        >
          <DialogPrimitive.Title className={styles.srOnly}>{title}</DialogPrimitive.Title>
          <DialogPrimitive.Description className={styles.srOnly}>
            {description}
          </DialogPrimitive.Description>
          <div className={styles.card}>
            <AuthArtwork />
            <div className={styles.panel} data-auth-panel="">
              {children}
            </div>
            {onRequestClose && (
              <DialogPrimitive.Close className={styles.closeButton} aria-label="Close">
                <X aria-hidden="true" />
              </DialogPrimitive.Close>
            )}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
