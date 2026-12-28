import { type FormEvent, useEffect, useRef, useState } from "react";
import { MessageCircle, X } from "lucide-react";
import { identifyDevice } from "@/lib/imei";

function PhoneArt() {
  const lens = (cx: number, cy: number, r = 17) => (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="oklch(0.2 0.02 260)" />
      <circle cx={cx} cy={cy} r={r * 0.62} fill="oklch(0.3 0.06 262)" />
      <circle cx={cx} cy={cy} r={r * 0.3} fill="oklch(0.14 0.03 262)" />
      <circle cx={cx - r * 0.25} cy={cy - r * 0.3} r={r * 0.12} fill="oklch(0.95 0.02 240 / 80%)" />
    </g>
  );
  return (
    <svg viewBox="0 0 400 250" className="a2f-icheck-art" aria-hidden="true">
      <defs>
        <linearGradient id="icheckBodyA" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="oklch(0.97 0.005 250)" />
          <stop offset="0.5" stopColor="oklch(0.86 0.02 255)" />
          <stop offset="1" stopColor="oklch(0.72 0.04 258)" />
        </linearGradient>
        <linearGradient id="icheckBodyB" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="oklch(0.84 0.035 245)" />
          <stop offset="1" stopColor="oklch(0.7 0.05 250)" />
        </linearGradient>
      </defs>
      <rect
        x="30"
        y="34"
        width="190"
        height="300"
        rx="34"
        fill="url(#icheckBodyA)"
        stroke="oklch(1 0 0 / 70%)"
        strokeWidth="3"
      />
      <rect
        x="44"
        y="48"
        width="100"
        height="104"
        rx="26"
        fill="oklch(0.9 0.015 252)"
        stroke="oklch(1 0 0 / 60%)"
        strokeWidth="2"
      />
      {lens(72, 78)}
      {lens(72, 124)}
      {lens(116, 101)}
      <circle cx="124" cy="62" r="6" fill="oklch(0.98 0.01 90)" />
      <rect
        x="180"
        y="58"
        width="196"
        height="300"
        rx="34"
        fill="url(#icheckBodyB)"
        stroke="oklch(1 0 0 / 75%)"
        strokeWidth="3"
      />
      <rect
        x="192"
        y="70"
        width="172"
        height="84"
        rx="26"
        fill="oklch(0.8 0.035 248)"
        stroke="oklch(1 0 0 / 55%)"
        strokeWidth="2"
      />
      {lens(224, 98, 19)}
      {lens(272, 122, 19)}
      {lens(224, 142, 19)}
      <circle cx="336" cy="94" r="9" fill="oklch(0.98 0.01 90)" />
      <circle cx="336" cy="136" r="8" fill="oklch(0.2 0.02 260)" />
      <rect x="194" y="170" width="168" height="200" rx="22" fill="oklch(1 0 0 / 14%)" />
    </svg>
  );
}

export function ICloudCheckPanel({
  open,
  onClose,
  whatsappUrl,
}: {
  open: boolean;
  onClose: () => void;
  whatsappUrl: string;
}) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [checked, setChecked] = useState<{ kind: "imei" | "serial"; value: string }>();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const focus = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 350);
    return () => window.clearTimeout(focus);
  }, [open]);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const device = identifyDevice(value);
    if (!device) {
      setChecked(undefined);
      setError("Enter a valid 15-digit IMEI or a serial number.");
      return;
    }
    setError("");
    setChecked(device);
  };

  return (
    <section
      className="a2f-panel a2f-icheck"
      role="dialog"
      aria-label="iCloud check"
      inert={!open}
    >
      <div className="a2f-icheck-top">
        <header className="a2f-icheck-head">
          <div className="min-w-0 flex-1">
            <strong>iCloud check</strong>
            <span>Find My status (FMI) · free</span>
          </div>
          <button
            type="button"
            className="a2f-icheck-close"
            aria-label="Close iCloud check"
            onClick={onClose}
          >
            <X className="size-5" />
          </button>
        </header>
        <PhoneArt />
      </div>

      <form className="a2f-icheck-body" onSubmit={onSubmit} noValidate>
        <input
          ref={inputRef}
          className="a2f-icheck-input"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setError("");
          }}
          placeholder="15 digits or serial number"
          aria-label="IMEI or serial number"
          aria-invalid={error ? true : undefined}
          autoComplete="off"
          maxLength={20}
        />
        {error ? (
          <p className="a2f-icheck-hint is-error" role="alert">
            {error}
          </p>
        ) : (
          <p className="a2f-icheck-hint">Dial *#06# on the phone to see its IMEI.</p>
        )}
        <button type="submit" className="a2f-icheck-submit">
          Check
        </button>

        {checked && (
          <div className="a2f-icheck-result" role="status">
            <strong>
              {checked.kind === "imei" ? "IMEI" : "Serial"} {checked.value} looks valid
            </strong>
            <p>
              Live Find My checking isn&apos;t connected here yet. Our team can check this device
              for you on WhatsApp.
            </p>
            <a className="a2f-action" href={whatsappUrl} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="size-4" />
              Ask on WhatsApp
            </a>
          </div>
        )}
      </form>
    </section>
  );
}
