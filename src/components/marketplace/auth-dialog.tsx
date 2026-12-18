import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { AuthForm } from "./auth-form";
import { Logo } from "./logo";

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
      <DialogContent className="auth-dialog auth-dialog-split">
        <DialogTitle className="screen-reader-only">
          {mode === "register" ? "Create your account" : "Customer login"}
        </DialogTitle>
        <DialogDescription className="screen-reader-only">
          Access your TECHFIXUNLOCKER HUB wallet, orders and GSM services.
        </DialogDescription>
        <div className="auth-dialog-brand">
          <Logo />
          <h2>
            Your next GSM solution.
            <br />
            <span>Just a few clicks away.</span>
          </h2>
          <p>
            One account for professional unlocking services, software licenses, GSM tools and
            firmware.
          </p>
          <div className="hero-proof">
            <span>Secure account</span>
            <span>Faster results</span>
          </div>
        </div>
        <div className="auth-dialog-body">
          {mode && (
            <AuthForm
              mode={mode}
              presentation="modal"
              onModeChange={onModeChange}
              onClose={onClose}
              onSuccess={onClose}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
