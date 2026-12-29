import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { AuthForm } from "./auth-form";

export function AuthDialog({
  mode,
  onModeChange,
  onClose,
}: {
  mode: "login" | "register" | null;
  onModeChange: (mode: "login" | "register") => void;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={mode !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="auth-dialog">
        <DialogTitle className="screen-reader-only">
          {mode === "register" ? "Create your account" : "Customer login"}
        </DialogTitle>
        <DialogDescription className="screen-reader-only">
          Access your TECHFIX UNLOCKER HUB wallet, orders and GSM services.
        </DialogDescription>
        {mode && (
          <AuthForm
            mode={mode}
            presentation="modal"
            onModeChange={onModeChange}
            onClose={onClose}
            onSuccess={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
