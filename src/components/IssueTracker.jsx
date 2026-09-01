import { useState, useEffect } from "react";
import {
  DndContext,
  useDraggable,
  useDroppable,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  Plus,
  X,
  AlertTriangle,
  Loader2,
  Sparkles,
  Inbox,
} from "lucide-react";
import { autoTriageIssue, isConfigured, friendlyError } from "../lib/claude";
import { SkeletonBlock } from "./Skeleton";

const STORAGE_KEY = "healthagent_issues_v1";

const COLUMNS = [
  { id: "New", label: "New" },
  { id: "Investigating", label: "Investigating" },
  { id: "Fix Applied", label: "Fix Applied" },
  { id: "Resolved", label: "Resolved" },
];

const MOCK_ASSIGNEES = ["Priya S.", "Marcus T.", "Dana K.", "Unassigned"];

const TYPE_LABELS = {
  guidance: "Guidance",
  config: "Config",
  payer: "Payer",
  bug: "Bug",
};

const SEVERITY_STYLES = {
  low: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  medium: "bg-amber-50 text-amber-700 ring-amber-200",
  high: "bg-orange-50 text-orange-700 ring-orange-200",
  critical: "bg-red-50 text-red-700 ring-red-200",
};

function seedIssues(clinics) {
  const c = (id) => clinics.find((cl) => cl.id === id)?.id ?? clinics[0]?.id;
  return [
    {
      id: "iss-1",
      title: "Agent misidentified Medicaid as accepted at Summit Orthopedics",
      description:
        "Patient with Medicaid was told they could book, but Summit Orthopedics doesn't accept Medicaid.",
      clinicId: c("summit-orthopedics"),
      type: "payer",
      severity: "high",
      status: "New",
      assignedTo: "Priya S.",
      createdAt: "2026-08-14",
    },
    {
      id: "iss-2",
      title: "Escalation not triggered after 3 frustrated messages in a row",
      description:
        "Patient expressed frustration multiple times but the agent kept trying to resolve it instead of escalating.",
      clinicId: c("riverside-family"),
      type: "guidance",
      severity: "high",
      status: "Investigating",
      assignedTo: "Marcus T.",
      createdAt: "2026-08-18",
    },
    {
      id: "iss-3",
      title: "Spanish-language scheduling confirmation missing appointment time",
      description:
        "The Spanish confirmation message dropped the appointment time field.",
      clinicId: c("valley-womens-health"),
      type: "bug",
      severity: "medium",
      status: "New",
      assignedTo: "Dana K.",
      createdAt: "2026-08-20",
    },
    {
      id: "iss-4",
      title: "Confidence score stuck at 0.5 for referral questions",
      description:
        "Every referral-related question returns exactly 0.5 confidence regardless of context.",
      clinicId: c("summit-orthopedics"),
      type: "config",
      severity: "low",
      status: "Resolved",
      assignedTo: "Unassigned",
      createdAt: "2026-08-10",
    },
  ];
}

function loadIssues(clinics) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fall through to seed
  }
  return seedIssues(clinics);
}

function DraggableCard({ issue, clinicName }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: issue.id });

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
        zIndex: 10,
      }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={`cursor-grab rounded-md border border-slate-200 bg-white p-3 text-sm shadow-sm active:cursor-grabbing ${
        isDragging ? "opacity-50" : ""
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span
          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${SEVERITY_STYLES[issue.severity] ?? SEVERITY_STYLES.low}`}
        >
          {(issue.severity ?? "low").toUpperCase()}
        </span>
        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
          {TYPE_LABELS[issue.type] ?? issue.type}
        </span>
      </div>
      <div className="mb-2 font-medium text-slate-800">{issue.title}</div>
      <p className="mb-3 line-clamp-3 text-xs text-slate-500">
        {issue.description}
      </p>
      <div className="flex items-center justify-between text-[11px] text-slate-400">
        <span>{clinicName}</span>
        <span>{issue.createdAt}</span>
      </div>
      <div className="mt-1 text-[11px] text-slate-400">
        Assigned: {issue.assignedTo}
      </div>
    </div>
  );
}

function Column({ column, issues, clinics }) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });

  return (
    <div
      ref={setNodeRef}
      className={`flex w-72 shrink-0 flex-col rounded-md border ${
        isOver ? "border-slate-400 bg-slate-100" : "border-slate-200 bg-slate-50"
      }`}
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2.5">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
          {column.label}
        </span>
        <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-500 ring-1 ring-inset ring-slate-200">
          {issues.length}
        </span>
      </div>
      <div className="min-h-[8rem] flex-1 space-y-2 overflow-y-auto p-2.5">
        {issues.length === 0 ? (
          <div className="flex h-24 flex-col items-center justify-center gap-1.5 text-center text-xs text-slate-400">
            <Inbox className="h-4 w-4 text-slate-300" />
            No issues here
          </div>
        ) : (
          issues.map((issue) => (
            <DraggableCard
              key={issue.id}
              issue={issue}
              clinicName={
                clinics.find((c) => c.id === issue.clinicId)?.name ?? "-"
              }
            />
          ))
        )}
      </div>
    </div>
  );
}

function NewIssueModal({ clinics, onClose, onCreate }) {
  const [description, setDescription] = useState("");
  const [clinicId, setClinicId] = useState(clinics[0]?.id ?? "");
  const [type, setType] = useState("bug");
  const [severity, setSeverity] = useState("medium");
  const [assignedTo, setAssignedTo] = useState(MOCK_ASSIGNEES[0]);
  const [firstStep, setFirstStep] = useState("");
  const [similarIssue, setSimilarIssue] = useState("");
  const [triagePending, setTriagePending] = useState(false);
  const [triageError, setTriageError] = useState(null);
  const [triaged, setTriaged] = useState(false);
  const configured = isConfigured();

  async function handleAutoTriage() {
    if (!description.trim()) return;
    setTriagePending(true);
    setTriageError(null);
    try {
      const result = await autoTriageIssue({ description, clinics });
      setType(result.issue_type ?? "bug");
      setSeverity(result.suggested_severity ?? "medium");
      setFirstStep(result.recommended_first_step ?? "");
      setSimilarIssue(result.similar_past_issue ?? "");
      setTriaged(true);
    } catch (err) {
      console.error(err);
      setTriageError(friendlyError("Auto-triage"));
    } finally {
      setTriagePending(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!description.trim()) return;
    onCreate({
      id: `iss-${Date.now()}`,
      title: description.trim().slice(0, 90),
      description: description.trim(),
      clinicId,
      type,
      severity,
      status: "New",
      assignedTo,
      createdAt: new Date().toISOString().slice(0, 10),
      firstStep: firstStep || undefined,
      similarIssue: similarIssue || undefined,
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-md bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">New Issue</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Describe the issue
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="e.g. Patient at Riverside was told BCBS is out of network but it's on the accepted list..."
            className="mb-2 w-full resize-none rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none"
            required
          />

          {!configured && (
            <div className="mb-3 flex items-center gap-2 rounded border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              No API key configured - auto-triage disabled.
            </div>
          )}

          <button
            type="button"
            onClick={handleAutoTriage}
            disabled={triagePending || !description.trim() || !configured}
            className="mb-4 flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-300"
          >
            {triagePending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            Auto-Triage with AI
          </button>

          {triageError && (
            <div className="mb-4 flex items-start gap-2 rounded border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              {triageError}
            </div>
          )}

          {triagePending && (
            <div className="mb-4">
              <SkeletonBlock lines={2} />
            </div>
          )}

          {triaged && !triagePending && (
            <div className="mb-4 space-y-2 rounded-md border border-indigo-200 bg-indigo-50 p-3 text-xs text-indigo-900">
              {firstStep && (
                <div>
                  <span className="font-semibold">First step: </span>
                  {firstStep}
                </div>
              )}
              {similarIssue && (
                <div>
                  <span className="font-semibold">Pattern match: </span>
                  {similarIssue}
                </div>
              )}
            </div>
          )}

          <div className="mb-4 grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                Clinic
              </label>
              <select
                value={clinicId}
                onChange={(e) => setClinicId(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-slate-400 focus:outline-none"
              >
                {clinics.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                Assigned to
              </label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-slate-400 focus:outline-none"
              >
                {MOCK_ASSIGNEES.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-slate-400 focus:outline-none"
              >
                {Object.entries(TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                Severity
              </label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-slate-400 focus:outline-none"
              >
                {["low", "medium", "high", "critical"].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-md bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Create Issue
          </button>
        </form>
      </div>
    </div>
  );
}

export default function IssueTracker({ clinics }) {
  const [issues, setIssues] = useState(() => loadIssues(clinics));
  const [showModal, setShowModal] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(issues));
    } catch {
      // storage unavailable - ignore
    }
  }, [issues]);

  function handleDragEnd(event) {
    const { active, over } = event;
    if (!over) return;
    const targetColumn = over.id;
    if (!COLUMNS.some((c) => c.id === targetColumn)) return;

    setIssues((prev) =>
      prev.map((i) =>
        i.id === active.id ? { ...i, status: targetColumn } : i
      )
    );
  }

  function handleCreate(issue) {
    setIssues((prev) => [issue, ...prev]);
    setShowModal(false);
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
        <div>
          <h1 className="text-sm font-semibold text-slate-900">
            Issue Tracker
          </h1>
          <p className="text-xs text-slate-400">
            Drag cards between columns to update status
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Plus className="h-3.5 w-3.5" />
          New Issue
        </button>
      </div>

      <div className="flex-1 overflow-x-auto overflow-y-hidden p-5">
        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          <div className="flex h-full gap-4">
            {COLUMNS.map((column) => (
              <Column
                key={column.id}
                column={column}
                clinics={clinics}
                issues={issues.filter((i) => i.status === column.id)}
              />
            ))}
          </div>
        </DndContext>
      </div>

      {showModal && (
        <NewIssueModal
          clinics={clinics}
          onClose={() => setShowModal(false)}
          onCreate={handleCreate}
        />
      )}
    </div>
  );
}
