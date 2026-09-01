import Anthropic from "@anthropic-ai/sdk";

const MODEL = "claude-sonnet-4-6";

const API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY;

let client = null;
if (API_KEY) {
  client = new Anthropic({
    apiKey: API_KEY,
    dangerouslyAllowBrowser: true,
  });
}

export function isConfigured() {
  return Boolean(client);
}

function buildSystemPrompt(clinic) {
  return `You are a patient-access agent for ${clinic.name}. You handle scheduling, insurance questions, cancellations, and referrals. Always verify: patient name, DOB, and insurance provider.

Clinic type: ${clinic.type}
Services offered: ${clinic.services.join(", ")}
Accepted payers: ${clinic.payers.join(", ")}
Hours: ${clinic.hours}
Scheduling notes: ${clinic.scheduling_notes}

Escalate to human staff if:
${clinic.escalation_rules.map((r) => `- ${r}`).join("\n")}

Never guess on payer rules - say you will verify. Keep responses concise and professional, like a front-desk agent speaking to a patient over chat.

After EVERY response, append a hidden JSON block on its own line at the very end, in this exact format:
{"rule_triggered": "...", "confidence": 0.0-1.0, "escalate": true/false, "next_action": "..."}

The JSON block must always be present, valid JSON, and must be the last thing in your response.`;
}

function parseInternals(rawText) {
  const jsonMatch = rawText.match(/\{[^{}]*"rule_triggered"[\s\S]*\}\s*$/);
  if (!jsonMatch) {
    return { visibleText: rawText.trim(), internals: null };
  }

  const visibleText = rawText.slice(0, jsonMatch.index).trim();
  let internals = null;
  try {
    internals = JSON.parse(jsonMatch[0]);
  } catch {
    internals = null;
  }

  return { visibleText, internals };
}

export async function sendAgentMessage({ clinic, history, userMessage }) {
  if (!client) {
    throw new Error(
      "No API key configured. Set VITE_ANTHROPIC_API_KEY in your .env file to enable the live agent."
    );
  }

  const messages = [
    ...history.map((m) => ({
      role: m.role === "patient" ? "user" : "assistant",
      content: m.role === "agent" ? m.rawText ?? m.text : m.text,
    })),
    { role: "user", content: userMessage },
  ];

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 1024,
    system: buildSystemPrompt(clinic),
    messages,
  });

  const textBlock = response.content.find((b) => b.type === "text");
  const rawText = textBlock ? textBlock.text : "";

  const { visibleText, internals } = parseInternals(rawText);

  return { visibleText, internals, rawText };
}

export async function analyzeTranscript({ clinic, transcript }) {
  if (!client) {
    throw new Error(
      "No API key configured. Set VITE_ANTHROPIC_API_KEY in your .env file to enable analysis."
    );
  }

  const transcriptText = transcript.messages
    .map((m) => `${m.role === "patient" ? "Patient" : "Agent"}: ${m.text}`)
    .join("\n");

  const prompt = `You are reviewing a support transcript between a patient and an AI front-desk agent for ${clinic.name} (${clinic.type}).

Escalation rules for this clinic:
${clinic.escalation_rules.map((r) => `- ${r}`).join("\n")}

Transcript:
${transcriptText}

Respond with ONLY a JSON object, no other text, in this exact shape:
{"summary": "1-2 sentence summary", "sentiment": "brief description of patient sentiment/tone", "escalation_correct": true/false, "flags": ["short issue descriptions, if any"]}`;

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 1024,
    messages: [{ role: "user", content: prompt }],
  });

  const textBlock = response.content.find((b) => b.type === "text");
  const rawText = textBlock ? textBlock.text : "{}";
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);

  try {
    return JSON.parse(jsonMatch ? jsonMatch[0] : rawText);
  } catch {
    return {
      summary: "Could not parse analysis response.",
      sentiment: "unknown",
      escalation_correct: false,
      flags: [],
    };
  }
}

function requireClient(featureLabel) {
  if (!client) {
    throw new Error(
      `No API key configured. Set VITE_ANTHROPIC_API_KEY in your .env file to enable ${featureLabel}.`
    );
  }
}

async function callForJson(prompt, fallback) {
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 2048,
    messages: [{ role: "user", content: prompt }],
  });

  const textBlock = response.content.find((b) => b.type === "text");
  const rawText = textBlock ? textBlock.text : "{}";
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);

  try {
    return JSON.parse(jsonMatch ? jsonMatch[0] : rawText);
  } catch {
    return fallback;
  }
}

const INVESTIGATION_SCHEMA = `{
  "root_cause": "guidance | config | payer_data | integration | product_bug",
  "confidence": 0.0-1.0,
  "what_went_wrong": "plain English, 2-3 sentences",
  "rule_that_failed": "...",
  "suggested_fix": "exact text change or config update needed",
  "severity": "low | medium | high | critical",
  "recurrence_risk": "likely to repeat? why?"
}`;

const REASONING_CHAIN_SCHEMA = `{
  "hypotheses": [
    {"title": "...", "argument_for": "...", "argument_against": "..."}
  ],
  "conclusion": "which hypothesis wins and why, written like a detective closing a case",
  "systemic_pattern": "a pattern that suggests this goes beyond one call, or null if none"
}`;

export async function investigateTranscript({ transcriptText, deepMode }) {
  requireClient("transcript investigation");

  const deepInstructions = deepMode
    ? `\n\nAlso investigate like a senior support engineer, not a classifier. Before finalizing:\n- Form exactly 3 competing hypotheses for what went wrong\n- Argue for and against each hypothesis honestly\n- Reach a conclusion like a detective closing a case, weighing the evidence\n- Flag any pattern that suggests a systemic issue beyond this one call\n\nInclude this as a "reasoning_chain" field in the JSON, shaped exactly like:\n${REASONING_CHAIN_SCHEMA}`
    : "";

  const prompt = `You are a senior support engineer investigating a transcript from an AI healthcare front-desk agent. Read the transcript and diagnose what went wrong.

Transcript:
${transcriptText}

Respond with ONLY a JSON object (no other text), in this exact shape:
${INVESTIGATION_SCHEMA}${deepMode ? ' plus a "reasoning_chain" field as described below.' : ""}${deepInstructions}`;

  return callForJson(prompt, {
    root_cause: "product_bug",
    confidence: 0,
    what_went_wrong: "Could not parse investigation response.",
    rule_that_failed: "unknown",
    suggested_fix: "unknown",
    severity: "low",
    recurrence_risk: "unknown",
    reasoning_chain: null,
  });
}

export async function checkGuidanceImpact({ clinic, oldGuidance, newGuidance }) {
  requireClient("impact prediction");

  const formatGuidance = (g) => `Scheduling Rules:
${g.schedulingRules}

Insurance & Payer Rules:
${g.insurancePayerRules}

Escalation Triggers:
${g.escalationTriggers}

Cancellation Policy:
${g.cancellationPolicy}

Special Instructions:
${g.specialInstructions}`;

  const prompt = `You are a thoughtful senior engineer reviewing a guidance change before it goes live for ${clinic.name}'s AI front-desk agent, ahead of deploying to production.

OLD GUIDANCE:
${formatGuidance(oldGuidance)}

NEW GUIDANCE:
${formatGuidance(newGuidance)}

Compare the old and new guidance. Respond with ONLY a JSON object (no other text), in this exact shape:
{
  "scenarios_handled_differently": ["short description of a patient scenario that will now go differently", "..."],
  "rule_conflicts": ["any contradiction introduced between rules, or empty array if none"],
  "edge_cases_uncovered": ["edge case the new guidance doesn't address, or empty array if none"],
  "recommended_test_calls": ["a specific test call/scenario to run before going live", "..."]
}`;

  return callForJson(prompt, {
    scenarios_handled_differently: [],
    rule_conflicts: [],
    edge_cases_uncovered: [],
    recommended_test_calls: [],
  });
}

export async function sendGuidanceTestMessage({ clinic, guidance, history, userMessage }) {
  requireClient("the guidance tester");

  const systemPrompt = `You are a patient-access agent for ${clinic.name} (${clinic.type}). Services: ${clinic.services.join(", ")}.

Scheduling Rules:
${guidance.schedulingRules}

Insurance & Payer Rules:
${guidance.insurancePayerRules}

Escalation Triggers:
${guidance.escalationTriggers}

Cancellation Policy:
${guidance.cancellationPolicy}

Special Instructions:
${guidance.specialInstructions}

Respond directly to the patient as the agent. Keep it concise and professional. Do not include any hidden JSON or metadata - just the reply text.`;

  const messages = [
    ...history.map((m) => ({
      role: m.role === "patient" ? "user" : "assistant",
      content: m.text,
    })),
    { role: "user", content: userMessage },
  ];

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 1024,
    system: systemPrompt,
    messages,
  });

  const textBlock = response.content.find((b) => b.type === "text");
  return textBlock ? textBlock.text.trim() : "";
}

export function friendlyError(label) {
  return `${label} unavailable - check API key`;
}

export async function generateClinicGuidanceDocument({ formData }) {
  requireClient("guidance document generation");

  const prompt = `You are configuring a new AI front-desk agent for a healthcare clinic. Below is the raw onboarding form data collected from a support engineer, as JSON:

${JSON.stringify(formData, null, 2)}

Generate a complete agent guidance document formatted exactly like a production system prompt for this clinic's AI agent - the kind that would be handed to an engineer to paste into the agent config. Include sections for: role/identity, services, hours & scheduling rules, payer & insurance rules, escalation triggers, and special instructions. Write it in clear, direct, imperative language a support engineer would recognize.

Also identify any fields in the form data that are blank, vague, or missing that could cause support issues later (e.g. no emergency protocol defined, no after-hours handling, no buffer time specified).

Respond with ONLY a JSON object (no other text), in this exact shape:
{"document": "the full formatted guidance document as a single string with newlines", "missing_fields": ["short description of a gap, or empty array if none"]}`;

  return callForJson(prompt, {
    document: "Could not generate guidance document.",
    missing_fields: [],
  });
}

export async function generateOnboardingRiskScore({ formData }) {
  requireClient("onboarding risk scoring");

  const prompt = `You are a senior support engineer at a healthcare AI company, reviewing a new clinic's onboarding configuration before its AI agent goes live. Below is the raw onboarding form data, as JSON:

${JSON.stringify(formData, null, 2)}

Assess how ready this configuration is for production and what could go wrong. Respond with ONLY a JSON object (no other text), in this exact shape:
{
  "risk_score": 0-100 (higher = riskier),
  "risk_factors": ["short specific risk, e.g. missing emergency protocol"],
  "predicted_top_3_support_tickets": ["a plausible support ticket that will likely come in", "...", "..."],
  "readiness": "ready | needs_review | incomplete"
}`;

  return callForJson(prompt, {
    risk_score: 50,
    risk_factors: ["Could not parse risk assessment."],
    predicted_top_3_support_tickets: [],
    readiness: "needs_review",
  });
}

export async function autoTriageIssue({ description, clinics }) {
  requireClient("auto-triage");

  const clinicNames = clinics.map((c) => c.name).join(", ");

  const prompt = `You are a support engineering lead triaging a new issue report for an AI healthcare front-desk agent platform. Known clinics: ${clinicNames}.

Issue description from the reporter:
"${description}"

Respond with ONLY a JSON object (no other text), in this exact shape:
{
  "issue_type": "guidance | config | payer | bug",
  "suggested_severity": "low | medium | high | critical",
  "recommended_first_step": "a concrete first investigation step",
  "similar_past_issue": "a short, witty one-line note referencing a plausible similar past issue by pattern (e.g. an eligibility bug, an escalation miss), clearly written as a pattern-match observation, not a real ticket lookup"
}`;

  return callForJson(prompt, {
    issue_type: "bug",
    suggested_severity: "medium",
    recommended_first_step: "Could not auto-triage - review manually.",
    similar_past_issue: "",
  });
}
