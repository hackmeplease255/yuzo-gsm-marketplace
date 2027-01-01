/**
 * Compatibility re-export. The customer wallet experience now lives in
 * `src/components/marketplace/payments/wallet/WalletView.tsx` and the ledger
 * list in `transactions/TransactionList.tsx`.
 */
export { WalletView, type WalletViewProps } from "./wallet/WalletView";
export { TransactionList, type TransactionListProps } from "./transactions/TransactionList";
