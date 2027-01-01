import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowDownLeft,
  ArrowRight,
  Clock3,
  CreditCard,
  History,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { money, whatsapp, type Transaction } from "@/lib/marketplace";
import { FIMIPAY_METHODS, type FimipayMethod, startFimipayDeposit } from "@/lib/fimipay.functions";
import type { Tables } from "@/integrations/supabase/types";
import { AddFundsForm, type AddFundsFormErrors } from "../add-funds/AddFundsForm";
import { validateDepositAmount, validateMobileMoneyPhone } from "../add-funds/amount";
import { StatusPill } from "../components/StatusPill";
import { formatDateTime, formatReference } from "../components/format";
import { useDepositPolling, type DepositCheckResult } from "../hooks/useDepositPolling";
import { useWalletFunding } from "../hooks/useWalletFunding";
import { isMobileMoneyMethod, methodLabel } from "../payment-methods/methods";
import { PaymentStatusPanel } from "../payment-status/PaymentStatusPanel";
import {
  depositBadgeLabel,
  depositTone,
  isDepositCheckFinished,
  mapPaymentStatus,
} from "../payment-status/paymentStatus";
import { TransactionList } from "../transactions/TransactionList";
import type { DepositLike, PaymentFlowState } from "../types";
import { buildWalletSummary, trackablePendingDepositIds } from "./walletSummary";
import "../styles/payments.css";

const KNOWN_METHODS = new Set<string>(FIMIPAY_METHODS);
const RECENT_PENDING_WINDOW_MS = 2 * 60 * 60 * 1000;

export type WalletViewProps = {
  wallet: Tables<"wallets">;
  deposits: readonly DepositLike[];
  transactions: readonly Transaction[];
  demo?: boolean;
  /** Demo-only sample provider statuses. Never supplied by the real wallet route. */
  demoProviderResults?: Record<string, DepositCheckResult>;
};

function methodIcon(method: string | null | undefined) {
  const option = method ?? "";
  if (isMobileMoneyMethod(option)) return <ArrowDownLeft size={17} aria-hidden="true" />;
  return <CreditCard size={17} aria-hidden="true" />;
}

function flowLabel(state: PaymentFlowState) {
  switch (state) {
    case "success":
      return "Completed";
    case "processing":
      return "Confirming";
    case "failed":
      return "Not completed";
    case "cancelled":
      return "Cancelled";
    case "verification_required":
      return "Needs verification";
    default:
      return "Waiting";
  }
}

function readReturnedDepositId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return new URLSearchParams(window.location.search).get("deposit");
  } catch {
    return null;
  }
}

/**
 * Customer wallet and funding screen.
 *
 * Real data only:
 * - balances come from the authenticated `wallets` row,
 * - funding methods come from the server Fimi Pay availability probe,
 * - deposits and statuses come from `deposit_requests` plus verified
 *   `checkFimipayDeposit` results,
 * - the wallet is credited only by the server-side, row-locked confirmation
 *   path, never by this component.
 */
export function WalletView({
  wallet,
  deposits,
  transactions,
  demo = false,
  demoProviderResults,
}: WalletViewProps) {
  const qc = useQueryClient();
  const startDeposit = useServerFn(startFimipayDeposit);
  const funding = useWalletFunding({ enabled: !demo });
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<FimipayMethod | null>(null);
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<AddFundsFormErrors>({});
  const [submitError, setSubmitError] = useState("");
  const [busy, setBusy] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [providerResults, setProviderResults] = useState<Record<string, DepositCheckResult>>(
    demoProviderResults ?? {},
  );
  const notifiedRef = useRef<Set<string>>(new Set());

  const returnedId = useMemo(() => readReturnedDepositId(), []);
  const availableMethods = useMemo<readonly FimipayMethod[]>(
    () => (demo ? [] : (funding.data?.methods ?? [])),
    [demo, funding.data?.methods],
  );
  const summary = useMemo(() => buildWalletSummary(wallet, deposits), [wallet, deposits]);
  const sortedDeposits = useMemo(
    () => [...deposits].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)),
    [deposits],
  );

  // Keep the selected method within the genuinely available provider methods.
  useEffect(() => {
    if (demo) {
      setMethod(null);
      return;
    }
    setMethod((current) => {
      if (current && availableMethods.includes(current)) return current;
      return availableMethods[0] ?? null;
    });
  }, [availableMethods, demo]);

  // Returning from hosted checkout (?deposit=id) or a recent pending payment
  // opens the matching status panel. Older pending requests stay selectable in
  // the deposit history without being polled automatically.
  useEffect(() => {
    if (selectedId) return;
    if (returnedId && deposits.some((deposit) => deposit.id === returnedId)) {
      setSelectedId(returnedId);
      return;
    }
    if (demo) return;
    const now = Date.now();
    const recent = sortedDeposits.find((deposit) => {
      if (deposit.status !== "pending" || !KNOWN_METHODS.has(deposit.method)) return false;
      const created = Date.parse(deposit.created_at);
      return Number.isFinite(created) && now - created < RECENT_PENDING_WINDOW_MS;
    });
    if (recent) setSelectedId(recent.id);
  }, [demo, deposits, returnedId, selectedId, sortedDeposits]);

  const pollIds = useMemo(() => {
    if (demo) return [];
    const candidates = trackablePendingDepositIds(deposits, KNOWN_METHODS, { returnedId });
    return candidates.filter((id) => {
      const result = providerResults[id];
      return !result || !isDepositCheckFinished(result);
    });
  }, [demo, deposits, providerResults, returnedId]);

  const handleDepositResult = useCallback(
    (id: string, result: DepositCheckResult) => {
      setProviderResults((previous) => ({ ...previous, [id]: result }));
      if (result.depositStatus === "approved") {
        setSelectedId(id);
        const key = `${id}:approved`;
        if (!notifiedRef.current.has(key)) {
          notifiedRef.current.add(key);
          toast.success("Payment confirmed. Your wallet is updated.");
        }
        void qc.invalidateQueries({ queryKey: ["account"] });
      } else if (result.depositStatus === "rejected") {
        setSelectedId(id);
        const key = `${id}:rejected`;
        if (!notifiedRef.current.has(key)) {
          notifiedRef.current.add(key);
          toast.error(result.message || "The payment was not completed.");
        }
        void qc.invalidateQueries({ queryKey: ["account"] });
      } else if (
        result.providerStatus === "NOT_FOUND" ||
        result.providerStatus === "NOT_CONFIGURED" ||
        result.providerStatus === "UNKNOWN"
      ) {
        setSelectedId(id);
      }
    },
    [qc],
  );

  useDepositPolling(pollIds, {
    enabled: !demo && pollIds.length > 0,
    onResult: handleDepositResult,
  });

  const selectedDeposit = selectedId
    ? (sortedDeposits.find((deposit) => deposit.id === selectedId) ?? null)
    : null;
  const selectedResult = selectedId ? providerResults[selectedId] : undefined;
  const selectedStatus = selectedDeposit
    ? mapPaymentStatus({
        depositStatus: selectedDeposit.status,
        providerStatus: selectedResult?.providerStatus ?? null,
        message: selectedResult?.message ?? null,
        method: selectedDeposit.method,
      })
    : null;

  const fundingReady = !demo && Boolean(funding.data?.configured) && availableMethods.length > 0;
  const fundingUnavailableMessage = funding.isError
    ? "We could not check the payment methods right now. Try again or contact support."
    : funding.data?.maintenance
      ? funding.data.maintenanceMessage ||
        "Top-ups are paused for maintenance. Please try again later."
      : !funding.data?.configured
        ? "Fimi Pay is not set up on this site yet. Please contact support for help with a deposit."
        : "No payment methods are available right now. Please try again later.";

  async function handleSubmit() {
    if (busy) return;
    const nextErrors: AddFundsFormErrors = {};
    const amountCheck = validateDepositAmount(amount);
    if (!amountCheck.ok) nextErrors.amount = amountCheck.error;

    const chosen = method && availableMethods.includes(method) ? method : null;
    if (!chosen) nextErrors.method = "Choose an available payment method.";

    const mobile = chosen ? isMobileMoneyMethod(chosen) : false;
    let normalizedPhone = "";
    if (chosen && mobile) {
      const phoneCheck = validateMobileMoneyPhone(phone);
      if (!phoneCheck.ok) nextErrors.phone = phoneCheck.error;
      else normalizedPhone = phoneCheck.normalized;
    }

    setErrors(nextErrors);
    setSubmitError("");
    if (Object.keys(nextErrors).length > 0 || !amountCheck.ok || !chosen) return;

    setBusy(true);
    try {
      const result = await startDeposit({
        data: {
          amount: amountCheck.amount,
          phone: mobile ? normalizedPhone : "0700000000",
          method: chosen,
        },
      });
      if (result.gatewayUrl) {
        // Hosted checkout owns the next step; the wallet is credited only
        // after Fimi Pay confirms the payment on the server.
        window.location.assign(result.gatewayUrl);
        return;
      }
      setSelectedId(result.depositId);
      setAmount("");
      setPhone("");
      setProviderResults((previous) => ({
        ...previous,
        [result.depositId]: {
          depositStatus: "pending",
          providerStatus: result.providerStatus,
          message: "",
        },
      }));
      toast.success(
        `Payment request sent to ${result.phone}. Check your phone to approve the payment.`,
      );
      await qc.invalidateQueries({ queryKey: ["account"] });
    } catch (caught) {
      const message =
        caught instanceof Error ? caught.message : "Unable to start the payment. Please try again.";
      setSubmitError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  const transactionsHref = demo ? "/demo?view=transactions" : "/transactions";

  return (
    <>
      <div className="account-title">
        <div>
          <h1>Add balance</h1>
          <p>
            {demo
              ? "Sample wallet data for the interactive demo."
              : "Top up your wallet and track every payment."}
          </p>
        </div>
        <div className="wallet-mobile-balance">
          <span>Available balance</span>
          <strong>{money(summary.available)}</strong>
        </div>
        <ShieldCheck className="text-primary" />
      </div>

      <section className="wallet-overview" aria-label="Wallet overview">
        <div className="wallet-overview-main">
          <p className="wallet-overview-label">AVAILABLE BALANCE</p>
          <div className="wallet-overview-amount">{money(summary.available)}</div>
          <p className="wallet-overview-note">
            {summary.available < 10000
              ? "Low balance: top up to keep ordering."
              : "Your balance is ready for your next order."}
          </p>
          <div className="wallet-overview-actions">
            <Button asChild className="gold-button">
              <a href="#add-balance">
                <Wallet aria-hidden="true" />
                Add balance
              </a>
            </Button>
            <a className="wallet-outline-btn" href={transactionsHref}>
              <History aria-hidden="true" />
              Transaction history
            </a>
          </div>
        </div>

        <div className="wallet-overview-side">
          <div className="wallet-overview-stat">
            <span>
              <Clock3 aria-hidden="true" />
              Pending deposits
            </span>
            <strong>{money(summary.pendingAmount)}</strong>
            <small>
              {summary.pendingCount} {summary.pendingCount === 1 ? "request" : "requests"} waiting
            </small>
          </div>
          <div className="wallet-overview-stat">
            <span>
              <ArrowDownLeft aria-hidden="true" />
              Total deposits
            </span>
            <strong>{money(summary.totalDeposits)}</strong>
            <small>{summary.approvedDepositCount} approved</small>
          </div>
          <div className="wallet-overview-stat">
            <span>
              <CreditCard aria-hidden="true" />
              Total spending
            </span>
            <strong>{money(summary.totalSpent)}</strong>
            <small>Orders and services</small>
          </div>
        </div>
      </section>

      <section
        id="add-balance"
        className="wallet-funding-section"
        aria-labelledby="add-balance-title"
      >
        <div className="wallet-section-head">
          <div>
            <p className="section-eyebrow">FUND YOUR WALLET</p>
            <h2 id="add-balance-title">Add balance</h2>
            <p>
              Choose an amount and a connected payment method. Only verified payments add funds.
            </p>
          </div>
          {fundingReady && (
            <span className="pay-provider-chip">
              <Lock size={12} aria-hidden="true" />
              Fimi Pay
            </span>
          )}
        </div>

        {import.meta.env.DEV && import.meta.env["VITE_WALLET_VISUAL_FIXTURE"] === "1" && (
          <p className="wallet-fixture-note" role="note">
            Local visual test fixture. Payment options below are test data only. No real payment
            starts and no wallet funds move.
          </p>
        )}

        {demo ? (
          <div className="wallet-unavailable">
            <ShieldAlert aria-hidden="true" />
            <div>
              <strong>Demo preview</strong>
              <p>
                Adding balance is disabled in the demo. Create an account to deposit with Fimi Pay
                and place real orders.
              </p>
              <div className="wallet-unavailable-actions">
                <Button asChild className="gold-button" size="sm">
                  <Link to="/register">
                    Create an account
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        ) : funding.isLoading ? (
          <div className="wallet-unavailable" role="status">
            <Clock3 aria-hidden="true" />
            <div>
              <strong>Checking available payment methods…</strong>
              <p>Reading the live Fimi Pay configuration for your account.</p>
            </div>
          </div>
        ) : !fundingReady ? (
          <div className="wallet-unavailable" role="status">
            <ShieldAlert aria-hidden="true" />
            <div>
              <strong>Funding is not available right now</strong>
              <p>{fundingUnavailableMessage}</p>
              <div className="wallet-unavailable-actions">
                {funding.isError && (
                  <Button variant="outline" size="sm" onClick={() => void funding.refetch()}>
                    Try again
                  </Button>
                )}
                <Button asChild variant="outline" size="sm">
                  <a
                    href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(
                      "Hello, I need help adding balance to my TECHFIX UNLOCKER HUB wallet.",
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Contact support
                  </a>
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <AddFundsForm
            availableMethods={availableMethods}
            walletAvailable={summary.available}
            amount={amount}
            method={method}
            phone={phone}
            errors={errors}
            submitError={submitError}
            busy={busy}
            onAmountChange={(value) => {
              setAmount(value);
              setErrors((previous) => ({ ...previous, amount: undefined }));
              setSubmitError("");
            }}
            onMethodChange={(nextMethod) => {
              setMethod(nextMethod);
              setErrors((previous) => ({
                ...previous,
                method: undefined,
                phone: isMobileMoneyMethod(nextMethod) ? previous.phone : undefined,
              }));
              setSubmitError("");
            }}
            onPhoneChange={(value) => {
              setPhone(value);
              setErrors((previous) => ({ ...previous, phone: undefined }));
              setSubmitError("");
            }}
            onSubmit={() => void handleSubmit()}
          />
        )}
      </section>

      <div className="wallet-lower-grid">
        <section className="wallet-panel" aria-labelledby="deposit-history-title">
          <div className="panel-title">
            <h3 id="deposit-history-title">Deposit history</h3>
            <span className="badge">{sortedDeposits.length} total</span>
          </div>
          {sortedDeposits.length === 0 ? (
            <div className="pay-empty">Your submitted deposits will appear here.</div>
          ) : (
            <div className="pay-deposit-list">
              {sortedDeposits.map((deposit) => {
                const result = providerResults[deposit.id];
                const input = {
                  depositStatus: deposit.status,
                  providerStatus: result?.providerStatus ?? null,
                  message: result?.message ?? null,
                  method: deposit.method,
                };
                const view = mapPaymentStatus(input);
                const reference = deposit.reference || deposit.id;
                return (
                  <button
                    key={deposit.id}
                    type="button"
                    className={`pay-deposit-row${selectedId === deposit.id ? " is-active" : ""}`}
                    aria-pressed={selectedId === deposit.id}
                    onClick={() => setSelectedId(deposit.id)}
                  >
                    <span className="pay-deposit-icon">{methodIcon(deposit.method)}</span>
                    <span className="pay-deposit-main">
                      <strong>{methodLabel(deposit.method)}</strong>
                      <small>
                        Ref {formatReference(reference)} · {formatDateTime(deposit.created_at)}
                      </small>
                    </span>
                    <span className="pay-deposit-side">
                      <strong>{money(deposit.amount)}</strong>
                      <StatusPill tone={depositTone(input)}>{depositBadgeLabel(input)}</StatusPill>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section
          id="payment-status"
          className="wallet-panel"
          aria-labelledby="payment-status-title"
        >
          <div className="panel-title">
            <h3 id="payment-status-title">Payment status</h3>
            {selectedDeposit && selectedStatus && (
              <span className={`pay-pill pay-pill--${selectedStatus.tone}`}>
                {flowLabel(selectedStatus.state)}
              </span>
            )}
          </div>
          {selectedDeposit && selectedStatus ? (
            <PaymentStatusPanel
              status={selectedStatus}
              reference={selectedDeposit.reference || selectedDeposit.id}
              amount={selectedDeposit.amount}
              method={selectedDeposit.method}
              createdAt={selectedDeposit.created_at}
              reviewedAt={selectedDeposit.reviewed_at}
              actions={
                <>
                  {selectedStatus.canRetry && (
                    <Button
                      className="gold-button"
                      size="sm"
                      onClick={() => {
                        setSelectedId(null);
                        document.getElementById("add-funds-amount")?.focus();
                      }}
                    >
                      Try again
                    </Button>
                  )}
                  {selectedStatus.state === "success" && (
                    <Button asChild className="gold-button" size="sm">
                      <Link
                        to={demo ? "/demo" : "/transactions"}
                        search={demo ? { view: "transactions" } : {}}
                      >
                        View transactions
                      </Link>
                    </Button>
                  )}
                  {!selectedStatus.canRetry && selectedStatus.state !== "success" && (
                    <Button variant="outline" size="sm" onClick={() => setSelectedId(null)}>
                      Back to add balance
                    </Button>
                  )}
                  <Button asChild variant="outline" size="sm">
                    <a
                      href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(
                        `Hello, I need help with my deposit ${formatReference(selectedDeposit.reference || selectedDeposit.id)}.`,
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Contact support
                    </a>
                  </Button>
                </>
              }
            />
          ) : (
            <div className="wallet-empty-status">
              <ShieldCheck aria-hidden="true" />
              <p>
                Payment status appears here after you start a top-up or select a deposit. Your
                wallet changes only after Fimi Pay confirms the payment.
              </p>
            </div>
          )}
        </section>
      </div>

      <section
        className="wallet-panel wallet-activity-panel"
        aria-labelledby="wallet-activity-title"
      >
        <div className="panel-title">
          <h3 id="wallet-activity-title">Recent wallet activity</h3>
          <Link
            to={demo ? "/demo" : "/transactions"}
            search={demo ? { view: "transactions" } : {}}
            className="text-link"
          >
            View all
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
        <TransactionList
          transactions={transactions.slice(0, 6)}
          emptyMessage="No wallet movements yet."
        />
      </section>
    </>
  );
}
