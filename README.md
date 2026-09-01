# HealthAgent Ops Console

An internal dashboard for support engineers managing AI patient-access
agents deployed at healthcare clinics. Built with React, Vite, Tailwind
CSS, and the Anthropic API (Claude).

It gives a support engineer everything they need to test an agent's
behavior, investigate what went wrong on a real call, tune the agent's
guidance safely, onboard a new clinic, and track open issues - without
touching code or a production config file directly.

## How this maps to Shasta Health's workflows

| Console feature | Real workflow it stands in for |
|---|---|
| **Agent Simulator** | Manually testing how the patient-access agent responds to a scenario, with visibility into which rule fired and whether it should have escalated - the debugging step support usually does blind today. |
| **Transcript Analyzer** | Root-causing a bad call after the fact. Instead of re-reading a transcript line by line, the engineer gets a structured diagnosis (guidance vs. config vs. payer data vs. bug) and, in Deep Investigation Mode, a full reasoning trail rather than a single verdict. |
| **Guidance Editor** | The actual place agent behavior gets changed. Edits are tested live against the *unsaved* draft before anything ships, and "Check Impact" is a lightweight pre-deploy review that catches rule conflicts and uncovered edge cases before a support engineer pushes a change that breaks something else. |
| **Clinic Onboarding Wizard** | Standing up a new clinic's agent. Walks through the same information a real onboarding call would collect, generates the agent's guidance document from it, and flags gaps and readiness risk before go-live - not after the first bad support ticket. |
| **Issue Tracker** | The lightweight ops board for tracking agent misbehavior across clinics, with AI auto-triage doing the first-pass classification a human would otherwise do manually. |

## Running it

```bash
npm install
```

Copy the example env file and add your Anthropic API key:

```bash
cp .env.example .env
# then edit .env and set:
# VITE_ANTHROPIC_API_KEY=sk-ant-...
```

Start the dev server:

```bash
npm run dev
```

The app runs fully without a key - every panel renders, sample data
loads, and forms work - but any feature that calls Claude (the
simulator, transcript investigation, guidance testing/impact,
onboarding generation, auto-triage) will show an "unavailable - check
API key" state until `VITE_ANTHROPIC_API_KEY` is set.

> **Note:** This is a client-only app with no backend, so the API key
> ships in the browser bundle (`dangerouslyAllowBrowser: true`). That's
> fine for local/internal use. Before deploying this anywhere public,
> add a thin backend proxy so the key isn't exposed to the browser.

### Build

```bash
npm run build
npm run preview
```

## Tech stack

- React 19 + Vite
- Tailwind CSS v4
- React Router
- `@anthropic-ai/sdk` (`claude-sonnet-4-6`)
- `@dnd-kit/core` for the Issue Tracker kanban board
- `lucide-react` for icons

## Screenshots

<!-- Add screenshots here, e.g.:
![Agent Simulator](docs/screenshots/agent-simulator.png)
![Transcript Analyzer - Deep Investigation Mode](docs/screenshots/transcript-analyzer.png)
![Guidance Editor](docs/screenshots/guidance-editor.png)
![Clinic Onboarding Wizard](docs/screenshots/onboarding-wizard.png)
![Issue Tracker](docs/screenshots/issue-tracker.png)
-->

## Project structure

```
src/
  components/
    Layout.jsx            # Sidebar nav + top bar with clinic switcher
    AgentSimulator.jsx     # Chat + live Agent Internals panel
    TranscriptAnalyzer.jsx # Paste-and-investigate transcript analysis
    GuidanceEditor.jsx     # Edit + live-test + impact-check agent guidance
    ClinicOnboarding.jsx   # 5-step onboarding wizard + risk scorecard
    IssueTracker.jsx       # Kanban board with AI auto-triage
    Skeleton.jsx           # Shared loading-skeleton primitives
  data/
    clinicConfigs.js       # Sample clinic configs + guidance helpers
    sampleTranscripts.js   # Sample transcripts for both analyzer views
  lib/
    claude.js               # All Claude API calls live here
  App.jsx
  main.jsx
```
