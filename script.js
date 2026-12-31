"use strict";

const EXAMPLE_ECOM =
  "I need a modern e-commerce website for my clothing business. It should have product listings and a shopping cart. Complete it ASAP.";
const EXAMPLE_QUICK_WEB = "Build a modern website quickly";

const VAGUE_TERMS = [
  { word: "modern", field: "Visual style", reason: "Visual style is subjective — no reference sites or colours stated." },
  { word: "attractive", field: "Visual style", reason: "No concrete design direction or layout examples provided." },
  { word: "simple", field: "Complexity", reason: "Unclear which pages or features should be included or left out." },
  { word: "user-friendly", field: "Usability", reason: "No specific accessibility or user-flow criteria defined." },
  { word: "asap", field: "Deadline", reason: "Exact delivery date is not provided." },
  { word: "quickly", field: "Timeline", reason: "Exact deadline or target launch date is not provided." },
  { word: "fast", field: "Timeline", reason: "No measurable target date or speed requirement stated." },
  { word: "nice", field: "Visual style", reason: "Subjective wording — needs design examples." },
  { word: "clean", field: "Visual style", reason: "Subjective wording — needs layout or colour preferences." }
];

const DELIVERABLE_PATTERNS = [
  { regex: /\be-?commerce\s+website\b/i, field: "Deliverable", label: "E-commerce website", question: null },
  { regex: /\bwebsite\b/i, field: "Deliverable", label: "Website", question: null },
  { regex: /\bmobile\s+app\b/i, field: "Deliverable", label: "Mobile app", question: null },
  { regex: /\bproduct\s+listings?\b/i, field: "Feature", label: "Product listings", question: null },
  { regex: /\bshopping\s+cart\b/i, field: "Feature", label: "Shopping cart", question: null },
  { regex: /\blogin(\s+page)?\b/i, field: "Feature", label: "Login page", question: null },
  { regex: /\bcontact\s+form\b/i, field: "Feature", label: "Contact form", question: null },
  { regex: /\bbooking\b/i, field: "Feature", label: "Booking system", question: null },
  { regex: /\bpayment\b|\bcheckout\b|\bstripe\b|\bpaypal\b/i, field: "Payment gateway", label: "Payment integration", question: null },
  { regex: /\bblog\b/i, field: "Feature", label: "Blog", question: null },
  { regex: /\bdashboard\b/i, field: "Feature", label: "Dashboard", question: null }
];

// DOM elements
const requestInput = document.getElementById("client-request-input");
const analyseBtn = document.getElementById("analyse-btn");
const analyseBtnText = document.getElementById("analyse-btn-text");
const resetBtn = document.getElementById("reset-btn");
const loadEcomBtn = document.getElementById("load-ecom-btn");
const loadWebBtn = document.getElementById("load-web-btn");

const highlightedRequestEl = document.getElementById("highlighted-request");
const vagueCountPill = document.getElementById("vague-count-pill");
const countConfirmedEl = document.getElementById("count-confirmed");
const countUnclearEl = document.getElementById("count-unclear");
const countMissingEl = document.getElementById("count-missing");

const reviewList = document.getElementById("review-list");
const briefForm = document.getElementById("brief-form");
const deliverablesChecklist = document.getElementById("deliverables-checklist");
const questionsList = document.getElementById("questions-list");

const copyBriefBtn = document.getElementById("copy-brief-btn");
const downloadBriefBtn = document.getElementById("download-brief-btn");
const copyQuestionsBtn = document.getElementById("copy-questions-btn");
const toastEl = document.getElementById("toast");

let toastTimer = null;

function showToast(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 2400);
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Highlight vague words inline in the original request text.
 */
function renderHighlightedRequest(text) {
  if (!text.trim()) {
    highlightedRequestEl.innerHTML = `<span style="color: var(--text-light); font-style: italic;">No request entered yet.</span>`;
    vagueCountPill.textContent = "0 vague words";
    return;
  }

  const wordsRegex = new RegExp(`\\b(${VAGUE_TERMS.map((t) => t.word).join("|")})\\b`, "gi");
  let matchCount = 0;

  const safeHtml = escapeHtml(text).replace(wordsRegex, (match) => {
    matchCount += 1;
    return `<span class="vague-chip" title="Vague term — needs clarification">${match}</span>`;
  });

  highlightedRequestEl.innerHTML = safeHtml;
  vagueCountPill.textContent = `${matchCount} vague ${matchCount === 1 ? "word" : "words"}`;
}

/**
 * Analyse client request using rule-based extraction (never inventing requirements).
 */
function analyseText(text) {
  const items = [];
  const confirmedDeliverables = [];
  const lower = text.toLowerCase();

  // 1. Extract explicit deliverables & features
  const hasEcommerce = /\be-?commerce\s+website\b/i.test(text);
  DELIVERABLE_PATTERNS.forEach((pattern) => {
    if (pattern.field === "Deliverable" && pattern.label === "Website" && hasEcommerce) {
      return; // Avoid duplicate "Website" if "E-commerce website" matched
    }
    const match = text.match(pattern.regex);
    if (match) {
      items.push({
        field: pattern.field,
        label: "Confirmed",
        quote: match[0],
        detail: pattern.label
      });
      confirmedDeliverables.push(pattern.label);
    }
  });

  // 2. Identify vague words (Unclear)
  const foundVagueFields = new Set();
  VAGUE_TERMS.forEach((term) => {
    const regex = new RegExp(`\\b${term.word}\\b`, "i");
    const match = text.match(regex);
    if (match) {
      foundVagueFields.add(term.field);
      items.push({
        field: term.field,
        label: "Unclear",
        quote: match[0],
        detail: term.reason
      });
    }
  });

  // 3. Check for missing essential decisions
  const hasPageCount = /\b\d+\s+pages?\b|\b(one|two|three|four|five|six|single)\s+page\b/i.test(text);
  if (!hasPageCount) {
    items.push({ field: "Page count", label: "Missing", quote: "", detail: "Number of pages not stated" });
  }

  const hasPayment = /\bpayment\b|\bcheckout\b|\bstripe\b|\bpaypal\b/i.test(text);
  if (hasEcommerce && !hasPayment) {
    items.push({ field: "Payment gateway", label: "Missing", quote: "", detail: "Payment methods not stated" });
  } else if (!hasEcommerce && confirmedDeliverables.length <= 1 && !/\bfeature|cart|login|form|booking\b/i.test(lower)) {
    items.push({ field: "Features", label: "Missing", quote: "", detail: "Key features not stated" });
  }

  const hasDeadline = /\b\d{1,2}[\/\-]\d{1,2}|\bjan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec\b|\bnext\s+week\b|\bby\s+friday\b/i.test(text);
  if (!hasDeadline && !foundVagueFields.has("Deadline") && !foundVagueFields.has("Timeline")) {
    items.push({ field: "Deadline", label: "Missing", quote: "", detail: "Delivery date not stated" });
  }

  const hasContentOwner = /\b(i will provide|we have|client provides|copy|images|photos|content)\b/i.test(text);
  if (!hasContentOwner) {
    items.push({ field: "Content owner", label: "Missing", quote: "", detail: "Who provides text & images not stated" });
  }

  // 4. Build structured brief fields (only Confirmed; unresolved = To be confirmed)
  const confirmedSummary = confirmedDeliverables.length > 0 ? confirmedDeliverables.join(", ") : "To be confirmed";
  const overviewText = hasEcommerce
    ? "E-commerce website (details to be confirmed)"
    : confirmedDeliverables.length > 0
      ? `${confirmedDeliverables[0]} project`
      : "To be confirmed";

  const briefFields = [
    { key: "Project overview", value: overviewText },
    { key: "Confirmed requirements", value: confirmedSummary },
    { key: "Features & deliverables", value: confirmedDeliverables.filter((d) => d !== "Website" && d !== "E-commerce website").join(", ") || "To be confirmed" },
    { key: "Project constraints", value: hasDeadline ? "Stated in request" : "To be confirmed (deadline unclear/missing)" },
    { key: "Responsibilities", value: hasContentOwner ? "Stated in request" : "To be confirmed (content owner)" },
    { key: "Missing information", value: items.filter((i) => i.label === "Missing").map((i) => i.field).join(", ") || "None" }
  ];

  // 5. Generate prioritised client questions (max 5)
  const questions = [];
  if (!hasPageCount) questions.push("How many pages do you need (e.g., Home, Shop, About, Contact)?");
  if (hasEcommerce && !hasPayment) {
    questions.push("Which payment methods or gateways should be supported (e.g., Stripe, PayPal, cards)?");
  } else if (confirmedDeliverables.length <= 1) {
    questions.push("What must visitors be able to do on the site (key features)?");
  }
  questions.push("What is your expected delivery date?");
  if (!hasContentOwner) questions.push("Who will provide the text, product descriptions, and images?");
  if (foundVagueFields.has("Visual style")) {
    questions.push("Could you share two or three websites or colour schemes you like?");
  }

  return {
    items,
    briefFields,
    deliverables: confirmedDeliverables,
    questions: questions.slice(0, 5)
  };
}

function renderReview(items) {
  reviewList.innerHTML = "";

  if (!items || items.length === 0) {
    reviewList.innerHTML = `<div class="empty-state">Paste a client request and click <strong>Analyse request</strong> to see requirements.</div>`;
    countConfirmedEl.textContent = "0";
    countUnclearEl.textContent = "0";
    countMissingEl.textContent = "0";
    return;
  }

  let confirmed = 0;
  let unclear = 0;
  let missing = 0;

  items.forEach((item) => {
    const row = document.createElement("div");
    row.className = "review-row";
    row.setAttribute("role", "listitem");

    const badge = document.createElement("span");
    const key = item.label.toLowerCase();
    badge.className = `status-badge status-badge--${key}`;
    badge.textContent = item.label;

    if (key === "confirmed") confirmed += 1;
    if (key === "unclear") unclear += 1;
    if (key === "missing") missing += 1;

    const field = document.createElement("span");
    field.className = "review-field";
    field.textContent = item.field;

    const quote = document.createElement("span");
    if (item.label === "Unclear") {
      quote.className = "review-quote";
      quote.textContent = `"${item.quote}" — ${item.detail}`;
    } else if (item.quote) {
      quote.className = "review-quote";
      quote.textContent = `"${item.quote}"`;
    } else {
      quote.className = "review-quote review-quote--missing";
      quote.textContent = item.detail || "not stated";
    }

    row.appendChild(badge);
    row.appendChild(field);
    row.appendChild(quote);
    reviewList.appendChild(row);
  });

  countConfirmedEl.textContent = String(confirmed);
  countUnclearEl.textContent = String(unclear);
  countMissingEl.textContent = String(missing);
}

function renderBrief(fields) {
  briefForm.innerHTML = "";

  fields.forEach((entry, index) => {
    const row = document.createElement("div");
    row.className = "brief-row";

    const label = document.createElement("label");
    label.className = "brief-label";
    label.setAttribute("for", `brief-field-${index}`);
    label.textContent = entry.key;

    const input = document.createElement("input");
    input.type = "text";
    input.id = `brief-field-${index}`;
    input.className = "brief-input";
    input.dataset.fieldKey = entry.key;
    input.value = entry.value;

    if (entry.value.startsWith("To be confirmed")) {
      input.classList.add("brief-input--tbc");
    }

    input.addEventListener("input", () => {
      if (input.value.trim().startsWith("To be confirmed") || input.value.trim() === "") {
        input.classList.add("brief-input--tbc");
      } else {
        input.classList.remove("brief-input--tbc");
      }
    });

    row.appendChild(label);
    row.appendChild(input);
    briefForm.appendChild(row);
  });
}

function renderChecklist(deliverables) {
  deliverablesChecklist.innerHTML = "";

  if (!deliverables || deliverables.length === 0) {
    deliverablesChecklist.innerHTML = `<li class="empty-state">Confirmed deliverables will appear here as a checklist.</li>`;
    return;
  }

  deliverables.forEach((item, idx) => {
    const li = document.createElement("li");
    li.className = "checklist-item";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.id = `chk-${idx}`;
    checkbox.addEventListener("change", () => {
      li.classList.toggle("checklist-item--done", checkbox.checked);
    });

    const label = document.createElement("label");
    label.setAttribute("for", `chk-${idx}`);
    label.style.cursor = "pointer";
    label.innerHTML = `<span>${escapeHtml(item)}</span>`;

    li.appendChild(checkbox);
    li.appendChild(label);
    deliverablesChecklist.appendChild(li);
  });
}

function renderQuestions(questions) {
  questionsList.innerHTML = "";

  if (!questions || questions.length === 0) {
    questionsList.innerHTML = `<div class="empty-state">Clarification questions will appear here after analysis.</div>`;
    return;
  }

  questions.forEach((q) => {
    const li = document.createElement("li");
    li.textContent = q;
    questionsList.appendChild(li);
  });
}

function runAnalysis(immediate = false) {
  const text = requestInput.value.trim();
  if (!text) {
    showToast("Please paste a client project request first.");
    requestInput.focus();
    return;
  }

  const execute = () => {
    renderHighlightedRequest(text);
    const result = analyseText(text);
    renderReview(result.items);
    renderBrief(result.briefFields);
    renderChecklist(result.deliverables);
    renderQuestions(result.questions);
    analyseBtnText.textContent = "Analyse request";
    analyseBtn.disabled = false;
  };

  if (immediate) {
    execute();
    return;
  }

  analyseBtnText.textContent = "Analysing...";
  analyseBtn.disabled = true;
  setTimeout(execute, 260);
}

function resetAll() {
  requestInput.value = "";
  renderHighlightedRequest("");
  renderReview([]);
  renderBrief([
    { key: "Project overview", value: "To be confirmed" },
    { key: "Confirmed requirements", value: "To be confirmed" },
    { key: "Features & deliverables", value: "To be confirmed" },
    { key: "Project constraints", value: "To be confirmed" },
    { key: "Responsibilities", value: "To be confirmed" },
    { key: "Missing information", value: "To be confirmed" }
  ]);
  renderChecklist([]);
  renderQuestions([]);
  requestInput.focus();
  showToast("Cleared request and reset brief.");
}

function getBriefText() {
  const inputs = briefForm.querySelectorAll(".brief-input");
  const lines = Array.from(inputs).map((input) => {
    const key = input.dataset.fieldKey || "Field";
    const val = input.value.trim() || "To be confirmed";
    return `${key}: ${val}`;
  });
  return `BriefReady Project Brief\n========================\n${lines.join("\n")}`;
}

async function copyText(text, btn, defaultLabel) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const helper = document.createElement("textarea");
      helper.value = text;
      helper.style.position = "fixed";
      helper.style.left = "-9999px";
      document.body.appendChild(helper);
      helper.select();
      document.execCommand("copy");
      document.body.removeChild(helper);
    }
    btn.textContent = "Copied!";
    setTimeout(() => {
      btn.textContent = defaultLabel;
    }, 1500);
    showToast("Copied to clipboard.");
  } catch {
    showToast("Could not copy automatically.");
  }
}

function downloadBrief() {
  const content = getBriefText();
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "briefready-project-brief.txt";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  showToast("Downloaded project brief.");
}

// Event Listeners
analyseBtn.addEventListener("click", () => runAnalysis(false));
resetBtn.addEventListener("click", resetAll);

loadEcomBtn.addEventListener("click", () => {
  requestInput.value = EXAMPLE_ECOM;
  runAnalysis(true);
  showToast("Loaded e-commerce example.");
});

loadWebBtn.addEventListener("click", () => {
  requestInput.value = EXAMPLE_QUICK_WEB;
  runAnalysis(true);
  showToast("Loaded quick website example.");
});

copyBriefBtn.addEventListener("click", () => {
  copyText(getBriefText(), copyBriefBtn, "Copy brief");
});

downloadBriefBtn.addEventListener("click", downloadBrief);

copyQuestionsBtn.addEventListener("click", () => {
  const items = questionsList.querySelectorAll("li");
  if (items.length === 0) {
    showToast("No questions to copy.");
    return;
  }
  const text = Array.from(items).map((li, i) => `${i + 1}. ${li.textContent.trim()}`).join("\n");
  copyText(text, copyQuestionsBtn, "Copy questions");
});

// Initialize with example based on URL query parameter (default: e-commerce)
const urlParams = new URLSearchParams(window.location.search);
const initialExample = urlParams.get("example") === "web" ? EXAMPLE_QUICK_WEB : EXAMPLE_ECOM;
requestInput.value = initialExample;
runAnalysis(true);
