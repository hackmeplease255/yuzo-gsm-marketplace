import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  BadgeCheck,
  Eye,
  ShieldCheck,
  ShieldOff,
  ShoppingBag,
  UserCheck,
  UserRound,
  UserX,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { money } from "@/lib/marketplace";
import { setAdminRole, type AdminUserRow } from "@/lib/admin/admin.functions";
import type { AdminSectionProps } from "../../types";
import {
  ConfirmDialog,
  EmptyState,
  Modal,
  Pill,
  SectionHeading,
  formatDate,
  formatDateTime,
  initials,
  orderStatusLabel,
  orderStatusTone,
  type ConfirmRequest,
} from "../../components/primitives";
import { AdminPagination } from "../../components/AdminPagination";
import { AdminSearch } from "../../components/AdminSearch";
import { CustomerProfileForm } from "../../forms/CustomerProfileForm";
import { SuspendCustomerForm } from "../../forms/SuspendCustomerForm";

const PAGE_SIZE = 10;

type RoleFilter = "all" | "admin" | "user";
type StatusFilter = "all" | "active" | "suspended" | "verified" | "unverified";

export function UsersSection({ data, refresh, currentAdminId, onNavigate }: AdminSectionProps) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [suspendId, setSuspendId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const setRole = useServerFn(setAdminRole);

  const adminCount = data.users.filter((user) => user.isAdmin).length;
  const suspendedCount = data.users.filter((user) => user.banned).length;
  const activeCount = data.users.length - suspendedCount;

  useEffect(() => {
    setPage(1);
  }, [search, roleFilter, statusFilter]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data.users.filter((user) => {
      if (roleFilter === "admin" && !user.isAdmin) return false;
      if (roleFilter === "user" && user.isAdmin) return false;
      if (statusFilter === "active" && user.banned) return false;
      if (statusFilter === "suspended" && !user.banned) return false;
      if (statusFilter === "verified" && !user.emailConfirmed) return false;
      if (statusFilter === "unverified" && user.emailConfirmed) return false;
      if (!query) return true;
      return [user.email, user.displayName, user.username, user.phone, user.userId]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [data.users, search, roleFilter, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const selected = selectedId
    ? (data.users.find((user) => user.userId === selectedId) ?? null)
    : null;
  const suspendTarget = suspendId
    ? (data.users.find((user) => user.userId === suspendId) ?? null)
    : null;
  const selectedOrders = selected
    ? data.orders.filter((order) => order.userId === selected.userId).slice(0, 12)
    : [];
  const selectedTransactions = selected
    ? data.transactions.filter((tx) => tx.userId === selected.userId).slice(0, 12)
    : [];
  const selectedHistory = selected
    ? data.suspensions.filter((entry) => entry.userId === selected.userId).slice(0, 10)
    : [];
  const capabilities = data.capabilities;

  function requestRoleChange(user: AdminUserRow, grant: boolean) {
    const name = user.displayName || user.username || user.email || "this account";
    setConfirm({
      title: grant
        ? `Grant administrator access to ${name}?`
        : `Revoke administrator access from ${name}?`,
      message: grant
        ? "This account will immediately be able to open the administrator console and manage services, customers, orders, payments and settings."
        : "This account will immediately lose access to the administrator console. Their customer account, wallet and order history are not affected.",
      details: [
        `Account: ${user.email || user.userId}`,
        `Role change: ${grant ? "Customer → Administrator" : "Administrator → Customer"}`,
        "The change is enforced in PostgreSQL and recorded in the audit log.",
      ],
      confirmLabel: grant ? "Grant admin access" : "Revoke admin access",
      tone: grant ? "warning" : "danger",
      onConfirm: async () => {
        await setRole({ data: { userId: user.userId, grant } });
        toast.success(
          grant
            ? `${user.email || "Account"} can now access the administrator console.`
            : `Administrator access removed from ${user.email || "account"}.`,
        );
        await refresh();
      },
    });
  }

  return (
    <div className="adm-section">
      <SectionHeading
        title="Customer management"
        description="Search registered customers, review wallet and order history, edit profile details, suspend or restore accounts and manage administrator access."
        actions={
          <span className="adm-counter">
            <Users aria-hidden="true" /> {data.users.length} account
            {data.users.length === 1 ? "" : "s"}
          </span>
        }
      />

      {!capabilities.upgrade && (
        <div className="adm-note adm-note-amber">
          <ShieldCheck aria-hidden="true" />
          <p>
            Customer suspension, profile editing and wallet corrections are locked until
            <code>deploy/admin-upgrade.sql</code> is applied to Supabase. Existing customer review
            and administrator role controls continue to work.
          </p>
        </div>
      )}

      <div className="adm-mini-stats">
        <div className="adm-mini-stat adm-tone-blue">
          <span>
            <Users aria-hidden="true" /> Registered accounts
          </span>
          <strong>{data.users.length}</strong>
          <em>
            {activeCount} active · {suspendedCount} suspended
          </em>
        </div>
        <div className="adm-mini-stat adm-tone-green">
          <span>
            <UserCheck aria-hidden="true" /> Active customers
          </span>
          <strong>{activeCount}</strong>
          <em>Can sign in and place orders</em>
        </div>
        <div className="adm-mini-stat adm-tone-red">
          <span>
            <UserX aria-hidden="true" /> Suspended accounts
          </span>
          <strong>{suspendedCount}</strong>
          <em>Restore from the customer profile</em>
        </div>
        <div className="adm-mini-stat adm-tone-gold">
          <span>
            <Wallet aria-hidden="true" /> Wallet liabilities
          </span>
          <strong>{money(data.users.reduce((sum, user) => sum + user.walletAvailable, 0))}</strong>
          <em>Customer funds, not business profit</em>
        </div>
      </div>

      <div className="adm-filters">
        <AdminSearch
          value={search}
          onChange={setSearch}
          placeholder="Search by name, email, username, phone or user ID"
          label="Search customer accounts"
        />
        <label className="adm-select-wrap">
          <span className="adm-filter-label">Role</span>
          <select
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value as RoleFilter)}
            aria-label="Filter by role"
          >
            <option value="all">All roles</option>
            <option value="admin">Administrators</option>
            <option value="user">Customers</option>
          </select>
        </label>
        <label className="adm-select-wrap">
          <span className="adm-filter-label">Account status</span>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
            aria-label="Filter by account status"
          >
            <option value="all">All statuses</option>
            <option value="active">Active accounts</option>
            <option value="suspended">Suspended accounts</option>
            <option value="verified">Verified email</option>
            <option value="unverified">Unverified email</option>
          </select>
        </label>
      </div>

      <div className="adm-card adm-table-card">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Users aria-hidden="true" />}
            title="No matching accounts"
            description="Try a different search term or clear the role and account status filters."
          />
        ) : (
          <>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th scope="col">Customer</th>
                    <th scope="col">Status</th>
                    <th scope="col">Wallet</th>
                    <th scope="col">Deposits / spending</th>
                    <th scope="col">Orders</th>
                    <th scope="col">Joined</th>
                    <th scope="col" className="adm-align-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((user) => {
                    const isSelf = user.userId === currentAdminId;
                    const displayName =
                      user.displayName || user.username || user.email || "Customer account";
                    return (
                      <tr key={user.userId} className={user.banned ? "is-suspended" : ""}>
                        <td className="adm-cell-customer">
                          <div className="adm-user-cell">
                            <span className="adm-avatar" aria-hidden="true">
                              {initials(displayName, user.email)}
                            </span>
                            <div>
                              <strong>
                                {displayName}
                                {isSelf && <span className="adm-you">You</span>}
                              </strong>
                              <span>{user.email || "No email on file"}</span>
                              {user.phone && <span className="adm-cell-sub">{user.phone}</span>}
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="adm-pill-stack">
                            {user.isAdmin ? (
                              <Pill tone="gold">
                                <ShieldCheck aria-hidden="true" /> Administrator
                              </Pill>
                            ) : (
                              <Pill tone="neutral">
                                <UserRound aria-hidden="true" /> Customer
                              </Pill>
                            )}
                            {user.banned ? (
                              <Pill tone="red" dot>
                                Suspended
                              </Pill>
                            ) : (
                              <Pill tone="green" dot>
                                Active
                              </Pill>
                            )}
                            {user.emailConfirmed ? (
                              <span className="adm-cell-sub adm-inline">
                                <BadgeCheck aria-hidden="true" /> Verified
                              </span>
                            ) : (
                              <span className="adm-cell-sub adm-inline">Unverified email</span>
                            )}
                          </div>
                        </td>
                        <td>
                          <strong className="adm-money">{money(user.walletAvailable)}</strong>
                          {user.walletLocked > 0 && (
                            <span className="adm-cell-sub">{money(user.walletLocked)} locked</span>
                          )}
                        </td>
                        <td>
                          <span>{money(user.totalDeposits)} deposits</span>
                          <span className="adm-cell-sub">{money(user.totalSpent)} spent</span>
                        </td>
                        <td>
                          <strong>{user.ordersCount}</strong>
                          <span className="adm-cell-sub">{money(user.ordersSpent)} value</span>
                        </td>
                        <td className="adm-nowrap">
                          <span>{formatDate(user.joinedAt)}</span>
                          <span className="adm-cell-sub">
                            {user.lastSignInAt
                              ? `Last seen ${formatDate(user.lastSignInAt)}`
                              : "Never signed in"}
                          </span>
                        </td>
                        <td className="adm-cell-actions">
                          <div className="adm-row-actions adm-row-actions-end adm-row-actions-nowrap">
                            <button
                              type="button"
                              className="adm-btn adm-btn-outline adm-btn-sm"
                              onClick={() => setSelectedId(user.userId)}
                            >
                              <Eye aria-hidden="true" /> View
                            </button>
                            {!user.isAdmin && (
                              <button
                                type="button"
                                className={`adm-btn adm-btn-sm ${user.banned ? "adm-btn-outline" : "adm-btn-danger-outline"}`}
                                disabled={!capabilities.suspension || isSelf}
                                title={
                                  !capabilities.suspension
                                    ? "Requires deploy/admin-upgrade.sql"
                                    : isSelf
                                      ? "You cannot suspend your own account"
                                      : user.banned
                                        ? "Restore this customer"
                                        : "Suspend this customer"
                                }
                                onClick={() => setSuspendId(user.userId)}
                              >
                                {user.banned ? (
                                  <>
                                    <UserCheck aria-hidden="true" /> Restore
                                  </>
                                ) : (
                                  <>
                                    <UserX aria-hidden="true" /> Suspend
                                  </>
                                )}
                              </button>
                            )}
                            {user.isAdmin ? (
                              <button
                                type="button"
                                className="adm-btn adm-btn-danger-outline adm-btn-sm"
                                disabled={isSelf || adminCount <= 1}
                                title={
                                  isSelf
                                    ? "You cannot change your own administrator access"
                                    : adminCount <= 1
                                      ? "At least one administrator must remain"
                                      : "Revoke administrator access"
                                }
                                onClick={() => requestRoleChange(user, false)}
                              >
                                <ShieldOff aria-hidden="true" /> Revoke
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="adm-btn adm-btn-outline adm-btn-sm"
                                onClick={() => requestRoleChange(user, true)}
                                title="Grant administrator access"
                              >
                                <ShieldCheck aria-hidden="true" /> Make admin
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
            <AdminPagination
              page={safePage}
              pageCount={pageCount}
              total={filtered.length}
              label="customers"
              onPage={setPage}
            />
          </>
        )}
      </div>

      <p className="adm-footnote">
        <ShieldCheck aria-hidden="true" /> Showing {filtered.length} of {data.users.length}{" "}
        registered accounts. Administrator rights live in <code>public.user_roles</code>. You cannot
        change your own access, the last administrator cannot be removed, and administrator accounts
        cannot be suspended.
      </p>

      {selected && (
        <Modal
          title={selected.displayName || selected.username || selected.email || "Customer account"}
          subtitle={`${selected.email || selected.userId} · joined ${formatDate(selected.joinedAt)}`}
          onClose={() => setSelectedId(null)}
          size="wide"
          footer={
            <>
              <button
                type="button"
                className="adm-btn adm-btn-outline"
                onClick={() => onNavigate("refunds")}
                disabled={!capabilities.walletAdjustments}
                title={
                  capabilities.walletAdjustments
                    ? "Open refund and wallet correction tools"
                    : "Requires deploy/admin-upgrade.sql"
                }
              >
                <Wallet aria-hidden="true" /> Refund / wallet correction
              </button>
              {!selected.isAdmin && (
                <button
                  type="button"
                  className={`adm-btn ${selected.banned ? "adm-btn-primary" : "adm-btn-danger-outline"}`}
                  disabled={!capabilities.suspension || selected.userId === currentAdminId}
                  title={capabilities.suspension ? undefined : "Requires deploy/admin-upgrade.sql"}
                  onClick={() => setSuspendId(selected.userId)}
                >
                  {selected.banned ? (
                    <>
                      <UserCheck aria-hidden="true" /> Restore account
                    </>
                  ) : (
                    <>
                      <UserX aria-hidden="true" /> Suspend account
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                className="adm-btn adm-btn-ghost"
                onClick={() => setSelectedId(null)}
              >
                Close profile
              </button>
            </>
          }
        >
          <div className="adm-profile-summary">
            <span className="adm-avatar adm-avatar-xl" aria-hidden="true">
              {initials(selected.displayName || selected.username, selected.email)}
            </span>
            <div>
              <div className="adm-pill-row">
                {selected.isAdmin ? (
                  <Pill tone="gold">
                    <ShieldCheck aria-hidden="true" /> Administrator
                  </Pill>
                ) : (
                  <Pill tone="neutral">
                    <UserRound aria-hidden="true" /> Customer
                  </Pill>
                )}
                {selected.banned ? (
                  <Pill tone="red" dot>
                    Suspended
                  </Pill>
                ) : (
                  <Pill tone="green" dot>
                    Active
                  </Pill>
                )}
                {selected.emailConfirmed ? (
                  <Pill tone="green">
                    <BadgeCheck aria-hidden="true" /> Email verified
                  </Pill>
                ) : (
                  <Pill tone="amber">Email unverified</Pill>
                )}
                {selected.userId === currentAdminId && <Pill tone="blue">Signed in as you</Pill>}
              </div>
              <p>
                Joined {formatDate(selected.joinedAt)} · Last sign-in{" "}
                {formatDateTime(selected.lastSignInAt)}
              </p>
            </div>
          </div>

          <div className="adm-detail-metrics">
            <div className="adm-metric adm-tone-blue">
              <Wallet aria-hidden="true" />
              <span>Wallet available</span>
              <strong>{money(selected.walletAvailable)}</strong>
            </div>
            <div className="adm-metric adm-tone-purple">
              <Wallet aria-hidden="true" />
              <span>Locked balance</span>
              <strong>{money(selected.walletLocked)}</strong>
            </div>
            <div className="adm-metric adm-tone-green">
              <Wallet aria-hidden="true" />
              <span>Total deposits</span>
              <strong>{money(selected.totalDeposits)}</strong>
            </div>
            <div className="adm-metric adm-tone-gold">
              <ShoppingBag aria-hidden="true" />
              <span>Orders placed</span>
              <strong>{selected.ordersCount}</strong>
              <em>{money(selected.ordersSpent)} order value</em>
            </div>
          </div>

          <div className="adm-detail-grid">
            <div>
              <span>Display name</span>
              <strong>{selected.displayName || "—"}</strong>
            </div>
            <div>
              <span>Username</span>
              <strong>{selected.username || "—"}</strong>
            </div>
            <div>
              <span>Phone number</span>
              <strong>{selected.phone || "—"}</strong>
            </div>
            <div>
              <span>Account ID</span>
              <strong className="adm-mono">{selected.userId}</strong>
            </div>
          </div>

          <section className="adm-subcard adm-profile-section">
            <h4>
              <UserRound aria-hidden="true" /> Edit customer profile
            </h4>
            <CustomerProfileForm
              user={selected}
              canEdit={capabilities.profileEditing}
              refresh={refresh}
            />
          </section>

          <div className="adm-order-columns">
            <section className="adm-subcard adm-profile-section">
              <h4>
                <ShoppingBag aria-hidden="true" /> Recent orders
              </h4>
              {selectedOrders.length === 0 ? (
                <p className="adm-footnote">No orders placed yet.</p>
              ) : (
                <ul className="adm-compact-list">
                  {selectedOrders.map((order) => (
                    <li key={order.id}>
                      <div>
                        <strong>
                          #{order.orderNo} · {order.serviceName}
                        </strong>
                        <span>
                          {formatDate(order.createdAt)} · {money(order.amount)}
                        </span>
                      </div>
                      <Pill tone={orderStatusTone(order.status)}>
                        {orderStatusLabel(order.status)}
                      </Pill>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="adm-subcard adm-profile-section">
              <h4>
                <Wallet aria-hidden="true" /> Wallet history
              </h4>
              {selectedTransactions.length === 0 ? (
                <p className="adm-footnote">No wallet transactions yet.</p>
              ) : (
                <ul className="adm-compact-list">
                  {selectedTransactions.map((tx) => (
                    <li key={tx.id}>
                      <div>
                        <strong>{tx.description || tx.kind}</strong>
                        <span>
                          {formatDate(tx.createdAt)} · {tx.kind}
                        </span>
                      </div>
                      <strong className={tx.amount >= 0 ? "adm-money-positive" : ""}>
                        {tx.amount >= 0 ? "+" : "−"}
                        {money(Math.abs(tx.amount))}
                      </strong>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {selectedHistory.length > 0 && (
            <section className="adm-subcard adm-profile-section">
              <h4>
                <UserX aria-hidden="true" /> Suspension history
              </h4>
              <ul className="adm-compact-list">
                {selectedHistory.map((entry) => (
                  <li key={entry.id}>
                    <div>
                      <strong>{entry.action === "suspended" ? "Suspended" : "Restored"}</strong>
                      <span>
                        {formatDateTime(entry.createdAt)} · {entry.reason || "No reason recorded"}
                        {entry.suspendedUntil
                          ? ` · until ${formatDateTime(entry.suspendedUntil)}`
                          : ""}
                      </span>
                    </div>
                    <Pill tone={entry.action === "suspended" ? "red" : "green"}>
                      {entry.action}
                    </Pill>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </Modal>
      )}

      {suspendTarget && (
        <SuspendCustomerForm
          user={suspendTarget}
          canSuspend={capabilities.suspension}
          onClose={() => setSuspendId(null)}
          refresh={refresh}
        />
      )}

      <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
    </div>
  );
}
