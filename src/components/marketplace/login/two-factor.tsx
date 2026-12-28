import { useEffect, useState, type FormEvent } from "react";
import { Loader2, ShieldCheck, ShieldOff, Smartphone } from "lucide-react";
import { toast } from "sonner";
import type { Factor } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export function TwoFactor() {
  const [factors, setFactors] = useState<Factor[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [qr, setQr] = useState("");
  const [secret, setSecret] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    void load();
  }, []);

  async function load() {
    const { data, error: listError } = await supabase.auth.mfa.listFactors();
    if (listError) setError(listError.message);
    else setFactors((data.totp ?? []).filter((factor) => factor.status === "verified"));
    setLoading(false);
  }

  async function start() {
    setBusy(true);
    setError("");
    try {
      const { data, error: enrollError } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Authenticator app",
      });
      if (enrollError) throw enrollError;
      setQr(data.totp.qr_code);
      setSecret(data.totp.secret);
      setEnrolling(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not start two-factor setup.");
    } finally {
      setBusy(false);
    }
  }

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data: factorList, error: listError } = await supabase.auth.mfa.listFactors();
      if (listError) throw listError;
      const factor = (factorList.all ?? []).find((item) => item.status === "unverified");
      if (!factor) throw new Error("Start the setup again.");
      const challenge = await supabase.auth.mfa.challenge({ factorId: factor.id });
      if (challenge.error) throw challenge.error;
      const verify = await supabase.auth.mfa.verify({
        factorId: factor.id,
        challengeId: challenge.data.id,
        code: code.trim(),
      });
      if (verify.error) throw verify.error;
      toast.success("Two-factor authentication is on");
      setEnrolling(false);
      setQr("");
      setSecret("");
      setCode("");
      await load();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "That code did not work. Try the next one.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function disable(factor: Factor) {
    setBusy(true);
    setError("");
    try {
      const { error: removeError } = await supabase.auth.mfa.unenroll({ factorId: factor.id });
      if (removeError) throw removeError;
      toast.success("Two-factor authentication is off");
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not turn off two-factor.");
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    const { data } = await supabase.auth.mfa.listFactors();
    const factor = (data?.all ?? []).find((item) => item.status === "unverified");
    if (factor) await supabase.auth.mfa.unenroll({ factorId: factor.id });
    setEnrolling(false);
    setQr("");
    setSecret("");
    setCode("");
    setError("");
  }

  return (
    <div className="panel mt-6">
      <div className="panel-title">
        <h3>Two-factor authentication</h3>
        <ShieldCheck size={18} className="text-primary" />
      </div>
      {loading ? (
        <p className="text-xs text-muted-foreground">
          <Loader2 className="inline size-4 animate-spin" /> Checking your security settings…
        </p>
      ) : factors.length > 0 ? (
        <>
          <p className="notice flex items-center gap-2">
            <ShieldCheck size={18} /> On. You enter a 6-digit code from your authenticator app each
            time you sign in.
          </p>
          {factors.map((factor) => (
            <div key={factor.id} className="two-factor-row">
              <span>
                <Smartphone /> {factor.friendly_name ?? "Authenticator app"}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => void disable(factor)}
              >
                <ShieldOff />
                Turn off
              </Button>
            </div>
          ))}
        </>
      ) : (
        <>
          <p className="text-xs text-muted-foreground mb-4">
            Add a second step at sign in. Use an authenticator app such as Google Authenticator or
            Authy.
          </p>
          {!enrolling ? (
            <Button disabled={busy} onClick={() => void start()}>
              {busy ? <Loader2 className="animate-spin" /> : <ShieldCheck />}
              {busy ? "Starting…" : "Turn on"}
            </Button>
          ) : (
            <form onSubmit={confirm} className="two-factor-setup">
              <p className="text-xs text-muted-foreground">
                1. Scan this code with your authenticator app.
              </p>
              {qr && <img className="two-factor-qr" src={qr} alt="Two-factor QR code" />}
              {secret && (
                <p className="text-xs text-muted-foreground">
                  Or type this key: <strong className="text-foreground">{secret}</strong>
                </p>
              )}
              <div className="field mt-3">
                <label htmlFor="two-factor-code">2. Enter the 6-digit code</label>
                <input
                  id="two-factor-code"
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  required
                  placeholder="000000"
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" disabled={busy || code.length !== 6}>
                  {busy ? "Checking…" : "Turn on"}
                </Button>
                <Button type="button" variant="ghost" disabled={busy} onClick={() => void cancel()}>
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </>
      )}
      {error && (
        <p className="error-message mt-3" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
