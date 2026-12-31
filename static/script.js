"use strict";

const EXAMPLE_ECOM =
  "I need a modern e-commerce website for my clothing business. It should have product listings and a shopping cart. Complete it ASAP.";
const EXAMPLE_QUICK_WEB = "Build a modern website quickly";

const BRIEF_FIELD_ORDER = [
  "deliverable",
  "features",
  "pages",
  "deadline",
  "content owner",
  "definition of done",
  "budget",
  "visual style",
  "constraints",
  "responsibilities"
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
  }, 3000);
}

function clearElement(el) {
  while (el.firstChild) {
    el.removeChild(el.firstChild);
  }
}

function createEmptyState(tagName, message) {
  const el = document.createElement(tagName);
  el.className = "empty-state";
  el.textContent = message;
  return el;
}

function formatFieldLabel(key) {
  if (!key) return "Field";
  return key.charAt(0).toUpperCase() + key.slice(1);
}

/**
 * Highlight backend-returned Unclear quotes in #highlighted-request using DOM nodes only.
 */
function renderHighlightedRequest(text, items) {
  clearElement(highlightedRequestEl);

  const trimmed = text.trim();
  if (!trimmed) {
    const emptySpan = document.createElement("span");
    emptySpan.style.color = "var(--text-light)";
    emptySpan.style.fontStyle = "italic";
    emptySpan.textContent = "No request entered yet.";
    highlightedRequestEl.appendChild(emptySpan);
    vagueCountPill.textContent = "0 unclear quotes";
    return;
  }

  const unclearQuotes = [];
  if (Array.isArray(items)) {
    items.forEach((item) => {
      if (
        item &&
        typeof item.label === "string" &&
        item.label.toLowerCase() === "unclear" &&
        typeof item.quote === "string" &&
        item.quote.trim()
      ) {
        unclearQuotes.push(item.quote.trim());
      }
    });
  }

  const uniqueQuotes = Array.from(new Set(unclearQuotes)).sort((a, b) => b.length - a.length);
  if (uniqueQuotes.length === 0) {
    highlightedRequestEl.textContent = text;
    vagueCountPill.textContent = "0 unclear quotes";
    return;
  }

  const escaped = uniqueQuotes.map((q) => q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const regex = new RegExp(`(${escaped.join("|")})`, "gi");

  let lastIndex = 0;
  let matchCount = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      highlightedRequestEl.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
    }
    const chip = document.createElement("span");
    chip.className = "vague-chip";
    chip.title = "Unclear wording — needs clarification";
    chip.textContent = match[0];
    highlightedRequestEl.appendChild(chip);

    lastIndex = regex.lastIndex;
    matchCount += 1;
  }

  if (lastIndex < text.length) {
    highlightedRequestEl.appendChild(document.createTextNode(text.slice(lastIndex)));
  }

  vagueCountPill.textContent = `${matchCount} unclear ${matchCount === 1 ? "quote" : "quotes"}`;
}

function renderReview(items) {
  clearElement(reviewList);

  if (!Array.isArray(items) || items.length === 0) {
    reviewList.appendChild(
      createEmptyState("div", "Paste a client request and click Analyse request to see requirements.")
    );
    countConfirmedEl.textContent = "0";
    countUnclearEl.textContent = "0";
    countMissingEl.textContent = "0";
    return;
  }

  let confirmed = 0;
  let unclear = 0;
  let missing = 0;

  items.forEach((item) => {
    const labelText = typeof item.label === "string" ? item.label : "Missing";
    const key = labelText.toLowerCase();

    if (key === "confirmed") confirmed += 1;
    else if (key === "unclear") unclear += 1;
    else missing += 1;

    const row = document.createElement("div");
    row.className = "review-row";
    row.setAttribute("role", "listitem");

    const badge = document.createElement("span");
    badge.className = `status-badge status-badge--${key}`;
    badge.textContent = labelText;

    const field = document.createElement("span");
    field.className = "review-field";
    field.textContent = formatFieldLabel(item.field || "Requirement");

    const quote = document.createElement("span");
    if (typeof item.quote === "string" && item.quote.trim()) {
      quote.className = "review-quote";
      quote.textContent = `"${item.quote.trim()}"`;
    } else {
      quote.className = "review-quote review-quote--missing";
      quote.textContent = "not stated";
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

function renderBrief(briefObj) {
  clearElement(briefForm);

  const source = briefObj && typeof briefObj === "object" ? briefObj : {};
  const keys = BRIEF_FIELD_ORDER.slice();
  Object.keys(source).forEach((k) => {
    if (!keys.includes(k)) keys.push(k);
  });

  keys.forEach((fieldKey, index) => {
    const val = typeof source[fieldKey] === "string" && source[fieldKey].trim()
      ? source[fieldKey].trim()
      : "To be confirmed";

    const row = document.createElement("div");
    row.className = "brief-row";

    const label = document.createElement("label");
    label.className = "brief-label";
    label.setAttribute("for", `brief-field-${index}`);
    label.textContent = formatFieldLabel(fieldKey);

    const input = document.createElement("input");
    input.type = "text";
    input.id = `brief-field-${index}`;
    input.className = "brief-input";
    input.dataset.fieldKey = formatFieldLabel(fieldKey);
    input.value = val;

    if (val.toLowerCase().startsWith("to be confirmed")) {
      input.classList.add("brief-input--tbc");
    }

    input.addEventListener("input", () => {
      const current = input.value.trim().toLowerCase();
      if (!current || current.startsWith("to be confirmed")) {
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

function renderChecklist(items) {
  clearElement(deliverablesChecklist);

  const confirmedItems = Array.isArray(items)
    ? items.filter((item) => typeof item.label === "string" && item.label.toLowerCase() === "confirmed")
    : [];

  if (confirmedItems.length === 0) {
    deliverablesChecklist.appendChild(
      createEmptyState("li", "Confirmed deliverables will appear here as a checklist.")
    );
    return;
  }

  confirmedItems.forEach((item, idx) => {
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

    const textSpan = document.createElement("span");
    const fieldName = formatFieldLabel(item.field || "Item");
    const quoteText = typeof item.quote === "string" && item.quote.trim() ? `: "${item.quote.trim()}"` : "";
    textSpan.textContent = `${fieldName}${quoteText}`;

    label.appendChild(textSpan);
    li.appendChild(checkbox);
    li.appendChild(label);
    deliverablesChecklist.appendChild(li);
  });
}

function renderQuestions(questions) {
  clearElement(questionsList);

  if (!Array.isArray(questions) || questions.length === 0) {
    questionsList.appendChild(
      createEmptyState("div", "Clarification questions will appear here after analysis.")
    );
    return;
  }

  questions.forEach((q) => {
    const li = document.createElement("li");
    li.textContent = q;
    questionsList.appendChild(li);
  });
}

function renderEmptyWorkspace() {
  renderHighlightedRequest(requestInput.value, []);
  renderReview([]);
  renderBrief({});
  renderChecklist([]);
  renderQuestions([]);
}

async function runAnalysis() {
  const text = requestInput.value.trim();
  if (!text) {
    showToast("Please paste a client request first.");
    requestInput.focus();
    return;
  }

  analyseBtnText.textContent = "Analysing...";
  analyseBtn.disabled = true;

  try {
    const response = await fetch("/analyse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text })
    });

    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok) {
      const errorMsg = data && typeof data.error === "string"
        ? data.error
        : "Could not analyse request. Please try again.";
      showToast(errorMsg);
      return;
    }

    const items = Array.isArray(data.items) ? data.items : [];
    const brief = data && typeof data.brief === "object" ? data.brief : {};
    const questions = Array.isArray(data.questions) ? data.questions : [];

    renderHighlightedRequest(text, items);
    renderReview(items);
    renderBrief(brief);
    renderChecklist(items);
    renderQuestions(questions);
    showToast("Analysis complete.");
  } catch {
    showToast("Unable to reach the backend server. Please make sure Flask is running.");
  } finally {
    analyseBtnText.textContent = "Analyse request";
    analyseBtn.disabled = false;
  }
}

function resetAll() {
  requestInput.value = "";
  renderEmptyWorkspace();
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
analyseBtn.addEventListener("click", runAnalysis);
resetBtn.addEventListener("click", resetAll);

loadEcomBtn.addEventListener("click", () => {
  requestInput.value = EXAMPLE_ECOM;
  renderHighlightedRequest(EXAMPLE_ECOM, []);
  showToast("Loaded e-commerce example. Click Analyse request.");
});

loadWebBtn.addEventListener("click", () => {
  requestInput.value = EXAMPLE_QUICK_WEB;
  renderHighlightedRequest(EXAMPLE_QUICK_WEB, []);
  showToast("Loaded quick website example. Click Analyse request.");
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

// Initialize without calling /analyse automatically (saves API quota)
const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get("example") === "web") {
  requestInput.value = EXAMPLE_QUICK_WEB;
} else if (urlParams.get("example") === "ecom") {
  requestInput.value = EXAMPLE_ECOM;
}
renderEmptyWorkspace();
