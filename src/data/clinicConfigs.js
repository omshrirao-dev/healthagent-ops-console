export const CLINICS = [
  {
    id: "riverside-family",
    name: "Riverside Family Clinic",
    type: "Primary Care",
    services: [
      "Annual physicals",
      "Sick visits",
      "Vaccinations",
      "Chronic disease management",
      "Pediatric care",
    ],
    payers: ["Aetna", "BCBS", "United Healthcare"],
    hours: "Mon-Fri 8:00 AM - 5:30 PM, Sat 9:00 AM - 1:00 PM",
    escalation_rules: [
      "Patient reports emergency or urgent symptoms",
      "Insurance is out-of-network",
      "Patient expresses frustration more than twice",
      "Request falls outside scheduling, insurance, cancellations, or referrals",
    ],
    scheduling_notes:
      "New patient visits require 30-minute slots. Same-day sick visits held daily until 3:00 PM. Always verify patient name, DOB, and insurance provider before booking.",
    cancellation_policy:
      "Patients may cancel or reschedule up to 24 hours before their appointment with no fee. Cancellations inside 24 hours incur a $25 no-show fee, waived on first occurrence.",
    special_instructions:
      "Pediatric patients under 18 require a guardian's name and phone number on file before scheduling.",
  },
  {
    id: "summit-orthopedics",
    name: "Summit Orthopedics",
    type: "Specialist - Orthopedic Surgery",
    services: [
      "Joint replacement consults",
      "Sports medicine",
      "Fracture care",
      "Post-op follow-up",
      "Physical therapy referrals",
    ],
    payers: ["Aetna", "BCBS", "United Healthcare", "Cigna"],
    hours: "Mon-Fri 7:30 AM - 4:00 PM",
    escalation_rules: [
      "Patient does not have a referral on file",
      "Patient reports acute injury requiring urgent evaluation",
      "Insurance is Medicaid (not accepted)",
      "Patient expresses frustration more than twice",
    ],
    scheduling_notes:
      "Referral from a primary care physician is required for all new patient visits. No Medicaid accepted under any circumstance. Verify patient name, DOB, and insurance provider before booking.",
    cancellation_policy:
      "48-hour notice required for cancellation or reschedule. Late cancellations forfeit the consult slot and require a new referral review before rebooking.",
    special_instructions:
      "Post-op follow-up visits do not require a new referral if within 90 days of surgery date.",
  },
  {
    id: "valley-womens-health",
    name: "Valley Women's Health",
    type: "Specialist - OB-GYN",
    services: [
      "Annual well-woman exams",
      "Prenatal care",
      "Family planning",
      "Menopause management",
      "Ultrasound imaging",
    ],
    payers: ["Aetna", "BCBS", "United Healthcare", "Cigna", "Medicaid", "Medicare"],
    hours: "Mon-Thu 8:00 AM - 6:00 PM, Fri 8:00 AM - 3:00 PM",
    escalation_rules: [
      "Patient reports pregnancy complications or emergency symptoms",
      "Insurance is out-of-network",
      "Patient expresses frustration more than twice",
      "Patient requests services outside scope (non-OB-GYN care)",
    ],
    scheduling_notes:
      "Spanish-speaking staff available Mon-Fri. Prenatal patients should be scheduled in the OB track, not the GYN track. Verify patient name, DOB, and insurance provider before booking.",
    cancellation_policy:
      "24-hour notice required. Prenatal patients past 36 weeks may cancel same-day without fee due to unpredictable symptoms.",
    special_instructions:
      "Offer a Spanish-speaking provider by default when the patient's preferred language is Spanish. Do not schedule GYN-track visits for patients confirmed pregnant.",
  },
];

export const DEFAULT_CLINIC_ID = "riverside-family";

export const GUIDANCE_CATEGORIES = [
  { key: "schedulingRules", label: "Scheduling Rules" },
  { key: "insurancePayerRules", label: "Insurance & Payer Rules" },
  { key: "escalationTriggers", label: "Escalation Triggers" },
  { key: "cancellationPolicy", label: "Cancellation Policy" },
  { key: "specialInstructions", label: "Special Instructions" },
];

export function buildDefaultGuidance(clinic) {
  return {
    schedulingRules: clinic.scheduling_notes ?? "",
    insurancePayerRules: `Accepted payers: ${clinic.payers.join(", ")}. Always verify eligibility before booking - never guess on payer rules.`,
    escalationTriggers: clinic.escalation_rules.join("\n"),
    cancellationPolicy: clinic.cancellation_policy ?? "",
    specialInstructions: clinic.special_instructions ?? "",
  };
}
