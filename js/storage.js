const STORAGE_KEY = "personal_hub_finance_payroll_v1";
const FIREBASE_API_KEY = "AIzaSyA2NHb03ibIdf_khr_eRJazIdABV1WPbKc";
const OWNER_UID = "xID0UW0PYhaJpgh9rGXPSG5vduq2";
const AUTH_SESSION_KEY = "anxoni_owner_auth_v1";

const DEFAULT_EXPENSE_CATEGORIES = [
  "Food & Dining",
  "Transportation",
  "Shopping",
  "Bills & Utilities",
  "Education",
  "Health",
  "Entertainment",
  "Personal Care",
  "Groceries",
  "Others"
];

const DEFAULT_INCOME_CATEGORIES = [
  "Salary",
  "Tips",
  "Commission",
  "Business Income",
  "Allowance",
  "Other Income"
];

const DEFAULT_PROJECTS = [
  {
    id: "proj-1",
    title: "MyMoney Pro Budget & Wallet System",
    stack: ["HTML", "CSS", "JavaScript"],
    description: "Multi-account tracker with Salary, Tips/Commission, Cash, Bank, GCash, Maya, and Savings wallets plus monthly budget alerts.",
    link: "budget.html"
  },
  {
    id: "proj-2",
    title: "Semi-Monthly Restaurant Attendance & Payroll",
    stack: ["HTML", "CSS", "JavaScript"],
    description: "1st–15th and 16th–End cutoff calendar with overnight shift hours, meal deductions, overtime, holiday pay, and printable payslips.",
    link: "salary.html"
  },
  {
    id: "proj-3",
    title: "Personal Portfolio & Dashboard Hub",
    stack: ["HTML", "CSS", "JavaScript"],
    description: "Responsive dark/light mode hub with LocalStorage persistence, CSV/JSON export, and live financial summaries.",
    link: "index.html"
  },
  {
    id: "proj-4",
    title: "Shift & Expense CSV Analyzer Script",
    stack: ["Python"],
    description: "Command-line utility script for validating attendance CSV exports, summarizing monthly expenses, and generating clean JSON backups.",
    link: "portfolio.html"
  }
];

const DEFAULT_STATE = {
  theme: "dark",
  profile: {
    brandTitle: "ANXONI",
    fullName: "Antonie De Leon",
    subtitle: "Web Developer & Student Builder",
    intro: "Full-stack enthusiast and web builder crafting practical tools for personal budgeting, semi-monthly payroll, and cloud sync."
  },
  portfolioDetails: {
    firstName: "Antonie",
    lastName: "De Leon",
    badge1: "FIRST-YEAR COLLEGE STUDENT",
    badge2: "WEB & SYSTEM BUILDER",
    heroBio: "A student developer interested in web development, cloud-synced personal finance systems, and building practical tools that solve everyday problems.",
    school1: "College / University Name",
    course1: "Bachelor of Science in Information Technology",
    school2: "Senior High School",
    course2: "ICT / STEM Strand",
    photoUrl: "",
    email: "deleonantonie11@gmail.com",
    github: "deleonantonie11-oss"
  },
  accounts: [
    { id: "acc-salary", name: "Salary Account", balance: 0 },
    { id: "acc-tips", name: "Tips / Commission Account", balance: 0 },
    { id: "acc-cash", name: "Cash", balance: 0 },
    { id: "acc-bank", name: "Bank Account", balance: 0 },
    { id: "acc-gcash", name: "GCash", balance: 0 },
    { id: "acc-maya", name: "Maya", balance: 0 },
    { id: "acc-savings", name: "Savings Account", balance: 0 }
  ],
  customExpenseCategories: [],
  hiddenDefaultExpenseCategories: [],
  transactions: [],
  budgets: {
    overall: 15000,
    categories: {
      "Food & Dining": 4500,
      "Transportation": 2000,
      "Groceries": 3500
    }
  },
  savingsGoals: [],
  payroll: {
    employeeName: "Antonie De Leon",
    dailyRate: 645,
    regularHoursRef: 8,
    mealDeductionPerMeal: 76.74,
    overtimeMultiplier: 1.25,
    holidayRates: {
      regularWorkday: 1.0,
      specialNonWorking: 1.3,
      regularHoliday: 2.0
    },
    attendance: {},
    savedPayrolls: []
  },
  messages: []
};

/* ============================================================================
   OWNER AUTHENTICATION HELPERS (FIREBASE AUTH REST API)
   ============================================================================ */
function getOwnerSession() {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw);
    if (!session || session.localId !== OWNER_UID || !session.idToken) return null;
    return session;
  } catch {
    return null;
  }
}

function isOwnerAuthenticated() {
  return Boolean(getOwnerSession());
}

async function loginAsOwner(email, password) {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true })
    }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || "Invalid email or password.");
  }
  if (data.localId !== OWNER_UID) {
    throw new Error("Unauthorized account. Only the site owner can edit.");
  }
  const session = {
    idToken: data.idToken,
    refreshToken: data.refreshToken,
    localId: data.localId,
    email: data.email,
    expiresAt: Date.now() + (Number(data.expiresIn || 3600) - 120) * 1000
  };
  localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
  return session;
}

async function getValidOwnerToken() {
  const session = getOwnerSession();
  if (!session) return null;
  if (Date.now() < (session.expiresAt || 0)) {
    return session.idToken;
  }
  try {
    const res = await fetch(
      `https://securetoken.googleapis.com/v1/token?key=${FIREBASE_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(session.refreshToken)}`
      }
    );
    const data = await res.json();
    if (!res.ok || !data.id_token) {
      logoutOwner();
      return null;
    }
    session.idToken = data.id_token;
    session.refreshToken = data.refresh_token || session.refreshToken;
    session.expiresAt = Date.now() + (Number(data.expires_in || 3600) - 120) * 1000;
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
    return session.idToken;
  } catch {
    return session.idToken;
  }
}

function logoutOwner() {
  localStorage.removeItem(AUTH_SESSION_KEY);
}

/* ============================================================================
   STATE CLONING, NORMALIZATION & STORAGE HELPERS
   ============================================================================ */
function cloneDefault() {
  return JSON.parse(JSON.stringify(DEFAULT_STATE));
}

function normalizeSyncedState(parsed) {
  const base = cloneDefault();
  if (!parsed || typeof parsed !== "object") return base;
  return {
    ...base,
    ...parsed,
    profile: { ...base.profile, ...(parsed.profile || {}) },
    portfolioDetails: { ...base.portfolioDetails, ...(parsed.portfolioDetails || {}) },
    accounts: Array.isArray(parsed.accounts) ? parsed.accounts : base.accounts,
    customExpenseCategories: Array.isArray(parsed.customExpenseCategories) ? parsed.customExpenseCategories : [],
    hiddenDefaultExpenseCategories: Array.isArray(parsed.hiddenDefaultExpenseCategories) ? parsed.hiddenDefaultExpenseCategories : [],
    transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
    budgets: {
      ...base.budgets,
      ...(parsed.budgets || {}),
      categories: (parsed.budgets && parsed.budgets.categories && typeof parsed.budgets.categories === "object")
        ? { ...parsed.budgets.categories }
        : { ...base.budgets.categories }
    },
    savingsGoals: Array.isArray(parsed.savingsGoals) ? parsed.savingsGoals : [],
    payroll: {
      ...base.payroll,
      ...(parsed.payroll || {}),
      holidayRates: {
        ...base.payroll.holidayRates,
        ...((parsed.payroll && parsed.payroll.holidayRates) || {})
      },
      attendance: (parsed.payroll && parsed.payroll.attendance) || {},
      savedPayrolls: (parsed.payroll && parsed.payroll.savedPayrolls) || []
    },
    messages: Array.isArray(parsed.messages) ? parsed.messages : [],
    _lastSyncedAt: Number(parsed._lastSyncedAt) || 0
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = cloneDefault();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw);
    return normalizeSyncedState(parsed);
  } catch (err) {
    console.error("Storage load error:", err);
    return cloneDefault();
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function formatPeso(val) {
  const num = Number(val) || 0;
  return "₱" + num.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function isValidAmount(val) {
  const n = Number(val);
  return Number.isFinite(n) && n > 0;
}

function getAllExpenseCategories(state) {
  const hidden = new Set(state.hiddenDefaultExpenseCategories || []);
  const activeDefaults = DEFAULT_EXPENSE_CATEGORIES.filter((c) => !hidden.has(c));
  return [...activeDefaults, ...(state.customExpenseCategories || [])];
}

function deleteExpenseCategory(state, categoryName) {
  if (!categoryName || categoryName === "Others") return false;
  if (DEFAULT_EXPENSE_CATEGORIES.includes(categoryName)) {
    state.hiddenDefaultExpenseCategories = state.hiddenDefaultExpenseCategories || [];
    if (!state.hiddenDefaultExpenseCategories.includes(categoryName)) {
      state.hiddenDefaultExpenseCategories.push(categoryName);
    }
  }
  state.customExpenseCategories = (state.customExpenseCategories || []).filter((c) => c !== categoryName);
  if (state.budgets && state.budgets.categories) {
    delete state.budgets.categories[categoryName];
  }
  return true;
}

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function currentMonthYM() {
  return todayISO().slice(0, 7);
}

/* ============================================================================
   ANTI-OVERWRITE FIREBASE REALTIME DATABASE REST SYNC (OWNER-ONLY WRITE)
   ============================================================================ */
const FIREBASE_REST_URL =
  "https://anxoni-3ddfb-default-rtdb.asia-southeast1.firebasedatabase.app/personal_finance_sync/antonie_anxoni_hub_2026.json";

let isRemoteApplying = false;
let isPushingToCloud = false;
let suppressPullUntil = 0;
let pushDebounceTimer = null;
let lastKnownSyncStamp = (() => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return 0;
    return Number(JSON.parse(raw)._lastSyncedAt) || 0;
  } catch {
    return 0;
  }
})();

function updateSyncStatusBadge(text, isOnline) {
  const pill = document.querySelector(".status-pill");
  if (!pill) return;
  const ownerTag = isOwnerAuthenticated() ? "Owner · " : "View-Only · ";
  pill.innerHTML = `<span class="status-dot" style="background:${isOnline ? "var(--positive)" : "var(--warning)"};box-shadow:0 0 8px ${isOnline ? "var(--positive)" : "var(--warning)"};"></span> ${ownerTag}${text}`;
}

function refreshActivePageUI() {
  if (typeof applyTheme === "function") {
    isRemoteApplying = true;
    applyTheme(appState.theme);
    isRemoteApplying = false;
  }
  if (typeof renderProfileInfo === "function") renderProfileInfo();
  if (typeof renderHomeDashboard === "function") renderHomeDashboard();
  if (typeof refreshBudgetModule === "function") refreshBudgetModule();
  if (typeof renderCalendarAndSummary === "function") {
    renderCalendarAndSummary();
    if (typeof renderSavedPayrolls === "function") renderSavedPayrolls();
  }
  if (typeof renderCustomPortfolioData === "function") renderCustomPortfolioData();
}

async function pushStateToFirebase(state) {
  if (isRemoteApplying) return;

  // Only authenticated Owner can push changes to Firebase
  const token = await getValidOwnerToken();
  if (!token) {
    updateSyncStatusBadge("Public View-Only", true);
    return;
  }

  const now = Date.now();
  lastKnownSyncStamp = Math.max(now, lastKnownSyncStamp + 1);
  suppressPullUntil = now + 8000;
  state._lastSyncedAt = lastKnownSyncStamp;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));

  clearTimeout(pushDebounceTimer);
  pushDebounceTimer = setTimeout(async () => {
    isPushingToCloud = true;
    updateSyncStatusBadge("Syncing...", true);
    try {
      const cleanPayload = JSON.parse(JSON.stringify(state));
      cleanPayload._lastSyncedAt = lastKnownSyncStamp;

      const res = await fetch(`${FIREBASE_REST_URL}?auth=${encodeURIComponent(token)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cleanPayload)
      });

      if (!res.ok) throw new Error("HTTP " + res.status);
      suppressPullUntil = Date.now() + 5000;
      updateSyncStatusBadge("Cloud Synced", true);
    } catch (err) {
      console.warn("Firebase REST push error:", err);
      updateSyncStatusBadge("Sync Error / Re-login", false);
    } finally {
      isPushingToCloud = false;
    }
  }, 350);
}

async function pullStateFromFirebase(isInitial = false) {
  if (isPushingToCloud || (!isInitial && Date.now() < suppressPullUntil)) {
    return;
  }

  try {
    const res = await fetch(FIREBASE_REST_URL + "?t=" + Date.now());
    if (!res.ok) throw new Error("HTTP " + res.status);
    const cloudVal = await res.json();

    if (isPushingToCloud || (!isInitial && Date.now() < suppressPullUntil)) {
      return;
    }

    if (!cloudVal) {
      if (isInitial && isOwnerAuthenticated() && typeof appState !== "undefined") {
        await pushStateToFirebase(appState);
      } else {
        updateSyncStatusBadge("Cloud Synced", true);
      }
      return;
    }

    const remoteStamp = Number(cloudVal._lastSyncedAt) || 0;

    if (isOwnerAuthenticated() && lastKnownSyncStamp > remoteStamp && typeof appState !== "undefined") {
      await pushStateToFirebase(appState);
      return;
    }

    if (isOwnerAuthenticated() && remoteStamp <= lastKnownSyncStamp) {
      updateSyncStatusBadge("Cloud Synced", true);
      return;
    }

    if (!isOwnerAuthenticated() && remoteStamp === lastKnownSyncStamp && !isInitial) {
      updateSyncStatusBadge("Cloud Synced", true);
      return;
    }

    lastKnownSyncStamp = remoteStamp;
    const localTheme = typeof appState !== "undefined" ? appState.theme : null;
    const merged = normalizeSyncedState(cloudVal);
    if (localTheme) merged.theme = localTheme;

    isRemoteApplying = true;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));

    if (typeof appState !== "undefined") {
      Object.assign(appState, merged);
      refreshActivePageUI();
    }

    isRemoteApplying = false;
    updateSyncStatusBadge("Cloud Synced", true);
  } catch (err) {
    isRemoteApplying = false;
    console.warn("Firebase REST pull error:", err);
    updateSyncStatusBadge("Offline Ready", false);
  }
}

const _localSaveState = saveState;
saveState = function (state) {
  _localSaveState(state);
  pushStateToFirebase(state);
};

window.addEventListener("DOMContentLoaded", () => {
  pullStateFromFirebase(true);
  setInterval(() => pullStateFromFirebase(false), 6000);
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    pullStateFromFirebase(false);
  }
});
