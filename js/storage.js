const STORAGE_KEY = "personal_hub_finance_payroll_v1";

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
    fullName: "Alex Rivera",
    intro: "Full-stack enthusiast, web builder, and restaurant shift lead crafting practical tools for personal budgeting and semi-monthly payroll."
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
    employeeName: "Alex Rivera",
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

function cloneDefault() {
  return JSON.parse(JSON.stringify(DEFAULT_STATE));
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = cloneDefault();
      saveState(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw);
    const base = cloneDefault();
    return {
      ...base,
      ...parsed,
      profile: { ...base.profile, ...(parsed.profile || {}) },
      budgets: {
        ...base.budgets,
        ...(parsed.budgets || {}),
        categories: { ...base.budgets.categories, ...((parsed.budgets && parsed.budgets.categories) || {}) }
      },
      payroll: {
        ...base.payroll,
        ...(parsed.payroll || {}),
        holidayRates: {
          ...base.payroll.holidayRates,
          ...((parsed.payroll && parsed.payroll.holidayRates) || {})
        },
        attendance: (parsed.payroll && parsed.payroll.attendance) || {},
        savedPayrolls: (parsed.payroll && parsed.payroll.savedPayrolls) || []
      }
    };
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
  return [...DEFAULT_EXPENSE_CATEGORIES, ...(state.customExpenseCategories || [])];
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
