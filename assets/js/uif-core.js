/**
 * UIFVerify SA — Pure Client-Side Validation & Statutory Calculation Engine
 * Zero DOM dependencies; 100% deterministic and unit-testable.
 */

export const STATUTORY = {
  SALARY_CAP: 17712,
  MAX_CREDIT_DAYS: 365,
  TIER1_MAX_DAYS: 238,
  TIER2_RATE: 0.20,
  MATERNITY_RATE: 66,
  MATERNITY_MAX_DAYS: 121,
  PARENTAL_MAX_DAYS: 10,
  ADOPTION_MAX_DAYS: 70,
  APPEAL_WINDOW_DAYS: 90
};

/**
 * Validates a 13-digit South African ID number using calendar checks + Luhn Mod-10.
 */
export function validateSAId(rawInput) {
  const cleaned = String(rawInput || "").replace(/\s+/g, "").trim();
  if (!/^\d{13}$/.test(cleaned)) {
    return {
      valid: false,
      reason: "A South African ID number must contain exactly 13 numeric digits (YYMMDDSSSSCAZ).",
      id: cleaned
    };
  }

  const yy = Number(cleaned.slice(0, 2));
  const mm = Number(cleaned.slice(2, 4));
  const dd = Number(cleaned.slice(4, 6));

  const now = new Date();
  const currentYY = now.getUTCFullYear() % 100;
  const fullYear = yy <= currentYY ? 2000 + yy : 1900 + yy;

  const dobDate = new Date(Date.UTC(fullYear, mm - 1, dd));
  const validCalendarDate =
    mm >= 1 &&
    mm <= 12 &&
    dd >= 1 &&
    dobDate.getUTCFullYear() === fullYear &&
    dobDate.getUTCMonth() === mm - 1 &&
    dobDate.getUTCDate() === dd;

  if (!validCalendarDate) {
    return {
      valid: false,
      reason: `Digits 1–6 (${cleaned.slice(0, 6)}) do not form a valid YYMMDD calendar date.`,
      id: cleaned
    };
  }

  const genderCode = Number(cleaned.slice(6, 10));
  const gender = genderCode >= 5000 ? "Male" : "Female";

  const citizenshipDigit = cleaned[10];
  let citizenship = "South African Citizen";
  if (citizenshipDigit === "1") {
    citizenship = "Permanent Resident";
  } else if (citizenshipDigit === "2") {
    citizenship = "Refugee Status";
  } else if (citizenshipDigit !== "0") {
    return {
      valid: false,
      reason: `Digit 11 (${citizenshipDigit}) must be 0 (SA Citizen), 1 (Permanent Resident), or 2 (Refugee).`,
      id: cleaned
    };
  }

  const controlDigit = cleaned[11];

  // Luhn Modulo-10 check over first 12 digits
  let sum = 0;
  const steps = [];
  for (let i = 0; i < 12; i += 1) {
    const digit = Number(cleaned[i]);
    // 1-based positions 2, 4, 6, 8, 10, 12 (0-based odd indices 1,3,5,7,9,11) are doubled
    const isDoubled = i % 2 === 1;
    let contrib = digit;
    if (isDoubled) {
      const doubled = digit * 2;
      contrib = doubled >= 10 ? doubled - 9 : doubled;
    }
    sum += contrib;
    steps.push({ pos: i + 1, digit, isDoubled, contrib });
  }

  const expectedCheckDigit = (10 - (sum % 10)) % 10;
  const actualCheckDigit = Number(cleaned[12]);
  const checksumPassed = expectedCheckDigit === actualCheckDigit;

  const formattedDob = `${fullYear}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;

  if (!checksumPassed) {
    return {
      valid: false,
      reason: `Luhn checksum mismatch: digit 13 is ${actualCheckDigit}, expected ${expectedCheckDigit}.`,
      id: cleaned,
      dob: formattedDob,
      gender,
      citizenship,
      controlDigit,
      expectedCheckDigit,
      actualCheckDigit,
      luhnSum: sum,
      steps
    };
  }

  return {
    valid: true,
    reason: "Structurally valid 13-digit South African ID (date, citizenship flag, and Luhn Mod-10 checksum passed).",
    id: cleaned,
    dob: formattedDob,
    gender,
    citizenship,
    controlDigit,
    expectedCheckDigit,
    actualCheckDigit,
    luhnSum: sum,
    steps
  };
}

/**
 * Generates a synthetic valid 13-digit SA ID purely for testing tools safely.
 */
export function generateDemoSAId(seedIndex = 0) {
  const bases = [
    "900314512408",
    "861108024508",
    "950722580108",
    "010519043208"
  ];
  const base12 = bases[Math.abs(seedIndex) % bases.length];
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    const d = Number(base12[i]);
    if (i % 2 === 1) {
      const dbl = d * 2;
      sum += dbl >= 10 ? dbl - 9 : dbl;
    } else {
      sum += d;
    }
  }
  const check = (10 - (sum % 10)) % 10;
  return base12 + String(check);
}

/**
 * Computes official Department of Employment and Labour UIF benefits & credits.
 */
export function calculateUIFBenefit({
  benefitType = "unemployment",
  monthlySalary = 10000,
  monthsWorked = 24,
  daysAlreadyClaimed = 0,
  employerTopUp = 0
}) {
  const cleanSalary = Math.max(0, Number(monthlySalary) || 0);
  const cleanMonths = Math.max(0, Math.min(48, Number(monthsWorked) || 0));
  const cleanUsed = Math.max(0, Math.min(365, Number(daysAlreadyClaimed) || 0));
  const cleanTopUp = Math.max(0, Number(employerTopUp) || 0);

  const cappedMonthly = Math.min(cleanSalary, STATUTORY.SALARY_CAP);
  const dailyIncomeY1 = (cappedMonthly * 12) / 365;
  const uncappedDailyIncome = (cleanSalary * 12) / 365;

  let irrPercent = 0;
  if (benefitType === "maternity" || benefitType === "parental" || benefitType === "adoption") {
    irrPercent = STATUTORY.MATERNITY_RATE;
  } else {
    const rawIrr = 29.2 + 7173.92 / (232.92 + dailyIncomeY1);
    irrPercent = Math.min(60, Math.max(38, rawIrr));
  }

  const statutoryDailyBenefit = dailyIncomeY1 * (irrPercent / 100);
  const employerDailyPay = (cleanTopUp * 12) / 365;

  // Employer partial pay + UIF combined cannot exceed 100% of normal salary
  let netDailyBenefit = statutoryDailyBenefit;
  if (cleanTopUp > 0 && cleanSalary > 0) {
    const maxAllowedUif = Math.max(0, uncappedDailyIncome - employerDailyPay);
    netDailyBenefit = Math.min(statutoryDailyBenefit, maxAllowedUif);
  }

  // 1 credit day per 4 days worked, capped at 365 in 4-year cycle
  const approxDaysWorked = Math.round(cleanMonths * (365 / 12));
  const accruedCredits = Math.min(STATUTORY.MAX_CREDIT_DAYS, Math.floor(approxDaysWorked / 4));
  const availableCredits = Math.max(0, accruedCredits - cleanUsed);

  let payableDays = availableCredits;
  let tier1Days = 0;
  let tier2Days = 0;

  if (benefitType === "maternity") {
    payableDays = Math.min(availableCredits, STATUTORY.MATERNITY_MAX_DAYS);
    tier1Days = payableDays;
  } else if (benefitType === "parental") {
    payableDays = Math.min(availableCredits, STATUTORY.PARENTAL_MAX_DAYS);
    tier1Days = payableDays;
  } else if (benefitType === "adoption") {
    payableDays = Math.min(availableCredits, STATUTORY.ADOPTION_MAX_DAYS);
    tier1Days = payableDays;
  } else {
    payableDays = availableCredits;
    tier1Days = Math.min(payableDays, STATUTORY.TIER1_MAX_DAYS);
    tier2Days = Math.max(0, payableDays - STATUTORY.TIER1_MAX_DAYS);
  }

  const tier2DailyBenefit = dailyIncomeY1 * STATUTORY.TIER2_RATE;
  const tier1Total = tier1Days * netDailyBenefit;
  const tier2Total = tier2Days * tier2DailyBenefit;
  const totalEstimatedPayout = tier1Total + tier2Total;
  const estimatedMonthlyTier1 = netDailyBenefit * 30.4167;

  const employeeMonthlyContrib = cappedMonthly * 0.01;
  const employerMonthlyContrib = cappedMonthly * 0.01;

  return {
    benefitType,
    isCapped: cleanSalary > STATUTORY.SALARY_CAP,
    cappedMonthly,
    dailyIncomeY1,
    irrPercent,
    statutoryDailyBenefit,
    netDailyBenefit,
    tier2DailyBenefit,
    approxDaysWorked,
    accruedCredits,
    availableCredits,
    payableDays,
    tier1Days,
    tier2Days,
    tier1Total,
    tier2Total,
    totalEstimatedPayout,
    estimatedMonthlyTier1,
    employeeMonthlyContrib,
    employerMonthlyContrib,
    totalMonthlyContrib: employeeMonthlyContrib + employerMonthlyContrib
  };
}

/**
 * Anonymous Gregorian Easter Sunday algorithm (for SA Good Friday & Family Day).
 */
function getEasterSundayUTC(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

function isoDateUTC(date) {
  return date.toISOString().slice(0, 10);
}

/**
 * Returns Set of ISO dates (YYYY-MM-DD) for South African statutory public holidays,
 * including the Public Holidays Act Sunday-to-Monday rollover rule.
 */
export function getSAPublicHolidays(year) {
  const fixed = [
    [1, 1],
    [3, 21],
    [4, 27],
    [5, 1],
    [6, 16],
    [8, 9],
    [9, 24],
    [12, 16],
    [12, 25],
    [12, 26]
  ];

  const holidays = new Set();
  for (const [month, day] of fixed) {
    const dt = new Date(Date.UTC(year, month - 1, day));
    holidays.add(isoDateUTC(dt));
    if (dt.getUTCDay() === 0) {
      const monday = new Date(dt.getTime() + 86400000);
      holidays.add(isoDateUTC(monday));
    }
  }

  const easter = getEasterSundayUTC(year);
  const goodFriday = new Date(easter.getTime() - 2 * 86400000);
  const familyDay = new Date(easter.getTime() + 86400000);
  holidays.add(isoDateUTC(goodFriday));
  holidays.add(isoDateUTC(familyDay));

  return holidays;
}

export function addSAWorkingDays(startIsoDate, workingDays) {
  const base = new Date(`${startIsoDate}T00:00:00Z`);
  if (Number.isNaN(base.getTime())) {
    return null;
  }

  const cache = new Map();
  let remaining = Math.max(0, Math.round(workingDays));
  let cursor = new Date(base.getTime());

  while (remaining > 0) {
    cursor = new Date(cursor.getTime() + 86400000);
    const yr = cursor.getUTCFullYear();
    if (!cache.has(yr)) {
      cache.set(yr, getSAPublicHolidays(yr));
    }
    const dayOfWeek = cursor.getUTCDay();
    const iso = isoDateUTC(cursor);
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const isHoliday = cache.get(yr).has(iso);
    if (!isWeekend && !isHoliday) {
      remaining -= 1;
    }
  }
  return isoDateUTC(cursor);
}

/**
 * Estimates UIF EFT bank clearing window & next UI-6A continuation window.
 */
export function calculatePaymentTimeline({
  claimStage = "processed",
  eventDateStr,
  bankName = "Capitec / Major SA Bank"
}) {
  if (!eventDateStr) {
    return null;
  }
  const base = new Date(`${eventDateStr}T00:00:00Z`);
  if (Number.isNaN(base.getTime())) {
    return null;
  }

  let minWorkingDays = 2;
  let maxWorkingDays = 3;
  let stageSummary = "EFT Batch Released — Bank Clearing";

  if (claimStage === "new_claim") {
    minWorkingDays = 7;
    maxWorkingDays = 21;
    stageSummary = "New Clean Claim Assessment + First Payout";
  } else if (claimStage === "continuation") {
    minWorkingDays = 3;
    maxWorkingDays = 7;
    stageSummary = "Follow-Up UI-6A Continuation Processing";
  }

  const earliestClearDate = addSAWorkingDays(eventDateStr, minWorkingDays);
  const latestClearDate = addSAWorkingDays(eventDateStr, maxWorkingDays);
  const nextContinuationDate = isoDateUTC(new Date(base.getTime() + 30 * 86400000));
  const lateThresholdDate = addSAWorkingDays(eventDateStr, maxWorkingDays + 3);

  return {
    claimStage,
    stageSummary,
    bankName,
    eventDateStr,
    minWorkingDays,
    maxWorkingDays,
    earliestClearDate,
    latestClearDate,
    nextContinuationDate,
    lateThresholdDate
  };
}

/**
 * Calculates statutory 90-day UI-12 appeal deadline from rejection date.
 */
export function calculateAppealDeadline(rejectionDateStr) {
  if (!rejectionDateStr) {
    return null;
  }
  const rej = new Date(`${rejectionDateStr}T00:00:00Z`);
  if (Number.isNaN(rej.getTime())) {
    return null;
  }

  const deadline = new Date(rej.getTime() + STATUTORY.APPEAL_WINDOW_DAYS * 86400000);
  const today = new Date();
  const todayUtc = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  const daysRemaining = Math.ceil((deadline.getTime() - todayUtc.getTime()) / 86400000);

  let urgency = "Active Appeal Window";
  let tone = "approved";
  if (daysRemaining < 0) {
    urgency = "90-Day Window Passed (Submit Late Condonation Motivation)";
    tone = "danger";
  } else if (daysRemaining <= 14) {
    urgency = "Urgent — Less Than 14 Days Remaining";
    tone = "pending";
  }

  return {
    rejectionDateStr,
    deadlineStr: isoDateUTC(deadline),
    daysRemaining,
    urgency,
    tone
  };
}

/**
 * Generates customized diagnostic advice based on user's current claim status & wait time.
 */
export function diagnoseClaimStatus({
  claimType = "unemployment",
  statusKey = "pending",
  daysWaiting = "15_30"
}) {
  const typeLabelMap = {
    unemployment: "Unemployment Benefit (UI-2.1)",
    maternity: "Maternity Benefit (UI-2.3)",
    illness: "Illness Benefit (UI-2.2)",
    parental: "Parental Benefit (UI-2.9)",
    adoption: "Adoption Benefit (UI-2.4)",
    dependants: "Dependants Benefit (UI-2.5 / UI-2.6)"
  };

  const label = typeLabelMap[claimType] || "UIF Benefit Claim";
  let headline = "";
  let tone = "info";
  let rootCause = "";
  let actions = [];
  let escalationScript = "";

  if (statusKey === "pending") {
    if (daysWaiting === "0_14") {
      tone = "approved";
      headline = `${label}: Within Standard Initial Assessment Window`;
      rootCause = "Clean UIF applications normally take 7 to 21 working days for initial verification.";
      actions = [
        "Confirm on uFiling (Employment > View My UIF Contributions) that recent monthly dots are Green.",
        "Verify your stamped UI-2.8 banking form and UI-19 termination reason match your ID exactly.",
        "Monitor progress free of charge via *134*843# without submitting duplicate applications."
      ];
    } else {
      tone = "pending";
      headline = `${label}: Delayed Beyond Standard Processing Window`;
      rootCause = "Extended Pending status usually signals a missing UI-19 termination declaration, unpaid employer contributions (Grey/Red dots), or missing UI-2.7 remuneration proof.";
      actions = [
        "Log into ufiling.labour.gov.za to inspect whether your last employer shows Red or Grey months.",
        "Request a signed UI-19 (and UI-2.7 if still employed on maternity or illness leave) from HR.",
        "Call 0800 030 007 between 07:30 and 16:00 with your ID and reference number to ask which document is blocking adjudication."
      ];
    }
  } else if (statusKey === "approved") {
    tone = "approved";
    headline = `${label}: Approved — Awaiting EFT Pay Date & Continuation`;
    rootCause = "Your claim passed eligibility checks and credits are active.";
    actions = [
      "Dial *134*843# (Option 2: Payment Status) to check whether a Pay Date has been scheduled.",
      "Submit your Form UI-6A continuation confirmation every 30 to 35 days so monthly payments keep triggering.",
      "Wait 2 to 3 working days after Payment Processed before expecting funds in your bank."
    ];
  } else if (statusKey === "paid") {
    tone = daysWaiting === "0_14" ? "paid" : "pending";
    headline = `${label}: Payment Processed — EFT Clearing Check`;
    rootCause = "UIF released the EFT instruction; delays beyond 3 working days typically point to bank account mismatches or dormant account blocks.";
    actions = [
      "Count 2 to 3 full working days (skipping weekends and SA public holidays) from the Pay Date.",
      "Call 0800 030 007 to confirm the last four digits of the bank account that received the batch.",
      "Submit a fresh bank-stamped UI-2.8 form at a Labour Centre if the transfer bounced."
    ];
  } else if (statusKey === "suspended") {
    tone = "pending";
    headline = `${label}: Suspended / Reserved — Immediate Verification Required`;
    rootCause = "Automated controls flagged a bank verification failure, name mismatch, overlapping payroll declaration, or missed UI-6A continuation.";
    actions = [
      "Obtain a fresh bank-stamped UI-2.8 form or official bank confirmation letter matching your SA ID.",
      "Confirm no former employer erroneously declared you as actively salaried after your termination date.",
      "Escalate to your Provincial Labour Centre email or visit with your ID and UI-19."
    ];
  } else if (statusKey === "rejected") {
    tone = "danger";
    headline = `${label}: Rejected — 90-Day UI-12 Appeal Window Applies`;
    rootCause = "Claims are typically disallowed due to voluntary resignation, abscondment on UI-19, late submission, or insufficient credit days.";
    actions = [
      "Check the exact rejection code on UIF Online or via 0800 030 007.",
      "Prepare Form UI-12 (Notice of Appeal) within 90 calendar days of receiving the refusal notice.",
      "Attach proof correcting the record (constructive dismissal CCMA award, corrected UI-19, or payslips proving deductions)."
    ];
  } else {
    tone = "pending";
    headline = `${label}: No Employer Record / Missing Declarations`;
    rootCause = "Your employer may not have registered you on uFiling or captured an incorrect ID number.";
    actions = [
      "Dial *134*843# and select Employee Registration to verify whether your ID appears under your employer.",
      "Gather 6 months of payslips showing 1% UIF deductions plus your employment contract.",
      "Report non-declaration to your nearest Department of Employment and Labour Centre."
    ];
  }

  escalationScript = `Enquiry: ${headline}. ID Number: [ENTER-13-DIGIT-ID]. Benefit: ${label}. Please confirm missing compliance items (UI-19 / UI-2.7 / UI-2.8) or scheduled EFT payout batch date under the Unemployment Insurance Act.`;

  return { headline, tone, rootCause, actions, escalationScript };
}
