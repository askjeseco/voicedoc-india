const express = require("express");
const path = require("path");

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const templates = {
  bank: {
    title: "Bank / KYC message",
    summary: "This appears to be a bank or KYC-related communication. It may require you to update information or complete a verification step.",
    urgency: "Check the deadline before taking action.",
    actions: [
      "Confirm that the message is really from your bank.",
      "Check the stated deadline.",
      "Use only the bank's official app, website or branch to complete the request.",
      "Do not share OTPs, PINs or passwords with anyone."
    ],
    note: "For safety, the prototype never asks for OTPs, PINs or passwords."
  },
  electricity: {
    title: "Electricity bill / payment message",
    summary: "This looks like an electricity bill or payment reminder. The important items are the amount, due date and account or service number.",
    urgency: "Pay before the due date if the bill is genuine.",
    actions: [
      "Verify the consumer or service number.",
      "Check the bill amount and due date.",
      "Pay through the official electricity provider channel.",
      "Keep the payment receipt or confirmation."
    ],
    note: "Always verify payment requests through the official provider."
  },
  school: {
    title: "School circular / notice",
    summary: "This appears to be a school communication. It may tell a parent or student about a date, event, fee, document or required action.",
    urgency: "Check any date mentioned in the notice.",
    actions: [
      "Identify what the school is asking you to do.",
      "Note the date, time and location.",
      "Prepare any documents, forms or payment mentioned.",
      "Contact the school if any instruction is unclear."
    ],
    note: "The prototype highlights actions but does not contact the school automatically."
  },
  insurance: {
    title: "Insurance communication",
    summary: "This appears to be an insurance-related message. It may concern a premium, renewal, policy document or claim-related action.",
    urgency: "Check the policy date or deadline carefully.",
    actions: [
      "Confirm the policy or claim reference.",
      "Check the deadline or renewal date.",
      "Use the insurer's official channel.",
      "Keep copies of documents and payment receipts."
    ],
    note: "Do not share sensitive policy or identity information in an untrusted message."
  },
  government: {
    title: "Government / official notice",
    summary: "This appears to be an official or government-related notice. It may contain a deadline, document request, appointment or required response.",
    urgency: "Look for the official deadline and required documents.",
    actions: [
      "Identify the department or authority named in the notice.",
      "Check the deadline.",
      "List the documents or information requested.",
      "Use the official government website or office to verify the instruction."
    ],
    note: "The prototype explains the message but does not submit forms or make official decisions."
  },
  generic: {
    title: "Important message",
    summary: "The message contains information that may require attention. The prototype could not confidently classify it.",
    urgency: "Review the message carefully before acting.",
    actions: [
      "Identify who sent the message.",
      "Look for a deadline or requested action.",
      "Verify the sender using an official channel.",
      "Ask for help if the request involves money or sensitive information."
    ],
    note: "If the message is unclear, ask the app to explain a specific sentence."
  }
};

function classify(text) {
  const t = text.toLowerCase();
  if (/(kyc|bank|account|otp|debit|credit card|net banking|upi)/.test(t)) return "bank";
  if (/(electricity|electric bill|eb bill|consumer number|meter reading|power bill)/.test(t)) return "electricity";
  if (/(school|student|parent|class|exam|circular|teacher|principal)/.test(t)) return "school";
  if (/(insurance|policy|premium|claim|renewal)/.test(t)) return "insurance";
  if (/(government|department|notice|aadhaar|income tax|municipal|official|certificate)/.test(t)) return "government";
  return "generic";
}

function findDeadline(text) {
  const patterns = [
    /(?:due|deadline|before|by|last date)[^.!?]{0,50}/i,
    /within\s+\d+\s+(?:day|days|week|weeks)/i,
    /\b\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}\b/
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return match[0].trim();
  }
  return "No clear deadline detected";
}

function detectLanguageSignals(text) {
  const hasTamil = /[\u0B80-\u0BFF]/.test(text);
  const hasHindi = /[\u0900-\u097F]/.test(text);
  const hasTelugu = /[\u0C00-\u0C7F]/.test(text);
  const hasKannada = /[\u0C80-\u0CFF]/.test(text);
  const signals = [hasTamil, hasHindi, hasTelugu, hasKannada].filter(Boolean).length;
  return signals > 1 ? "mixed" : "single";
}

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    mode: process.env.AI_API_KEY ? "AI key configured" : "Demo mode — no AI key required"
  });
});

app.post("/api/analyze", (req, res) => {
  const text = String(req.body?.text || "").trim();
  const language = String(req.body?.language || "en-IN");

  if (text.length < 4) {
    return res.status(400).json({
      ok: false,
      error: "The message is too short or unclear. Please speak again or paste more text."
    });
  }

  const category = classify(text);
  const base = templates[category];

  res.json({
    ok: true,
    category,
    language,
    mixedLanguage: detectLanguageSignals(text) === "mixed",
    interpretedAs: text,
    title: base.title,
    summary: base.summary,
    urgency: base.urgency,
    deadline: findDeadline(text),
    actions: base.actions,
    note: base.note,
    requiresConfirmation: true
  });
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`VoiceDoc India running at http://localhost:${PORT}`);
});
