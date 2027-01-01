import { useMemo, useState } from "react";
import { Eye, Filter, History, Search, ScrollText, ShieldCheck } from "lucide-react";
import type { AdminAuditRow } from "@/lib/admin/admin.functions";
import type { AdminSectionProps } from "../../types";
import {
  EmptyState,
  Modal,
  Pill,
  SectionHeading,
  formatDateTime,
  timeAgo,
  type PillTone,
} from "../../components/primitives";

const ACTION_GROUPS = [
  { id: "all", label: "All activity" },
  { id: "service", label: "Services & catalogue" },
  { id: "customer", label: "Customers" },
  { id: "order", label: "Orders" },
  { id: "refund", label: "Refunds & wallets" },
  { id: "deposit", label: "Deposits" },
  { id: "ticket", label: "Support" },
  { id: "branding", label: "Branding" },
  { id: "maintenance", label: "Maintenance" },
  { id: "role", label: "Administrators" },
] as const;

type ActionGroup = (typeof ACTION_GROUPS)[number]["id"];

function groupOf(action: string): ActionGroup {
  if (action.startsWith("service.")) return "service";
  if (action.startsWith("customer.")) return "customer";
  if (action === "order.refund" || action.startsWith("wallet.")) return "refund";
  if (action.startsWith("order.")) return "order";
  if (action.startsWith("deposit.")) return "deposit";
  if (action.startsWith("ticket.")) return "ticket";
  if (action.startsWith("branding.")) return "branding";
  if (action.startsWith("maintenance.")) return "maintenance";
  if (action.startsWith("role.") || action.startsWith("admin.")) return "role";
  return "all";
}

function actionTone(action: string): PillTone {
  if (action.startsWith("maintenance.enable")) return "amber";
  if (action.startsWith("maintenance.disable")) return "green";
  if (action.startsWith("service.price")) return "blue";
  if (action.startsWith("service.create")) return "purple";
  if (action.startsWith("service.availability")) return "gold";
  if (action.startsWith("service.artwork")) return "purple";
  if (action.startsWith("service.archive") || action.startsWith("service.delete")) return "red";
  if (action.startsWith("service.restore")) return "green";
  if (action === "customer.suspend") return "red";
  if (action === "customer.restore") return "green";
  if (action === "customer.profile.update") return "blue";
  if (action === "wallet.credit") return "green";
  if (action === "wallet.debit") return "red";
  if (action === "order.refund") return "amber";
  if (action.startsWith("branding.")) return "gold";
  if (action.startsWith("order.")) return "blue";
  if (action.startsWith("deposit.")) return "green";
  if (action.startsWith("ticket.")) return "purple";
  if (action.startsWith("role.")) return "gold";
  return "neutral";
}

function actionLabel(action: string): string {
  return action
    .split(".")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" · ");
}

function formatDetailValue(value: unknown): string {
  if (value == null) return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "string" || typeof value === "number") return String(value);
  return JSON.stringify(value);
}

function AuditDetail({ entry, onClose }: { entry: AdminAuditRow; onClose: () => void }) {
  const details = Object.entries(entry.details ?? {});
  return (
    <Modal
      title={actionLabel(entry.action)}
      subtitle={`${entry.actorEmail || "Administrator"} · ${formatDateTime(entry.createdAt)}`}
      onClose={onClose}
      size="wide"
      footer={
        <button type="button" className="adm-btn adm-btn-ghost" onClick={onClose}>
          Close
        </button>
      }
    >
      <div className="adm-audit-summary">
        <span className="adm-audit-icon" aria-hidden="true">
          <ShieldCheck />
        </span>
        <div>
          <strong>{entry.summary || actionLabel(entry.action)}</strong>
          <p>
            Recorded {timeAgo(entry.createdAt)} · {formatDateTime(entry.createdAt)}
          </p>
        </div>
      </div>

      <div className="adm-detail-grid">
        <div>
          <span>Administrator</span>
          <strong>{entry.actorEmail || "Administrator"}</strong>
        </div>
        <div>
          <span>Action</span>
          <strong className="adm-mono">{entry.action}</strong>
        </div>
        <div>
          <span>Target type</span>
          <strong>{entry.targetType || "—"}</strong>
        </div>
        <div>
          <span>Target ID</span>
          <strong className="adm-mono">{entry.targetId || "—"}</strong>
        </div>
        <div>
          <span>Entry ID</span>
          <strong className="adm-mono">{entry.id}</strong>
        </div>
        <div>
          <span>When</span>
          <strong>{formatDateTime(entry.createdAt)}</strong>
        </div>
      </div>

      {details.length > 0 && (
        <div className="adm-audit-details">
          <h4>
            <History aria-hidden="true" /> Recorded changes
          </h4>
          <dl>
            {details.map(([key, value]) => (
              <div key={key}>
                <dt>{key.replace(/_/g, " ")}</dt>
                <dd>{formatDetailValue(value)}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </Modal>
  );
}

export function AuditSection({ data }: AdminSectionProps) {
  const [group, setGroup] = useState<ActionGroup>("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<AdminAuditRow | null>(null);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data.audit.filter((entry) => {
      if (group !== "all" && groupOf(entry.action) !== group) return false;
      if (!query) return true;
      return [
        entry.action,
        entry.summary,
        entry.actorEmail,
        entry.targetType,
        entry.targetId,
        JSON.stringify(entry.details ?? {}),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [data.audit, group, search]);

  return (
    <div className="adm-section">
      <SectionHeading
        title="Administration audit log"
        description="An immutable, server-recorded history of service, artwork, customer, wallet, refund, order, deposit, branding, support, role and maintenance changes."
        actions={
          <span className="adm-counter">
            <ScrollText aria-hidden="true" /> {data.audit.length} recent entr
            {data.audit.length === 1 ? "y" : "ies"}
          </span>
        }
      />

      <div className="adm-filter-row">
        <div className="adm-filter-pills" role="group" aria-label="Filter audit log by area">
          {ACTION_GROUPS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`adm-pill-btn ${group === item.id ? "is-active" : ""}`}
              onClick={() => setGroup(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="adm-search adm-search-sm">
          <Search aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search summary, administrator, action or target"
            aria-label="Search audit log"
          />
        </div>
      </div>

      <div className="adm-card adm-table-card">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Filter aria-hidden="true" />}
            title={
              data.audit.length === 0
                ? "No administrator actions recorded yet"
                : "No audit entries match"
            }
            description={
              data.audit.length === 0
                ? "Price updates, maintenance changes, deposit reviews, order updates, support replies and role changes are recorded here automatically."
                : "Try a different activity area or clear the search box."
            }
          />
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th scope="col">When</th>
                  <th scope="col">Administrator</th>
                  <th scope="col">Action</th>
                  <th scope="col">Summary</th>
                  <th scope="col" className="adm-align-right">
                    Details
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((entry) => (
                  <tr key={entry.id}>
                    <td>
                      <span>{formatDateTime(entry.createdAt)}</span>
                      <span className="adm-cell-sub">{timeAgo(entry.createdAt)}</span>
                    </td>
                    <td>
                      <strong>{entry.actorEmail || "Administrator"}</strong>
                      {entry.actorId && (
                        <span className="adm-cell-sub adm-mono">{entry.actorId.slice(0, 8)}</span>
                      )}
                    </td>
                    <td>
                      <Pill tone={actionTone(entry.action)}>{actionLabel(entry.action)}</Pill>
                    </td>
                    <td>
                      <span className="adm-audit-summary-text">
                        {entry.summary || actionLabel(entry.action)}
                      </span>
                    </td>
                    <td>
                      <div className="adm-row-actions adm-row-actions-end">
                        <button
                          type="button"
                          className="adm-btn adm-btn-outline adm-btn-sm"
                          onClick={() => setSelected(entry)}
                        >
                          <Eye aria-hidden="true" /> View
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="adm-footnote">
        <ShieldCheck aria-hidden="true" /> Audit entries are written by PostgreSQL security-definer
        functions during each administrator action and cannot be edited or deleted from the console.
        Showing the latest {data.audit.length} entries.
      </p>

      {selected && <AuditDetail entry={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
