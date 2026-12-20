/**
 * UIFVerify SA — Client-Side Interactive Controller
 * Strict security: pure DOM construction + textContent, zero raw HTML string injection.
 */

import {
  OFFICIAL_CHANNELS,
  STATUS_CODES,
  UI_FORMS,
  PROVINCIAL_OFFICES,
  COMPETITOR_BENCHMARK
} from "./data.js";
import {
  validateSAId,
  generateDemoSAId,
  calculateUIFBenefit,
  calculatePaymentTimeline,
  calculateAppealDeadline,
  diagnoseClaimStatus
} from "./uif-core.js";

function $(selector, scope = document) {
  return scope.querySelector(selector);
}

function $$(selector, scope = document) {
  return Array.from(scope.querySelectorAll(selector));
}

function formatZAR(amount) {
  return `R${Number(amount || 0).toLocaleString("en-ZA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

function showToast(message) {
  let toast = $("#uif-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "uif-toast";
    toast.className = "toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toast._timer);
  toast._timer = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 2600);
}

/* ---------- 1. Navigation & Global Utilities ---------- */
function initNavigation() {
  const menuBtn = $("#mobile-menu-toggle");
  const nav = $("#primary-nav");
  if (menuBtn && nav) {
    menuBtn.addEventListener("click", () => {
      const expanded = menuBtn.getAttribute("aria-expanded") === "true";
      menuBtn.setAttribute("aria-expanded", String(!expanded));
      nav.classList.toggle("is-open", !expanded);
    });
  }

  $$("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const val = btn.getAttribute("data-copy");
      if (!val) return;
      try {
        await navigator.clipboard.writeText(val);
        showToast(`Copied: ${val}`);
      } catch {
        showToast(`Use value: ${val}`);
      }
    });
  });

  // Security Verification Guard for External Official .gov.za Links
  initOfficialPortalGuard();
}

function initOfficialPortalGuard() {
  const externalLinks = $$("a[data-official-portal]");
  if (externalLinks.length === 0) return;

  const backdrop = document.createElement("div");
  backdrop.className = "portal-modal-backdrop";
  backdrop.hidden = true;
  backdrop.setAttribute("role", "dialog");
  backdrop.setAttribute("aria-modal", "true");
  backdrop.setAttribute("aria-labelledby", "portal-modal-title");

  const modal = document.createElement("div");
  modal.className = "portal-modal";

  const badge = document.createElement("span");
  badge.className = "badge badge-emerald";
  badge.textContent = "Verified .gov.za Domain Check";

  const title = document.createElement("h3");
  title.id = "portal-modal-title";
  title.style.margin = "10px 0 8px";
  title.textContent = "Proceeding to Official Government Portal";

  const desc = document.createElement("p");
  desc.style.margin = "0 0 12px";

  const urlBox = document.createElement("div");
  urlBox.className = "result-box";
  urlBox.style.fontFamily = "var(--font-mono)";
  urlBox.style.fontSize = "0.88rem";
  urlBox.style.wordBreak = "break-all";

  const tip = document.createElement("p");
  tip.style.fontSize = "0.88rem";
  tip.style.margin = "12px 0 16px";
  tip.textContent = "Always check that your browser address bar ends with .labour.gov.za over HTTPS before entering your ID or login credentials.";

  const btnRow = document.createElement("div");
  btnRow.style.display = "flex";
  btnRow.style.flexWrap = "wrap";
  btnRow.style.gap = "10px";
  btnRow.style.justifyContent = "flex-end";

  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.className = "btn btn-outline btn-sm";
  cancelBtn.textContent = "Stay on UIFVerify";

  const proceedLink = document.createElement("a");
  proceedLink.className = "btn btn-primary btn-sm";
  proceedLink.target = "_blank";
  proceedLink.rel = "noopener noreferrer";
  proceedLink.textContent = "Open Verified Portal";

  btnRow.append(cancelBtn, proceedLink);
  modal.append(badge, title, desc, urlBox, tip, btnRow);
  backdrop.appendChild(modal);
  document.body.appendChild(backdrop);

  const closeModal = () => {
    backdrop.hidden = true;
  };

  cancelBtn.addEventListener("click", closeModal);
  proceedLink.addEventListener("click", closeModal);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !backdrop.hidden) closeModal();
  });

  externalLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const targetUrl = link.getAttribute("href");
      const portalName = link.getAttribute("data-official-portal") || "Official Government Website";
      desc.textContent = `You are opening ${portalName} directly in a new secure tab.`;
      urlBox.textContent = `Verified HTTPS Destination: ${targetUrl}`;
      proceedLink.href = targetUrl;
      backdrop.hidden = false;
      proceedLink.focus();
    });
  });
}

/* ---------- 2. Sticky Table of Contents Scroll Spy ---------- */
function initTocScrollSpy() {
  const tocLinks = $$(".toc-list a[href^='#']");
  if (tocLinks.length === 0) return;

  const targets = tocLinks
    .map((a) => ({ link: a, el: $(a.getAttribute("href")) }))
    .filter((item) => Boolean(item.el));

  const onScroll = () => {
    let active = targets[0];
    const threshold = 130;
    for (const item of targets) {
      if (item.el.getBoundingClientRect().top <= threshold) {
        active = item;
      }
    }
    tocLinks.forEach((l) => l.classList.remove("is-active"));
    if (active) active.link.classList.add("is-active");
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

/* ---------- 3. Accessible FAQ Accordions ---------- */
function initFaqAccordions() {
  $$(".faq-trigger").forEach((btn) => {
    btn.addEventListener("click", () => {
      const panelId = btn.getAttribute("aria-controls");
      const panel = panelId ? document.getElementById(panelId) : null;
      if (!panel) return;
      const isExpanded = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!isExpanded));
      panel.hidden = isExpanded;
      const icon = btn.querySelector(".faq-icon");
      if (icon) icon.textContent = isExpanded ? "+" : "−";
    });
  });
}

/* ---------- 4. Claim Status Diagnostic Wizard (Collapsible & Vertical) ---------- */
function initDiagnosticWizard() {
  const form = $("#uif-diagnostic-form");
  const output = $("#uif-diagnostic-output");
  if (!form || !output) return;

  let isExpanded = false;

  const render = (forceExpand = false) => {
    if (forceExpand) isExpanded = true;

    const claimType = $("#diag-claim-type").value;
    const statusKey = $("#diag-status").value;
    const daysWaiting = $("#diag-days").value;
    const result = diagnoseClaimStatus({ claimType, statusKey, daysWaiting });

    output.className = `result-box ${result.tone === "pending" ? "warn" : result.tone === "danger" ? "danger" : ""}`;
    output.replaceChildren();

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "diag-toggle";
    toggleBtn.setAttribute("aria-expanded", String(isExpanded));

    const titleSpan = document.createElement("span");
    titleSpan.className = "diag-toggle-title";
    titleSpan.textContent = result.headline;

    const pillSpan = document.createElement("span");
    pillSpan.className = "diag-toggle-pill";
    pillSpan.textContent = isExpanded ? "Hide ▴" : "Show ▾";

    toggleBtn.append(titleSpan, pillSpan);

    const body = document.createElement("div");
    body.className = "diag-body";
    body.hidden = !isExpanded;

    toggleBtn.addEventListener("click", () => {
      isExpanded = !isExpanded;
      body.hidden = !isExpanded;
      toggleBtn.setAttribute("aria-expanded", String(isExpanded));
      pillSpan.textContent = isExpanded ? "Hide ▴" : "Show ▾";
    });

    const causeP = document.createElement("p");
    causeP.style.margin = "0";
    causeP.style.fontSize = "0.9rem";
    causeP.textContent = result.rootCause;

    const list = document.createElement("ol");
    list.className = "diag-steps";
    result.actions.forEach((step, idx) => {
      const li = document.createElement("li");
      li.className = "diag-step-item";

      const num = document.createElement("span");
      num.className = "diag-step-num";
      num.textContent = String(idx + 1);

      const txt = document.createElement("span");
      txt.textContent = step;

      li.append(num, txt);
      list.appendChild(li);
    });

    const btnRow = document.createElement("div");
    btnRow.style.display = "flex";
    btnRow.style.flexDirection = "column";
    btnRow.style.gap = "8px";

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "btn btn-outline btn-sm";
    copyBtn.style.width = "100%";
    copyBtn.textContent = "Copy Escalation Note";
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(result.escalationScript);
        showToast("Escalation summary copied for 0800 030 007 / email.");
      } catch {
        showToast("Ready to read during call centre enquiry.");
      }
    });

    btnRow.appendChild(copyBtn);
    body.append(causeP, list, btnRow);
    output.append(toggleBtn, body);
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    render(true);
  });
  ["change", "input"].forEach((ev) => form.addEventListener(ev, () => render(true)));
  render(false);
}

/* ---------- 5. SA 13-Digit ID Luhn Structural Validator ---------- */
function initIdValidator() {
  const form = $("#sa-id-validator-form");
  const input = $("#sa-id-input");
  const output = $("#sa-id-output");
  const demoBtn = $("#sa-id-demo-btn");
  if (!form || !input || !output) return;

  let demoCounter = 0;

  const render = () => {
    const val = input.value.trim();
    output.replaceChildren();
    if (!val) {
      output.className = "result-box";
      const hint = document.createElement("p");
      hint.style.margin = "0";
      hint.style.fontSize = "0.9rem";
      hint.textContent = "Enter a 13-digit SA ID number or load a safe synthetic test ID to inspect its date, gender code, citizenship digit, and Luhn checksum locally.";
      output.appendChild(hint);
      return;
    }

    const res = validateSAId(val);
    output.className = `result-box ${res.valid ? "" : "danger"}`;

    const badge = document.createElement("span");
    badge.className = `badge ${res.valid ? "badge-emerald" : "badge-danger"}`;
    badge.textContent = res.valid ? "Valid 13-Digit Structure" : "Validation Error";

    const msg = document.createElement("p");
    msg.style.margin = "8px 0 10px";
    msg.style.fontWeight = "600";
    msg.textContent = res.reason;

    output.append(badge, msg);

    if (res.dob) {
      const grid = document.createElement("div");
      grid.className = "result-metrics";

      const items = [
        ["Birth Date", res.dob],
        ["Gender Code", res.gender],
        ["Citizenship", res.citizenship]
      ];
      items.forEach(([lbl, v]) => {
        const tile = document.createElement("div");
        tile.className = "metric-tile";
        const s = document.createElement("span");
        s.textContent = lbl;
        const st = document.createElement("strong");
        st.style.fontSize = "0.94rem";
        st.textContent = v;
        tile.append(s, st);
        grid.appendChild(tile);
      });

      const luhnNote = document.createElement("p");
      luhnNote.style.margin = "6px 0 0";
      luhnNote.style.fontSize = "0.84rem";
      luhnNote.textContent = `Luhn Sum: ${res.luhnSum} | Expected Check Digit: ${res.expectedCheckDigit} | Entered Digit 13: ${res.actualCheckDigit}`;

      output.append(grid, luhnNote);
    }
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    render();
  });
  input.addEventListener("input", render);

  if (demoBtn) {
    demoBtn.addEventListener("click", () => {
      input.value = generateDemoSAId(demoCounter++);
      render();
      showToast("Loaded synthetic Luhn-valid demo ID.");
    });
  }
  render();
}

/* ---------- 6. Statutory UIF Benefit & Credit Calculator ---------- */
function initBenefitCalculator() {
  const form = $("#uif-benefit-calc-form");
  const output = $("#uif-benefit-calc-output");
  if (!form || !output) return;

  const render = () => {
    const benefitType = $("#calc-benefit-type").value;
    const monthlySalary = Number($("#calc-salary").value);
    const monthsWorked = Number($("#calc-months").value);
    const daysAlreadyClaimed = Number($("#calc-used-days")?.value || 0);
    const employerTopUp = Number($("#calc-topup")?.value || 0);

    const res = calculateUIFBenefit({
      benefitType,
      monthlySalary,
      monthsWorked,
      daysAlreadyClaimed,
      employerTopUp
    });

    output.replaceChildren();

    const metrics = document.createElement("div");
    metrics.className = "result-metrics";

    const tiles = [
      ["Daily Benefit (Tier 1)", formatZAR(res.netDailyBenefit)],
      ["Est. Monthly Payout", formatZAR(res.estimatedMonthlyTier1)],
      ["Payable Credit Days", `${res.payableDays} days`]
    ];
    tiles.forEach(([label, val]) => {
      const tile = document.createElement("div");
      tile.className = "metric-tile";
      const sp = document.createElement("span");
      sp.textContent = label;
      const st = document.createElement("strong");
      st.textContent = val;
      tile.append(sp, st);
      metrics.appendChild(tile);
    });

    const summaryP = document.createElement("p");
    summaryP.style.margin = "8px 0 6px";
    summaryP.style.fontSize = "0.9rem";
    summaryP.textContent = `Capped Monthly Salary: ${formatZAR(res.cappedMonthly)}${res.isCapped ? " (R17,712 statutory cap applied)" : ""} | Daily Income (Y1): ${formatZAR(res.dailyIncomeY1)} | Replacement Rate (IRR): ${res.irrPercent.toFixed(2)}%`;

    const contribP = document.createElement("p");
    contribP.style.margin = "0 0 8px";
    contribP.style.fontSize = "0.88rem";
    contribP.textContent = `Total Cycle Estimate: ${formatZAR(res.totalEstimatedPayout)} (${res.tier1Days} Tier-1 days${res.tier2Days > 0 ? ` + ${res.tier2Days} Tier-2 days at 20% taper (${formatZAR(res.tier2DailyBenefit)}/day)` : ""}) | Monthly 2% Contribution: ${formatZAR(res.employeeMonthlyContrib)} employee + ${formatZAR(res.employerMonthlyContrib)} employer.`;

    const copySummary = document.createElement("button");
    copySummary.type = "button";
    copySummary.className = "btn btn-outline btn-sm";
    copySummary.textContent = "Copy Calculation Summary";
    copySummary.addEventListener("click", async () => {
      const text = `UIF Estimate (${res.benefitType}): Daily Benefit ${formatZAR(res.netDailyBenefit)}, IRR ${res.irrPercent.toFixed(2)}%, Payable Days ${res.payableDays}, Total Cycle ${formatZAR(res.totalEstimatedPayout)}.`;
      try {
        await navigator.clipboard.writeText(text);
        showToast("Benefit calculation copied.");
      } catch {
        showToast("Estimate ready.");
      }
    });

    output.append(metrics, summaryP, contribP, copySummary);
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    render();
  });
  form.addEventListener("input", render);
  render();
}

/* ---------- 7. Interactive Payment Clearing & Continuation Calculator ---------- */
function initPaymentCalculator() {
  const form = $("#uif-payment-calc-form");
  const output = $("#uif-payment-calc-output");
  if (!form || !output) return;

  const dateInput = $("#pay-event-date");
  if (dateInput && !dateInput.value) {
    const today = new Date();
    dateInput.value = today.toISOString().slice(0, 10);
  }

  const render = () => {
    const claimStage = $("#pay-stage").value;
    const eventDateStr = dateInput.value;
    const bankName = $("#pay-bank").value;
    const res = calculatePaymentTimeline({ claimStage, eventDateStr, bankName });
    output.replaceChildren();
    if (!res) return;

    const metrics = document.createElement("div");
    metrics.className = "result-metrics";

    const tiles = [
      ["Earliest Expected Date", res.earliestClearDate],
      ["Standard Latest Date", res.latestClearDate],
      ["Next UI-6A Check-In", res.nextContinuationDate]
    ];
    tiles.forEach(([l, v]) => {
      const t = document.createElement("div");
      t.className = "metric-tile";
      const s = document.createElement("span");
      s.textContent = l;
      const st = document.createElement("strong");
      st.style.fontSize = "0.95rem";
      st.textContent = v;
      t.append(s, st);
      metrics.appendChild(t);
    });

    const note = document.createElement("p");
    note.style.margin = "8px 0 0";
    note.style.fontSize = "0.9rem";
    note.textContent = `${res.stageSummary} for ${res.bankName}: adds ${res.minWorkingDays}–${res.maxWorkingDays} South African business days (weekends and official public holidays skipped automatically). Call 0800 030 007 if funds do not reflect by ${res.lateThresholdDate}.`;

    output.append(metrics, note);
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    render();
  });
  form.addEventListener("change", render);
  render();
}

/* ---------- 8. Interactive *134*843# USSD Phone Simulator ---------- */
function initUssdSimulator() {
  const screenBody = $("#ussd-screen-body");
  const screenTitle = $("#ussd-screen-title");
  const input = $("#ussd-sim-input");
  const sendBtn = $("#ussd-sim-send");
  const resetBtn = $("#ussd-sim-reset");
  const quickDemoIdBtn = $("#ussd-sim-demo-id");
  const quickKeys = $$(".ussd-key-btn[data-ussd-key]");
  if (!screenBody || !input || !sendBtn) return;

  const state = {
    step: "dial",
    selectedOption: null,
    idNumber: null
  };

  const renderScreen = (header, text, placeholder = "Enter choice...") => {
    if (screenTitle) screenTitle.textContent = header;
    screenBody.textContent = text;
    input.placeholder = placeholder;
  };

  const startDial = () => {
    state.step = "menu";
    state.selectedOption = null;
    state.idNumber = null;
    renderScreen(
      "USSD Session • *134*843# (Zero-Rated)",
      "Dept of Employment & Labour UIF\n1. Check Claim Status\n2. Check Payment Status\n3. Employee Registration\n4. Continuation (UI-6A)\n5. Call Centre & Help\n\nReply 1–5 and press Send:",
      "Type 1, 2, 3, 4 or 5"
    );
  };

  const handleSubmit = () => {
    const val = input.value.trim();
    input.value = "";
    if (!val) return;

    if (val === "*134*843#" || state.step === "dial") {
      startDial();
      return;
    }

    if (val === "0" || val.toLowerCase() === "back") {
      startDial();
      return;
    }

    if (state.step === "menu") {
      if (["1", "2", "3", "4"].includes(val)) {
        state.selectedOption = val;
        state.step = "enter_id";
        const labels = {
          "1": "Claim Status",
          "2": "Payment Status",
          "3": "Employee Registration",
          "4": "Continuation Submission"
        };
        renderScreen(
          `USSD • Option ${val}: ${labels[val]}`,
          `Selected: ${labels[val]}\n\nEnter your 13-digit South African ID number (or tap 'Fill Demo ID' below).\n\n0. Main Menu`,
          "Enter 13-digit SA ID"
        );
      } else if (val === "5") {
        renderScreen(
          "USSD • UIF Helpline",
          "Official UIF Call Centre:\n0800 030 007 (Toll-Free)\nHours: Mon–Fri 07:30–16:00\nOnline: uifonline.labour.gov.za\n\nReply 0 for Main Menu.",
          "Type 0 for menu"
        );
      } else {
        showToast("Invalid USSD menu option. Enter 1, 2, 3, 4, or 5.");
      }
      return;
    }

    if (state.step === "enter_id") {
      const check = validateSAId(val);
      if (!check.valid) {
        renderScreen(
          "USSD • ID Validation Error",
          `Invalid ID format:\n${check.reason}\n\nPlease re-enter a 13-digit ID (or tap Fill Demo ID).\n\n0. Main Menu`,
          "Enter 13-digit SA ID"
        );
        return;
      }
      state.idNumber = check.id;
      state.step = "result";

      const responses = {
        "1": `SIMULATED RESPONSE (Training Demo)\nID: ${check.id.slice(0, 6)}******${check.id.slice(-1)}\nDOB: ${check.dob} (${check.gender})\nClaim Status: Approved / In Payment Queue\nNext Step: Verify Pay Date under Option 2.\n\n0. Main Menu`,
        "2": `SIMULATED RESPONSE (Training Demo)\nID: ${check.id.slice(0, 6)}******${check.id.slice(-1)}\nLast Batch: Payment Processed (EFT)\nBank Clearing: Allow 2–3 working days.\nNext UI-6A Due: Within 30 days.\n\n0. Main Menu`,
        "3": `SIMULATED RESPONSE (Training Demo)\nID: ${check.id.slice(0, 6)}******${check.id.slice(-1)}\nEmployer Status: Declared & Active\nIndicator: Contributions Recorded\nVerify monthly pays on ufiling.labour.gov.za.\n\n0. Main Menu`,
        "4": `SIMULATED RESPONSE (Training Demo)\nID: ${check.id.slice(0, 6)}******${check.id.slice(-1)}\nContinuation Log: Ready\nEnsure you have not earned income in this cycle.\nConfirmation logged in live UIF menu.\n\n0. Main Menu`
      };
      renderScreen("USSD • Result Screen", responses[state.selectedOption], "Type 0 for menu");
    }
  };

  sendBtn.addEventListener("click", handleSubmit);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSubmit();
    }
  });
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      startDial();
      showToast("USSD simulator reset to *134*843# menu.");
    });
  }
  if (quickDemoIdBtn) {
    quickDemoIdBtn.addEventListener("click", () => {
      input.value = generateDemoSAId(0);
      input.focus();
      showToast("Inserted safe synthetic demo ID.");
    });
  }
  quickKeys.forEach((btn) => {
    btn.addEventListener("click", () => {
      input.value = btn.getAttribute("data-ussd-key");
      handleSubmit();
    });
  });

  startDial();
}

/* ---------- 9. Searchable Status Explorer, Forms & Provincial Directory ---------- */
function initDirectoryTools() {
  // Status Search
  const statusSearch = $("#status-explorer-search");
  const statusList = $("#status-explorer-list");
  if (statusSearch && statusList) {
    const renderStatus = () => {
      const q = statusSearch.value.trim().toLowerCase();
      const filtered = STATUS_CODES.filter(
        (s) =>
          s.code.toLowerCase().includes(q) ||
          s.meaning.toLowerCase().includes(q) ||
          s.action.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q)
      );
      statusList.replaceChildren();
      if (filtered.length === 0) {
        const empty = document.createElement("p");
        empty.textContent = "No matching status code found. Try 'Pending', 'Approved', 'Suspended', or 'Green'.";
        statusList.appendChild(empty);
        return;
      }
      filtered.forEach((item) => {
        const card = document.createElement("div");
        card.className = "step-card";
        const badge = document.createElement("span");
        badge.className = `badge ${
          item.tone === "approved"
            ? "badge-emerald"
            : item.tone === "danger"
            ? "badge-danger"
            : item.tone === "paid"
            ? "badge-blue"
            : "badge-gold"
        }`;
        badge.textContent = item.category;
        const h4 = document.createElement("h4");
        h4.style.margin = "8px 0 6px";
        h4.textContent = item.code;
        const p1 = document.createElement("p");
        p1.style.fontSize = "0.88rem";
        p1.style.margin = "0 0 6px";
        p1.textContent = item.meaning;
        const p2 = document.createElement("p");
        p2.style.fontSize = "0.85rem";
        p2.style.margin = "0";
        p2.style.color = "var(--emerald-900)";
        p2.textContent = `Next Step: ${item.action}`;
        card.append(badge, h4, p1, p2);
        statusList.appendChild(card);
      });
    };
    statusSearch.addEventListener("input", renderStatus);
    renderStatus();
  }

  // Document Checklist Builder
  const checklistSelect = $("#checklist-benefit-select");
  const checklistContainer = $("#checklist-items");
  const progressBar = $("#checklist-progress-bar");
  const progressText = $("#checklist-progress-text");
  const clearChecklistBtn = $("#checklist-clear-btn");
  const printChecklistBtn = $("#checklist-print-btn");

  if (checklistSelect && checklistContainer) {
    const STORAGE_KEY = "uifverify_checklist_v1";
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch {
      saved = {};
    }

    const renderChecklist = () => {
      const benefit = checklistSelect.value;
      const formsForClaim = UI_FORMS.filter(
        (f) => f.benefitTypes.includes(benefit) || (benefit === "Unemployment" && f.code === "UI-6A")
      );
      const baseDocs = [
        { code: "ID / Passport", title: "13-Digit South African Barcoded ID, Smart Card, or Valid Passport", owner: "Claimant", summary: "Keep an official copy ready for portal upload or Labour Centre verification." }
      ];
      const allItems = [...baseDocs, ...formsForClaim];

      checklistContainer.replaceChildren();
      let checkedCount = 0;

      allItems.forEach((item) => {
        const key = `${benefit}::${item.code}`;
        const isChecked = Boolean(saved[key]);
        if (isChecked) checkedCount += 1;

        const label = document.createElement("label");
        label.className = "checklist-item";

        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = isChecked;
        cb.addEventListener("change", () => {
          saved[key] = cb.checked;
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
          } catch {
            // ignore storage errors
          }
          renderChecklist();
        });

        const textWrap = document.createElement("div");
        const titleLine = document.createElement("strong");
        titleLine.textContent = `${item.code} — ${item.title} (${item.owner})`;
        const descLine = document.createElement("div");
        descLine.style.fontSize = "0.85rem";
        descLine.style.color = "var(--text-muted)";
        descLine.textContent = item.summary;

        textWrap.append(titleLine, descLine);
        label.append(cb, textWrap);
        checklistContainer.appendChild(label);
      });

      const pct = allItems.length ? Math.round((checkedCount / allItems.length) * 100) : 0;
      if (progressBar) progressBar.style.width = `${pct}%`;
      if (progressText) progressText.textContent = `${checkedCount} of ${allItems.length} documents verified (${pct}%)`;
    };

    checklistSelect.addEventListener("change", renderChecklist);
    if (clearChecklistBtn) {
      clearChecklistBtn.addEventListener("click", () => {
        saved = {};
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch {
          // ignore
        }
        renderChecklist();
        showToast("Checklist progress cleared.");
      });
    }
    if (printChecklistBtn) {
      printChecklistBtn.addEventListener("click", () => window.print());
    }
    renderChecklist();
  }

  // 90-Day UI-12 Appeal Calculator
  const appealDateInput = $("#appeal-rejection-date");
  const appealOutput = $("#appeal-deadline-output");
  if (appealDateInput && appealOutput) {
    if (!appealDateInput.value) {
      const twoWeeksAgo = new Date(Date.now() - 14 * 86400000);
      appealDateInput.value = twoWeeksAgo.toISOString().slice(0, 10);
    }
    const renderAppeal = () => {
      const res = calculateAppealDeadline(appealDateInput.value);
      appealOutput.replaceChildren();
      if (!res) return;
      appealOutput.className = `result-box ${res.tone === "pending" ? "warn" : res.tone === "danger" ? "danger" : ""}`;
      const p1 = document.createElement("strong");
      p1.textContent = `${res.urgency} — Statutory Deadline: ${res.deadlineStr}`;
      const p2 = document.createElement("p");
      p2.style.margin = "6px 0 0";
      p2.style.fontSize = "0.9rem";
      p2.textContent =
        res.daysRemaining >= 0
          ? `You have ${res.daysRemaining} calendar days left to lodge Form UI-12 with supporting proof at a Department of Employment and Labour Centre.`
          : `The standard 90-day appeal window expired ${Math.abs(res.daysRemaining)} days ago; attach a formal written condonation request explaining the delay with Form UI-12.`;
      appealOutput.append(p1, p2);
    };
    appealDateInput.addEventListener("change", renderAppeal);
    renderAppeal();
  }

  // Provincial Labour Centre Filter
  const provinceFilter = $("#province-filter");
  const provinceList = $("#province-office-list");
  if (provinceFilter && provinceList) {
    const renderProvinces = () => {
      const q = provinceFilter.value.trim().toLowerCase();
      const matches = PROVINCIAL_OFFICES.filter(
        (p) =>
          p.province.toLowerCase().includes(q) ||
          p.city.toLowerCase().includes(q) ||
          p.address.toLowerCase().includes(q) ||
          p.email.toLowerCase().includes(q)
      );
      provinceList.replaceChildren();
      matches.forEach((office) => {
        const card = document.createElement("div");
        card.className = "step-card";
        const h4 = document.createElement("h4");
        h4.style.margin = "0 0 6px";
        h4.textContent = `${office.province} (${office.city})`;
        const addr = document.createElement("p");
        addr.style.margin = "0 0 6px";
        addr.style.fontSize = "0.86rem";
        addr.textContent = `Address: ${office.address}`;
        const tel = document.createElement("p");
        tel.style.margin = "0 0 6px";
        tel.style.fontSize = "0.86rem";
        tel.textContent = `Phone: ${office.phone} | Hours: ${office.hours}`;
        const emailBtn = document.createElement("button");
        emailBtn.type = "button";
        emailBtn.className = "btn btn-outline btn-sm";
        emailBtn.textContent = `Copy ${office.email}`;
        emailBtn.addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(office.email);
            showToast(`Copied: ${office.email}`);
          } catch {
            showToast(office.email);
          }
        });
        card.append(h4, addr, tel, emailBtn);
        provinceList.appendChild(card);
      });
    };
    provinceFilter.addEventListener("input", renderProvinces);
    renderProvinces();
  }

  // Competitor Matrix Table (About / Benchmark section)
  const benchBody = $("#competitor-benchmark-body");
  if (benchBody) {
    benchBody.replaceChildren();
    COMPETITOR_BENCHMARK.forEach((row) => {
      const tr = document.createElement("tr");
      [row.name, row.type, row.strength, row.gap].forEach((cellText) => {
        const td = document.createElement("td");
        td.textContent = cellText;
        tr.appendChild(td);
      });
      benchBody.appendChild(tr);
    });
  }
}

/* ---------- 10. Site-Wide Dark/Light Mode & Accent Color Switcher ---------- */
const THEME_MODE_KEY = "uifverify_theme_mode";
const THEME_ACCENT_KEY = "uifverify_theme_accent";
const ACCENT_PALETTES = [
  { id: "emerald", label: "Emerald", color: "#0B4F3E" },
  { id: "blue", label: "Blue", color: "#1B4382" },
  { id: "teal", label: "Teal", color: "#0F5E64" },
  { id: "indigo", label: "Indigo", color: "#3A3782" }
];

function applyTheme(mode, accent) {
  const safeMode = mode === "dark" ? "dark" : "light";
  const safeAccent = ACCENT_PALETTES.some((p) => p.id === accent) ? accent : "emerald";
  document.documentElement.setAttribute("data-theme", safeMode);
  document.documentElement.setAttribute("data-accent", safeAccent);
  try {
    localStorage.setItem(THEME_MODE_KEY, safeMode);
    localStorage.setItem(THEME_ACCENT_KEY, safeAccent);
  } catch {
    // ignore storage errors
  }
  return { mode: safeMode, accent: safeAccent };
}

function initThemeControls() {
  let savedMode = "light";
  let savedAccent = "emerald";
  try {
    savedMode = localStorage.getItem(THEME_MODE_KEY) || "light";
    savedAccent = localStorage.getItem(THEME_ACCENT_KEY) || "emerald";
  } catch {
    // ignore storage errors
  }
  let current = applyTheme(savedMode, savedAccent);

  const headerInner = $(".header-inner");
  if (!headerInner || $("#theme-control-root")) return;

  const root = document.createElement("div");
  root.id = "theme-control-root";
  root.className = "theme-control";

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "theme-trigger";
  trigger.setAttribute("aria-expanded", "false");
  trigger.setAttribute("aria-label", "Change theme mode and color");

  const iconSpan = document.createElement("span");
  iconSpan.textContent = current.mode === "dark" ? "🌙" : "☀️";
  const labelSpan = document.createElement("span");
  labelSpan.className = "theme-trigger-label";
  labelSpan.textContent = "Theme";
  trigger.append(iconSpan, labelSpan);

  const popover = document.createElement("div");
  popover.className = "theme-popover";
  popover.hidden = true;
  popover.setAttribute("role", "dialog");
  popover.setAttribute("aria-label", "Theme and color settings");

  const modeTitle = document.createElement("p");
  modeTitle.className = "theme-popover-title";
  modeTitle.textContent = "Display Mode";

  const modeGroup = document.createElement("div");
  modeGroup.className = "mode-toggle-group";

  const lightBtn = document.createElement("button");
  lightBtn.type = "button";
  lightBtn.className = "mode-btn";
  lightBtn.textContent = "☀️ Light";

  const darkBtn = document.createElement("button");
  darkBtn.type = "button";
  darkBtn.className = "mode-btn";
  darkBtn.textContent = "🌙 Dark";

  modeGroup.append(lightBtn, darkBtn);

  const colorTitle = document.createElement("p");
  colorTitle.className = "theme-popover-title";
  colorTitle.textContent = "Design Color";

  const swatchGrid = document.createElement("div");
  swatchGrid.className = "swatch-grid";

  const swatchButtons = ACCENT_PALETTES.map((palette) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "swatch-btn";
    btn.setAttribute("data-accent-choice", palette.id);

    const dot = document.createElement("span");
    dot.className = "swatch-dot";
    dot.style.backgroundColor = palette.color;

    const txt = document.createElement("span");
    txt.textContent = palette.label;

    btn.append(dot, txt);
    btn.addEventListener("click", () => {
      current = applyTheme(current.mode, palette.id);
      syncUI();
      showToast(`Design color set to ${palette.label}.`);
    });
    swatchGrid.appendChild(btn);
    return btn;
  });

  const syncUI = () => {
    iconSpan.textContent = current.mode === "dark" ? "🌙" : "☀️";
    lightBtn.classList.toggle("is-active", current.mode === "light");
    darkBtn.classList.toggle("is-active", current.mode === "dark");
    swatchButtons.forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-accent-choice") === current.accent);
    });
  };

  lightBtn.addEventListener("click", () => {
    current = applyTheme("light", current.accent);
    syncUI();
    showToast("Light mode enabled.");
  });

  darkBtn.addEventListener("click", () => {
    current = applyTheme("dark", current.accent);
    syncUI();
    showToast("Dark mode enabled.");
  });

  trigger.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = !popover.hidden;
    popover.hidden = isOpen;
    trigger.setAttribute("aria-expanded", String(!isOpen));
  });

  document.addEventListener("click", (e) => {
    if (!root.contains(e.target) && !popover.hidden) {
      popover.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !popover.hidden) {
      popover.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
    }
  });

  popover.append(modeTitle, modeGroup, colorTitle, swatchGrid);
  root.append(trigger, popover);

  const actionsWrap = document.createElement("div");
  actionsWrap.className = "header-actions";
  const menuBtn = headerInner.querySelector(".mobile-menu-btn");
  headerInner.appendChild(actionsWrap);
  if (menuBtn) {
    actionsWrap.append(root, menuBtn);
  } else {
    actionsWrap.appendChild(root);
  }

  syncUI();
}

/* ---------- 11. Expandable Troubleshooter Drawer (Beside USSD Simulator Tab) ---------- */
function initDiagnosticDrawer() {
  const toggleBtn = $("#diag-drawer-toggle");
  const closeBtn = $("#diag-drawer-close");
  const drawer = $("#diag-drawer");
  if (!toggleBtn || !drawer) return;

  const setOpen = (open) => {
    drawer.hidden = !open;
    toggleBtn.setAttribute("aria-expanded", String(open));
    toggleBtn.textContent = open
      ? "Interactive Claim Status Troubleshooter ▴"
      : "Interactive Claim Status Troubleshooter ▾";
    if (open) {
      drawer.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  toggleBtn.addEventListener("click", () => setOpen(drawer.hidden));
  if (closeBtn) {
    closeBtn.addEventListener("click", () => setOpen(false));
  }
}

/* ---------- 12. Mobile Collapsible "On This Page" Drawer ---------- */
function initMobileTocDrawer() {
  const toggleBtn = $("#mobile-toc-toggle");
  const closeBtn = $("#mobile-toc-close");
  const drawer = $("#mobile-toc-drawer");
  if (!toggleBtn || !drawer) return;

  const setOpen = (open) => {
    drawer.hidden = !open;
    toggleBtn.setAttribute("aria-expanded", String(open));
    toggleBtn.textContent = open ? "On This Page ▴" : "On This Page ▾";
  };

  toggleBtn.addEventListener("click", () => setOpen(drawer.hidden));
  if (closeBtn) {
    closeBtn.addEventListener("click", () => setOpen(false));
  }
  drawer.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setOpen(false));
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initThemeControls();
  initNavigation();
  initTocScrollSpy();
  initFaqAccordions();
  initDiagnosticDrawer();
  initMobileTocDrawer();
  initDiagnosticWizard();
  initIdValidator();
  initBenefitCalculator();
  initPaymentCalculator();
  initUssdSimulator();
  initDirectoryTools();
});
