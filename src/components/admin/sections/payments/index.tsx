import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Eye,
  Search,
  ShieldAlert,
  Wallet,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { money } from "@/lib/marketplace";
import type { AdminDepositRow } from "@/lib/admin/admin.functions";
import { reviewDeposit } from "@/lib/marketplace.functions";
import type { AdminSectionProps } from "../../types";
import {
  ConfirmDialog,
  EmptyState,
  Modal,
  Pill,
  SectionHeading,
  depositStatusTone,
  formatDateTime,
  initials,
  type ConfirmRequest,
} from "../../components/primitives";

type PaymentTab = "deposits" | "wallets" | "transactions";

const DEPOSIT_FILTERS = ["all", "pending", "approved", "rejected"] as const;
type DepositFilter = (typeof DEPOSIT_FILTERS)[number];

function depositStatusLabel(status: string): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function DepositDetail({
  deposit,
  onClose,
  refresh,
}: {
  deposit: AdminDepositRow;
  onClose: () => void;
  refresh: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState<"approve" | "reject" | null>(null);
  const review = useServerFn(reviewDeposit);

  async function decide(approve: boolean) {
    if (busy) return;
    setBusy(true);
    try {
      await review({ data: { id: deposit.id, approve } });
      toast.success(
        approve
          ? `${money(deposit.amount)} added to ${deposit.customerName}'s wallet.`
          : "Deposit request rejected. No funds were added.",
      );
      await refresh();
      onClose();
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Unable to review this deposit.");
    } finally {
      setBusy(false);
    }
  }

  const pending = deposit.status === "pending";

  return (
    <Modal
      title={`Deposit request · ${money(deposit.amount)}`}
      subtitle={`${deposit.method} · submitted ${formatDateTime(deposit.createdAt)}`}
      onClose={() => {
        if (!busy) onClose();
      }}
      size="wide"
      footer={
        pending ? (
          confirming ? (
            <div className="adm-inline-confirm">
              <div>
                <strong>
                  {confirming === "approve"
                    ? `Approve and add ${money(deposit.amount)} to the wallet?`
                    : "Reject this deposit request?"}
                </strong>
                <span>
                  {confirming === "approve"
                    ? "Confirm you verified the payment with the provider. The amount is credited to the customer wallet exactly once and recorded as a transaction."
                    : "No funds are added. The customer will see the deposit request as rejected."}
                </span>
              </div>
              <div className="adm-inline-confirm-actions">
                <button
                  type="button"
                  className="adm-btn adm-btn-ghost adm-btn-sm"
                  disabled={busy}
                  onClick={() => setConfirming(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className={`adm-btn adm-btn-sm ${confirming === "approve" ? "adm-btn-primary" : "adm-btn-danger"}`}
                  disabled={busy}
                  onClick={() => void decide(confirming === "approve")}
                >
                  {confirming === "approve" ? "Approve & credit wallet" : "Reject deposit"}
                </button>
              </div>
            </div>
          ) : (
            <>
              <button
                type="button"
                className="adm-btn adm-btn-danger-outline"
                disabled={busy}
                onClick={() => setConfirming("reject")}
              >
                <XCircle aria-hidden="true" /> Reject request
              </button>
              <button
                type="button"
                className="adm-btn adm-btn-primary"
                disabled={busy}
                onClick={() => setConfirming("approve")}
              >
                <CheckCircle2 aria-hidden="true" /> Approve &amp; add funds
              </button>
            </>
          )
        ) : (
          <button type="button" className="adm-btn adm-btn-ghost" onClick={onClose}>
            Close
          </button>
        )
      }
    >
      <div className="adm-order-head">
        <div className="adm-pill-row">
          <Pill tone={depositStatusTone(deposit.status)} dot>
            {depositStatusLabel(deposit.status)}
          </Pill>
          <Pill tone="neutral">{deposit.method}</Pill>
        </div>
        <strong className="adm-order-amount">{money(deposit.amount)}</strong>
      </div>

      <div className="adm-detail-grid">
        <div>
          <span>Customer</span>
          <strong>{deposit.customerName}</strong>
        </div>
        <div>
          <span>Customer email</span>
          <strong>{deposit.customerEmail || "—"}</strong>
        </div>
        <div>
          <span>Payment reference</span>
          <strong className="adm-mono">{deposit.reference || "—"}</strong>
        </div>
        <div>
          <span>Method</span>
          <strong>{deposit.method}</strong>
        </div>
        <div>
          <span>Submitted</span>
          <strong>{formatDateTime(deposit.createdAt)}</strong>
        </div>
        <div>
          <span>Reviewed</span>
          <strong>{formatDateTime(deposit.reviewedAt)}</strong>
        </div>
      </div>

      {pending && (
        <div className="adm-note adm-note-amber">
          <ShieldAlert aria-hidden="true" />
          <p>
            Only approve after verifying the actual payment receipt with your provider. Approval
            adds the amount to the customer wallet exactly once and cannot be undone here.
          </p>
        </div>
      )}

      {!pending && (
        <p className="adm-footnote">
          <Clock3 aria-hidden="true" /> This request was already reviewed and is closed. Deposit
          statuses are protected from duplicate review on the server.
        </p>
      )}
    </Modal>
  );
}

export function PaymentsSection({ data, refresh }: AdminSectionProps) {
  const [tab, setTab] = useState<PaymentTab>("deposits");
  const [depositFilter, setDepositFilter] = useState<DepositFilter>("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<AdminDepositRow | null>(null);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const review = useServerFn(reviewDeposit);

  const depositsByStatus = useMemo(() => {
    const map = new Map<string, number>();
    for (const deposit of data.deposits) {
      map.set(deposit.status, (map.get(deposit.status) ?? 0) + 1);
    }
    return map;
  }, [data.deposits]);

  const pendingDeposits = data.deposits.filter((deposit) => deposit.status === "pending");
  const walletTotal = data.users.reduce((sum, user) => sum + user.walletAvailable, 0);
  const lockedTotal = data.users.reduce((sum, user) => sum + user.walletLocked, 0);

  const filteredDeposits = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data.deposits.filter((deposit) => {
      if (depositFilter !== "all" && deposit.status !== depositFilter) return false;
      if (!query) return true;
      return [
        deposit.customerName,
        deposit.customerEmail,
        deposit.reference,
        deposit.method,
        deposit.id,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [data.deposits, depositFilter, search]);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return data.users;
    return data.users.filter((user) =>
      [user.displayName, user.username, user.email, user.userId]
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
  }, [data.users, search]);

  const filteredTransactions = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return data.transactions;
    return data.transactions.filter((tx) =>
      [tx.customerName, tx.customerEmail, tx.description, tx.kind, tx.amount, tx.id]
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
  }, [data.transactions, search]);

  function quickApprove(deposit: AdminDepositRow) {
    setConfirm({
      title: `Approve ${money(deposit.amount)} for ${deposit.customerName}?`,
      message:
        "Confirm you have verified this payment with your provider. The funds are added to the customer wallet exactly once.",
      details: [
        `Customer: ${deposit.customerName} (${deposit.customerEmail || "no email"})`,
        `Amount: ${money(deposit.amount)} via ${deposit.method}`,
        `Reference: ${deposit.reference || "—"}`,
      ],
      confirmLabel: "Approve & credit wallet",
      tone: "warning",
      onConfirm: async () => {
        try {
          await review({ data: { id: deposit.id, approve: true } });
          toast.success(`${money(deposit.amount)} added to ${deposit.customerName}'s wallet.`);
          await refresh();
        } catch (caught) {
          const message = caught instanceof Error ? caught.message : "Unable to approve deposit.";
          toast.error(message);
          throw caught;
        }
      },
    });
  }

  function quickReject(deposit: AdminDepositRow) {
    setConfirm({
      title: `Reject deposit request from ${deposit.customerName}?`,
      message:
        "The request is marked rejected and no funds are added to the customer wallet. This cannot be undone from this screen.",
      details: [
        `Customer: ${deposit.customerName}`,
        `Amount: ${money(deposit.amount)} via ${deposit.method}`,
        `Reference: ${deposit.reference || "—"}`,
      ],
      confirmLabel: "Reject deposit",
      tone: "danger",
      onConfirm: async () => {
        try {
          await review({ data: { id: deposit.id, approve: false } });
          toast.success("Deposit request rejected. No funds were added.");
          await refresh();
        } catch (caught) {
          const message = caught instanceof Error ? caught.message : "Unable to reject deposit.";
          toast.error(message);
          throw caught;
        }
      },
    });
  }

  return (
    <div className="adm-section">
      <SectionHeading
        title="Wallet & payments"
        description="Review customer deposit requests, monitor wallet balances and inspect every wallet transaction."
        actions={
          <span className="adm-counter">
            <Wallet aria-hidden="true" /> {money(walletTotal)} in wallets
          </span>
        }
      />

      <div className="adm-mini-stats">
        <div className="adm-mini-stat adm-tone-amber">
          <span>
            <Clock3 aria-hidden="true" /> Pending deposits
          </span>
          <strong>{pendingDeposits.length}</strong>
          <em>
            {money(pendingDeposits.reduce((sum, item) => sum + item.amount, 0))} awaiting review
          </em>
        </div>
        <div className="adm-mini-stat adm-tone-blue">
          <span>
            <Wallet aria-hidden="true" /> Available in wallets
          </span>
          <strong>{money(walletTotal)}</strong>
          <em>{data.users.length} customer wallet(s)</em>
        </div>
        <div className="adm-mini-stat adm-tone-purple">
          <span>
            <ShieldAlert aria-hidden="true" /> Locked in orders
          </span>
          <strong>{money(lockedTotal)}</strong>
          <em>Held while orders are processed</em>
        </div>
        <div className="adm-mini-stat adm-tone-green">
          <span>
            <ArrowLeftRight aria-hidden="true" /> Wallet transactions
          </span>
          <strong>{data.transactions.length}</strong>
          <em>Deposits, payments and refunds</em>
        </div>
      </div>

      <div className="adm-tabs" role="tablist" aria-label="Payment views">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "deposits"}
          className={`adm-tab ${tab === "deposits" ? "is-active" : ""}`}
          onClick={() => setTab("deposits")}
        >
          Deposit requests <span>{data.deposits.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "wallets"}
          className={`adm-tab ${tab === "wallets" ? "is-active" : ""}`}
          onClick={() => setTab("wallets")}
        >
          Wallet balances <span>{data.users.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "transactions"}
          className={`adm-tab ${tab === "transactions" ? "is-active" : ""}`}
          onClick={() => setTab("transactions")}
        >
          Transactions <span>{data.transactions.length}</span>
        </button>
      </div>

      <div className="adm-filter-row">
        <div className="adm-search adm-search-sm">
          <Search aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={
              tab === "deposits"
                ? "Search customer, reference or method"
                : tab === "wallets"
                  ? "Search customers by name or email"
                  : "Search transactions by customer or description"
            }
            aria-label="Search payments"
          />
        </div>
        {tab === "deposits" && (
          <div className="adm-filter-pills" role="group" aria-label="Filter deposits by status">
            {DEPOSIT_FILTERS.map((value) => (
              <button
                key={value}
                type="button"
                className={`adm-pill-btn ${depositFilter === value ? "is-active" : ""}`}
                onClick={() => setDepositFilter(value)}
              >
                {value === "all" ? "All" : depositStatusLabel(value)}
                <span>
                  {value === "all" ? data.deposits.length : (depositsByStatus.get(value) ?? 0)}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {tab === "deposits" && (
        <div className="adm-card adm-table-card">
          {filteredDeposits.length === 0 ? (
            <EmptyState
              icon={<Wallet aria-hidden="true" />}
              title={data.deposits.length === 0 ? "No deposit requests yet" : "No deposits match"}
              description={
                data.deposits.length === 0
                  ? "Customer top-up requests submitted from the wallet page appear here for verification."
                  : "Try a different status filter or clear the search box."
              }
            />
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th scope="col">Customer</th>
                    <th scope="col">Amount</th>
                    <th scope="col">Method &amp; reference</th>
                    <th scope="col">Status</th>
                    <th scope="col">Submitted</th>
                    <th scope="col" className="adm-align-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDeposits.map((deposit) => {
                    const pending = deposit.status === "pending";
                    return (
                      <tr key={deposit.id}>
                        <td className="adm-cell-customer">
                          <div className="adm-user-cell">
                            <span className="adm-avatar" aria-hidden="true">
                              {initials(deposit.customerName, deposit.customerEmail)}
                            </span>
                            <div>
                              <strong>{deposit.customerName}</strong>
                              <span>{deposit.customerEmail || "—"}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <strong className="adm-money">{money(deposit.amount)}</strong>
                        </td>
                        <td className="adm-cell-ref">
                          <strong>{deposit.method}</strong>
                          <span className="adm-cell-sub adm-mono">{deposit.reference || "—"}</span>
                        </td>
                        <td>
                          <Pill tone={depositStatusTone(deposit.status)} dot>
                            {depositStatusLabel(deposit.status)}
                          </Pill>
                        </td>
                        <td>
                          <span>{formatDateTime(deposit.createdAt)}</span>
                          {deposit.reviewedAt && (
                            <span className="adm-cell-sub">
                              Reviewed {formatDateTime(deposit.reviewedAt)}
                            </span>
                          )}
                        </td>
                        <td className="adm-cell-actions">
                          <div className="adm-row-actions adm-row-actions-end adm-row-actions-nowrap">
                            {pending ? (
                              <>
                                <button
                                  type="button"
                                  className="adm-btn adm-btn-primary adm-btn-sm"
                                  onClick={() => quickApprove(deposit)}
                                >
                                  <CheckCircle2 aria-hidden="true" /> Approve
                                </button>
                                <button
                                  type="button"
                                  className="adm-btn adm-btn-danger-outline adm-btn-sm"
                                  onClick={() => quickReject(deposit)}
                                >
                                  <XCircle aria-hidden="true" /> Reject
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                className="adm-btn adm-btn-outline adm-btn-sm"
                                onClick={() => setSelected(deposit)}
                              >
                                <Eye aria-hidden="true" /> Details
                              </button>
                            )}
                            {pending && (
                              <button
                                type="button"
                                className="adm-icon-btn adm-icon-btn-sm"
                                aria-label="Open deposit details"
                                onClick={() => setSelected(deposit)}
                              >
                                <Eye aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === "wallets" && (
        <div className="adm-card adm-table-card">
          {filteredUsers.length === 0 ? (
            <EmptyState
              icon={<Wallet aria-hidden="true" />}
              title="No wallets match"
              description="Try another customer name or email."
            />
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th scope="col">Customer</th>
                    <th scope="col">Available</th>
                    <th scope="col">Locked</th>
                    <th scope="col">Total deposited</th>
                    <th scope="col">Total spent</th>
                    <th scope="col">Orders</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => {
                    const name = user.displayName || user.username || user.email || "Customer";
                    return (
                      <tr key={user.userId}>
                        <td>
                          <div className="adm-user-cell">
                            <span className="adm-avatar" aria-hidden="true">
                              {initials(name, user.email)}
                            </span>
                            <div>
                              <strong>{name}</strong>
                              <span>{user.email || "—"}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <strong className="adm-money adm-money-positive">
                            {money(user.walletAvailable)}
                          </strong>
                        </td>
                        <td>
                          <strong>{money(user.walletLocked)}</strong>
                        </td>
                        <td>
                          <span>{money(user.totalDeposits)}</span>
                        </td>
                        <td>
                          <span>{money(user.totalSpent)}</span>
                        </td>
                        <td>
                          <strong>{user.ordersCount}</strong>
                          <span className="adm-cell-sub">{money(user.ordersSpent)} value</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === "transactions" && (
        <div className="adm-card adm-table-card">
          {filteredTransactions.length === 0 ? (
            <EmptyState
              icon={<ArrowLeftRight aria-hidden="true" />}
              title={
                data.transactions.length === 0
                  ? "No wallet transactions yet"
                  : "No transactions match"
              }
              description={
                data.transactions.length === 0
                  ? "Deposits, order payments and refunds appear here as customers use their wallets."
                  : "Try another customer, description or amount."
              }
            />
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th scope="col">Transaction</th>
                    <th scope="col">Customer</th>
                    <th scope="col">Type</th>
                    <th scope="col">Amount</th>
                    <th scope="col">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTransactions.map((tx) => {
                    const credit = tx.amount >= 0 && !["order", "purchase"].includes(tx.kind);
                    return (
                      <tr key={tx.id}>
                        <td>
                          <strong>{tx.description || tx.kind}</strong>
                          <span className="adm-cell-sub adm-mono">{tx.id.slice(0, 8)}</span>
                        </td>
                        <td>
                          <strong>{tx.customerName}</strong>
                          <span className="adm-cell-sub">{tx.customerEmail || "—"}</span>
                        </td>
                        <td>
                          <Pill tone={credit ? "green" : "blue"}>
                            {credit ? (
                              <ArrowDownLeft aria-hidden="true" />
                            ) : (
                              <ArrowUpRight aria-hidden="true" />
                            )}
                            {tx.kind}
                          </Pill>
                        </td>
                        <td>
                          <strong className={`adm-money ${credit ? "adm-money-positive" : ""}`}>
                            {credit ? "+" : "−"}
                            {money(Math.abs(tx.amount))}
                          </strong>
                        </td>
                        <td>{formatDateTime(tx.createdAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {selected && (
        <DepositDetail deposit={selected} onClose={() => setSelected(null)} refresh={refresh} />
      )}
      <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
    </div>
  );
}
