import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { ShieldCheck, Save, Check, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AccountLayout } from "@/components/marketplace/account-layout";
import { PageError, PageNotFound } from "@/components/marketplace/route-state";
import { Status } from "@/components/marketplace/orders-view";
import { head, money, type Service, type Order } from "@/lib/marketplace";
import { getAdmin, reviewDeposit, updateOrder } from "@/lib/marketplace.functions";
import { servicesQuery } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";
const adminQuery = queryOptions({ queryKey: ["admin"], queryFn: () => getAdmin() });
export const Route = createFileRoute("/_authenticated/admin")({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(adminQuery),
      context.queryClient.ensureQueryData(servicesQuery),
    ]);
  },
  head: () =>
    head(
      "Administration",
      "Manage TECHFIXUNLOCKER HUB services, verified deposits, orders and support requests.",
    ),
  component: Admin,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});
function Admin() {
  const { data: a } = useSuspenseQuery(adminQuery);
  const { data: services } = useSuspenseQuery(servicesQuery);
  const [tab, setTab] = useState("deposits");
  const [busy, setBusy] = useState(false);
  const review = useServerFn(reviewDeposit);
  const update = useServerFn(updateOrder);
  const qc = useQueryClient();
  async function refresh() {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["admin"] }),
      qc.invalidateQueries({ queryKey: ["account"] }),
      qc.invalidateQueries({ queryKey: ["services"] }),
    ]);
  }
  async function deposit(id: string, approve: boolean) {
    if (
      !window.confirm(
        approve
          ? "Confirm you verified this payment with the provider. Add funds to this wallet?"
          : "Reject this deposit request?",
      )
    )
      return;
    setBusy(true);
    try {
      await review({ data: { id, approve } });
      toast.success(approve ? "Verified funds added" : "Deposit rejected");
      await refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unable to review deposit");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AccountLayout admin>
      <div className="account-title">
        <div>
          <h1>Administration</h1>
          <p>Services, payments and customer orders.</p>
        </div>
        <ShieldCheck className="text-primary" />
      </div>
      <div className="filter-pills mb-5">
        {["deposits", "orders", "services", "tickets"].map((t) => (
          <Button key={t} variant={tab === t ? "default" : "ghost"} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </Button>
        ))}
      </div>
      <div className="panel">
        {tab === "deposits" && (
          <>
            <p className="notice">
              Only approve a deposit after verifying the actual receipt with your payment provider.
              Approval adds the amount to the customer wallet exactly once.
            </p>
            {a.deposits.map((d) => (
              <div className="admin-row" key={d.id}>
                <div>
                  <h4>
                    {money(d.amount)} · {d.method}
                  </h4>
                  <p>Reference: {d.reference}</p>
                  <p>
                    {new Date(d.created_at).toLocaleString("en-GB")} · {d.status}
                  </p>
                </div>
                {d.status === "pending" && (
                  <div className="admin-actions">
                    <Button size="sm" disabled={busy} onClick={() => void deposit(d.id, true)}>
                      <Check />
                      Approve
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() => void deposit(d.id, false)}
                    >
                      <X />
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            ))}
            {!a.deposits.length && <div className="orders-empty">No deposit requests.</div>}
          </>
        )}
        {tab === "orders" && (
          <>
            {a.orders.map((o) => (
              <AdminOrder
                key={o.id}
                order={o}
                onSave={async (status, reply) => {
                  await update({ data: { id: o.id, status, reply } });
                  await refresh();
                }}
              />
            ))}
            {!a.orders.length && <div className="orders-empty">No orders yet.</div>}
          </>
        )}
        {tab === "services" && (
          <>
            {services.map((s) => (
              <AdminService key={s.id} service={s} onSaved={refresh} />
            ))}
          </>
        )}
        {tab === "tickets" && (
          <>
            {a.tickets.map((t) => (
              <div className="admin-row" key={t.id}>
                <div>
                  <h4>{t.subject}</h4>
                  <p>{t.message}</p>
                  <p>
                    {t.order_no ? `Order #${t.order_no} · ` : ""}
                    {t.status}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    const r = await supabase
                      .from("support_tickets")
                      .update({ status: t.status === "open" ? "resolved" : "open" })
                      .eq("id", t.id);
                    if (r.error) toast.error(r.error.message);
                    else {
                      toast.success("Ticket updated");
                      await refresh();
                    }
                  }}
                >
                  {t.status === "open" ? "Mark resolved" : "Reopen"}
                </Button>
              </div>
            ))}
            {!a.tickets.length && <div className="orders-empty">No support tickets.</div>}
          </>
        )}
      </div>
    </AccountLayout>
  );
}
type EditableStatus = "pending" | "processing" | "success" | "rejected" | "cancelled";
function AdminOrder({
  order,
  onSave,
}: {
  order: Order;
  onSave: (s: EditableStatus, r: string) => Promise<void>;
}) {
  const [status, setStatus] = useState<EditableStatus>("processing");
  const [reply, setReply] = useState(order.admin_reply ?? "");
  const [busy, setBusy] = useState(false);
  return (
    <div className="admin-row">
      <div className="w-full">
        <h4>
          #{order.order_no} · {order.service_name}
        </h4>
        <p>
          {money(order.amount)} · {order.imei ?? "No IMEI"} · {order.note}
        </p>
        <div className="mt-2">
          <Status status={order.status} />
        </div>
      </div>
      {!["rejected", "cancelled", "refunded"].includes(order.status) && (
        <form
          className="flex flex-wrap gap-2 w-full"
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              ["rejected", "cancelled"].includes(status) &&
              !window.confirm("Close this order and refund the charged amount?")
            )
              return;
            setBusy(true);
            try {
              await onSave(status, reply);
              toast.success("Order updated");
            } catch (e) {
              toast.error(e instanceof Error ? e.message : "Unable to update");
            } finally {
              setBusy(false);
            }
          }}
        >
          <select
            aria-label={`Status for order ${order.order_no}`}
            className="plain-select max-w-36"
            value={status}
            onChange={(e) => {
              const value = e.target.value;
              if (
                value === "pending" ||
                value === "processing" ||
                value === "success" ||
                value === "rejected" ||
                value === "cancelled"
              )
                setStatus(value);
            }}
          >
            {["pending", "processing", "success", "rejected", "cancelled"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <input
            aria-label={`Reply for order ${order.order_no}`}
            className="plain-select flex-1 min-w-40"
            maxLength={500}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder="Activation details or reply to customer"
          />
          <Button disabled={busy} size="sm" type="submit">
            <Save />
            Update
          </Button>
        </form>
      )}
    </div>
  );
}
const PICK_OPTIONS = [
  { value: "", label: "Not featured" },
  { value: "unlocktool", label: "Our picks · UnlockTool" },
  { value: "chimera", label: "Our picks · Chimera" },
  { value: "rental", label: "Our picks · Tool rental" },
];
function AdminService({ service, onSaved }: { service: Service; onSaved: () => Promise<void> }) {
  const [price, setPrice] = useState(service.price);
  const [available, setAvailable] = useState(service.available);
  const [isNew, setIsNew] = useState(service.is_new);
  const [isPick, setIsPick] = useState(service.is_pick ?? "");
  const [rank, setRank] = useState(service.rank != null ? String(service.rank) : "");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="admin-row"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const r = await supabase
          .from("services")
          .update({
            price,
            available,
            is_new: isNew,
            is_pick: isPick ? isPick : null,
            rank: rank.trim() === "" ? null : Number(rank),
          })
          .eq("id", service.id);
        if (r.error) toast.error(r.error.message);
        else {
          toast.success("Service updated");
          await onSaved();
        }
        setBusy(false);
      }}
    >
      <div>
        <h4>{service.name}</h4>
        <p>
          {service.category} · {service.delivery_time}
        </p>
      </div>
      <div className="admin-actions flex-wrap">
        <input
          aria-label={`Price for ${service.name}`}
          className="plain-select"
          type="number"
          min={1}
          required
          value={price}
          onChange={(e) => setPrice(Number(e.target.value))}
        />
        <select
          aria-label={`Featured group for ${service.name}`}
          className="plain-select"
          value={isPick}
          onChange={(e) => setIsPick(e.target.value)}
        >
          {PICK_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <input
          aria-label={`Popular ranking for ${service.name}`}
          className="plain-select"
          type="number"
          min={1}
          placeholder="Rank"
          value={rank}
          onChange={(e) => setRank(e.target.value)}
          style={{ width: 78 }}
        />
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={available}
            onChange={(e) => setAvailable(e.target.checked)}
          />
          Available
        </label>
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={isNew} onChange={(e) => setIsNew(e.target.checked)} />
          New
        </label>
        <Button size="sm" disabled={busy} type="submit" aria-label={`Save ${service.name}`}>
          <Save />
          Save
        </Button>
      </div>
    </form>
  );
}
