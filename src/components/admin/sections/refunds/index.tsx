import { useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  RotateCcw,
  Search,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { money } from "@/lib/marketplace";
import type { AdminSectionProps } from "../../types";
import {
  EmptyState,
  Pill,
  SectionHeading,
  formatDateTime,
  initials,
} from "../../components/primitives";
import { AdminTable } from "../../components/AdminTable";
import { RefundOrderForm } from "../../forms/RefundOrderForm";
import { WalletAdjustmentForm } from "../../forms/WalletAdjustmentForm";

type RefundTab = "refunds" | "adjustments";

export function RefundsSection({ data, refresh }: AdminSectionProps) {
  const [tab, setTab] = useState<RefundTab>("refunds");
  const [search, setSearch] = useState("");

  const adminLabel = (adminId: string | null) => {
    if (!adminId) return "Administrator";
    const admin = data.users.find((user) => user.userId === adminId);
    return admin?.email || admin?.displayName || `Admin ${adminId.slice(0, 8)}`;
  };

  const stats = useMemo(() => {
    const manualTotal = data.refunds.reduce((sum, refund) => sum + refund.amount, 0);
    const refundTx = data.transactions.filter((tx) => tx.kind === "refund" && tx.amount > 0);
    const automaticOrLedgerTotal = refundTx.reduce((sum, tx) => sum + tx.amount, 0);
    const creditTotal = data.adjustments
      .filter((item) => item.direction === "credit")
      .reduce((sum, item) => sum + item.amount, 0);
    const debitTotal = data.adjustments
      .filter((item) => item.direction === "debit")
      .reduce((sum, item) => sum + item.amount, 0);
    return {
      manualTotal,
      automaticOrLedgerTotal,
      refundCount: refundTx.length,
      creditTotal,
      debitTotal,
    };
  }, [data.refunds, data.transactions, data.adjustments]);

  const filteredRefunds = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return data.refunds;
    return data.refunds.filter((refund) =>
      [
        refund.customerName,
        refund.customerEmail,
        refund.reason,
        refund.orderNo == null ? "" : `#${refund.orderNo}`,
        String(refund.amount),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
  }, [data.refunds, search]);

  const filteredAdjustments = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return data.adjustments;
    return data.adjustments.filter((item) =>
      [
        item.customerName,
        item.customerEmail,
        item.reason,
        item.reference,
        item.direction,
        String(item.amount),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
  }, [data.adjustments, search]);

  return (
    <div className="adm-section">
      <SectionHeading
        title="Refund management &amp; wallet corrections"
        description="Issue atomic manual refunds, credit or debit wallets for approved corrections, and review a permanent ledger of every movement."
        actions={
          <span className="adm-counter">
            <RotateCcw aria-hidden="true" /> {data.refunds.length} manual refund
            {data.refunds.length === 1 ? "" : "s"}
          </span>
        }
      />

      {!data.capabilities.upgrade && (
        <div className="adm-note adm-note-amber">
          <ShieldCheck aria-hidden="true" />
          <p>
            Automatic order refunds continue to work as before. New manual refunds and wallet
            corrections require <code>deploy/admin-upgrade.sql</code> and stay locked here until the
            database upgrade is applied.
          </p>
        </div>
      )}

      <div className="adm-mini-stats">
        <div className="adm-mini-stat adm-tone-blue">
          <span>
            <RotateCcw aria-hidden="true" /> Manual refunds issued
          </span>
          <strong>{money(stats.manualTotal)}</strong>
          <em>{data.refunds.length} ledger record(s)</em>
        </div>
        <div className="adm-mini-stat adm-tone-green">
          <span>
            <ArrowDownLeft aria-hidden="true" /> Wallet refund ledger
          </span>
          <strong>{money(stats.automaticOrLedgerTotal)}</strong>
          <em>{stats.refundCount} refund transaction(s), automatic + manual</em>
        </div>
        <div className="adm-mini-stat adm-tone-purple">
          <span>
            <ArrowUpRight aria-hidden="true" /> Manual wallet credits
          </span>
          <strong>{money(stats.creditTotal)}</strong>
          <em>Approved corrections, not sales revenue</em>
        </div>
        <div className="adm-mini-stat adm-tone-amber">
          <span>
            <ArrowUpRight aria-hidden="true" /> Manual wallet debits
          </span>
          <strong>{money(stats.debitTotal)}</strong>
          <em>Balance-checked and ledgered</em>
        </div>
      </div>

      <div className="adm-note adm-note-blue">
        <ShieldCheck aria-hidden="true" />
        <p>
          <strong>Automatic refunds stay protected.</strong> Rejecting or cancelling an eligible
          order still refunds the order amount to the customer wallet exactly once. Closed orders
          are excluded from manual refunds, and the database blocks duplicate or over-refunds.
        </p>
      </div>

      <div className="adm-tabs" role="tablist" aria-label="Refund views">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "refunds"}
          className={`adm-tab ${tab === "refunds" ? "is-active" : ""}`}
          onClick={() => setTab("refunds")}
        >
          <RotateCcw aria-hidden="true" /> Order refunds <span>{data.refunds.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "adjustments"}
          className={`adm-tab ${tab === "adjustments" ? "is-active" : ""}`}
          onClick={() => setTab("adjustments")}
        >
          <ArrowLeftRight aria-hidden="true" /> Wallet adjustments{" "}
          <span>{data.adjustments.length}</span>
        </button>
      </div>

      {tab === "refunds" && (
        <>
          <RefundOrderForm data={data} refresh={refresh} />
          <div className="adm-card adm-table-card">
            <div className="adm-card-head adm-card-head-pad">
              <div>
                <h3>Manual refund history</h3>
                <p>Every manual refund with its order, customer, administrator and reason.</p>
              </div>
              <div className="adm-search adm-search-sm">
                <Search aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search refunds"
                  aria-label="Search manual refunds"
                />
              </div>
            </div>
            {filteredRefunds.length === 0 ? (
              <EmptyState
                icon={<RotateCcw aria-hidden="true" />}
                title={data.refunds.length === 0 ? "No manual refunds yet" : "No refunds match"}
                description={
                  data.refunds.length === 0
                    ? "Automatic refunds from rejected or cancelled orders still appear in Wallet transactions. Manual refunds issued above are recorded here."
                    : "Try another customer, order number or reason."
                }
              />
            ) : (
              <AdminTable
                columns={["Order", "Customer", "Amount", "Reason", "Administrator", "Date"]}
              >
                {filteredRefunds.map((refund) => {
                  const name = refund.customerName || "Customer";
                  return (
                    <tr key={refund.id}>
                      <td>
                        <strong>{refund.orderNo != null ? `#${refund.orderNo}` : "Order"}</strong>
                        <span className="adm-cell-sub adm-mono">{refund.orderId.slice(0, 8)}</span>
                      </td>
                      <td>
                        <div className="adm-user-cell">
                          <span className="adm-avatar" aria-hidden="true">
                            {initials(name, refund.customerEmail)}
                          </span>
                          <div>
                            <strong>{name}</strong>
                            <span>{refund.customerEmail || "—"}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <strong className="adm-money adm-money-positive">
                          {money(refund.amount)}
                        </strong>
                      </td>
                      <td>
                        <span className="adm-audit-summary-text">{refund.reason}</span>
                      </td>
                      <td>{adminLabel(refund.adminId)}</td>
                      <td>{formatDateTime(refund.createdAt)}</td>
                    </tr>
                  );
                })}
              </AdminTable>
            )}
          </div>
        </>
      )}

      {tab === "adjustments" && (
        <>
          <WalletAdjustmentForm data={data} refresh={refresh} />
          <div className="adm-card adm-table-card">
            <div className="adm-card-head adm-card-head-pad">
              <div>
                <h3>Wallet adjustment history</h3>
                <p>
                  Manual credits and debits with reasons, references and administrator identity.
                </p>
              </div>
              <div className="adm-search adm-search-sm">
                <Search aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search adjustments"
                  aria-label="Search wallet adjustments"
                />
              </div>
            </div>
            {filteredAdjustments.length === 0 ? (
              <EmptyState
                icon={<Wallet aria-hidden="true" />}
                title={
                  data.adjustments.length === 0
                    ? "No wallet adjustments yet"
                    : "No adjustments match"
                }
                description={
                  data.adjustments.length === 0
                    ? "Approved manual credits and debits appear here and in each customer's wallet transaction history."
                    : "Try another customer, reference or reason."
                }
              />
            ) : (
              <AdminTable
                columns={["Customer", "Type", "Amount", "Reason", "Administrator", "Date"]}
              >
                {filteredAdjustments.map((item) => {
                  const credit = item.direction === "credit";
                  const name = item.customerName || "Customer";
                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="adm-user-cell">
                          <span className="adm-avatar" aria-hidden="true">
                            {initials(name, item.customerEmail)}
                          </span>
                          <div>
                            <strong>{name}</strong>
                            <span>{item.customerEmail || "—"}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <Pill tone={credit ? "green" : "red"}>
                          {credit ? (
                            <ArrowDownLeft aria-hidden="true" />
                          ) : (
                            <ArrowUpRight aria-hidden="true" />
                          )}
                          {credit ? "Credit" : "Debit"}
                        </Pill>
                      </td>
                      <td>
                        <strong className={`adm-money ${credit ? "adm-money-positive" : ""}`}>
                          {credit ? "+" : "−"}
                          {money(item.amount)}
                        </strong>
                      </td>
                      <td>
                        <span className="adm-audit-summary-text">{item.reason}</span>
                        {item.reference && (
                          <span className="adm-cell-sub adm-mono">Ref: {item.reference}</span>
                        )}
                      </td>
                      <td>{adminLabel(item.adminId)}</td>
                      <td>{formatDateTime(item.createdAt)}</td>
                    </tr>
                  );
                })}
              </AdminTable>
            )}
          </div>
        </>
      )}
    </div>
  );
}
