import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Check,
  Copy,
  Loader2,
  AlertTriangle,
  Sparkles,
  Building2,
  ShieldCheck,
  ShieldAlert,
  ShieldX,
} from "lucide-react";
import {
  generateClinicGuidanceDocument,
  generateOnboardingRiskScore,
  isConfigured,
  friendlyError,
} from "../lib/claude";
import { SkeletonBlock } from "./Skeleton";

const STEPS = [
  "Clinic Info",
  "Hours & Scheduling",
  "Payer Rules",
  "Escalation Paths",
  "Review & Generate",
];

const EMPTY_FORM = {
  name: "",
  address: "",
  specialty: "",
  languages: "",
  hoursPerDay: "",
  appointmentTypes: "",
  bookingRules: "",
  bufferMinutes: "",
  acceptedInsurers: "",
  priorAuthRequirements: "",
  outOfNetworkHandling: "",
  transferRules: "",
  afterHoursHandling: "",
  emergencyProtocol: "",
};

const inputClass =
  "w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none";

function Field({ label, hint, children }) {
  return (
    <div className="mb-5">
      <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </label>
      {hint && <p className="mb-1.5 text-xs text-slate-400">{hint}</p>}
      {children}
    </div>
  );
}

function slugify(name) {
  return (
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || `clinic-${Date.now()}`
  );
}

function splitList(text) {
  return text
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function buildClinicFromForm(form, generated) {
  const services = splitList(form.appointmentTypes);
  const payers = splitList(form.acceptedInsurers);
  const escalationRules = [
    ...splitList(form.transferRules),
    form.emergencyProtocol && `Emergency: ${form.emergencyProtocol}`,
  ].filter(Boolean);

  return {
    id: slugify(form.name),
    name: form.name.trim(),
    type: form.specialty.trim() || "General",
    services: services.length ? services : ["General visits"],
    payers: payers.length ? payers : ["Not specified"],
    hours: form.hoursPerDay.trim() || "Not specified",
    escalation_rules: escalationRules.length
      ? escalationRules
      : ["Patient expresses frustration more than twice"],
    scheduling_notes: [
      form.bookingRules.trim(),
      form.bufferMinutes && `Buffer time between slots: ${form.bufferMinutes} minutes.`,
      form.address && `Location: ${form.address}.`,
    ]
      .filter(Boolean)
      .join(" "),
    cancellation_policy: form.outOfNetworkHandling.trim()
      ? `Out-of-network handling: ${form.outOfNetworkHandling.trim()}`
      : "Not specified - default to a 24-hour cancellation window.",
    special_instructions: [
      form.languages && `Languages spoken: ${form.languages}.`,
      form.priorAuthRequirements && `Prior auth: ${form.priorAuthRequirements}`,
      form.afterHoursHandling && `After-hours: ${form.afterHoursHandling}`,
    ]
      .filter(Boolean)
      .join(" "),
    guidanceDocument: generated?.document ?? null,
  };
}

const READINESS_STYLES = {
  ready: {
    icon: ShieldCheck,
    className: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  },
  needs_review: {
    icon: ShieldAlert,
    className: "bg-amber-50 text-amber-700 ring-amber-200",
  },
  incomplete: {
    icon: ShieldX,
    className: "bg-red-50 text-red-700 ring-red-200",
  },
};

function riskColor(score) {
  if (score <= 33) return "bg-emerald-500";
  if (score <= 66) return "bg-amber-500";
  return "bg-red-500";
}

export default function ClinicOnboarding({ onAddClinic, clinics }) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(EMPTY_FORM);
  const [generated, setGenerated] = useState(null);
  const [risk, setRisk] = useState(null);
  const [genPending, setGenPending] = useState(false);
  const [genError, setGenError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [finished, setFinished] = useState(null);
  const configured = isConfigured();

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
    setGenerated(null);
    setRisk(null);
  }

  function goNext() {
    setStep((s) => Math.min(s + 1, STEPS.length));
  }
  function goBack() {
    setStep((s) => Math.max(s - 1, 1));
  }

  async function handleGenerate() {
    setGenPending(true);
    setGenError(null);
    setGenerated(null);
    setRisk(null);
    try {
      const [doc, riskResult] = await Promise.all([
        generateClinicGuidanceDocument({ formData: form }),
        generateOnboardingRiskScore({ formData: form }),
      ]);
      setGenerated(doc);
      setRisk(riskResult);
    } catch (err) {
      console.error(err);
      setGenError(friendlyError("Guidance generation"));
    } finally {
      setGenPending(false);
    }
  }

  function handleCopy() {
    if (!generated?.document) return;
    navigator.clipboard?.writeText(generated.document).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  function handleFinish() {
    const clinic = buildClinicFromForm(form, generated);
    onAddClinic(clinic);
    setFinished(clinic.name);
    setStep(1);
    setForm(EMPTY_FORM);
    setGenerated(null);
    setRisk(null);
    setTimeout(() => setFinished(null), 4000);
  }

  const canGenerate = form.name.trim().length > 0;
  const ReadinessIcon = risk ? READINESS_STYLES[risk.readiness]?.icon : null;

  return (
    <div className="flex h-full flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
      <div className="flex-1 overflow-y-auto px-6 py-6 lg:px-8">
        <div className="mx-auto max-w-2xl">
          <h1 className="mb-1 text-sm font-semibold text-slate-900">
            Clinic Onboarding Wizard
          </h1>
          <p className="mb-6 text-xs text-slate-400">
            Configure a new clinic's AI agent step by step.
          </p>

          {finished && (
            <div className="mb-5 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              <Check className="h-4 w-4" />
              {finished} added. Select it from the top bar clinic switcher.
            </div>
          )}

          <div className="mb-8 flex items-center gap-1">
            {STEPS.map((label, i) => {
              const n = i + 1;
              const active = n === step;
              const done = n < step;
              return (
                <div key={label} className="flex flex-1 items-center gap-1">
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      active
                        ? "bg-slate-900 text-white"
                        : done
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-100 text-slate-400"
                    }`}
                  >
                    {done ? <Check className="h-3.5 w-3.5" /> : n}
                  </div>
                  {n < STEPS.length && (
                    <div
                      className={`h-px flex-1 ${done ? "bg-emerald-300" : "bg-slate-200"}`}
                    />
                  )}
                </div>
              );
            })}
          </div>
          <p className="mb-6 -mt-4 text-xs font-medium text-slate-500">
            Step {step} of {STEPS.length}: {STEPS[step - 1]}
          </p>

          {step === 1 && (
            <div>
              <Field label="Clinic name">
                <input
                  value={form.name}
                  onChange={(e) => update("name", e.target.value)}
                  placeholder="e.g. Lakeside Pediatrics"
                  className={inputClass}
                />
              </Field>
              <Field label="Address">
                <input
                  value={form.address}
                  onChange={(e) => update("address", e.target.value)}
                  placeholder="123 Main St, Springfield"
                  className={inputClass}
                />
              </Field>
              <Field label="Specialty">
                <input
                  value={form.specialty}
                  onChange={(e) => update("specialty", e.target.value)}
                  placeholder="e.g. Primary Care, Cardiology"
                  className={inputClass}
                />
              </Field>
              <Field label="Languages spoken" hint="Comma separated">
                <input
                  value={form.languages}
                  onChange={(e) => update("languages", e.target.value)}
                  placeholder="English, Spanish"
                  className={inputClass}
                />
              </Field>
            </div>
          )}

          {step === 2 && (
            <div>
              <Field label="Hours per day">
                <input
                  value={form.hoursPerDay}
                  onChange={(e) => update("hoursPerDay", e.target.value)}
                  placeholder="Mon-Fri 8:00 AM - 5:00 PM"
                  className={inputClass}
                />
              </Field>
              <Field label="Appointment types" hint="Comma separated">
                <input
                  value={form.appointmentTypes}
                  onChange={(e) => update("appointmentTypes", e.target.value)}
                  placeholder="Annual physicals, Sick visits, Vaccinations"
                  className={inputClass}
                />
              </Field>
              <Field label="Booking rules">
                <textarea
                  value={form.bookingRules}
                  onChange={(e) => update("bookingRules", e.target.value)}
                  rows={3}
                  placeholder="New patient visits require 30-minute slots..."
                  className={`${inputClass} resize-none`}
                />
              </Field>
              <Field label="Buffer time between slots" hint="In minutes">
                <input
                  value={form.bufferMinutes}
                  onChange={(e) => update("bufferMinutes", e.target.value)}
                  placeholder="10"
                  className={inputClass}
                />
              </Field>
            </div>
          )}

          {step === 3 && (
            <div>
              <Field label="Accepted insurers" hint="Comma separated">
                <input
                  value={form.acceptedInsurers}
                  onChange={(e) => update("acceptedInsurers", e.target.value)}
                  placeholder="Aetna, BCBS, United Healthcare"
                  className={inputClass}
                />
              </Field>
              <Field label="Prior authorization requirements">
                <textarea
                  value={form.priorAuthRequirements}
                  onChange={(e) => update("priorAuthRequirements", e.target.value)}
                  rows={3}
                  placeholder="Which services require prior auth, if any"
                  className={`${inputClass} resize-none`}
                />
              </Field>
              <Field label="Out-of-network handling">
                <textarea
                  value={form.outOfNetworkHandling}
                  onChange={(e) => update("outOfNetworkHandling", e.target.value)}
                  rows={3}
                  placeholder="What the agent should say/do for out-of-network patients"
                  className={`${inputClass} resize-none`}
                />
              </Field>
            </div>
          )}

          {step === 4 && (
            <div>
              <Field label="Who to transfer to, and when" hint="One rule per line">
                <textarea
                  value={form.transferRules}
                  onChange={(e) => update("transferRules", e.target.value)}
                  rows={4}
                  placeholder={"Patient reports emergency -> transfer to front desk immediately\nInsurance is out-of-network -> transfer to billing"}
                  className={`${inputClass} resize-none`}
                />
              </Field>
              <Field label="After-hours handling">
                <textarea
                  value={form.afterHoursHandling}
                  onChange={(e) => update("afterHoursHandling", e.target.value)}
                  rows={2}
                  placeholder="What happens when a patient messages outside business hours"
                  className={`${inputClass} resize-none`}
                />
              </Field>
              <Field label="Emergency protocol">
                <textarea
                  value={form.emergencyProtocol}
                  onChange={(e) => update("emergencyProtocol", e.target.value)}
                  rows={2}
                  placeholder="What the agent should tell a patient reporting an emergency"
                  className={`${inputClass} resize-none`}
                />
              </Field>
            </div>
          )}

          {step === 5 && (
            <div>
              {!configured && (
                <div className="mb-4 flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  No API key configured. Set VITE_ANTHROPIC_API_KEY in .env to
                  enable generation.
                </div>
              )}

              <button
                type="button"
                onClick={handleGenerate}
                disabled={genPending || !canGenerate || !configured}
                className="mb-5 flex items-center gap-1.5 rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {genPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                Generate Guidance Document
              </button>

              {genError && (
                <div className="mb-5 flex items-start gap-2 rounded border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  {genError}
                </div>
              )}

              {genPending && (
                <div className="mb-5 space-y-3 rounded-md border border-slate-200 bg-white p-4">
                  <SkeletonBlock lines={6} />
                </div>
              )}

              {generated && (
                <div className="mb-5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Generated Guidance Document
                    </span>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="flex items-center gap-1 rounded border border-slate-300 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3 w-3" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" /> Copy
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="max-h-80 overflow-y-auto whitespace-pre-wrap rounded-md border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-700">
                    {generated.document}
                  </pre>

                  {generated.missing_fields?.length > 0 && (
                    <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 p-3">
                      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Missing or vague fields
                      </div>
                      <ul className="list-inside list-disc space-y-1 text-xs text-amber-800">
                        {generated.missing_fields.map((f, i) => (
                          <li key={i}>{f}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {risk && (
                <div className="mb-5 rounded-md border border-slate-200 bg-white p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Onboarding Risk Score
                    </span>
                    {ReadinessIcon && (
                      <span
                        className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${READINESS_STYLES[risk.readiness].className}`}
                      >
                        <ReadinessIcon className="h-3.5 w-3.5" />
                        {risk.readiness.replace("_", " ")}
                      </span>
                    )}
                  </div>

                  <div className="mb-4">
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-500">
                        Risk score
                      </span>
                      <span className="font-semibold text-slate-700">
                        {risk.risk_score} / 100
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full ${riskColor(risk.risk_score)}`}
                        style={{ width: `${risk.risk_score}%` }}
                      />
                    </div>
                  </div>

                  <div className="mb-4">
                    <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Risk factors
                    </div>
                    {risk.risk_factors?.length ? (
                      <ul className="list-inside list-disc space-y-1 text-sm text-slate-700">
                        {risk.risk_factors.map((f, i) => (
                          <li key={i}>{f}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-slate-400">None identified</p>
                    )}
                  </div>

                  <div>
                    <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Predicted top 3 support tickets
                    </div>
                    <ul className="list-inside list-disc space-y-1 text-sm text-slate-700">
                      {risk.predicted_top_3_support_tickets?.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {generated && (
                <button
                  type="button"
                  onClick={handleFinish}
                  className="flex items-center gap-1.5 rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  <Building2 className="h-4 w-4" />
                  Finish &amp; Add Clinic
                </button>
              )}
            </div>
          )}

          <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-5">
            <button
              type="button"
              onClick={goBack}
              disabled={step === 1}
              className="flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              Back
            </button>
            {step < STEPS.length && (
              <button
                type="button"
                onClick={goNext}
                className="flex items-center gap-1 rounded-md bg-slate-900 px-3 py-1.5 text-sm font-semibold text-white"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="w-full shrink-0 border-t border-slate-200 bg-white px-5 py-6 lg:w-72 lg:border-l lg:border-t-0">
        <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Configured clinics ({clinics.length})
        </div>
        <div className="space-y-2">
          {clinics.map((c) => (
            <div
              key={c.id}
              className="rounded border border-slate-200 px-3 py-2 text-sm"
            >
              <div className="font-medium text-slate-800">{c.name}</div>
              <div className="text-xs text-slate-400">{c.type}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
