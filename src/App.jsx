import { useState } from "react";
import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import AgentSimulator from "./components/AgentSimulator";
import TranscriptAnalyzer from "./components/TranscriptAnalyzer";
import GuidanceEditor from "./components/GuidanceEditor";
import ClinicOnboarding from "./components/ClinicOnboarding";
import IssueTracker from "./components/IssueTracker";
import { CLINICS, DEFAULT_CLINIC_ID } from "./data/clinicConfigs";

export default function App() {
  const [clinics, setClinics] = useState(CLINICS);
  const [activeClinicId, setActiveClinicId] = useState(DEFAULT_CLINIC_ID);
  const [environment, setEnvironment] = useState("SANDBOX");

  const activeClinic =
    clinics.find((c) => c.id === activeClinicId) ?? clinics[0];

  function handleAddClinic(clinic) {
    setClinics((prev) => [...prev, clinic]);
    setActiveClinicId(clinic.id);
  }

  function handleUpdateClinic(id, updates) {
    setClinics((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updates } : c))
    );
  }

  return (
    <Layout
      clinic={activeClinic}
      clinics={clinics}
      onSelectClinic={setActiveClinicId}
      environment={environment}
      setEnvironment={setEnvironment}
    >
      <Routes>
        <Route path="/" element={<AgentSimulator clinic={activeClinic} />} />
        <Route path="/transcript-analyzer" element={<TranscriptAnalyzer />} />
        <Route
          path="/guidance-editor"
          element={
            <GuidanceEditor
              clinics={clinics}
              activeClinicId={activeClinicId}
              onSelectClinic={setActiveClinicId}
              onUpdateClinic={handleUpdateClinic}
            />
          }
        />
        <Route
          path="/clinic-onboarding"
          element={
            <ClinicOnboarding clinics={clinics} onAddClinic={handleAddClinic} />
          }
        />
        <Route
          path="/issue-tracker"
          element={<IssueTracker clinics={clinics} />}
        />
      </Routes>
    </Layout>
  );
}
