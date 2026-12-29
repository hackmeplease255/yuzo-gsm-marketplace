import { useServerFn } from "@tanstack/react-start";
import { type FormEvent, useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Cloud,
  Lock,
  type LucideIcon,
  MessageCircle,
  Package,
  Wallet,
  Wrench,
  X,
} from "lucide-react";
import { askAssistant } from "@/lib/assistant.functions";
import { cn } from "@/lib/utils";
import { ICloudCheckPanel } from "./ICloudCheckPanel";
import styles from "./Assistant.module.css";

type View = "closed" | "menu" | "chat" | "icloud";
type Message = { id: number; role: "user" | "bot"; text: string; handoff?: true };

const questions: { title: string; hint: string; icon: LucideIcon }[] = [
  { title: "Track my order", hint: "Where is my latest order?", icon: Package },
  { title: "Add balance", hint: "How do I top up my account?", icon: Wallet },
  { title: "Rent a tool", hint: "How does tool rental work?", icon: Wrench },
];

// Shown when the AI could not answer.
const HANDOFF = "I couldn't answer that just now. Our team can help you right away on WhatsApp.";

/** The "Bip" mascot: a round robot head whose size follows its font-size. */
function Bip({ variant }: { variant?: "orb" }) {
  return (
    <span className={cn("a2f-bip", variant === "orb" && "is-orb is-mini")} aria-hidden="true">
      {!variant && <span className="a2f-bip-tag">IA</span>}
      <span className="a2f-bip-visor">
        <span className="a2f-bip-scan" />
        <span className="a2f-bip-eyes">
          <span className="a2f-bip-eye" />
          <span className="a2f-bip-eye" />
        </span>
        <span className="a2f-bip-smile" />
        <span className="a2f-bip-mouth" />
      </span>
    </span>
  );
}

export function AssistantWidget({ whatsappUrl }: { whatsappUrl: string }) {
  const [view, setView] = useState<View>("closed");
  const open = view === "chat";
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const fabRef = useRef<HTMLButtonElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(1);
  const sendToAssistant = useServerFn(askAssistant);

  // The mascot's eyes follow the pointer, then return to their idle routine.
  useEffect(() => {
    const fab = fabRef.current;
    if (
      !fab ||
      typeof window.matchMedia !== "function" ||
      !window.matchMedia("(hover: hover) and (pointer: fine)").matches
    )
      return;
    let frame = 0;
    let idle = 0;
    let x = 0;
    let y = 0;
    const look = () => {
      frame = 0;
      const box = fab.getBoundingClientRect();
      const dx = x - (box.left + box.width / 2);
      const dy = y - (box.top + box.height / 2);
      const distance = Math.max(Math.hypot(dx, dy), 1);
      const reach = Math.min(distance / 240, 1) / distance;
      fab.style.setProperty("--a2f-look-x", `${(dx * reach * 0.05).toFixed(3)}em`);
      fab.style.setProperty("--a2f-look-y", `${(dy * reach * 0.035).toFixed(3)}em`);
      fab.classList.add("is-watching");
      window.clearTimeout(idle);
      idle = window.setTimeout(() => {
        fab.classList.remove("is-watching");
        fab.style.removeProperty("--a2f-look-x");
        fab.style.removeProperty("--a2f-look-y");
      }, 1500);
    };
    const onMove = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = window.requestAnimationFrame(look);
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      document.removeEventListener("pointermove", onMove);
      window.cancelAnimationFrame(frame);
      window.clearTimeout(idle);
    };
  }, []);

  useEffect(() => {
    if (view === "closed") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setView("closed");
    };
    document.addEventListener("keydown", onKey);
    const focus =
      view === "chat"
        ? window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 350)
        : 0;
    return () => {
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(focus);
    };
  }, [view]);

  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    if (typeof log.scrollTo === "function") {
      log.scrollTo({ top: log.scrollHeight, behavior: "smooth" });
    } else {
      log.scrollTop = log.scrollHeight;
    }
  }, [messages, busy]);

  const ask = async (text: string) => {
    const question = text.trim();
    if (!question || busy) return;
    const history = [...messages, { id: nextId.current++, role: "user" as const, text: question }];
    setMessages(history);
    setDraft("");
    setBusy(true);
    let reply: string | null = null;
    try {
      const prior = history
        .slice(0, -1)
        .slice(-10)
        .map((message) => ({
          from: message.role === "user" ? ("user" as const) : ("assistant" as const),
          text: message.text.slice(0, 800),
        }));
      const result = await sendToAssistant({
        data: {
          message: question.slice(0, 400),
          ...(prior.length > 0 ? { history: prior } : {}),
        },
      });
      reply = result.reply || null;
    } catch (error) {
      console.error(error);
    }
    setMessages((list) => [
      ...list,
      reply
        ? { id: nextId.current++, role: "bot", text: reply }
        : { id: nextId.current++, role: "bot", text: HANDOFF, handoff: true },
    ]);
    setBusy(false);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void ask(draft);
  };

  return (
    <div
      className={cn(
        "a2f",
        styles["assistantRoot"],
        view !== "closed" && "is-active",
        view === "menu" && "is-menu",
        open && "is-open",
        view === "icloud" && "is-icloud",
        busy && "is-busy",
      )}
    >
      <button
        ref={fabRef}
        type="button"
        className="a2f-fab"
        aria-label={view === "closed" ? "Open help menu" : "Close help menu"}
        aria-expanded={view !== "closed"}
        onClick={() => setView((current) => (current === "closed" ? "menu" : "closed"))}
      >
        <span className="a2f-fab-mark">
          <Bip />
        </span>
        <span className="a2f-fab-down">
          <X className="size-6" />
        </span>
        <span className="a2f-fab-badge">
          <Cloud className="size-2.5" strokeWidth={2.5} />
        </span>
      </button>

      <div className="a2f-menu" inert={view !== "menu"}>
        <button type="button" className="a2f-menu-item" onClick={() => setView("chat")}>
          <span className="a2f-menu-text">
            <strong>AI assistant</strong>
            <small>Questions, orders, top-ups</small>
          </span>
          <span className="a2f-menu-icon">
            <Bip variant="orb" />
          </span>
        </button>
        <button type="button" className="a2f-menu-item" onClick={() => setView("icloud")}>
          <span className="a2f-menu-text">
            <strong>
              Check iCloud <em>FREE</em>
            </strong>
            <small>Find My status (FMI)</small>
          </span>
          <span className="a2f-menu-icon is-icloud">
            <Cloud className="size-6" />
            <Lock className="absolute size-2.5 translate-y-0.5" strokeWidth={3} />
          </span>
        </button>
      </div>

      <div className="a2f-scrim" onClick={() => setView("closed")} />

      <section
        id="assistantPanel"
        className="a2f-panel a2f-chat"
        role="dialog"
        aria-label="TECHFIX UNLOCKER HUB AI assistant"
        inert={!open}
      >
        <span className="a2f-halo" />
        <span className="a2f-beam" />
        <span className="a2f-sweep">
          <span />
        </span>
        <span className="a2f-boot">
          <span />
        </span>

        <header className="a2f-head">
          <span className="a2f-grab" />
          <span className="a2f-orb">
            <Bip variant="orb" />
          </span>
          <div className="a2f-head-text">
            <strong>TECHFIX UNLOCKER HUB Assistant</strong>
            <span>{busy ? "Thinking…" : "AI support"}</span>
          </div>
          <button
            type="button"
            className="a2f-ghost"
            aria-label="Close assistant"
            onClick={() => setView("closed")}
          >
            <X className="a2f-close-x size-5" />
            <ChevronDown className="a2f-close-down size-5" />
          </button>
        </header>

        <div ref={logRef} className="a2f-log">
          <span className="a2f-grid" />

          {messages.length === 0 && (
            <div className="a2f-home">
              <div className="a2f-greet">
                <h2 className="a2f-hello">
                  {["Hi,", "how", "can", "I help?"].map((word) => (
                    <span key={word}>{word}&nbsp;</span>
                  ))}
                </h2>
                <p className="a2f-intro">
                  Ask about your orders, balance, licences or tool rental.
                </p>
              </div>

              <div className="a2f-section">
                <p className="a2f-eyebrow">Frequent questions</p>
                <div className="a2f-rows">
                  {questions.map(({ title, hint, icon: Icon }) => (
                    <button
                      key={title}
                      type="button"
                      className="a2f-row"
                      onClick={() => void ask(hint)}
                    >
                      <span className="a2f-tile">
                        <Icon className="size-[18px]" />
                      </span>
                      <span className="a2f-row-text">
                        <strong>{title}</strong>
                        <span>{hint}</span>
                      </span>
                      <ChevronRight className="a2f-chev size-4" />
                    </button>
                  ))}
                  <a
                    className="a2f-row"
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span className="a2f-tile is-wa">
                      <MessageCircle className="size-[18px]" />
                    </span>
                    <span className="a2f-row-text">
                      <strong>Talk to support</strong>
                      <span>Reach the team on WhatsApp</span>
                    </span>
                    <ChevronRight className="a2f-chev size-4" />
                  </a>
                </div>
              </div>
            </div>
          )}

          {messages.map((message) =>
            message.role === "user" ? (
              <div key={message.id} className="a2f-msg is-user">
                <p>{message.text}</p>
              </div>
            ) : (
              <div key={message.id} className="a2f-msg is-bot">
                <span className="a2f-mark">
                  <Bip variant="orb" />
                </span>
                <div className="a2f-body">
                  <p>{message.text}</p>
                  {message.handoff && (
                    <a
                      className="a2f-action"
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle className="size-4" />
                      Chat on WhatsApp
                    </a>
                  )}
                </div>
              </div>
            ),
          )}

          {busy && (
            <div className="a2f-typing" role="status">
              <span className="a2f-mark">
                <Bip variant="orb" />
              </span>
              <span className="a2f-typing-text">Looking into it…</span>
            </div>
          )}
        </div>

        <form className="a2f-form" onSubmit={onSubmit}>
          <div className="a2f-composer">
            <input
              ref={inputRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ask your question…"
              aria-label="Your message"
              autoComplete="off"
              maxLength={500}
            />
            <button
              type="submit"
              className="a2f-send"
              aria-label="Send message"
              disabled={busy || !draft.trim()}
            >
              <ArrowUp className="size-5" />
            </button>
          </div>
        </form>
      </section>

      <ICloudCheckPanel
        open={view === "icloud"}
        onClose={() => setView("closed")}
        whatsappUrl={whatsappUrl}
      />
    </div>
  );
}
