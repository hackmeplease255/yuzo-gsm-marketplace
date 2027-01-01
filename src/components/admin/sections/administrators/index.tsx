import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  Check,
  Crown,
  LockKeyhole,
  Search,
  ShieldCheck,
  ShieldOff,
  ShieldPlus,
  UserRound,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { setAdminRole, type AdminUserRow } from "@/lib/admin/admin.functions";
import type { AdminSectionProps } from "../../types";
import {
  ConfirmDialog,
  EmptyState,
  Pill,
  SectionHeading,
  formatDateTime,
  initials,
  type ConfirmRequest,
} from "../../components/primitives";

const PERMISSIONS: Array<{ area: string; description: string; admin: string; customer: string }> = [
  {
    area: "Administrator console",
    description: "Open /admin and view every management section",
    admin: "Full access",
    customer: "Blocked",
  },
  {
    area: "Services & pricing",
    description: "Change Tool Rental / Activation prices, enable or disable services, add services",
    admin: "Full access",
    customer: "No access",
  },
  {
    area: "Maintenance mode",
    description: "Switch the global maintenance gate ON or OFF and set the public message",
    admin: "Full access",
    customer: "No access",
  },
  {
    area: "Orders & refunds",
    description: "Approve, process, complete, reject or cancel orders with wallet refunds",
    admin: "Full access",
    customer: "Own orders only",
  },
  {
    area: "Wallets & deposits",
    description: "Verify and approve customer deposits, inspect all wallet transactions",
    admin: "Full access",
    customer: "Own wallet only",
  },
  {
    area: "Users & administrators",
    description: "View profiles, grant or revoke administrator access (never your own)",
    admin: "Full access",
    customer: "No access",
  },
];

export function AdminsSection({ data, refresh, currentAdminId }: AdminSectionProps) {
  const [search, setSearch] = useState("");
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const setRole = useServerFn(setAdminRole);

  const admins = useMemo(() => data.users.filter((user) => user.isAdmin), [data.users]);
  const candidates = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data.users
      .filter((user) => !user.isAdmin && user.userId !== currentAdminId)
      .filter((user) => {
        if (!query) return true;
        return [user.displayName, user.username, user.email, user.phone]
          .join(" ")
          .toLowerCase()
          .includes(query);
      });
  }, [data.users, currentAdminId, search]);

  function grant(user: AdminUserRow) {
    const label = user.displayName || user.username || user.email || "this account";
    setConfirm({
      title: `Grant administrator access to ${label}?`,
      message:
        "This account will immediately be able to open the administrator console and manage pricing, orders, payments, customers and maintenance mode.",
      details: [
        `Account: ${user.email || user.userId}`,
        "Role change: Customer → Administrator",
        "Enforced in PostgreSQL and recorded in the audit log. You cannot revoke your own access.",
      ],
      confirmLabel: "Grant admin access",
      tone: "warning",
      onConfirm: async () => {
        try {
          await setRole({ data: { userId: user.userId, grant: true } });
          toast.success(`${user.email || "Account"} can now access the administrator console.`);
          await refresh();
        } catch (caught) {
          const message =
            caught instanceof Error ? caught.message : "Unable to grant admin access.";
          toast.error(message);
          throw caught;
        }
      },
    });
  }

  function revoke(user: AdminUserRow) {
    if (user.userId === currentAdminId) {
      toast.error("You cannot remove your own administrator access.");
      return;
    }
    if (admins.length <= 1) {
      toast.error("At least one administrator must remain.");
      return;
    }
    setConfirm({
      title: `Revoke administrator access from ${user.email || "this account"}?`,
      message:
        "This account will immediately lose access to the administrator console. Their customer account, wallet and order history are not affected.",
      details: [
        `Account: ${user.email || user.userId}`,
        "Role change: Administrator → Customer",
        "Enforced in PostgreSQL and recorded in the audit log.",
      ],
      confirmLabel: "Revoke admin access",
      tone: "danger",
      onConfirm: async () => {
        try {
          await setRole({ data: { userId: user.userId, grant: false } });
          toast.success(`Administrator access removed from ${user.email || "account"}.`);
          await refresh();
        } catch (caught) {
          const message =
            caught instanceof Error ? caught.message : "Unable to revoke admin access.";
          toast.error(message);
          throw caught;
        }
      },
    });
  }

  return (
    <div className="adm-section">
      <SectionHeading
        title="Administrators"
        description="Review every account with administrator access, promote trusted accounts and understand the permission model enforced by the database."
        actions={
          <span className="adm-counter">
            <ShieldCheck aria-hidden="true" /> {admins.length} administrator
            {admins.length === 1 ? "" : "s"}
          </span>
        }
      />

      <div className="adm-card adm-table-card">
        <div className="adm-card-head adm-card-head-pad">
          <div>
            <h3>Current administrators</h3>
            <p>
              Accounts with the <code>admin</code> role in <code>public.user_roles</code>.
            </p>
          </div>
          <span className="adm-card-icon adm-tone-gold">
            <Crown aria-hidden="true" />
          </span>
        </div>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th scope="col">Administrator</th>
                <th scope="col">Email status</th>
                <th scope="col">Joined</th>
                <th scope="col">Last sign-in</th>
                <th scope="col" className="adm-align-right">
                  Access
                </th>
              </tr>
            </thead>
            <tbody>
              {admins.map((admin) => {
                const self = admin.userId === currentAdminId;
                const name = admin.displayName || admin.username || admin.email || "Administrator";
                return (
                  <tr key={admin.userId}>
                    <td>
                      <div className="adm-user-cell">
                        <span className="adm-avatar adm-avatar-admin" aria-hidden="true">
                          {initials(name, admin.email)}
                        </span>
                        <div>
                          <strong>
                            {name}
                            {self && <span className="adm-you">You</span>}
                          </strong>
                          <span>{admin.email || "No email on file"}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      {admin.emailConfirmed ? (
                        <Pill tone="green">
                          <Check aria-hidden="true" /> Verified
                        </Pill>
                      ) : (
                        <Pill tone="amber">Unverified</Pill>
                      )}
                    </td>
                    <td>{formatDateTime(admin.joinedAt)}</td>
                    <td>{formatDateTime(admin.lastSignInAt)}</td>
                    <td>
                      <div className="adm-row-actions adm-row-actions-end">
                        {self ? (
                          <span className="adm-self-lock" title="You cannot change your own access">
                            <LockKeyhole aria-hidden="true" /> Protected
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="adm-btn adm-btn-danger-outline adm-btn-sm"
                            disabled={admins.length <= 1}
                            title={
                              admins.length <= 1
                                ? "At least one administrator must remain"
                                : "Revoke administrator access"
                            }
                            onClick={() => revoke(admin)}
                          >
                            <ShieldOff aria-hidden="true" /> Revoke access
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
      </div>

      <div className="adm-grid-2">
        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h3>Grant administrator access</h3>
              <p>Promote an existing registered customer account.</p>
            </div>
            <span className="adm-card-icon">
              <ShieldPlus aria-hidden="true" />
            </span>
          </div>
          <div className="adm-search adm-search-sm adm-card-pad-b">
            <Search aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search registered customers by name or email"
              aria-label="Search customers to promote"
            />
          </div>
          {candidates.length === 0 ? (
            <EmptyState
              icon={<Users aria-hidden="true" />}
              title={
                data.users.filter((user) => !user.isAdmin).length === 0
                  ? "No customer accounts yet"
                  : "No matching customers"
              }
              description={
                data.users.filter((user) => !user.isAdmin).length === 0
                  ? "Newly registered customers can be promoted to administrators from here."
                  : "Try another name or email, or clear the search."
              }
            />
          ) : (
            <ul className="adm-candidate-list">
              {candidates.map((user) => {
                const name = user.displayName || user.username || user.email || "Customer";
                return (
                  <li key={user.userId}>
                    <div className="adm-user-cell">
                      <span className="adm-avatar" aria-hidden="true">
                        {initials(name, user.email)}
                      </span>
                      <div>
                        <strong>{name}</strong>
                        <span>{user.email || "No email on file"}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="adm-btn adm-btn-outline adm-btn-sm"
                      onClick={() => grant(user)}
                    >
                      <ShieldCheck aria-hidden="true" /> Make admin
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h3>Permission matrix</h3>
              <p>Enforced by PostgreSQL RLS and security-definer functions.</p>
            </div>
            <span className="adm-card-icon">
              <LockKeyhole aria-hidden="true" />
            </span>
          </div>
          <div className="adm-table-wrap">
            <table className="adm-table adm-perm-table">
              <thead>
                <tr>
                  <th scope="col">Area</th>
                  <th scope="col">Administrator</th>
                  <th scope="col">Customer</th>
                </tr>
              </thead>
              <tbody>
                {PERMISSIONS.map((row) => (
                  <tr key={row.area}>
                    <td>
                      <strong>{row.area}</strong>
                      <span className="adm-cell-sub">{row.description}</span>
                    </td>
                    <td>
                      <Pill tone="green">
                        <Check aria-hidden="true" /> {row.admin}
                      </Pill>
                    </td>
                    <td>
                      <Pill
                        tone={
                          row.customer === "No access" || row.customer === "Blocked"
                            ? "red"
                            : "neutral"
                        }
                      >
                        {row.customer === "Own orders only" ||
                        row.customer === "Own wallet only" ? (
                          <UserRound aria-hidden="true" />
                        ) : (
                          <LockKeyhole aria-hidden="true" />
                        )}
                        {row.customer}
                      </Pill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <p className="adm-footnote">
        <ShieldCheck aria-hidden="true" /> Administrators can never change their own access, and the
        last remaining administrator cannot be removed. Every role change requires your session to
        pass an administrator check in PostgreSQL and is written to the audit log. Administrator
        rights live in <code>public.user_roles</code>, separate from editable customer profiles.
      </p>

      <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
    </div>
  );
}
