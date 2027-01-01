import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  CheckCircle2,
  Clock3,
  Eye,
  Headphones,
  Loader2,
  MessageSquareText,
  Search,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import type { AdminTicketRow } from "@/lib/admin/admin.functions";
import { updateTicket } from "@/lib/admin/admin.functions";
import type { AdminSectionProps } from "../../types";
import {
  EmptyState,
  Modal,
  Pill,
  SectionHeading,
  formatDateTime,
  initials,
  ticketStatusLabel,
  ticketStatusTone,
} from "../../components/primitives";

const TICKET_FILTERS = ["all", "open", "in_progress", "resolved"] as const;
type TicketFilter = (typeof TICKET_FILTERS)[number];
const TICKET_STATUSES = ["open", "in_progress", "resolved"] as const;
type TicketStatus = (typeof TICKET_STATUSES)[number];

function TicketDetail({
  ticket,
  onClose,
  refresh,
}: {
  ticket: AdminTicketRow;
  onClose: () => void;
  refresh: () => Promise<void>;
}) {
  const initialStatus: TicketStatus = (TICKET_STATUSES as readonly string[]).includes(ticket.status)
    ? (ticket.status as TicketStatus)
    : "open";
  const [status, setStatus] = useState<TicketStatus>(initialStatus);
  const [reply, setReply] = useState(ticket.adminReply);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = useServerFn(updateTicket);

  const changed = status !== initialStatus || reply.trim() !== ticket.adminReply;
  const resolved = initialStatus === "resolved";

  async function submit() {
    if (busy) return;
    setError("");
    if (!changed) {
      setError("Change the status or write a reply before updating this ticket.");
      return;
    }
    if ((reply.trim().length > 0 || status === "resolved") === false) {
      setError("Write a reply or set the ticket status.");
      return;
    }
    setBusy(true);
    try {
      await save({ data: { id: ticket.id, status, reply: reply.trim() } });
      toast.success(`Ticket from ${ticket.customerName} updated.`);
      await refresh();
      onClose();
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Unable to update this ticket.";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title={ticket.subject}
      subtitle={`${ticket.customerName}${ticket.orderNo ? ` · Order #${ticket.orderNo}` : ""} · opened ${formatDateTime(ticket.createdAt)}`}
      onClose={() => {
        if (!busy) onClose();
      }}
      size="wide"
      footer={
        resolved ? (
          <button type="button" className="adm-btn adm-btn-ghost" onClick={onClose}>
            Close
          </button>
        ) : (
          <>
            <button
              type="button"
              className="adm-btn adm-btn-ghost"
              disabled={busy}
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="button"
              className="adm-btn adm-btn-primary"
              disabled={busy || !changed}
              onClick={() => void submit()}
            >
              {busy ? (
                <Loader2 className="adm-spin" aria-hidden="true" />
              ) : (
                <Send aria-hidden="true" />
              )}
              Send reply &amp; update
            </button>
          </>
        )
      }
    >
      <div className="adm-order-head">
        <div className="adm-pill-row">
          <Pill tone={ticketStatusTone(ticket.status)} dot>
            {ticketStatusLabel(ticket.status)}
          </Pill>
          {ticket.orderNo && <Pill tone="blue">Order #{ticket.orderNo}</Pill>}
        </div>
        <span className="adm-cell-sub">Last updated {formatDateTime(ticket.updatedAt)}</span>
      </div>

      <div className="adm-ticket-thread">
        <div className="adm-ticket-bubble adm-ticket-bubble-customer">
          <span className="adm-avatar" aria-hidden="true">
            {initials(ticket.customerName, ticket.customerEmail)}
          </span>
          <div>
            <strong>
              {ticket.customerName}
              <em>{formatDateTime(ticket.createdAt)}</em>
            </strong>
            <p>{ticket.message}</p>
          </div>
        </div>
        {ticket.adminReply && (
          <div className="adm-ticket-bubble adm-ticket-bubble-admin">
            <span className="adm-avatar adm-avatar-admin" aria-hidden="true">
              <Headphones aria-hidden="true" />
            </span>
            <div>
              <strong>
                Administrator reply
                <em>{formatDateTime(ticket.updatedAt)}</em>
              </strong>
              <p>{ticket.adminReply}</p>
            </div>
          </div>
        )}
      </div>

      {resolved ? (
        <div className="adm-note adm-note-green">
          <CheckCircle2 aria-hidden="true" />
          <p>
            This ticket is resolved and locked. Customers can open a new ticket if they need more
            help.
          </p>
        </div>
      ) : (
        <form
          className="adm-form"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <div className="adm-form-grid">
            <label className="adm-field">
              <span>Ticket status</span>
              <select
                value={status}
                disabled={busy}
                onChange={(event) => setStatus(event.target.value as TicketStatus)}
              >
                <option value="open">Open — waiting for a reply</option>
                <option value="in_progress">In progress — being investigated</option>
                <option value="resolved">Resolved — close the ticket</option>
              </select>
            </label>
            <label className="adm-field adm-field-wide">
              <span>Reply to customer</span>
              <textarea
                rows={4}
                maxLength={3000}
                value={reply}
                disabled={busy}
                onChange={(event) => setReply(event.target.value)}
                placeholder="Write a clear response the customer will see on their support page…"
              />
              <em>{reply.length}/3000 characters</em>
            </label>
          </div>
          {ticket.adminReply && (
            <p className="adm-footnote">
              <MessageSquareText aria-hidden="true" /> Saving replaces the visible reply above and
              records the change in the audit log.
            </p>
          )}
          {error && (
            <p className="adm-error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
        </form>
      )}
    </Modal>
  );
}

export function SupportSection({ data, refresh }: AdminSectionProps) {
  const [filter, setFilter] = useState<TicketFilter>("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const ticket of data.tickets) map.set(ticket.status, (map.get(ticket.status) ?? 0) + 1);
    return map;
  }, [data.tickets]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data.tickets.filter((ticket) => {
      if (filter !== "all" && ticket.status !== filter) return false;
      if (!query) return true;
      return [
        ticket.subject,
        ticket.message,
        ticket.customerName,
        ticket.customerEmail,
        ticket.orderNo ? `#${ticket.orderNo}` : "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [data.tickets, filter, search]);

  const selected = selectedId
    ? (data.tickets.find((ticket) => ticket.id === selectedId) ?? null)
    : null;
  const openCount = (counts.get("open") ?? 0) + (counts.get("in_progress") ?? 0);

  return (
    <div className="adm-section">
      <SectionHeading
        title="Support tickets"
        description="Read customer support requests, reply with resolution details and keep ticket statuses up to date."
        actions={
          <span className="adm-counter">
            <Headphones aria-hidden="true" /> {openCount} active · {data.tickets.length} total
          </span>
        }
      />

      <div className="adm-filter-row">
        <div className="adm-filter-pills" role="group" aria-label="Filter tickets by status">
          {TICKET_FILTERS.map((value) => (
            <button
              key={value}
              type="button"
              className={`adm-pill-btn ${filter === value ? "is-active" : ""}`}
              onClick={() => setFilter(value)}
            >
              {value === "all" ? "All tickets" : ticketStatusLabel(value)}
              <span>{value === "all" ? data.tickets.length : (counts.get(value) ?? 0)}</span>
            </button>
          ))}
        </div>
        <div className="adm-search adm-search-sm">
          <Search aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search subject, customer or order number"
            aria-label="Search support tickets"
          />
        </div>
      </div>

      <div className="adm-card adm-table-card">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Headphones aria-hidden="true" />}
            title={data.tickets.length === 0 ? "No support tickets yet" : "No tickets match"}
            description={
              data.tickets.length === 0
                ? "When customers contact support from their dashboard, their tickets appear here for you to respond to."
                : "Try another status filter or clear the search box."
            }
          />
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th scope="col">Ticket</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Status</th>
                  <th scope="col">Last update</th>
                  <th scope="col" className="adm-align-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((ticket) => (
                  <tr key={ticket.id}>
                    <td>
                      <div className="adm-ticket-cell">
                        <strong>{ticket.subject}</strong>
                        <span>{ticket.message}</span>
                        {ticket.orderNo && <em className="adm-mono">Order #{ticket.orderNo}</em>}
                      </div>
                    </td>
                    <td>
                      <strong>{ticket.customerName}</strong>
                      <span className="adm-cell-sub">{ticket.customerEmail || "—"}</span>
                    </td>
                    <td>
                      <div className="adm-pill-stack">
                        <Pill tone={ticketStatusTone(ticket.status)} dot>
                          {ticketStatusLabel(ticket.status)}
                        </Pill>
                        {ticket.adminReply && (
                          <span className="adm-cell-sub">
                            <MessageSquareText aria-hidden="true" /> Replied
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span>{formatDateTime(ticket.updatedAt)}</span>
                      <span className="adm-cell-sub">
                        Opened {formatDateTime(ticket.createdAt)}
                      </span>
                    </td>
                    <td>
                      <div className="adm-row-actions adm-row-actions-end">
                        <button
                          type="button"
                          className="adm-btn adm-btn-outline adm-btn-sm"
                          onClick={() => setSelectedId(ticket.id)}
                        >
                          <Eye aria-hidden="true" />{" "}
                          {ticket.status === "resolved" ? "View" : "Reply & manage"}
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

      <div className="adm-status-notes">
        <div className="adm-status-note">
          <Clock3 aria-hidden="true" />
          <div>
            <strong>Open tickets</strong>
            <span>New customer requests waiting for an administrator to respond.</span>
          </div>
        </div>
        <div className="adm-status-note">
          <MessageSquareText aria-hidden="true" />
          <div>
            <strong>In progress</strong>
            <span>
              Replies are visible to the customer while you investigate or process an order.
            </span>
          </div>
        </div>
        <div className="adm-status-note">
          <CheckCircle2 aria-hidden="true" />
          <div>
            <strong>Resolved</strong>
            <span>
              Closes the conversation. The full reply stays visible in the customer’s history.
            </span>
          </div>
        </div>
      </div>

      {selected && (
        <TicketDetail ticket={selected} onClose={() => setSelectedId(null)} refresh={refresh} />
      )}
    </div>
  );
}
