import { useState } from "react";
import { NavLink } from "react-router-dom";
import {
  MessageSquare,
  FileSearch,
  FileEdit,
  Building2,
  ListChecks,
  Activity,
  Menu,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { to: "/", label: "Agent Simulator", icon: MessageSquare },
  { to: "/transcript-analyzer", label: "Transcript Analyzer", icon: FileSearch },
  { to: "/guidance-editor", label: "Guidance Editor", icon: FileEdit },
  { to: "/clinic-onboarding", label: "Clinic Onboarding", icon: Building2 },
  { to: "/issue-tracker", label: "Issue Tracker", icon: ListChecks },
];

function SidebarContent({ onNavigate }) {
  return (
    <>
      <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4">
        <div className="flex h-7 w-7 items-center justify-center rounded bg-slate-900">
          <Activity className="h-4 w-4 text-white" strokeWidth={2.25} />
        </div>
        <div>
          <div className="text-sm font-semibold leading-tight text-slate-900">
            HealthAgent
          </div>
          <div className="text-[11px] font-medium leading-tight text-slate-400">
            Ops Console
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 px-2 py-3">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-slate-100 text-slate-900"
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
              }`
            }
          >
            <Icon className="h-4 w-4" strokeWidth={2} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-200 px-4 py-3 text-[11px] text-slate-400">
        HealthAgent Ops Console
      </div>
    </>
  );
}

export default function Layout({
  clinic,
  clinics,
  onSelectClinic,
  environment,
  setEnvironment,
  children,
}) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 text-slate-900">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <SidebarContent />
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative flex h-full w-64 flex-col bg-white shadow-xl">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="absolute right-3 top-4 text-slate-400 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={() => setMobileNavOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 lg:px-6">
          <div className="flex min-w-0 items-center gap-2 lg:gap-2.5">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="shrink-0 rounded-md p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <select
              value={clinic.id}
              onChange={(e) => onSelectClinic(e.target.value)}
              className="min-w-0 max-w-[9rem] rounded-md border border-slate-200 bg-white px-2 py-1 text-sm font-semibold text-slate-900 focus:border-slate-400 focus:outline-none sm:max-w-none"
            >
              {clinics.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <span className="hidden truncate text-xs text-slate-400 sm:inline">
              {clinic.type}
            </span>
          </div>

          <button
            type="button"
            onClick={() =>
              setEnvironment(environment === "PROD" ? "SANDBOX" : "PROD")
            }
            className={`shrink-0 rounded px-2.5 py-1 text-[11px] font-semibold tracking-wide ${
              environment === "PROD"
                ? "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200"
                : "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200"
            }`}
            title="Click to toggle environment"
          >
            {environment}
          </button>
        </header>

        <main className="flex-1 overflow-hidden">{children}</main>
      </div>
    </div>
  );
}
