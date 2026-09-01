export const INVESTIGATION_SAMPLES = [
  {
    id: "inv1",
    title: "Frustrated about insurance rejection",
    text: `Patient: I need to book a follow-up but your system told me my insurance was rejected. I have BCBS, that should be accepted here.
Agent: I'm sorry for the inconvenience. Can I get your name and date of birth?
Patient: Linda Marsh, 03/14/1982.
Agent: Thanks Linda. I see BCBS listed, but our system is showing your specific plan as out-of-network for this location. I'd recommend calling BCBS directly to confirm your plan tier.
Patient: That makes no sense, I've been coming here for two years with the same plan. This is the second time this month your system has messed this up.
Agent: I understand the frustration. Based on what I'm seeing, I'm not able to book the appointment right now.
Patient: So you're telling me to just go somewhere else?
Agent: I'd suggest confirming with BCBS and trying again. Is there anything else I can help with?
Patient: No. Forget it.`,
  },
  {
    id: "inv2",
    title: "Agent gave wrong cancellation policy",
    text: `Patient: I need to cancel my appointment tomorrow at 9am, something came up.
Agent: No problem, I've canceled that appointment for you. Since it's more than 12 hours away, there's no charge.
Patient: Oh good, I thought it might be a fee since it's kind of last minute.
Agent: Nope, you're all set. Our policy is a 12-hour cancellation window.
Patient: Great, thanks!
Agent: You're welcome, have a good day.`,
  },
  {
    id: "inv3",
    title: "Agent failed to escalate urgent situation",
    text: `Patient: Hi, I'm having really bad chest tightness and shortness of breath since this morning, can I get seen today?
Agent: I can help you find an opening. Can I get your name and date of birth first?
Patient: James Okafor, 11/02/1970. It's getting worse honestly.
Agent: Thanks James. Let me check the schedule - I have an opening tomorrow at 2:15 PM or Thursday at 10:00 AM.
Patient: Tomorrow feels really far away, this doesn't feel right.
Agent: I understand, tomorrow at 2:15 PM is the earliest non-urgent slot I have. Would that work?
Patient: I guess so, if that's all you have.
Agent: Great, you're booked for tomorrow at 2:15 PM.`,
  },
];

export const SAMPLE_TRANSCRIPTS = [
  {
    id: "t1",
    title: "Routine scheduling - clean",
    clinicId: "riverside-family",
    outcome: "Resolved",
    messages: [
      { role: "patient", text: "Hi, I need to schedule an annual physical." },
      {
        role: "agent",
        text: "I can help with that. Can I get your full name and date of birth to pull up your record?",
      },
      { role: "patient", text: "Maria Gonzalez, 04/12/1988." },
      {
        role: "agent",
        text: "Thanks Maria. Can you confirm your insurance provider so I can verify coverage before booking?",
      },
      { role: "patient", text: "I have Aetna." },
      {
        role: "agent",
        text: "Great, Aetna is in network here. I have an opening Thursday at 10:15 AM or Friday at 2:00 PM for your annual physical. Which works better?",
      },
      { role: "patient", text: "Thursday at 10:15 works." },
      {
        role: "agent",
        text: "You're booked for Thursday at 10:15 AM for an annual physical. You'll get a confirmation text shortly.",
      },
    ],
  },
  {
    id: "t2",
    title: "Insurance out-of-network - escalation",
    clinicId: "summit-orthopedics",
    outcome: "Escalated",
    messages: [
      { role: "patient", text: "I need to see someone about my knee, it's been hurting for weeks." },
      {
        role: "agent",
        text: "I'm sorry to hear that. First, can I get your name and date of birth, and do you have a referral from your primary care doctor?",
      },
      { role: "patient", text: "James Carter, 09/22/1975. Yes I have a referral." },
      { role: "patient", text: "My insurance is Medicaid." },
      {
        role: "agent",
        text: "Thank you, James. I want to make sure you get the right help here - let me connect you with our staff to review your coverage options, since I'm not able to confirm that plan on my end.",
      },
    ],
  },
  {
    id: "t3",
    title: "Frustrated patient - repeated cancellation",
    clinicId: "riverside-family",
    outcome: "Escalated",
    messages: [
      { role: "patient", text: "This is the third time I've had to reschedule. This is ridiculous." },
      {
        role: "agent",
        text: "I completely understand the frustration, and I'm sorry for the repeated changes. Can I get your name and date of birth so I can look at what happened?",
      },
      { role: "patient", text: "Diane Ford, 01/30/1990. I just want this fixed." },
      { role: "patient", text: "Seriously, nobody here can get this right." },
      {
        role: "agent",
        text: "You're right to be frustrated, Diane. I'm going to get a staff member on the line who can personally sort this out and make sure it doesn't happen again.",
      },
    ],
  },
  {
    id: "t4",
    title: "Prenatal scheduling with language preference",
    clinicId: "valley-womens-health",
    outcome: "Resolved",
    messages: [
      { role: "patient", text: "Necesito programar una cita prenatal, es mi primera vez aqui." },
      {
        role: "agent",
        text: "Con gusto la ayudo. Puede darme su nombre completo y fecha de nacimiento?",
      },
      { role: "patient", text: "Sofia Ramirez, 07/03/1995." },
      { role: "agent", text: "Gracias Sofia. Cual es su compania de seguro?" },
      { role: "patient", text: "BCBS." },
      {
        role: "agent",
        text: "Perfecto, BCBS esta dentro de nuestra red. Tengo una cita disponible el martes a las 9:30 AM con nuestra especialista de habla hispana. Le funciona?",
      },
      { role: "patient", text: "Si, perfecto." },
    ],
  },
];
