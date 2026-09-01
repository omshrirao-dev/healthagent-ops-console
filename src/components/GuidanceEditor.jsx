import { useState, useEffect, useMemo } from "react";
import {
  Save,
  Send,
  Loader2,
  AlertTriangle,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { GUIDANCE_CATEGORIES, buildDefaultGuidance } from "../data/clinicConfigs";
import {
  checkGuidanceImpact,
  sendGuidanceTestMessage,
  isConfigured,
  friendlyError,
} from "../lib/claude";
import { SkeletonBlock } from "./Skeleton";

function ImpactList({ label, items, tone = "slate" }) {
  const toneClass =
    tone === "red"
      ? "text-red-700"
      : tone === "amber"
        ? "text-amber-700"
        : "text-slate-700";
  return (
    <div>
      <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </div>
      {items?.length ? (
        <ul className={`list-inside list-disc space-y-1 text-sm ${toneClass}`}>
          {items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-400">None identified</p>
      )}
    </div>
  );
}

export default function GuidanceEditor({
  clinics,
  activeClinicId,
  onSelectClinic,
  onUpdateClinic,
}) {
  const clinic = clinics.find((c) => c.id === activeClinicId) ?? clinics[0];

  const savedGuidance = useMemo(
    () => clinic.guidance ?? buildDefaultGuidance(clinic),
    [clinic]
  );
  const [draft, setDraft] = useState(savedGuidance);
  const [pendingReview, setPendingReview] = useState(Boolean(clinic.guidancePendingReview));

  const [impact, setImpact] = useState(null);
  const [impactPending, setImpactPending] = useState(false);
  const [impactError, setImpactError] = useState(null);

  const [testMessages, setTestMessages] = useState([]);
  const [testInput, setTestInput] = useState("");
  const [testPending, setTestPending] = useState(false);
  const [testError, setTestError] = useState(null);

  const configured = isConfigured();

  useEffect(() => {
    setDraft(savedGuidance);
    setPendingReview(Boolean(clinic.guidancePendingReview));
    setImpact(null);
    setImpactError(null);
    setTestMessages([]);
    setTestError(null);
  }, [clinic.id]);

  function updateField(key, value) {
    setDraft((d) => ({ ...d, [key]: value }));
  }

  function isChanged(key) {
    return draft[key] !== savedGuidance[key];
  }

  const hasChanges = GUIDANCE_CATEGORIES.some((c) => isChanged(c.key));

  function handleSave() {
    onUpdateClinic(clinic.id, {
      guidance: draft,
      guidancePendingReview: true,
    });
    setPendingReview(true);
  }

  async function handleCheckImpact() {
    setImpactPending(true);
    setImpactError(null);
    setImpact(null);
    try {
      const result = await checkGuidanceImpact({
        clinic,
        oldGuidance: savedGuidance,
        newGuidance: draft,
      });
      setImpact(result);
    } catch (err) {
      console.error(err);
      setImpactError(friendlyError("Impact prediction"));
    } finally {
      setImpactPending(false);
    }
  }

  async function handleTestSend() {
    const text = testInput.trim();
    if (!text || testPending) return;

    const patientMsg = { role: "patient", text };
    const nextHistory = [...testMessages, patientMsg];
    setTestMessages(nextHistory);
    setTestInput("");
    setTestPending(true);
    setTestError(null);

    try {
      const replyText = await sendGuidanceTestMessage({
        clinic,
        guidance: draft,
        history: testMessages,
        userMessage: text,
      });
      setTestMessages([...nextHistory, { role: "agent", text: replyText }]);
    } catch (err) {
      console.error(err);
      setTestError(friendlyError("Guidance tester"));
    } finally {
      setTestPending(false);
    }
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
      <div className="flex w-full shrink-0 flex-col border-b border-slate-200 bg-white px-6 py-5 lg:w-[30rem] lg:overflow-y-auto lg:border-b-0 lg:border-r">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-slate-900">
              Guidance Editor
            </div>
            <p className="text-xs text-slate-400">
              Edit the rules that shape agent behavior
            </p>
          </div>
          {pendingReview && (
            <span className="flex items-center gap-1 rounded bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
              <ShieldAlert className="h-3 w-3" />
              Pending Review
            </span>
          )}
        </div>

        <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Clinic
        </label>
        <select
          value={clinic.id}
          onChange={(e) => onSelectClinic(e.target.value)}
          className="mb-5 rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-400 focus:outline-none"
        >
          {clinics.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        {GUIDANCE_CATEGORIES.map(({ key, label }) => (
          <div key={key} className="mb-5">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              {label}
            </label>
            <textarea
              value={draft[key]}
              onChange={(e) => updateField(key, e.target.value)}
              rows={key === "insurancePayerRules" ? 3 : 4}
              className={`w-full resize-none rounded-md border px-3 py-2 text-sm text-slate-700 focus:outline-none ${
                isChanged(key)
                  ? "border-amber-400 bg-amber-50/40 focus:border-amber-500"
                  : "border-slate-300 focus:border-slate-400"
              }`}
            />
          </div>
        ))}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleCheckImpact}
            disabled={impactPending || !hasChanges || !configured}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-300"
          >
            {impactPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            Check Impact
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!hasChanges}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-slate-900 px-3 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            <Save className="h-4 w-4" />
            Save Guidance
          </button>
        </div>

        {(impact || impactError || impactPending) && (
          <div className="mt-5 rounded-md border border-slate-200 bg-slate-50 p-4">
            <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <Sparkles className="h-3.5 w-3.5" />
              Predicted Impact
            </div>
            {impactError && (
              <div className="flex items-start gap-2 text-xs text-red-700">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                {impactError}
              </div>
            )}
            {impactPending && (
              <div className="space-y-4">
                <SkeletonBlock lines={2} />
                <SkeletonBlock lines={2} />
                <SkeletonBlock lines={2} />
              </div>
            )}
            {impact && (
              <div className="space-y-4">
                <ImpactList
                  label="Scenarios handled differently"
                  items={impact.scenarios_handled_differently}
                />
                <ImpactList
                  label="Rule conflicts"
                  items={impact.rule_conflicts}
                  tone="red"
                />
                <ImpactList
                  label="Edge cases not covered"
                  items={impact.edge_cases_uncovered}
                  tone="amber"
                />
                <ImpactList
                  label="Recommended test calls"
                  items={impact.recommended_test_calls}
                />
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex min-h-[28rem] flex-1 flex-col lg:min-h-0">
        <div className="border-b border-slate-200 px-5 py-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Guidance Tester
          </h2>
          <p className="text-xs text-slate-400">
            Testing against the current unsaved draft for {clinic.name}
          </p>
        </div>

        {!configured && (
          <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-5 py-2 text-xs text-amber-800">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            No API key configured. Set VITE_ANTHROPIC_API_KEY in .env to enable
            the tester.
          </div>
        )}

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {testMessages.length === 0 && (
            <div className="pt-10 text-center text-sm text-slate-400">
              Send a message as the patient to test the draft guidance above.
            </div>
          )}
          {testMessages.map((m, i) => (
            <div
              key={i}
              className={`flex ${
                m.role === "patient" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[80%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
                  m.role === "patient"
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-white text-slate-800"
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
          {testPending && (
            <div className="flex justify-start">
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Agent is responding...
              </div>
            </div>
          )}
          {testError && (
            <div className="flex items-start gap-2 rounded border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              {testError}
            </div>
          )}
        </div>

        <div className="border-t border-slate-200 p-4">
          <div className="flex items-end gap-2">
            <textarea
              value={testInput}
              onChange={(e) => setTestInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleTestSend();
                }
              }}
              rows={1}
              placeholder="Type as the patient to test the draft..."
              className="flex-1 resize-none rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleTestSend}
              disabled={testPending || !testInput.trim() || !configured}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-slate-900 text-white disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
