import { useState, useRef, useEffect } from "react";
import { Send, AlertTriangle, Loader2, Info } from "lucide-react";
import { sendAgentMessage, isConfigured, friendlyError } from "../lib/claude";
import { SkeletonBlock } from "./Skeleton";

function ConfidenceBar({ value }) {
  const pct = Math.round((value ?? 0) * 100);
  const color =
    pct >= 75 ? "bg-emerald-500" : pct >= 45 ? "bg-amber-500" : "bg-red-500";
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-medium text-slate-500">Confidence</span>
        <span className="font-semibold text-slate-700">{pct}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function InternalsPanel({ internals, pending, error }) {
  if (error) {
    return (
      <div className="flex h-full flex-col items-start gap-2 p-5 text-sm">
        <div className="flex items-center gap-2 text-red-600">
          <AlertTriangle className="h-4 w-4" />
          <span className="font-semibold">Error</span>
        </div>
        <p className="text-slate-500">{error}</p>
      </div>
    );
  }

  if (pending) {
    return (
      <div className="flex h-full flex-col gap-5 p-5">
        <div>
          <div className="mb-1.5 h-2.5 w-24 animate-pulse rounded bg-slate-200" />
          <SkeletonBlock lines={1} />
        </div>
        <div>
          <div className="mb-1.5 h-2.5 w-20 animate-pulse rounded bg-slate-200" />
          <div className="h-1.5 w-full animate-pulse rounded-full bg-slate-200" />
        </div>
        <div>
          <div className="mb-1.5 h-2.5 w-28 animate-pulse rounded bg-slate-200" />
          <div className="h-6 w-24 animate-pulse rounded bg-slate-200" />
        </div>
        <div>
          <div className="mb-1.5 h-2.5 w-32 animate-pulse rounded bg-slate-200" />
          <SkeletonBlock lines={2} />
        </div>
      </div>
    );
  }

  if (!internals) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-8 text-center text-sm text-slate-400">
        <Info className="h-5 w-5 text-slate-300" />
        Agent internals will appear here after the first exchange.
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-5 overflow-y-auto p-5">
      <div>
        <div className="mb-1 text-xs font-medium text-slate-500">
          Rule triggered
        </div>
        <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700">
          {internals.rule_triggered || "none"}
        </div>
      </div>

      <ConfidenceBar value={internals.confidence} />

      <div>
        <div className="mb-1 text-xs font-medium text-slate-500">
          Escalation flag
        </div>
        <div
          className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-semibold ${
            internals.escalate
              ? "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200"
              : "bg-slate-100 text-slate-600"
          }`}
        >
          {internals.escalate && <AlertTriangle className="h-3.5 w-3.5" />}
          {internals.escalate ? "ESCALATE" : "No escalation"}
        </div>
      </div>

      <div>
        <div className="mb-1 text-xs font-medium text-slate-500">
          Suggested next action
        </div>
        <div className="rounded border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
          {internals.next_action || "-"}
        </div>
      </div>
    </div>
  );
}

export default function AgentSimulator({ clinic }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [internals, setInternals] = useState(null);
  const [error, setError] = useState(null);
  const scrollRef = useRef(null);
  const configured = isConfigured();

  useEffect(() => {
    setMessages([]);
    setInternals(null);
    setError(null);
  }, [clinic.id]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, pending]);

  async function handleSend() {
    const text = input.trim();
    if (!text || pending) return;

    const patientMsg = { role: "patient", text };
    const nextHistory = [...messages, patientMsg];
    setMessages(nextHistory);
    setInput("");
    setPending(true);
    setError(null);

    try {
      const { visibleText, internals: newInternals, rawText } =
        await sendAgentMessage({
          clinic,
          history: messages,
          userMessage: text,
        });

      setMessages([
        ...nextHistory,
        { role: "agent", text: visibleText, rawText },
      ]);
      setInternals(newInternals);
    } catch (err) {
      console.error(err);
      setError(friendlyError("Agent Simulator"));
    } finally {
      setPending(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
      <div className="flex min-h-[28rem] flex-1 flex-col border-b border-slate-200 lg:min-h-0 lg:border-b-0 lg:border-r">
        <div className="border-b border-slate-200 px-5 py-3">
          <h1 className="text-sm font-semibold text-slate-900">
            Agent Simulator
          </h1>
          <p className="text-xs text-slate-400">
            Simulating a patient conversation with {clinic.name}
          </p>
        </div>

        {!configured && (
          <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-5 py-2 text-xs text-amber-800">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            No API key configured. Set VITE_ANTHROPIC_API_KEY in .env to enable
            live responses.
          </div>
        )}

        <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {messages.length === 0 && (
            <div className="pt-10 text-center text-sm text-slate-400">
              Send a message as the patient to start the simulation.
            </div>
          )}
          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex ${
                m.role === "patient" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[75%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
                  m.role === "patient"
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-white text-slate-800"
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
          {pending && (
            <div className="flex justify-start">
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Agent is responding...
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-slate-200 p-4">
          <div className="flex items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              placeholder="Type as the patient..."
              className="flex-1 resize-none rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSend}
              disabled={pending || !input.trim()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-slate-900 text-white disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="w-full shrink-0 bg-white lg:w-80">
        <div className="border-b border-slate-200 px-5 py-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Agent Internals
          </h2>
          <p className="text-xs text-slate-400">Live evaluation state</p>
        </div>
        <div className="lg:h-[calc(100%-3.25rem)]">
          <InternalsPanel internals={internals} pending={pending} error={error} />
        </div>
      </div>
    </div>
  );
}
