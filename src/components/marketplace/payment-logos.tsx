import { marketPayments, type Market } from "@/lib/markets";

function BankMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="bank-mark">
      <path d="M12 3 21 8.2H3z" fill="currentColor" opacity="0.95" />
      <path
        d="M5.4 9.6h2.5v8H5.4zM10.7 9.6h2.6v8h-2.6zM16 9.6h2.5v8H16zM3.2 18.4h17.6v2.2H3.2z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Circular payment badges for the routes that are live in the selected market. */
export function PaymentMethodLogos({ market }: { market: Market }) {
  return (
    <ul className="hero-coins" aria-label={`Payment methods accepted in ${market.name}`}>
      {marketPayments(market).map((provider) => (
        <li
          key={provider.id}
          className={`pay-${provider.tone}`}
          title={provider.name}
          aria-label={provider.name}
        >
          <span>{provider.kind === "bank" ? <BankMark /> : provider.mark}</span>
        </li>
      ))}
    </ul>
  );
}
