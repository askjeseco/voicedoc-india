const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const messageInput = $("#messageInput");
const languageSelect = $("#languageSelect");
const speakBtn = $("#speakBtn");
const speakLabel = $("#speakLabel");
const voiceStatus = $("#voiceStatus");
const analyzeBtn = $("#analyzeBtn");
const errorBox = $("#errorBox");
const fileInput = $("#fileInput");
const fileName = $("#fileName");
const readBtn = $("#readBtn");
const emptyState = $("#emptyState");
const resultContent = $("#resultContent");
const checklistPanel = $("#checklistPanel");
const checklist = $("#checklist");
const progressText = $("#progressText");
const completeMessage = $("#completeMessage");
const mixedNotice = $("#mixedNotice");

let recognition = null;
let lastResult = null;
let listening = false;

const samples = {
  bank: "Your bank says: KYC update is required before 15 December. Please complete the verification through the official bank channel. What does this mean and what should I do?",
  electricity: "Electricity bill reminder: Consumer number 4821. Amount due is 1,240 rupees. Please pay before 10 December to avoid late payment charges. What should I do?",
  school: "School circular: Parents are requested to submit the signed consent form before 12 December. The school event will be held on 18 December at 9:30 AM. Please explain this notice.",
  government: "Government notice: Please submit the requested documents before 20 December to complete your application. Visit the official department office or website if you need clarification."
};

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}

function clearError() {
  errorBox.textContent = "";
  errorBox.classList.add("hidden");
}

async function checkHealth() {
  try {
    const response = await fetch("/api/health");
    const data = await response.json();
    $("#modeBadge").textContent = data.mode;
  } catch {
    $("#modeBadge").textContent = "Local demo";
  }
}

function setListeningState(value) {
  listening = value;
  speakBtn.classList.toggle("recording", value);
  speakLabel.textContent = value ? "Listening…" : "Tap to speak";
  voiceStatus.textContent = value
    ? "Speak clearly. You can mix languages naturally."
    : "Microphone ready";
}

function setupSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    speakBtn.disabled = true;
    voiceStatus.textContent = "Speech recognition is not supported in this browser. You can paste text instead.";
    return;
  }

  recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;

  recognition.onstart = () => setListeningState(true);

  recognition.onresult = (event) => {
    let transcript = "";
    let confidence = 1;

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      transcript += result[0].transcript;
      if (result[0].confidence) confidence = result[0].confidence;
    }

    messageInput.value = transcript.trim();

    if (confidence < 0.55 && transcript.trim()) {
      voiceStatus.textContent = "Some words may have been unclear. Please check the text before explaining.";
    } else {
      voiceStatus.textContent = "Speech captured. Check the text, then explain it.";
    }
  };

  recognition.onerror = (event) => {
    setListeningState(false);
    const messages = {
      "no-speech": "I did not hear anything. Please try again.",
      "audio-capture": "No microphone was detected. You can paste the message instead.",
      "not-allowed": "Microphone permission was blocked. Allow microphone access or paste the message.",
      "network": "Speech recognition needs a connection in this browser. You can paste the message instead."
    };
    voiceStatus.textContent = messages[event.error] || "Speech recognition could not complete. Please try again.";
  };

  recognition.onend = () => setListeningState(false);
}

speakBtn.addEventListener("click", () => {
  clearError();

  if (!recognition) return;

  if (listening) {
    recognition.stop();
    return;
  }

  recognition.lang = languageSelect.value;
  messageInput.focus();

  try {
    recognition.start();
  } catch {
    voiceStatus.textContent = "Please wait a moment and tap again.";
  }
});

languageSelect.addEventListener("change", () => {
  voiceStatus.textContent = `Speech language set to ${languageSelect.options[languageSelect.selectedIndex].text}.`;
});

$$(".sample-btn").forEach((button) => {
  button.addEventListener("click", () => {
    const sample = samples[button.dataset.sample];
    messageInput.value = sample;
    clearError();
    messageInput.focus();
    voiceStatus.textContent = "Demo message loaded. Click Explain this message.";
  });
});

fileInput.addEventListener("change", async () => {
  const file = fileInput.files[0];

  if (!file) {
    fileName.textContent = "No file selected";
    return;
  }

  fileName.textContent = file.name;

  try {
    const text = await file.text();

    if (!text.trim()) {
      showError("The selected document is empty.");
      return;
    }

    messageInput.value = text.slice(0, 12000);
    clearError();
  } catch {
    showError("The document could not be read. Please paste its text instead.");
  }
});

async function analyzeMessage() {
  clearError();
  const text = messageInput.value.trim();

  if (text.length < 4) {
    showError("Please speak, paste a message, or choose a demo example.");
    return;
  }

  analyzeBtn.disabled = true;
  analyzeBtn.textContent = "Explaining…";

  try {
    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        language: languageSelect.value
      })
    });

    const data = await response.json();

    if (!response.ok || !data.ok) {
      throw new Error(data.error || "The message could not be analyzed.");
    }

    renderResult(data);
  } catch (error) {
    showError(error.message || "Something went wrong. Please try again.");
  } finally {
    analyzeBtn.disabled = false;
    analyzeBtn.textContent = "Explain this message";
  }
}

function renderResult(data) {
  lastResult = data;
  emptyState.classList.add("hidden");
  resultContent.classList.remove("hidden");
  checklistPanel.classList.add("hidden");
  readBtn.disabled = false;

  $("#categoryTag").textContent = data.category.replace("_", " ").toUpperCase();
  $("#resultTitle").textContent = data.title;
  $("#deadline").textContent = data.deadline;
  $("#summary").textContent = data.summary;
  $("#note").textContent = data.note;
  $("#interpretedText").textContent = `“${data.interpretedAs}”`;

  const actions = $("#actions");
  actions.innerHTML = "";

  data.actions.forEach((action) => {
    const li = document.createElement("li");
    li.textContent = action;
    actions.appendChild(li);
  });

  if (data.mixedLanguage) {
    mixedNotice.textContent = "Mixed-language input detected. Please confirm the interpretation before continuing.";
    mixedNotice.classList.remove("hidden");
  } else {
    mixedNotice.classList.add("hidden");
  }

  resultContent.scrollIntoView({ behavior: "smooth", block: "start" });
}

$("#yesBtn").addEventListener("click", () => {
  if (!lastResult) return;
  buildChecklist(lastResult.actions);
});

$("#noBtn").addEventListener("click", () => {
  checklistPanel.classList.add("hidden");
  messageInput.focus();
  messageInput.select();
  voiceStatus.textContent = "Please correct the text or speak again.";
});

function buildChecklist(actions) {
  checklist.innerHTML = "";

  actions.forEach((action, index) => {
    const row = document.createElement("div");
    row.className = "check-item";
    row.innerHTML = `
      <input type="checkbox" id="check-${index}" />
      <label for="check-${index}">${escapeHtml(action)}</label>
    `;

    const input = row.querySelector("input");
    input.addEventListener("change", () => {
      row.classList.toggle("done", input.checked);
      updateProgress(actions.length);
    });

    checklist.appendChild(row);
  });

  updateProgress(actions.length);
  completeMessage.classList.add("hidden");
  checklistPanel.classList.remove("hidden");
  checklistPanel.scrollIntoView({ behavior: "smooth", block: "start" });
}

function updateProgress(total) {
  const done = $$("#checklist input:checked").length;
  progressText.textContent = `${done} of ${total} completed`;

  if (done === total && total > 0) {
    completeMessage.classList.remove("hidden");
  } else {
    completeMessage.classList.add("hidden");
  }
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

readBtn.addEventListener("click", () => {
  if (!lastResult || !("speechSynthesis" in window)) {
    voiceStatus.textContent = "Read aloud is not supported in this browser.";
    return;
  }

  window.speechSynthesis.cancel();

  const speechText = [
    lastResult.title,
    lastResult.summary,
    `Deadline: ${lastResult.deadline}.`,
    "What should I do?",
    lastResult.actions.map((item, index) => `${index + 1}. ${item}`).join(" ")
  ].join(" ");

  const utterance = new SpeechSynthesisUtterance(speechText);
  utterance.lang = languageSelect.value;
  utterance.rate = 0.92;

  utterance.onstart = () => {
    readBtn.textContent = "🔊 Reading…";
  };

  utterance.onend = () => {
    readBtn.textContent = "🔊 Read aloud";
  };

  window.speechSynthesis.speak(utterance);
});

analyzeBtn.addEventListener("click", analyzeMessage);

messageInput.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
    analyzeMessage();
  }
});

checkHealth();
setupSpeechRecognition();
