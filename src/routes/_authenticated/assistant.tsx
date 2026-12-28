import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Bot, Send, Sparkles, UserRound } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { askAssistant } from "@/lib/assistant.functions";
import { accountQuery } from "@/lib/queries";
import { head } from "@/lib/marketplace";
import { AccountLayout } from "@/components/marketplace/dashboard/account-layout";
import { Button } from "@/components/ui/button";
import { PageError, PageNotFound } from "@/components/marketplace/other-features/route-state";

export const Route = createFileRoute("/_authenticated/assistant")({
  loader: ({ context }) => context.queryClient.ensureQueryData(accountQuery),
  head: () => head("Assistant", "Ask about your orders, top-ups, rentals and GSM services."),
  component: Assistant,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});

type Message = { id: number; from: "user" | "assistant"; text: string };

function Assistant() {
  const { data: account } = useSuspenseQuery(accountQuery);
  const ask = useServerFn(askAssistant);
  const reduced = useReducedMotion();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 0,
      from: "assistant",
      text: `Hello ${account.profile?.display_name?.split(" ")[0] ?? "there"}. I can see your order and top-ups, and I know all our services. How can I help?`,
    },
  ]);
  const [suggestions, setSuggestions] = useState([
    "Where is my last order?",
    "Check my balance",
    "How much is UnlockTool?",
    "Talk to support",
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"ai" | "guide" | null>(null);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: reduced ? "auto" : "smooth" });
  }, [messages, busy, reduced]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    setError("");
    setInput("");
    setMessages((current) => [...current, { id: Date.now(), from: "user", text: message }]);
    setBusy(true);
    try {
      const reply = await ask({
        data: {
          message,
          history: messages.slice(-8).map(({ from, text }) => ({ from, text })),
        },
      });
      setMessages((current) => [
        ...current,
        { id: Date.now() + 1, from: "assistant", text: reply.reply },
      ]);
      setSuggestions(reply.suggestions);
      setMode(reply.mode ?? "guide");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The assistant did not answer. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <AccountLayout admin={account.isAdmin}>
      <div className="account-title">
        <div>
          <h1>Assistant</h1>
          <p>Orders, top-ups, rentals and services. One place.</p>
        </div>
        <Sparkles className="text-primary" />
      </div>
      <div className="assistant-panel">
        <div className="assistant-head">
          <span className="assistant-avatar" aria-hidden="true">
            <Bot />
          </span>
          <div>
            <strong>Service assistant</strong>
            <small>
              {mode === "ai"
                ? "Live answers from your account and our catalogue."
                : mode === "guide"
                  ? "Guide answers. Live AI is off on this preview."
                  : "Reads your account and our catalogue."}
            </small>
          </div>
          <span className="assistant-online">
            <i className="status-dot" />
            Online
          </span>
        </div>
        <div className="assistant-log" ref={log} role="log" aria-live="polite">
          <AnimatePresence initial={false}>
            {messages.map((message) => (
              <motion.div
                key={message.id}
                className={`assistant-bubble ${message.from}`}
                initial={reduced ? false : { opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              >
                <span className="assistant-avatar" aria-hidden="true">
                  {message.from === "assistant" ? <Bot /> : <UserRound />}
                </span>
                <p>{message.text}</p>
              </motion.div>
            ))}
          </AnimatePresence>
          {busy && (
            <motion.div
              className="assistant-bubble assistant"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <span className="assistant-avatar" aria-hidden="true">
                <Bot />
              </span>
              <p className="assistant-typing" aria-label="The assistant is typing">
                <span>The assistant is typing</span>
                <i />
                <i />
                <i />
              </p>
            </motion.div>
          )}
        </div>
        {error && <p className="error-message">{error}</p>}
        <div className="assistant-suggestions">
          {suggestions.map((suggestion) => (
            <button
              type="button"
              key={suggestion}
              onClick={() => void send(suggestion)}
              disabled={busy}
            >
              {suggestion}
            </button>
          ))}
        </div>
        <form
          className="assistant-compose"
          onSubmit={(event) => {
            event.preventDefault();
            void send(input);
          }}
        >
          <input
            aria-label="Your message"
            placeholder="Ask about an order, a rental or a price…"
            value={input}
            maxLength={400}
            onChange={(event) => setInput(event.target.value)}
          />
          <Button type="submit" className="gold-button" disabled={busy || !input.trim()}>
            <Send />
            Send
          </Button>
        </form>
      </div>
    </AccountLayout>
  );
}
