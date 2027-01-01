import {
  ArrowRight,
  CreditCard,
  Landmark,
  Loader2,
  Lock,
  MessageCircle,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { whatsapp } from "@/lib/marketplace";
import type { FimipayMethod } from "@/lib/fimipay.functions";
import { formatTzs } from "../components/format";
import { PaymentMethodPicker } from "../payment-methods/PaymentMethodPicker";
import { methodOption } from "../payment-methods/methods";
import {
  MAX_DEPOSIT_TZS,
  MIN_DEPOSIT_TZS,
  TOP_UP_PRESETS,
  buildDepositSummary,
  formatAmountInput,
} from "./amount";
import "../styles/payments.css";

export type AddFundsFormErrors = {
  amount?: string | undefined;
  method?: string | undefined;
  phone?: string | undefined;
};

export type AddFundsFormProps = {
  /** Only the methods genuinely available from the provider probe. */
  availableMethods: readonly FimipayMethod[];
  walletAvailable: number;
  amount: string;
  method: FimipayMethod | null;
  phone: string;
  errors: AddFundsFormErrors;
  submitError?: string | undefined;
  busy?: boolean;
  busyLabel?: string | undefined;
  onAmountChange: (value: string) => void;
  onMethodChange: (method: FimipayMethod) => void;
  onPhoneChange: (value: string) => void;
  onSubmit: () => void;
};

/**
 * Presentational Add Balance form, rebuilt as the reference two-panel wallet
 * screen: amount and live balance on the left, real Fimi Pay methods and the
 * summary on the right. All provider and wallet logic stays in WalletView.
 */
export function AddFundsForm({
  availableMethods,
  walletAvailable,
  amount,
  method,
  phone,
  errors,
  submitError,
  busy = false,
  busyLabel = "Starting payment…",
  onAmountChange,
  onMethodChange,
  onPhoneChange,
  onSubmit,
}: AddFundsFormProps) {
  const summary = buildDepositSummary(amount, walletAvailable);
  const parsedAmount = summary.amount;
  const selected = method ? methodOption(method) : undefined;
  const isMobile = selected?.flow === "mobile-money";
  const isHosted = selected?.flow === "hosted";
  const methodName = selected?.label ?? method ?? "your selected method";
  const supportText = encodeURIComponent(
    `Hello, I need help with a Fimi Pay deposit. Payment method: ${methodName}${
      parsedAmount ? `. Amount: ${formatTzs(parsedAmount)}` : ""
    }.`,
  );
  const balanceAfter = summary.available + (parsedAmount ?? 0);

  return (
    <form
      className="pay-ur-layout"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      aria-busy={busy}
    >
      <section className="pay-ur-card pay-ur-amount" aria-labelledby="pay-amount-heading">
        <header className="pay-ur-head">
          <span className="pay-ur-back" aria-hidden="true">
            <Wallet />
          </span>
          <div>
            <h2 id="pay-amount-heading">Add balance</h2>
            <p>Top up your wallet in Tanzanian shillings.</p>
          </div>
        </header>

        <label className="pay-sr-only" htmlFor="add-funds-amount">
          Deposit amount in TZS
        </label>
        <div className={`pay-ur-amount-box${errors.amount ? " has-error" : ""}`}>
          <small>Amount in TZS</small>
          <input
            id="add-funds-amount"
            name="amount"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder="Your amount"
            value={amount ? formatAmountInput(Number(amount)) : ""}
            onChange={(event) => onAmountChange(event.target.value)}
            disabled={busy}
            aria-invalid={errors.amount ? true : undefined}
            aria-describedby={errors.amount ? "add-funds-amount-error" : "add-funds-amount-hint"}
          />
        </div>

        <div className="pay-ur-presets" role="group" aria-label="Suggested deposit amounts">
          {TOP_UP_PRESETS.map((preset) => {
            const active = parsedAmount === preset;
            return (
              <button
                key={preset}
                type="button"
                className={active ? "is-active" : ""}
                aria-pressed={active}
                disabled={busy}
                onClick={() => onAmountChange(String(preset))}
              >
                {formatAmountInput(preset)}
                <small>TZS</small>
              </button>
            );
          })}
        </div>

        {errors.amount ? (
          <p id="add-funds-amount-error" className="pay-field-error" role="alert">
            {errors.amount}
          </p>
        ) : (
          <p id="add-funds-amount-hint" className="pay-field-hint">
            Deposits from {formatAmountInput(MIN_DEPOSIT_TZS)} TZS up to{" "}
            {formatAmountInput(MAX_DEPOSIT_TZS)} TZS.
          </p>
        )}

        <dl className="pay-ur-balance-rows">
          <div>
            <dt>Available balance</dt>
            <dd>{formatTzs(summary.available)}</dd>
          </div>
          <div>
            <dt>Amount to add</dt>
            <dd>{formatTzs(parsedAmount ?? 0)}</dd>
          </div>
          <div className="is-after">
            <dt>Balance after deposit</dt>
            <dd>{formatTzs(balanceAfter)}</dd>
          </div>
        </dl>
      </section>

      <section className="pay-ur-card pay-ur-payment" aria-labelledby="pay-method-heading">
        <header className="pay-ur-head">
          <div>
            <h2 id="pay-method-heading">Choose your payment mode</h2>
            <p>One mode not working? Try another.</p>
          </div>
          <span className="pay-provider-chip">
            <Lock size={12} aria-hidden="true" />
            Fimi Pay
          </span>
        </header>

        <PaymentMethodPicker
          available={availableMethods}
          value={method}
          onChange={onMethodChange}
          disabled={busy}
        />
        {errors.method && (
          <p className="pay-field-error" role="alert">
            {errors.method}
          </p>
        )}

        {isMobile && (
          <div className="pay-phone-block">
            <div className="pay-field">
              <label htmlFor="add-funds-phone">Mobile money number</label>
              <input
                id="add-funds-phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="0712 345 678"
                value={phone}
                onChange={(event) => onPhoneChange(event.target.value)}
                disabled={busy}
                aria-invalid={errors.phone ? true : undefined}
                aria-describedby={errors.phone ? "add-funds-phone-error" : "add-funds-phone-hint"}
              />
            </div>
            {errors.phone ? (
              <p id="add-funds-phone-error" className="pay-field-error" role="alert">
                {errors.phone}
              </p>
            ) : (
              <p id="add-funds-phone-hint" className="pay-field-hint">
                Use the number registered with {methodName}. Fimi Pay sends a payment prompt to this
                line — local format 0712 345 678 or +255 712 345 678.
              </p>
            )}
            <div className="pay-inline-note">
              <ShieldCheck size={16} aria-hidden="true" />
              <p>
                You will approve the payment with your {methodName} PIN on your phone. TECHFIX never
                asks for your PIN.
              </p>
            </div>
          </div>
        )}

        {isHosted && (
          <div className="pay-inline-note pay-inline-note--hosted">
            {selected?.tone === "bank" ? (
              <Landmark size={16} aria-hidden="true" />
            ) : (
              <CreditCard size={16} aria-hidden="true" />
            )}
            <p>
              You will be redirected to the secure Fimi Pay checkout page to pay by{" "}
              {selected?.tone === "bank" ? "bank transfer" : "card"}. Your wallet is credited
              automatically once Fimi Pay confirms the payment.
            </p>
          </div>
        )}

        <dl className="pay-ur-total">
          <div>
            <dt>Payment method</dt>
            <dd>{selected ? selected.label : "Not selected"}</dd>
          </div>
          <div className="is-total">
            <dt>Total to pay</dt>
            <dd>{formatTzs(parsedAmount ?? 0)}</dd>
          </div>
          <div>
            <dt>TECHFIX fee</dt>
            <dd>None</dd>
          </div>
        </dl>

        <p className="pay-ur-note">
          No TECHFIX fee is added to deposits. Fimi Pay may show its own charge at checkout; your
          wallet is credited with the full amount you enter.
        </p>

        {submitError && (
          <div className="pay-alert pay-alert--danger" role="alert">
            {submitError}
          </div>
        )}

        <button type="submit" className="pay-ur-submit" disabled={busy} aria-busy={busy}>
          {busy ? (
            <>
              <Loader2 size={17} className="pay-spin" aria-hidden="true" />
              {busyLabel}
            </>
          ) : (
            <>
              {parsedAmount ? "Continue to payment" : "Enter an amount"}
              <ArrowRight size={17} aria-hidden="true" />
            </>
          )}
        </button>

        <p className="pay-ur-secure">
          <ShieldCheck size={14} aria-hidden="true" />
          Secure payment. Balance added once confirmed by Fimi Pay on our server. Never send money
          outside this page.
        </p>

        <a
          className="pay-ur-support"
          href={`https://wa.me/${whatsapp}?text=${supportText}`}
          target="_blank"
          rel="noreferrer"
        >
          <MessageCircle size={15} aria-hidden="true" />
          Need help? Chat with support
        </a>

        <div className="pay-trust-row" aria-label="Payment safety">
          <span>
            <ShieldCheck size={14} aria-hidden="true" />
            Wallet credited only after verified payment
          </span>
          <span>
            <Lock size={14} aria-hidden="true" />
            Processed securely by Fimi Pay
          </span>
        </div>
      </section>
    </form>
  );
}
