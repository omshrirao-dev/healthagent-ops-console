import { useState } from "react";
import {
  AlertTriangle,
  Loader2,
  Search,
  ChevronDown,
  ChevronRight,
  Brain,
  FileText,
} from "lucide-react";
import { INVESTIGATION_SAMPLES } from "../data/sampleTranscripts";
import { investigateTranscript, isConfigured, friendlyError } from "../lib/claude";
import { SkeletonCard } from "./Skeleton";

const SEVERITY_STYLES = {
  low: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  medium: "bg-amber-50 text-amber-700 ring-amber-200",
  high: "bg-orange-50 text-orange-700 ring-orange-200",
  critical: "bg-red-50 text-red-700 ring-red-200",
};

const ROOT_CAUSE_LABELS = {
  guidance: "Guidance",
  config: "Config",
  payer_data: "Payer Data",
  integration: "Integration",
  product_bug: "Product Bug",
};

function Card({ label, children }) {
  return (
    <div className="rounded-md border border-slate-200 bg-white p-4">
      <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </div>
      {children}
    </div>
  );
}

function HypothesisBlock({ hypothesis, index }) {
  return (
    <div className="rounded border border-slate-200 bg-slate-50 p-3">
      <div className="mb-2 text-sm font-semibold text-slate-800">
        Hypothesis {index + 1}: {hypothesis.title}
      </div>
      <div className="space-y-1.5 text-sm">
        <div>
          <span className="font-medium text-emerald-700">For: </span>
          <span className="text-slate-600">{hypothesis.argument_for}</span>
        </div>
        <div>
          <span className="font-medium text-red-700">Against: </span>
          <span className="text-slate-600">{hypothesis.argument_against}</span>
        </div>
      </div>
    </div>
  );
}

export default function TranscriptAnalyzer() {
  const [transcriptText, setTranscriptText] = useState("");
  const [deepMode, setDeepMode] = useState(false);
  const [result, setResult] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);
  const [reasoningOpen, setReasoningOpen] = useState(true);
  const configured = isConfigured();

  async function handleInvestigate() {
    if (!transcriptText.trim() || pending) return;
    setPending(true);
    setError(null);
    setResult(null);
    try {
      const analysis = await investigateTranscript({
        transcriptText,
        deepMode,
      });
      setResult(analysis);
      setReasoningOpen(true);
    } catch (err) {
      console.error(err);
      setError(friendlyError("Investigation"));
    } finally {
      setPending(false);
    }
  }

  function loadSample(sample) {
    setTranscriptText(sample.text);
    setResult(null);
    setError(null);
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
      <div className="flex min-h-[32rem] flex-1 flex-col border-b border-slate-200 bg-white lg:min-h-0 lg:border-b-0 lg:border-r">
        <div className="border-b border-slate-200 px-5 py-3">
          <h1 className="text-sm font-semibold text-slate-900">
            Transcript Analyzer
          </h1>
          <p className="text-xs text-slate-400">
            Paste a raw call transcript to investigate what went wrong
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-5 py-2.5">
          <span className="text-xs font-medium text-slate-500">
            Load sample:
          </span>
          {INVESTIGATION_SAMPLES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => loadSample(s)}
              className="flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50"
            >
              <FileText className="h-3 w-3" />
              {s.title}
            </button>
          ))}
        </div>

        {!configured && (
          <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-5 py-2 text-xs text-amber-800">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            No API key configured. Set VITE_ANTHROPIC_API_KEY in .env to enable
            investigation.
          </div>
        )}

        <div className="flex-1 overflow-hidden p-5">
          <textarea
            value={transcriptText}
            onChange={(e) => setTranscriptText(e.target.value)}
            placeholder="Paste the raw call transcript here..."
            className="h-full w-full resize-none rounded-md border border-slate-300 p-3 font-mono text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3.5">
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={deepMode}
              onChange={(e) => setDeepMode(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            <span className="flex items-center gap-1.5">
              <Brain className="h-4 w-4 text-slate-500" />
              Deep Investigation Mode
            </span>
          </label>

          <button
            type="button"
            onClick={handleInvestigate}
            disabled={pending || !transcriptText.trim() || !configured}
            className="flex items-center gap-1.5 rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            Investigate
          </button>
        </div>
      </div>

      <div className="w-full shrink-0 bg-slate-50 px-5 py-5 lg:w-[26rem] lg:overflow-y-auto">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Analysis
        </h2>

        {error && (
          <div className="flex items-start gap-2 rounded border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            {error}
          </div>
        )}

        {!error && !result && !pending && (
          <p className="text-sm text-slate-400">
            Paste a transcript and click Investigate to get a root-cause
            diagnosis and suggested fix.
          </p>
        )}

        {pending && (
          <div className="space-y-3">
            <div className="h-6 w-40 animate-pulse rounded bg-slate-200" />
            <SkeletonCard lines={1} />
            <SkeletonCard lines={2} />
            <SkeletonCard lines={1} />
            <SkeletonCard lines={2} />
          </div>
        )}

        {result && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center rounded px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${SEVERITY_STYLES[result.severity] ?? SEVERITY_STYLES.low}`}
              >
                {(result.severity ?? "unknown").toUpperCase()} SEVERITY
              </span>
              <span className="text-xs text-slate-400">
                {Math.round((result.confidence ?? 0) * 100)}% confidence
              </span>
            </div>

            <Card label="Root Cause">
              <span className="text-sm font-medium text-slate-800">
                {ROOT_CAUSE_LABELS[result.root_cause] ?? result.root_cause}
              </span>
            </Card>

            <Card label="What Went Wrong">
              <p className="text-sm text-slate-700">
                {result.what_went_wrong}
              </p>
            </Card>

            <Card label="Rule That Failed">
              <p className="font-mono text-xs text-slate-700">
                {result.rule_that_failed}
              </p>
            </Card>

            <Card label="Suggested Fix">
              <p className="text-sm text-slate-700">{result.suggested_fix}</p>
            </Card>

            <Card label="Recurrence Risk">
              <p className="text-sm text-slate-700">
                {result.recurrence_risk}
              </p>
            </Card>

            {result.reasoning_chain && (
              <div className="rounded-md border border-slate-200 bg-white">
                <button
                  type="button"
                  onClick={() => setReasoningOpen((o) => !o)}
                  className="flex w-full items-center justify-between px-4 py-3 text-left"
                >
                  <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <Brain className="h-3.5 w-3.5" />
                    Reasoning Chain
                  </span>
                  {reasoningOpen ? (
                    <ChevronDown className="h-4 w-4 text-slate-400" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  )}
                </button>
                {reasoningOpen && (
                  <div className="space-y-3 border-t border-slate-200 p-4">
                    {result.reasoning_chain.hypotheses?.map((h, i) => (
                      <HypothesisBlock key={i} hypothesis={h} index={i} />
                    ))}
                    <div>
                      <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Conclusion
                      </div>
                      <p className="text-sm text-slate-700">
                        {result.reasoning_chain.conclusion}
                      </p>
                    </div>
                    {result.reasoning_chain.systemic_pattern && (
                      <div className="rounded border border-orange-200 bg-orange-50 p-3">
                        <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-orange-700">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Systemic Pattern
                        </div>
                        <p className="text-sm text-orange-800">
                          {result.reasoning_chain.systemic_pattern}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
