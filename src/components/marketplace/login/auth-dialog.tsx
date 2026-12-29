import { useEffect, useState } from "react";
import { AuthExperience } from "./auth-experience";

/**
 * Modal host used by the header and service pages. The content stays mounted
 * while Radix plays the closing animation, so the last requested mode is kept
 * around until the dialog is fully closed.
 */
export function AuthDialog({
  mode,
  onModeChange,
  onClose,
}: {
  mode: "login" | "register" | null;
  onModeChange: (mode: "login" | "register") => void;
  onClose: () => void;
}) {
  const [renderedMode, setRenderedMode] = useState<"login" | "register">(mode ?? "login");

  useEffect(() => {
    if (mode) setRenderedMode(mode);
  }, [mode]);

  return (
    <AuthExperience
      mode={renderedMode}
      presentation="modal"
      open={mode !== null}
      onModeChange={onModeChange}
      onSuccess={onClose}
      onClose={onClose}
    />
  );
}
