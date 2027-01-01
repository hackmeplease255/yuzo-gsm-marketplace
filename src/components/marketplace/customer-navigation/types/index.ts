export type CustomerMenuItem = {
  to: "/dashboard" | "/profile" | "/invoices" | "/orders" | "/referral";
  label: string;
};

export type CustomerHeaderAccount = {
  displayName: string;
  initial: string;
  avatarUrl: string | null;
  balance: number;
  isAdmin: boolean;
};
