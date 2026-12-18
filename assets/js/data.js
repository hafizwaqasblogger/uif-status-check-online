/**
 * UIFVerify SA — Verified Official Data Registry
 * All official South African UIF facts, URLs, forms, status meanings,
 * provincial Labour Centres, and competitor benchmark analysis.
 */

export const OFFICIAL_CHANNELS = {
  uifOnline: {
    name: "UIF Online Claims Portal",
    url: "https://uifonline.labour.gov.za",
    domain: "uifonline.labour.gov.za",
    purpose: "Primary official portal for individuals to submit benefit claims (unemployment, maternity, illness, adoption, dependants) and check live claim or payment status."
  },
  uFiling: {
    name: "uFiling Contributions Portal",
    url: "https://ufiling.labour.gov.za/uif/",
    domain: "ufiling.labour.gov.za",
    purpose: "Official portal for employers to submit monthly declarations and for employees to verify Green/Grey/Red employer UIF contribution records."
  },
  labourMain: {
    name: "Department of Employment and Labour",
    url: "https://www.labour.gov.za",
    domain: "labour.gov.za",
    purpose: "Official government source for blank UI-series forms, statutory legislation, and provincial Labour Centre directories."
  },
  ussd: "*134*843#",
  callCentre: "0800 030 007",
  callCentreHours: "Monday to Friday, 07:30 to 16:00",
  switchboard: "012 337 1997",
  headOfficeAddress: "UIF Building (Absa Towers), 230 Lillian Ngoyi Street, Pretoria Central, 0002",
  emails: {
    general: "uifcallcenter@labour.gov.za",
    ufiling: "ufiling@labour.gov.za",
    complaints: "uifcomplaints@labour.gov.za"
  }
};

export const STATUTORY_CONSTANTS = {
  monthlySalaryCapZAR: 17712,
  contributionRateEmployee: 0.01,
  contributionRateEmployer: 0.01,
  maxMonthlyContributionPerParty: 177.12,
  maxCreditDays: 365,
  creditCycleMonths: 48,
  daysWorkedPerCreditDay: 4,
  tier1FullRateMaxDays: 238,
  tier2TaperRate: 0.20,
  maternityFlatRate: 0.66,
  maternityMaxDays: 121,
  parentalMaxDays: 10,
  adoptionMaxDays: 70,
  appealDeadlineDays: 90,
  continuationIntervalDays: "30 to 35",
  firstPaymentWorkingDays: "7 to 21",
  followUpWorkingDays: "3 to 7",
  bankClearingWorkingDays: "2 to 3"
};

export const STATUS_CODES = [
  {
    key: "submitted",
    code: "Application Received / Submitted",
    category: "Claim Intake",
    tone: "info",
    meaning: "The Department of Employment and Labour has logged your claim file into the electronic queue for verification.",
    typicalCause: "Normal initial state right after submitting online on UIF Online or at a Labour Centre.",
    action: "Confirm that your UI-19 employer declaration, certified ID copy, and stamped UI-2.8 banking form are attached and legible."
  },
  {
    key: "pending",
    code: "Pending Adjudication / In Progress",
    category: "Assessment",
    tone: "pending",
    meaning: "A claims assessor or automated rule engine is reviewing your employment history, termination reason, and UIF credit balance.",
    typicalCause: "Stays stuck for more than 21 business days when your former employer has not submitted your UI-19 or monthly uFiling declarations.",
    action: "Log into uFiling under Employment > View My UIF Contributions to inspect Green/Grey/Red status dots, or call 0800 030 007."
  },
  {
    key: "approved",
    code: "Approved / Authorized",
    category: "Decision",
    tone: "approved",
    meaning: "The UIF assessor verified your contributions, confirmed your termination eligibility, and unlocked your benefit credit days.",
    typicalCause: "Claim passed compliance checks; awaiting scheduled EFT payout batch generation.",
    action: "Monitor your dashboard or *134*843# for a Pay Date and ensure you submit Form UI-6A continuation confirmations every 30 to 35 days."
  },
  {
    key: "pay_date",
    code: "Pay Date Scheduled / Payment in Progress",
    category: "Disbursement",
    tone: "paid",
    meaning: "UIF has assigned your approved claim to an active electronic funds transfer (EFT) batch with a target payout date.",
    typicalCause: "Standard payment scheduling after claim approval or after clearing a monthly UI-6A continuation submission.",
    action: "Wait 2 to 3 working days after the Pay Date (excluding weekends and South African public holidays) for bank clearing."
  },
  {
    key: "paid",
    code: "Payment Processed / Paid",
    category: "Disbursement",
    tone: "paid",
    meaning: "The UIF treasury has released the EFT disbursement to the banking network for your nominated UI-2.8 account.",
    typicalCause: "Money has left UIF servers and is moving through interbank EFT settlement.",
    action: "If funds do not reflect within 3 working days, verify your account status and ID match on Form UI-2.8 with 0800 030 007."
  },
  {
    key: "suspended",
    code: "Suspended / Payment Reserved",
    category: "Exception",
    tone: "pending",
    meaning: "Automated or manual compliance controls have temporarily paused payouts while resolving an account or employment discrepancy.",
    typicalCause: "Invalid or inactive bank account on UI-2.8, name mismatch against your SA ID, missed continuation filing, or overlapping employer payroll declaration.",
    action: "Visit a Labour Centre or call 0800 030 007 with a fresh bank-stamped UI-2.8 form or updated employer separation letter."
  },
  {
    key: "rejected",
    code: "Rejected / Disallowed",
    category: "Decision",
    tone: "danger",
    meaning: "A claims officer declined the application based on statutory rules in the Unemployment Insurance Act (63 of 2001).",
    typicalCause: "Voluntary resignation, abscondment recorded on UI-19, applying outside filing windows, zero verified credits, or disputed termination code.",
    action: "Exercise your legal right to appeal within 90 calendar days using Form UI-12 accompanied by CCMA awards or supporting proof."
  },
  {
    key: "finalised",
    code: "Finalised / Exhausted",
    category: "Closed",
    tone: "info",
    meaning: "All accumulated UIF credit days allocated to that claim cycle have been paid out in full and the file is closed.",
    typicalCause: "Your available credits (up to 365 days over a rolling 4-year cycle) reached zero.",
    action: "New claims require fresh employment contributions before building up new UIF credit days."
  },
  {
    key: "contrib_green",
    code: "uFiling Green Indicator (Paid)",
    category: "Contribution Dot",
    tone: "approved",
    meaning: "Your employer declared your monthly remuneration and successfully paid the 2% UIF contribution (1% employee + 1% employer) to SARS/UIF.",
    typicalCause: "Compliant payroll submission.",
    action: "No action needed; those working days actively accumulate credit days at 1 credit per 4 days worked."
  },
  {
    key: "contrib_red_grey",
    code: "uFiling Grey / Red Indicator (Pending or Missing)",
    category: "Contribution Dot",
    tone: "danger",
    meaning: "Monthly declaration data or UIF payment from your employer is missing, unallocated, or flagged as unpaid.",
    typicalCause: "Employer failed to file monthly UI-19/uFiling updates or has an outstanding SARS/UIF balance.",
    action: "Request updated payslips and a signed UI-19 from HR; if the employer refuses, report non-compliance to a Labour Centre."
  }
];

export const UI_FORMS = [
  {
    code: "UI-19",
    title: "Declaration of Employment & Termination",
    owner: "Employer",
    benefitTypes: ["Unemployment", "Maternity", "Illness", "Adoption", "Parental", "Dependants"],
    summary: "Records employee start date, end date, monthly earnings, and exact reason for termination. Missing or inaccurate UI-19 codes are the #1 cause of Pending claims."
  },
  {
    code: "UI-2.1",
    title: "Application for Unemployment Benefits",
    owner: "Claimant",
    benefitTypes: ["Unemployment"],
    summary: "Primary statutory application form for retrenched, dismissed, or contract-expired contributors seeking unemployment payouts."
  },
  {
    code: "UI-2.2",
    title: "Application for Illness Benefits",
    owner: "Claimant + Medical Practitioner",
    benefitTypes: ["Illness"],
    summary: "Used when unable to work due to illness for more than 14 consecutive days while receiving less than 100% salary; requires a registered doctor's stamp."
  },
  {
    code: "UI-2.3",
    title: "Application for Maternity Benefits",
    owner: "Claimant + Medical/Birth Proof",
    benefitTypes: ["Maternity"],
    summary: "Claims up to 121 consecutive days (17.32 weeks) at the 66% statutory flat rate; file before birth or within 6 to 12 months."
  },
  {
    code: "UI-2.4",
    title: "Application for Adoption Benefits",
    owner: "Claimant + Court Order",
    benefitTypes: ["Adoption"],
    summary: "Filed by an adoptive parent caring for a legally adopted child under age two within 12 months of the court adoption order."
  },
  {
    code: "UI-2.5",
    title: "Application for Dependant's Benefits (Spouse / Life Partner)",
    owner: "Surviving Spouse / Partner",
    benefitTypes: ["Dependants"],
    summary: "Enables a surviving spouse or life partner of a deceased UIF contributor to claim available benefit credits."
  },
  {
    code: "UI-2.6",
    title: "Application for Dependant's Benefits (Children / Other)",
    owner: "Guardian / Nominated Beneficiary",
    benefitTypes: ["Dependants"],
    summary: "Used by guardians of minor children or nominated dependants when there is no surviving spouse claiming under UI-2.5."
  },
  {
    code: "UI-2.7",
    title: "Declaration of Remuneration Whilst Still in Employment",
    owner: "Employer",
    benefitTypes: ["Maternity", "Illness", "Adoption", "Parental"],
    summary: "Confirms what partial salary (if any) the employer continues paying during leave so UIF calculates the exact top-up difference."
  },
  {
    code: "UI-2.8",
    title: "Bank Account Details Authorization Form",
    owner: "Claimant + Bank Stamp",
    benefitTypes: ["Unemployment", "Maternity", "Illness", "Adoption", "Parental", "Dependants"],
    summary: "Authorizes EFT payouts into your personal South African bank account; must match your SA ID name and carry an official bank stamp or certified statement."
  },
  {
    code: "UI-2.9",
    title: "Application for Parental / Commissioning Parental Benefits",
    owner: "Claimant",
    benefitTypes: ["Parental", "Adoption"],
    summary: "Covers 10 consecutive days of parental leave at 66% payout or surrogacy commissioning parental benefits; file within 12 months of birth or placement."
  },
  {
    code: "UI-6A",
    title: "Continuation of Payment Form",
    owner: "Claimant",
    benefitTypes: ["Unemployment", "Illness", "Maternity"],
    summary: "Submitted every 30 to 35 days (via UIF Online, mobile app, *134*843#, or Labour Centre) to prove ongoing eligibility and trigger your next payout cycle."
  },
  {
    code: "UI-12",
    title: "Notice of Appeal Against Claims Officer Decision",
    owner: "Claimant",
    benefitTypes: ["Appeals"],
    summary: "Must be submitted in writing within 90 calendar days of receiving a rejection or reduction notice to escalate the decision to the Regional Appeals Committee."
  }
];

export const PROVINCIAL_OFFICES = [
  {
    province: "National UIF Head Office (Pretoria)",
    city: "Pretoria Central",
    phone: "0800 030 007 / 012 337 1997",
    fax: "086 649 2012",
    email: "uifcallcenter@labour.gov.za",
    address: "UIF Building (Absa Towers), 230 Lillian Ngoyi Street, Pretoria Central, 0002",
    postal: "PO Box 1851, Pretoria, 0001",
    hours: "Mon–Fri, 07:30–16:00"
  },
  {
    province: "Gauteng",
    city: "Johannesburg",
    phone: "(011) 853 0300",
    fax: "(011) 853 0470",
    email: "gp.customercare@labour.gov.za",
    address: "77 de Korte Street, Braamfontein, Johannesburg",
    postal: "PO Box 4560, Johannesburg, 2000",
    hours: "Mon–Fri, 07:30–16:00"
  },
  {
    province: "Western Cape",
    city: "Cape Town",
    phone: "(021) 441 8000",
    fax: "(021) 441 8135",
    email: "wc.customercare@labour.gov.za",
    address: "4th – 6th Floors, 9 Long Street, Cape Town",
    postal: "PO Box 872, Cape Town, 8000",
    hours: "Mon–Fri, 07:30–16:00"
  },
  {
    province: "KwaZulu-Natal",
    city: "Durban",
    phone: "(031) 366 2000",
    fax: "(031) 366 2300",
    email: "kzn.customercare@labour.gov.za",
    address: "11th Floor, Royal Building, 267 Anton Lembede (Smith Street), Durban, 4000",
    postal: "PO Box 940, Durban, 4000",
    hours: "Mon–Fri, 07:30–16:00"
  },
  {
    province: "Eastern Cape",
    city: "East London",
    phone: "(043) 701 3000",
    fax: "(043) 722 1012",
    email: "ec.customercare@labour.gov.za",
    address: "3 Hill Street, East London, 5201",
    postal: "Private Bag X9005, East London, 5201",
    hours: "Mon–Fri, 07:30–16:00"
  },
  {
    province: "Free State",
    city: "Bloemfontein",
    phone: "(051) 505 6200",
    fax: "Via Customer Care",
    email: "fs.customercare@labour.gov.za",
    address: "Laboria House, 43 Charlotte Maxeke Street, Bloemfontein",
    postal: "PO Box 522, Bloemfontein, 9300",
    hours: "Mon–Fri, 07:30–16:00"
  },
  {
    province: "Limpopo",
    city: "Polokwane",
    phone: "(015) 290 1744",
    fax: "(015) 290 1670",
    email: "lp.customercare@labour.gov.za",
    address: "42A Schoeman Street, Polokwane",
    postal: "Private Bag X9368, Polokwane, 0700",
    hours: "Mon–Fri, 07:30–16:00"
  },
  {
    province: "Mpumalanga",
    city: "eMalahleni (Witbank)",
    phone: "(013) 655 8700",
    fax: "(013) 690 2622",
    email: "mp.customercare@labour.gov.za",
    address: "Labour Building, Corner Hofmeyer Street & Beatty Avenue, eMalahleni, 1035",
    postal: "Private Bag X7263, eMalahleni, 1035",
    hours: "Mon–Fri, 07:30–16:00"
  },
  {
    province: "North West",
    city: "Mmabatho",
    phone: "(018) 387 8100",
    fax: "(018) 384 2745",
    email: "nw.customercare@labour.gov.za",
    address: "2nd Floor, Provident House, University Drive, Mmabatho",
    postal: "Private Bag X2040, Mmabatho, 2735",
    hours: "Mon–Fri, 07:30–16:00"
  },
  {
    province: "Northern Cape",
    city: "Kimberley",
    phone: "(053) 838 1500",
    fax: "(053) 832 4798",
    email: "nc.customercare@labour.gov.za",
    address: "Corner Compound and Pniel Road, Kimberley",
    postal: "Private Bag X5012, Kimberley, 8300",
    hours: "Mon–Fri, 07:30–16:00"
  }
];

export const COMPETITOR_BENCHMARK = [
  { name: "uifonline.labour.gov.za", type: "Official Claims Portal", strength: "Live personal claim processing", gap: "Frequent login friction; no calculator, USSD simulator, or status diagnostic plan." },
  { name: "ufiling.labour.gov.za", type: "Official Declarations Portal", strength: "Live Green/Grey/Red employer contribution history", gap: "Confuses claimants because new benefit claims moved to UIF Online." },
  { name: "gov.za", type: "Official Government Directory", strength: "Authoritative overview & *134*843# confirmation", gap: "Static text only; zero interactive tools or payment clearing estimators." },
  { name: "labour.gov.za", type: "Official Department Portal", strength: "Blank UI PDFs & provincial office contacts", gap: "Fragmented pages; no plain-language status troubleshooter." },
  { name: "uifportal.co.za", type: "Independent Guide", strength: "Clear portal vs USSD walkthroughs", gap: "Display ad clutter; no live USSD simulator or Luhn ID checker." },
  { name: "uifpaymentstatus.co.za", type: "Payment Guide", strength: "Covers UI-2.8 bank verification & EFT clearing", gap: "No interactive working-day payment calculator factoring SA public holidays." },
  { name: "statuscheck.co.za", type: "Multi-Service Guide", strength: "Documents *134*843# prompt sequence", gap: "Generic templates; lacks dedicated statutory benefit math breakdown." },
  { name: "uifconnect.co.za", type: "Private Consultancy", strength: "Detailed UI-2.1, continuation & 66% maternity facts", gap: "Commercial lead-gen gates rather than free interactive tools." },
  { name: "paydates.co.za", type: "Grants & UIF Blog", strength: "Covers rejection causes & status definitions", gap: "Mixes SASSA grant dates with UIF, confusing claimants about schedules." },
  { name: "accountingboss.co.za", type: "Payroll & Compliance Blog", strength: "7–21 day processing benchmarks & uFiling steps", gap: "Employer-slanted text; no claimant checklist generator or appeal timer." },
  { name: "pils.org.za", type: "Worker Resource Guide", strength: "Explains Employment > View My UIF Contributions path", gap: "Short static guide with no visual workflow or interactive tools." },
  { name: "allcalculators.co.za", type: "Calculator Utility", strength: "Implements Y1 daily income & 238/365-day taper", gap: "Calculator only; no status decoder, USSD simulator, or Labour Centre finder." }
];
