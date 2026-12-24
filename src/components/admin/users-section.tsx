import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  BadgeCheck,
  Eye,
  Search,
  ShieldCheck,
  ShieldOff,
  ShoppingBag,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { money } from "@/lib/marketplace";
import { setAdminRole, type AdminUserRow } from "@/lib/admin.functions";
import type { AdminSectionProps } from "./section-types";
import {
  ConfirmDialog,
  EmptyState,
  Modal,
  Pill,
  SectionHeading,
  formatDate,
  formatDateTime,
  initials,
  type ConfirmRequest,
} from "./admin-ui";

export function UsersSection({ data, refresh, currentAdminId }: AdminSectionProps) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "admin" | "user">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "verified" | "unverified">("all");
  const [selected, setSelected] = useState<AdminUserRow | null>(null);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const setRole = useServerFn(setAdminRole);

  const adminCount = data.users.filter((user) => user.isAdmin).length;

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data.users.filter((user) => {
      if (roleFilter === "admin" && !user.isAdmin) return false;
      if (roleFilter === "user" && user.isAdmin) return false;
      if (statusFilter === "verified" && !user.emailConfirmed) return false;
      if (statusFilter === "unverified" && user.emailConfirmed) return false;
      if (!query) return true;
      return [user.email, user.displayName, user.username, user.phone, user.userId]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [data.users, search, roleFilter, statusFilter]);

  function requestRoleChange(user: AdminUserRow, grant: boolean) {
    setConfirm({
      title: grant
        ? `Grant administrator access to ${user.email}?`
        : `Revoke administrator access from ${user.email}?`,
      message: grant
        ? "This account will immediately be able to open the administrator console and manage pricing, orders, payments, customers and maintenance mode."
        : "This account will immediately lose access to the administrator console. Their customer account and order history are not affected.",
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
        setSelected((current) => {
          if (!current || current.userId !== user.userId) return current;
          return { ...current, isAdmin: grant };
        });
      },
    });
  }

  return (
    <div className="adm-section">
      <SectionHeading
        title="User management"
        description="Search registered accounts, review customer profiles and wallet balances, and control who can access this console."
        actions={
          <span className="adm-counter">
            <Users aria-hidden="true" /> {data.users.length} account
            {data.users.length === 1 ? "" : "s"}
          </span>
        }
      />

      <div className="adm-filters">
        <div className="adm-search">
          <Search aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, email, username, phone or user ID"
            aria-label="Search user accounts"
          />
        </div>
        <label className="adm-select-wrap">
          <span className="adm-filter-label">Role</span>
          <select
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value as "all" | "admin" | "user")}
            aria-label="Filter by role"
          >
            <option value="all">All roles</option>
            <option value="admin">Administrators</option>
            <option value="user">Customers</option>
          </select>
        </label>
        <label className="adm-select-wrap">
          <span className="adm-filter-label">Email</span>
          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as "all" | "verified" | "unverified")
            }
            aria-label="Filter by email verification"
          >
            <option value="all">All accounts</option>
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
            description="Try a different search term or clear the role and verification filters."
          />
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th scope="col">Account</th>
                  <th scope="col">Role</th>
                  <th scope="col">Status</th>
                  <th scope="col">Wallet</th>
                  <th scope="col">Orders</th>
                  <th scope="col">Joined</th>
                  <th scope="col" className="adm-align-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((user) => {
                  const isSelf = user.userId === currentAdminId;
                  const displayName =
                    user.displayName || user.username || user.email || "Customer account";
                  return (
                    <tr key={user.userId}>
                      <td>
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
                          </div>
                        </div>
                      </td>
                      <td>
                        {user.isAdmin ? (
                          <Pill tone="gold">
                            <ShieldCheck aria-hidden="true" /> Administrator
                          </Pill>
                        ) : (
                          <Pill tone="neutral">
                            <UserRound aria-hidden="true" /> Customer
                          </Pill>
                        )}
                      </td>
                      <td>
                        <div className="adm-pill-stack">
                          {user.emailConfirmed ? (
                            <Pill tone="green">
                              <BadgeCheck aria-hidden="true" /> Verified
                            </Pill>
                          ) : (
                            <Pill tone="amber">Unverified</Pill>
                          )}
                          {user.banned && <Pill tone="red">Restricted</Pill>}
                        </div>
                      </td>
                      <td>
                        <strong className="adm-money">{money(user.walletAvailable)}</strong>
                        {user.walletLocked > 0 && (
                          <span className="adm-cell-sub">{money(user.walletLocked)} locked</span>
                        )}
                      </td>
                      <td>
                        <strong>{user.ordersCount}</strong>
                        <span className="adm-cell-sub">{money(user.ordersSpent)} value</span>
                      </td>
                      <td>
                        <span>{formatDate(user.joinedAt)}</span>
                        <span className="adm-cell-sub">
                          {user.lastSignInAt
                            ? `Last seen ${formatDate(user.lastSignInAt)}`
                            : "Never signed in"}
                        </span>
                      </td>
                      <td>
                        <div className="adm-row-actions adm-row-actions-end">
                          <button
                            type="button"
                            className="adm-btn adm-btn-outline adm-btn-sm"
                            onClick={() => setSelected(user)}
                          >
                            <Eye aria-hidden="true" /> View
                          </button>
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
                              <ShieldOff aria-hidden="true" /> Revoke admin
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
        )}
      </div>

      <p className="adm-footnote">
        <ShieldCheck aria-hidden="true" /> Showing {filtered.length} of {data.users.length}{" "}
        registered accounts. Administrator access is stored in <code>public.user_roles</code> and
        checked on the server for every action — you cannot change your own access, and the last
        administrator cannot be removed.
      </p>

      {selected && (
        <Modal
          title={selected.displayName || selected.username || selected.email || "Customer account"}
          subtitle={selected.email || selected.userId}
          onClose={() => setSelected(null)}
          size="wide"
          footer={
            <button
              type="button"
              className="adm-btn adm-btn-ghost"
              onClick={() => setSelected(null)}
            >
              Close profile
            </button>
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
                {selected.emailConfirmed ? (
                  <Pill tone="green">
                    <BadgeCheck aria-hidden="true" /> Email verified
                  </Pill>
                ) : (
                  <Pill tone="amber">Email unverified</Pill>
                )}
                {selected.banned && <Pill tone="red">Account restricted</Pill>}
                {selected.userId === currentAdminId && <Pill tone="blue">Signed in as you</Pill>}
              </div>
              <p>
                Joined {formatDate(selected.joinedAt)} · Last sign-in{" "}
                {formatDateTime(selected.lastSignInAt)}
              </p>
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
              <span>Email address</span>
              <strong>{selected.email || "—"}</strong>
            </div>
            <div>
              <span>Phone number</span>
              <strong>{selected.phone || "—"}</strong>
            </div>
            <div>
              <span>Account ID</span>
              <strong className="adm-mono">{selected.userId}</strong>
            </div>
            <div>
              <span>Role</span>
              <strong>{selected.isAdmin ? "Administrator" : "Customer"}</strong>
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
        </Modal>
      )}

      <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
    </div>
  );
}
