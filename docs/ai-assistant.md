# AI assistant

Route: `/_authenticated/assistant`. Server function: `askAssistant`
(`src/lib/assistant.functions.ts`).

## Behavior

- Reads account facts (profile, wallet, recent orders, catalogue, deposits).
- If `LOVABLE_API_KEY` is set, calls Lovable AI gateway
  (`google/gemini-2.5-flash`) with a system prompt built from compact facts.
  Returns `{ reply, suggestions, mode: "ai" }`.
- If no key or model fails, falls back to a rule-based guide that answers
  order numbers, balance, rentals, refunds/claims, support, greetings, and
  service prices.

## Constraints

- Never invents orders, prices, balances or payment results.
- Answers in 2-5 short sentences, prices in TZS, mirrors user language.
- Cannot change anything; directs users to pages or WhatsApp for actions.
- Never promises refunds or activation times not in facts.

## Widget

`AssistantWidget` in the footer (`src/components/marketplace/home-page/footer/AssistantWidget.tsx`)
provides a floating entry point. The full page is the assistant route.