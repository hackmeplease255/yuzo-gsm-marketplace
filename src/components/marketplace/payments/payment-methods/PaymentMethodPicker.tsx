import { Check, CreditCard, Landmark, Smartphone } from "lucide-react";
import type { FimipayMethod } from "@/lib/fimipay.functions";
import type { PaymentMethodOption } from "../types";
import { groupAvailableMethods } from "./methods";

function MethodIcon({ option }: { option: PaymentMethodOption }) {
  if (option.tone === "bank") return <Landmark size={18} aria-hidden="true" />;
  if (option.tone === "card") return <CreditCard size={18} aria-hidden="true" />;
  return <Smartphone size={18} aria-hidden="true" />;
}

export type PaymentMethodPickerProps = {
  /** Only the methods returned by the availability probe are rendered. */
  available: readonly FimipayMethod[];
  value: FimipayMethod | null;
  onChange: (method: FimipayMethod) => void;
  disabled?: boolean;
  label?: string;
};

/**
 * Radio-style payment method selector grouped into mobile money and hosted
 * bank/card checkout. Every option is a real Fimi Pay method; nothing is shown
 * when the provider is unavailable.
 */
export function PaymentMethodPicker({
  available,
  value,
  onChange,
  disabled = false,
}: PaymentMethodPickerProps) {
  const groups = groupAvailableMethods(available);
  if (!groups.length) return null;

  return (
    <div className="pay-method-groups" role="radiogroup" aria-label="Payment method">
      {groups.map((group) => (
        <div className="pay-method-group" key={group.id}>
          <p className="pay-method-group-title">{group.title}</p>
          <div className="pay-method-grid">
            {group.options.map((option) => {
              const selected = value === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={disabled}
                  data-method={option.id}
                  className={`pay-method-card${selected ? " is-selected" : ""}`}
                  onClick={() => onChange(option.id)}
                >
                  <span
                    className={`pay-method-mark pay-method-mark--${option.tone}`}
                    aria-hidden="true"
                  >
                    <MethodIcon option={option} />
                  </span>
                  <span className="pay-method-copy">
                    <span className="pay-method-name">{option.label}</span>
                    <span className="pay-method-desc">{option.description}</span>
                  </span>
                  <span className="pay-method-side">
                    <span className="pay-method-badge">{option.badge}</span>
                    <span className="pay-method-radio" aria-hidden="true">
                      {selected && <Check size={13} strokeWidth={3} />}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
