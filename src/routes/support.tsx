import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import {
  MessageCircle,
  Headphones,
  Send,
  Clock3,
  ShieldCheck,
  Globe,
  ReceiptText,
  Wallet,
  BookOpen,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSession } from "@/components/marketplace/login/session";
import { SupportTickets } from "@/components/marketplace/customer-support";
import { supabase } from "@/integrations/supabase/client";
import { head, whatsapp } from "@/lib/marketplace";
export const Route = createFileRoute("/support")({
  head: () =>
    head(
      "Support & FAQ",
      "Get expert GSM service support from TECHFIX UNLOCKER HUB through WhatsApp or a support ticket.",
    ),
  component: Support,
});
function Support() {
  const { user } = useSession();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setBusy(true);
    const r = await supabase.from("support_tickets").insert({
      subject: String(f.get("subject")),
      message: String(f.get("message")),
      ...(f.get("order") ? { order_no: Number(f.get("order")) } : {}),
    });
    if (r.error) toast.error(r.error.message);
    else {
      toast.success("Support ticket submitted");
      form.reset();
      void qc.invalidateQueries({ queryKey: ["account"] });
    }
    setBusy(false);
  }
  return (
    <div className="container page-content">
      <div className="page-intro">
        <p className="section-eyebrow">WE’RE HERE TO HELP</p>
        <h1>Customer support</h1>
        <p>Real people. Professional GSM expertise.</p>
      </div>
      <div className="support-grid">
        <div>
          <div className="dashboard-chart">
            <Headphones size={30} className="text-gold" />
            <h2 className="text-xl mt-5">Let’s get you moving.</h2>
            <p className="text-xs text-on-dark/70 leading-6 my-4">
              Have a question about a service, an order or your balance? Talk to our team directly.
            </p>
            <Button asChild className="gold-button">
              <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">
                <MessageCircle />
                WhatsApp support
              </a>
            </Button>
            <p className="text-xs text-on-dark/70 mt-4">+255 772 940 535</p>
          </div>
          <div className="mt-6">
            <h3 className="font-bold text-base mb-2">Frequently asked questions</h3>
            {[
              {
                q: "How do I place an order?",
                a: "Create an account, add verified balance, select your service and supply the requested account or device details. You can track every update in My orders.",
              },
              {
                q: "When does my rental begin?",
                a: "Rental access starts when our team activates the order. The live timer counts down from the actual expiry timestamp.",
              },
              {
                q: "How is a deposit confirmed?",
                a: "Submit the reference from your payment receipt. Our team verifies it before adding funds. A submitted reference is not a payment confirmation.",
              },
              {
                q: "What happens if my order is rejected?",
                a: "Rejected orders are refunded to your wallet once our team closes the order. You can see the refund in Transactions.",
              },
              {
                q: "Which devices can I service?",
                a: "Only devices you own or are authorized to service. Always confirm device and carrier compatibility before ordering.",
              },
            ].map((f) => (
              <details className="faq-item" key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
        <div className="panel">
          <div className="panel-title">
            <h3>Open a support ticket</h3>
            <Send className="text-primary" size={18} />
          </div>
          {user ? (
            <form onSubmit={submit}>
              <div className="field">
                <label htmlFor="ticket-subject">Subject</label>
                <input
                  id="ticket-subject"
                  name="subject"
                  minLength={3}
                  maxLength={150}
                  required
                  placeholder="How can we help?"
                />
              </div>
              <div className="field">
                <label htmlFor="ticket-order">Order number (optional)</label>
                <input
                  id="ticket-order"
                  type="number"
                  name="order"
                  min={1}
                  placeholder="e.g. 395561"
                />
              </div>
              <div className="field">
                <label htmlFor="ticket-message">Your message</label>
                <textarea
                  id="ticket-message"
                  name="message"
                  minLength={5}
                  maxLength={3000}
                  required
                  placeholder="Include your service name and any details that may help us."
                />
              </div>
              <Button disabled={busy} type="submit">
                <Send />
                {busy ? "Submitting…" : "Submit ticket"}
              </Button>
            </form>
          ) : (
            <div className="notice">
              Sign in to submit a ticket and keep track of your requests.
              <div className="mt-4">
                <Button asChild className="gold-button">
                  <Link to="/auth">Sign in</Link>
                </Button>
              </div>
            </div>
          )}
          <div className="support-perks">
            <div>
              <Clock3 />
              Typical reply time
              <strong>Under 15 minutes</strong>
            </div>
            <div>
              <ShieldCheck />
              Have your order number ready
              <strong>Faster resolution</strong>
            </div>
            <div>
              <Globe />
              Coverage
              <strong>Tanzania &amp; across Africa</strong>
            </div>
          </div>
          <div className="support-links">
            <Link to="/orders">
              <ReceiptText />
              My orders
            </Link>
            <Link to="/wallet">
              <Wallet />
              Add balance
            </Link>
            <Link to="/legal/$policy" params={{ policy: "refund" }}>
              <BookOpen />
              Refund policy
            </Link>
            <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">
              <MessageCircle />
              WhatsApp
            </a>
          </div>
        </div>
      </div>
      <SupportTickets />
    </div>
  );
}
