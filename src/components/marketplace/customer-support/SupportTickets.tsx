import { useQuery } from "@tanstack/react-query";
import { Clock3, Headphones, MessageSquareText, ShieldCheck } from "lucide-react";
import { accountQuery } from "@/lib/queries";
import { useSession } from "@/components/marketplace/login/session";
import { StatusPill } from "@/components/marketplace/payments/components/StatusPill";
import { formatDateTime } from "@/components/marketplace/payments/components/format";
import type { Tables } from "@/integrations/supabase/types";

type SupportTicket = Tables<"support_tickets"> & {
  admin_reply?: string | null;
  updated_at?: string | null;
};

const STATUS_META: Record<
  string,
  { label: string; tone: "pending" | "info" | "success" | "neutral" }
> = {
  open: { label: "Open", tone: "pending" },
  in_progress: { label: "In progress", tone: "info" },
  resolved: { label: "Resolved", tone: "success" },
};

/**
 * Signed-in customer support history. Reads the customer's own real
 * support_tickets rows (including admin_reply / updated_at added by the
 * support console migration) through the existing getAccount query.
 */
export function SupportTickets() {
  const { user } = useSession();
  const { data, isLoading } = useQuery({
    ...accountQuery,
    enabled: Boolean(user),
  });

  if (!user) return null;

  const tickets = ((data?.tickets ?? []) as SupportTicket[]).slice().sort((a, b) => {
    const updatedA = Date.parse(a.updated_at ?? a.created_at);
    const updatedB = Date.parse(b.updated_at ?? b.created_at);
    return (Number.isNaN(updatedB) ? 0 : updatedB) - (Number.isNaN(updatedA) ? 0 : updatedA);
  });

  return (
    <section className="support-tickets mt-8" aria-labelledby="support-tickets-title">
      <div className="support-tickets-head">
        <div>
          <p className="section-eyebrow">YOUR CONVERSATIONS</p>
          <h2 id="support-tickets-title">Support tickets</h2>
          <p>Follow every request you send our team and read administrator replies here.</p>
        </div>
        <span className="support-ticket-count">
          <MessageSquareText aria-hidden="true" />
          {tickets.length} {tickets.length === 1 ? "ticket" : "tickets"}
        </span>
      </div>

      {isLoading ? (
        <div className="panel support-ticket-empty">
          <Clock3 aria-hidden="true" />
          <p>Loading your support conversations…</p>
        </div>
      ) : tickets.length === 0 ? (
        <div className="panel support-ticket-empty">
          <Headphones aria-hidden="true" />
          <div>
            <strong>No support tickets yet</strong>
            <p>
              Use the form above to open a ticket. Our team replies here and on WhatsApp, and you
              can track the status of each request.
            </p>
          </div>
        </div>
      ) : (
        <div className="support-ticket-list">
          {tickets.map((ticket) => {
            const meta = STATUS_META[ticket.status] ?? {
              label: ticket.status.replaceAll("_", " "),
              tone: "neutral" as const,
            };
            return (
              <article className="panel support-ticket" key={ticket.id}>
                <header className="support-ticket-top">
                  <div>
                    <h3>{ticket.subject}</h3>
                    <p>
                      Ticket {ticket.id.slice(0, 8).toUpperCase()}
                      {ticket.order_no ? ` · Order #${ticket.order_no}` : ""}
                    </p>
                  </div>
                  <StatusPill tone={meta.tone}>{meta.label}</StatusPill>
                </header>

                <div className="support-ticket-message">
                  <span className="support-ticket-avatar" aria-hidden="true">
                    You
                  </span>
                  <div>
                    <strong>Your message</strong>
                    <p>{ticket.message}</p>
                    <small>Sent {formatDateTime(ticket.created_at)}</small>
                  </div>
                </div>

                {ticket.admin_reply ? (
                  <div className="support-ticket-message support-ticket-reply">
                    <span
                      className="support-ticket-avatar support-ticket-avatar--admin"
                      aria-hidden="true"
                    >
                      <ShieldCheck />
                    </span>
                    <div>
                      <strong>Administrator reply</strong>
                      <p>{ticket.admin_reply}</p>
                      <small>
                        Updated {formatDateTime(ticket.updated_at ?? ticket.created_at)}
                      </small>
                    </div>
                  </div>
                ) : (
                  <p className="support-ticket-awaiting">
                    <Clock3 aria-hidden="true" />
                    No administrator reply yet. Our team will answer this ticket here.
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
