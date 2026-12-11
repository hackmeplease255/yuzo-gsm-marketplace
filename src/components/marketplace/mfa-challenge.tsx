import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export function MfaChallenge({
  onVerified,
  onCancel,
}: {
  onVerified: () => void;
  onCancel: () => void;
}) {
  const [factorId, setFactorId] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const { data, error: listError } = await supabase.auth.mfa.listFactors();
      if (!active) return;
      if (listError) setError(listError.message);
      else {
        const factor = (data.totp ?? []).find((item) => item.status === "verified");
        if (factor) setFactorId(factor.id);
        else setError("No verified authenticator was found. Sign in again.");
      }
      setReady(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!factorId) return;
    setBusy(true);
    setError("");
    try {
      const challenge = await supabase.auth.mfa.challenge({ factorId });
      if (challenge.error) throw challenge.error;
      const result = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challenge.data.id,
        code: code.trim(),
      });
      if (result.error) throw result.error;
      onVerified();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "That code did not work. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    await supabase.auth.signOut();
    onCancel();
  }

  return (
    <div>
      <h2>Two-step check</h2>
      <p className="auth-subtitle">Enter the 6-digit code from your authenticator app.</p>
      {!ready ? (
        <p className="text-xs text-muted-foreground">
          <Loader2 className="inline size-4 animate-spin" /> Checking your account…
        </p>
      ) : (
        <form onSubmit={verify}>
          <div className="field">
            <label htmlFor="mfa-code">Security code</label>
            <div className="auth-input">
              <ShieldCheck />
              <input
                id="mfa-code"
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                required
                placeholder="000000"
              />
            </div>
          </div>
          {error && (
            <p className="error-message mb-4" role="alert">
              {error}
            </p>
          )}
          <Button className="auth-submit" type="submit" disabled={busy || code.length !== 6}>
            {busy ? "Checking…" : "Verify and continue"}
            <ArrowRight />
          </Button>
        </form>
      )}
      <p className="auth-footer">
        <button type="button" className="auth-text-button" onClick={() => void cancel()}>
          Use another account
        </button>
      </p>
    </div>
  );
}
