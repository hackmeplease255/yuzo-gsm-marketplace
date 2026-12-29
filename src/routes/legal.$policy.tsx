import { createFileRoute, notFound } from "@tanstack/react-router";
import { head } from "@/lib/marketplace";
const policies: Record<
  string,
  { title: string; intro: string; sections: { title: string; text: string }[] }
> = {
  terms: {
    title: "Terms of Service",
    intro:
      "These draft terms apply to TECHFIX UNLOCKER HUB GSM services and are subject to review before commercial launch.",
    sections: [
      {
        title: "Authorized use",
        text: "You must own or have explicit authorization to service any device submitted. Do not use these services to access stolen devices or data without permission.",
      },
      {
        title: "Orders and compatibility",
        text: "Check service descriptions and compatibility before submitting an order. Delivery estimates depend on the selected service and are not guarantees.",
      },
      {
        title: "Wallet payments",
        text: "Orders are charged in TZS. Deposits remain pending until payment verification. Service fulfilment is performed by our team.",
      },
      {
        title: "Account security",
        text: "Keep your account credentials private and contact support immediately if you suspect unauthorized activity.",
      },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    intro:
      "This draft privacy notice describes the account information used by TECHFIX UNLOCKER HUB and requires owner review before launch.",
    sections: [
      {
        title: "Information we use",
        text: "We store account contact details, profile preferences, order details including submitted IMEI or serial numbers, wallet transaction records and support messages.",
      },
      {
        title: "Why we use it",
        text: "Information is used to provide requested GSM services, verify deposits, track orders, secure accounts and answer support requests.",
      },
      {
        title: "Access and security",
        text: "Your account information is restricted to you and authorized staff. We never expose private payment credentials in the website.",
      },
      {
        title: "Questions and requests",
        text: "Contact support on WhatsApp to request access, correction or deletion of personal account information.",
      },
    ],
  },
  refund: {
    title: "Refund Policy",
    intro:
      "This draft policy covers refunds to your TECHFIX UNLOCKER HUB wallet. The owner must approve it before commercial launch.",
    sections: [
      {
        title: "Rejected orders",
        text: "When our team rejects or cancels an order, its amount is returned to your wallet and recorded in your transaction history.",
      },
      {
        title: "Claims",
        text: "If a completed or processing service has an issue, open a claim from its order tracking view and provide the relevant details.",
      },
      {
        title: "Completed services",
        text: "Eligibility for refund after delivery is reviewed by support based on the service, activation and issue. Do not assume completed licenses or used rentals are automatically refundable.",
      },
      {
        title: "External payment refunds",
        text: "Refunds outside the wallet need manual support review. No external payment return is automatically promised by this website.",
      },
    ],
  },
  delivery: {
    title: "Delivery Policy",
    intro: "Service-specific processing times appear in the catalogue and order detail views.",
    sections: [
      {
        title: "Processing",
        text: "After an order is submitted, our team verifies the details and fulfils it. Estimated durations may vary based on the supplier, device and carrier.",
      },
      {
        title: "License activation",
        text: "Activation requires the correct existing account username or requested details. Review your inputs carefully.",
      },
      {
        title: "Rental duration",
        text: "The rental period starts when access is activated, not when you submit the order. Expiry is shown by a live countdown in your orders.",
      },
      {
        title: "Files and support",
        text: "File delivery instructions and any fulfilment replies are attached to your order. Contact support if the delivered file is incompatible.",
      },
    ],
  },
};
export const Route = createFileRoute("/legal/$policy")({
  beforeLoad: ({ params }) => {
    if (!policies[params.policy]) throw notFound();
  },
  head: ({ params }) =>
    head(
      policies[params.policy]?.title ?? "Legal information",
      `Read ${policies[params.policy]?.title ?? "legal information"} for TECHFIX UNLOCKER HUB GSM services.`,
    ),
  component: Legal,
});
function Legal() {
  const { policy } = Route.useParams();
  const p = policies[policy];
  if (!p) return null;
  return (
    <div className="container">
      <article className="legal-copy">
        <p className="section-eyebrow">TECHFIX UNLOCKER HUB</p>
        <h1>{p.title}</h1>
        <div className="notice">
          Draft for owner review before accepting real customer payments.
        </div>
        <p>{p.intro}</p>
        {p.sections.map((s) => (
          <section key={s.title}>
            <h2>{s.title}</h2>
            <p>{s.text}</p>
          </section>
        ))}
      </article>
    </div>
  );
}
