let selectedMonth = currentMonthYM();

function getAccountName(id) {
  const acc = appState.accounts.find((a) => a.id === id);
  return acc ? acc.name : "Unknown Account";
}

function monthTransactions() {
  return appState.transactions.filter((t) => (t.date || "").startsWith(selectedMonth));
}

function populateAccountSelects() {
  const optionsHtml = appState.accounts
    .map((a) => `<option value="${a.id}">${a.name} (${formatPeso(a.balance)})</option>`)
    .join("");

  ["transferFrom", "transferTo", "incomeAccount", "expenseAccount", "contributionSourceAccount", "accountHistorySelect"].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const prev = el.value;
    el.innerHTML = optionsHtml;
    if (prev && [...el.options].some((o) => o.value === prev)) {
      el.value = prev;
    }
  });

  const txAccFilter = document.getElementById("txAccountFilter");
  if (txAccFilter) {
    const prev = txAccFilter.value || "all";
    txAccFilter.innerHTML = `<option value="all">All Accounts</option>` + optionsHtml;
    txAccFilter.value = prev;
  }
}

function populateCategorySelects() {
  const expCats = getAllExpenseCategories(appState);
  const expHtml = expCats.map((c) => `<option value="${c}">${c}</option>`).join("");

  const expSel = document.getElementById("expenseCategory");
  if (expSel) expSel.innerHTML = expHtml;

  const budCatSel = document.getElementById("budgetCategorySelect");
  if (budCatSel) budCatSel.innerHTML = expHtml;

  const txCatFilter = document.getElementById("txCategoryFilter");
  if (txCatFilter) {
    const prev = txCatFilter.value || "all";
    const allCats = [...new Set([...DEFAULT_INCOME_CATEGORIES, ...expCats])];
    txCatFilter.innerHTML = `<option value="all">All Categories</option>` + allCats.map((c) => `<option value="${c}">${c}</option>`).join("");
    txCatFilter.value = prev;
  }

  const customList = document.getElementById("customCategoriesList");
  if (customList) {
    const customs = appState.customExpenseCategories || [];
    customList.innerHTML = customs.length
      ? customs
          .map(
            (c) => `<span class="tag">${c} <button type="button" class="btn-delete-cat" data-del-cat="${c}" style="border:none;background:none;color:var(--negative);cursor:pointer;font-weight:700;margin-left:4px;">×</button></span>`
          )
          .join("")
      : `<span class="muted small-text">No expense categories yet. Add one above.</span>`;
  }
}

function renderBudgetOverview() {
  const mTx = monthTransactions();
  const totalBalance = appState.accounts.reduce((s, a) => s + (Number(a.balance) || 0), 0);
  const savingsAcc = appState.accounts.find((a) => a.id === "acc-savings");
  const goalSaved = (appState.savingsGoals || []).reduce((s, g) => s + (Number(g.saved) || 0), 0);
  const totalSavings = (savingsAcc ? Number(savingsAcc.balance) || 0 : 0) + goalSaved;

  const income = mTx.filter((t) => t.type === "income").reduce((s, t) => s + (Number(t.amount) || 0), 0);
  const expenses = mTx.filter((t) => t.type === "expense").reduce((s, t) => s + (Number(t.amount) || 0), 0);
  const monthlyBudget = Number(appState.budgets.overall) || 0;
  const remaining = monthlyBudget - expenses;

  document.getElementById("bdTotalBalance").textContent = formatPeso(totalBalance);
  document.getElementById("bdTotalIncome").textContent = formatPeso(income);
  document.getElementById("bdTotalExpenses").textContent = formatPeso(expenses);
  document.getElementById("bdTotalSavings").textContent = formatPeso(totalSavings);
  document.getElementById("bdMonthlyBudget").textContent = formatPeso(monthlyBudget);
  const remEl = document.getElementById("bdRemainingBudget");
  remEl.textContent = formatPeso(remaining);
  remEl.className = `kpi-value ${remaining < 0 ? "negative" : ""}`;

  const incByCat = {};
  mTx.filter((t) => t.type === "income").forEach((t) => {
    const k = t.category || "Other Income";
    incByCat[k] = (incByCat[k] || 0) + (Number(t.amount) || 0);
  });
  document.getElementById("incomeOverviewBreakdown").innerHTML = Object.keys(incByCat).length
    ? Object.entries(incByCat).map(([k, v]) => `<div class="list-row"><span>${k}</span><strong class="positive">${formatPeso(v)}</strong></div>`).join("")
    : `<p class="muted small-text">No income recorded for ${selectedMonth}.</p>`;

  const expByCat = {};
  mTx.filter((t) => t.type === "expense").forEach((t) => {
    const k = t.category || "Others";
    expByCat[k] = (expByCat[k] || 0) + (Number(t.amount) || 0);
  });
  document.getElementById("expenseOverviewBreakdown").innerHTML = Object.keys(expByCat).length
    ? Object.entries(expByCat).map(([k, v]) => `<div class="list-row"><span>${k}</span><strong class="negative">${formatPeso(v)}</strong></div>`).join("")
    : `<p class="muted small-text">No expenses recorded for ${selectedMonth}.</p>`;

  document.getElementById("overviewRecentTx").innerHTML = mTx.length
    ? mTx.slice(-6).reverse().map((t) => formatTxRow(t, false)).join("")
    : `<p class="muted small-text">No transactions in ${selectedMonth}.</p>`;
}

function renderAccountsTab() {
  const combined = appState.accounts.reduce((s, a) => s + (Number(a.balance) || 0), 0);
  document.getElementById("combinedWalletBalance").textContent = `Combined Balance: ${formatPeso(combined)}`;

  document.getElementById("accountsGrid").innerHTML = appState.accounts
    .map(
      (acc) => `<div class="wallet-card">
        <div class="card-header-row">
          <strong>${acc.name}</strong>
          <div class="inline-controls">
            <button type="button" class="btn btn-outline btn-sm" data-edit-acc="${acc.id}">Edit</button>
            <button type="button" class="btn btn-danger-outline btn-sm" data-del-acc="${acc.id}">Del</button>
          </div>
        </div>
        <div class="wallet-balance">${formatPeso(acc.balance)}</div>
      </div>`
    )
    .join("");

  const selId = document.getElementById("accountHistorySelect").value;
  const accTx = appState.transactions.filter((t) => t.accountId === selId || t.toAccountId === selId);
  document.getElementById("accountHistoryList").innerHTML = accTx.length
    ? accTx.slice().reverse().map((t) => formatTxRow(t, false)).join("")
    : `<p class="muted small-text">No transactions for this account yet.</p>`;
}

function revertTransactionEffect(tx) {
  if (!tx) return;
  const amt = Number(tx.amount) || 0;
  if (tx.type === "income") {
    const acc = appState.accounts.find((a) => a.id === tx.accountId);
    if (acc) acc.balance = (Number(acc.balance) || 0) - amt;
  } else if (tx.type === "expense") {
    const acc = appState.accounts.find((a) => a.id === tx.accountId);
    if (acc) acc.balance = (Number(acc.balance) || 0) + amt;
  } else if (tx.type === "transfer") {
    const fromAcc = appState.accounts.find((a) => a.id === tx.accountId);
    const toAcc = appState.accounts.find((a) => a.id === tx.toAccountId);
    if (fromAcc) fromAcc.balance = (Number(fromAcc.balance) || 0) + amt;
    if (toAcc) toAcc.balance = (Number(toAcc.balance) || 0) - amt;
  }
}

function isTuitionExpense(category, description) {
  return (
    String(category || "").trim().toLowerCase() === "tuition" ||
    String(description || "").toLowerCase().includes("tuition")
  );
}

function syncTuitionFromExpense(tx) {
  appState.tuitionLedger = appState.tuitionLedger || [];
  const existingIdx = appState.tuitionLedger.findIndex((r) => String(r.txId) === String(tx.id));

  if (tx.type === "expense" && isTuitionExpense(tx.category, tx.description)) {
    const entryData = {
      sem: existingIdx !== -1 ? appState.tuitionLedger[existingIdx].sem : "2nd Sem SY 26-27",
      date: tx.date,
      desc: (tx.description || "TUITION").toUpperCase(),
      debit: 0,
      credit: Number(tx.amount) || 0,
      accountId: tx.accountId,
      txId: tx.id
    };

    if (existingIdx !== -1) {
      appState.tuitionLedger[existingIdx] = {
        ...appState.tuitionLedger[existingIdx],
        ...entryData
      };
    } else {
      appState.tuitionLedger.push({
        id: Number(tx.id) + 1,
        ...entryData
      });
    }
  } else if (existingIdx !== -1) {
    appState.tuitionLedger.splice(existingIdx, 1);
  }
}

function removeLinkedTuitionEntry(txId) {
  if (!Array.isArray(appState.tuitionLedger)) return;
  appState.tuitionLedger = appState.tuitionLedger.filter((r) => String(r.txId) !== String(txId));
}

function formatTxRow(tx, withActions = true) {
  const sign = tx.type === "income" ? "+" : tx.type === "expense" ? "-" : "⇄";
  const colorCls = tx.type === "income" ? "positive" : tx.type === "expense" ? "negative" : "accent";
  const accLabel = tx.type === "transfer"
    ? `${getAccountName(tx.accountId)} → ${getAccountName(tx.toAccountId)}`
    : getAccountName(tx.accountId);

  const actionsHtml = withActions
    ? `<div class="inline-controls">
        ${tx.type !== "transfer" ? `<button type="button" class="btn btn-outline btn-sm" data-edit-tx="${tx.id}">Edit</button>` : ""}
        <button type="button" class="btn btn-danger-outline btn-sm" data-del-tx="${tx.id}">Delete</button>
      </div>`
    : "";

  return `<div class="list-row">
    <div>
      <div><strong>${tx.category || tx.type.toUpperCase()}</strong> · <span class="muted small-text">${tx.description || tx.notes || ""}</span></div>
      <div class="muted small-text">${tx.date || ""} · ${accLabel}</div>
    </div>
    <div class="inline-controls">
      <strong class="${colorCls}">${sign}${formatPeso(tx.amount)}</strong>
      ${actionsHtml}
    </div>
  </div>`;
}

function renderEntryLists() {
  const mTx = monthTransactions();
  document.getElementById("incomeHistoryList").innerHTML =
    mTx.filter((t) => t.type === "income").reverse().map((t) => formatTxRow(t, true)).join("") ||
    `<p class="muted small-text">No income records.</p>`;
  document.getElementById("expenseHistoryList").innerHTML =
    mTx.filter((t) => t.type === "expense").reverse().map((t) => formatTxRow(t, true)).join("") ||
    `<p class="muted small-text">No expense records.</p>`;
}

function renderBudgetsTab() {
  const cap = Number(appState.budgets.overall) || 0;
  document.getElementById("overallBudgetInput").value = cap;

  const mTx = monthTransactions();
  const totalExp = mTx.filter((t) => t.type === "expense").reduce((s, t) => s + (Number(t.amount) || 0), 0);
  const alertsEl = document.getElementById("budgetAlertsBox");
  const alerts = [];

  if (cap > 0) {
    const overallPct = (totalExp / cap) * 100;
    if (overallPct >= 100) {
      alerts.push(`<div class="alert-banner alert-danger">Exceeded Overall Monthly Budget (${overallPct.toFixed(0)}% used)!</div>`);
    } else if (overallPct >= 80) {
      alerts.push(`<div class="alert-banner alert-warn">Approaching Overall Monthly Budget (${overallPct.toFixed(0)}% used).</div>`);
    }
  }

  const catSpend = {};
  mTx.filter((t) => t.type === "expense").forEach((t) => {
    catSpend[t.category] = (catSpend[t.category] || 0) + (Number(t.amount) || 0);
  });

  const catLimits = appState.budgets.categories || {};
  Object.entries(catLimits).forEach(([cat, lim]) => {
    const limitVal = Number(lim) || 0;
    if (limitVal > 0) {
      const spentVal = catSpend[cat] || 0;
      const pct = (spentVal / limitVal) * 100;
      if (pct >= 100) {
        alerts.push(`<div class="alert-banner alert-danger">Exceeded budget for ${cat} (${formatPeso(spentVal)} / ${formatPeso(limitVal)})</div>`);
      } else if (pct >= 80) {
        alerts.push(`<div class="alert-banner alert-warn">Approaching budget limit for ${cat} (${pct.toFixed(0)}%)</div>`);
      }
    }
  });

  alertsEl.innerHTML = alerts.join("");

  const cats = getAllExpenseCategories(appState);
  document.getElementById("categoryBudgetsList").innerHTML = cats
    .map((cat) => {
      const lim = Number(catLimits[cat]) || 0;
      const spent = catSpend[cat] || 0;
      const rem = lim - spent;
      const pct = lim > 0 ? Math.min(100, Math.round((spent / lim) * 100)) : 0;
      const deleteBtnHtml = (appState.customExpenseCategories || []).includes(cat)
        ? `<button type="button" class="btn btn-danger-outline btn-sm" data-del-exp-cat="${cat}">Delete</button>`
        : "";

      return `<div class="list-row" style="flex-direction:column;align-items:stretch;">
        <div class="card-header-row" style="gap:8px;">
          <strong>${cat}</strong>
          <div class="inline-controls">
            <span class="small-text muted">Spent: ${formatPeso(spent)} / Limit: ${formatPeso(lim)} · Rem: ${formatPeso(rem)} (${pct}%)</span>
            ${deleteBtnHtml}
          </div>
        </div>
        <div class="progress-track" style="margin-top:6px;">
          <div class="progress-fill" style="width:${pct}%;background:${pct >= 100 ? "var(--negative)" : pct >= 80 ? "var(--warning)" : "var(--accent)"}"></div>
        </div>
      </div>`;
    })
    .join("");
}

function renderFilteredTransactions() {
  const q = (document.getElementById("txSearchInput")?.value || "").toLowerCase();
  const typeF = document.getElementById("txTypeFilter")?.value || "all";
  const accF = document.getElementById("txAccountFilter")?.value || "all";
  const catF = document.getElementById("txCategoryFilter")?.value || "all";
  const dateF = document.getElementById("txDateFilter")?.value || "";
  const sortF = document.getElementById("txSortOrder")?.value || "newest";

  let list = appState.transactions.filter((t) => {
    if (typeF !== "all" && t.type !== typeF) return false;
    if (accF !== "all" && t.accountId !== accF && t.toAccountId !== accF) return false;
    if (catF !== "all" && t.category !== catF) return false;
    if (dateF && t.date !== dateF) return false;
    if (q) {
      const hay = `${t.description || ""} ${t.notes || ""} ${t.category || ""} ${t.source || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  list.sort((a, b) => {
    const cmp = (a.date || "").localeCompare(b.date || "") || (a.id - b.id);
    return sortF === "newest" ? -cmp : cmp;
  });

  document.getElementById("filteredTransactionsList").innerHTML = list.length
    ? list.map((t) => formatTxRow(t, true)).join("")
    : `<p class="muted small-text">No matching transactions found.</p>`;
}

function renderReportsTab() {
  const today = todayISO();
  const year = today.slice(0, 4);
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);

  const netFor = (pred) =>
    appState.transactions.filter(pred).reduce((s, t) => {
      const a = Number(t.amount) || 0;
      return t.type === "income" ? s + a : t.type === "expense" ? s - a : s;
    }, 0);

  document.getElementById("repDaily").textContent = formatPeso(netFor((t) => t.date === today));
  document.getElementById("repWeekly").textContent = formatPeso(netFor((t) => t.date >= weekAgo && t.date <= today));
  document.getElementById("repMonthly").textContent = formatPeso(netFor((t) => (t.date || "").startsWith(selectedMonth)));
  document.getElementById("repYearly").textContent = formatPeso(netFor((t) => (t.date || "").startsWith(year)));

  const mTx = monthTransactions();
  const mInc = mTx.filter((t) => t.type === "income").reduce((s, t) => s + (Number(t.amount) || 0), 0);
  const mExp = mTx.filter((t) => t.type === "expense").reduce((s, t) => s + (Number(t.amount) || 0), 0);
  drawSimpleBarChart("incomeExpenseChart", ["Income", "Expenses"], [mInc, mExp], ["#34d399", "#f87171"]);

  const catMap = {};
  mTx.filter((t) => t.type === "expense").forEach((t) => {
    catMap[t.category] = (catMap[t.category] || 0) + (Number(t.amount) || 0);
  });
  const topCats = Object.entries(catMap).slice(0, 5);
  drawSimpleBarChart(
    "categoryBreakdownChart",
    topCats.length ? topCats.map((x) => x[0].slice(0, 9)) : ["None"],
    topCats.length ? topCats.map((x) => x[1]) : [0],
    ["#38bdf8", "#3b82f6", "#34d399", "#fbbf24", "#a855f7"]
  );

  const trendLabels = [];
  const trendVals = [];
  const baseDate = new Date();
  for (let i = 3; i >= 0; i--) {
    const d = new Date(baseDate.getFullYear(), baseDate.getMonth() - i, 1);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    trendLabels.push(ym);
    trendVals.push(
      appState.transactions
        .filter((t) => t.type === "expense" && (t.date || "").startsWith(ym))
        .reduce((s, t) => s + (Number(t.amount) || 0), 0)
    );
  }
  drawSimpleBarChart("monthlyTrendChart", trendLabels, trendVals, Array(4).fill("#38bdf8"));

  document.getElementById("reportsAccountSummary").innerHTML = appState.accounts
    .map((a) => `<div class="list-row"><span>${a.name}</span><strong>${formatPeso(a.balance)}</strong></div>`)
    .join("");
}

function renderSavingsTab() {
  const goals = Array.isArray(appState.savingsGoals) ? appState.savingsGoals : [];
  const sel = document.getElementById("contributionGoalSelect");
  if (sel) {
    sel.innerHTML = goals.length
      ? goals.map((g) => `<option value="${g.id}">${g.name}</option>`).join("")
      : `<option value="">Create a goal first</option>`;
  }

  const listEl = document.getElementById("savingsGoalsList");
  if (!listEl) return;

  listEl.innerHTML = goals.length
    ? goals
        .map((g) => {
          const target = Number(g.target) || 1;
          const saved = Number(g.saved) || 0;
          const rem = Math.max(0, target - saved);
          const pct = Math.min(100, Math.round((saved / target) * 100));
          const done = saved >= target;
          return `<div class="list-row" style="flex-direction:column;align-items:stretch;">
            <div class="card-header-row">
              <strong>${g.name} ${done ? '<span class="badge-present">Completed</span>' : ""}</strong>
              <div class="inline-controls">
                <span class="small-text muted">${formatPeso(saved)} / ${formatPeso(target)} · Rem: ${formatPeso(rem)} (${pct}%)</span>
                <button type="button" class="btn btn-danger-outline btn-sm" data-del-goal="${g.id}">Delete</button>
              </div>
            </div>
            <div class="progress-track" style="margin-top:6px;">
              <div class="progress-fill" style="width:${pct}%;background:${done ? "var(--positive)" : "var(--accent)"}"></div>
            </div>
          </div>`;
        })
        .join("")
    : `<p class="muted small-text">No savings goals yet.</p>`;
}

function renderAllCharts() {
  if (document.getElementById("subtab-reports")?.classList.contains("active")) {
    renderReportsTab();
  }
}

function refreshBudgetModule() {
  populateAccountSelects();
  populateCategorySelects();
  renderBudgetOverview();
  renderAccountsTab();
  renderEntryLists();
  renderBudgetsTab();
  renderFilteredTransactions();
  renderReportsTab();
  renderSavingsTab();
  if (typeof renderHomeDashboard === "function") renderHomeDashboard();
}

function guardOwnerAction() {
  if (typeof isOwnerAuthenticated === "function" && !isOwnerAuthenticated()) {
    showToast("Please unlock the website first.");
    return false;
  }
  return true;
}

document.addEventListener("DOMContentLoaded", () => {
  const monthInput = document.getElementById("budgetMonthFilter");
  if (!monthInput) return;

  monthInput.value = selectedMonth;
  ["incomeDate", "expenseDate", "transferDate"].forEach((id) => {
    const el = document.getElementById(id);
    if (el && !el.value) el.value = todayISO();
  });

  // Subtabs
  document.getElementById("budgetSubtabs")?.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-subtab]");
    if (!btn) return;
    document.querySelectorAll(".subtab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".subtab-panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`subtab-${btn.dataset.subtab}`)?.classList.add("active");
    if (btn.dataset.subtab === "reports") renderReportsTab();
    if (btn.dataset.subtab === "savings") renderSavingsTab();
  });

  // Quick params
  const params = new URLSearchParams(window.location.search);
  const quick = params.get("quick");
  const tabParam = params.get("tab");
  if (tabParam) {
    document.querySelector(`.subtab-btn[data-subtab="${tabParam}"]`)?.click();
  } else if (quick === "income" || quick === "expense") {
    document.querySelector(`.subtab-btn[data-subtab="entries"]`)?.click();
    if (quick === "expense") document.getElementById("expenseAmount")?.focus();
    else document.getElementById("incomeAmount")?.focus();
  } else if (quick === "transfer") {
    document.querySelector(`.subtab-btn[data-subtab="accounts"]`)?.click();
  }

  monthInput.addEventListener("change", () => {
    selectedMonth = monthInput.value || currentMonthYM();
    refreshBudgetModule();
  });

  // Add/Edit Account
  document.getElementById("accountForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!guardOwnerAction()) return;
    const editId = document.getElementById("editAccountId").value;
    const name = document.getElementById("accountNameInput").value.trim();
    const balance = Number(document.getElementById("accountBalanceInput").value);
    if (!name || !Number.isFinite(balance)) return;

    if (editId) {
      const acc = appState.accounts.find((a) => a.id === editId);
      if (acc) {
        acc.name = name;
        acc.balance = balance;
      }
      document.getElementById("editAccountId").value = "";
      document.getElementById("cancelEditAccountBtn").style.display = "none";
      showToast("Account updated.");
    } else {
      appState.accounts.push({ id: "acc-" + Date.now(), name, balance });
      showToast("Account added.");
    }
    saveState(appState);
    e.target.reset();
    document.getElementById("accountBalanceInput").value = "0";
    refreshBudgetModule();
  });

  document.getElementById("cancelEditAccountBtn")?.addEventListener("click", () => {
    document.getElementById("editAccountId").value = "";
    document.getElementById("accountForm").reset();
    document.getElementById("cancelEditAccountBtn").style.display = "none";
  });

  document.getElementById("accountsGrid")?.addEventListener("click", (e) => {
    const editId = e.target.dataset.editAcc;
    const delId = e.target.dataset.delAcc;
    if (!editId && !delId) return;
    if (!guardOwnerAction()) return;

    if (editId) {
      const acc = appState.accounts.find((a) => a.id === editId);
      if (!acc) return;
      document.getElementById("editAccountId").value = acc.id;
      document.getElementById("accountNameInput").value = acc.name;
      document.getElementById("accountBalanceInput").value = acc.balance;
      document.getElementById("cancelEditAccountBtn").style.display = "inline-flex";
    } else if (delId) {
      const hasTx = appState.transactions.some((t) => t.accountId === delId || t.toAccountId === delId);
      if (hasTx && !confirm("This account has existing transactions. Delete account anyway?")) return;
      appState.accounts = appState.accounts.filter((a) => a.id !== delId);
      saveState(appState);
      showToast("Account deleted.");
      refreshBudgetModule();
    }
  });

  document.getElementById("accountHistorySelect")?.addEventListener("change", renderAccountsTab);

  // Transfer
  document.getElementById("transferForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!guardOwnerAction()) return;
    const fromId = document.getElementById("transferFrom").value;
    const toId = document.getElementById("transferTo").value;
    const amount = Number(document.getElementById("transferAmount").value);
    const date = document.getElementById("transferDate").value;
    const notes = document.getElementById("transferNote").value.trim();

    if (fromId === toId) {
      showToast("Choose two different accounts.");
      return;
    }
    if (!isValidAmount(amount)) {
      showToast("Enter a valid transfer amount.");
      return;
    }

    const fromAcc = appState.accounts.find((a) => a.id === fromId);
    const toAcc = appState.accounts.find((a) => a.id === toId);
    if (!fromAcc || !toAcc) return;

    fromAcc.balance = (Number(fromAcc.balance) || 0) - amount;
    toAcc.balance = (Number(toAcc.balance) || 0) + amount;

    appState.transactions.push({
      id: Date.now(),
      type: "transfer",
      category: "Transfer",
      accountId: fromId,
      toAccountId: toId,
      amount,
      date,
      description: `${fromAcc.name} → ${toAcc.name}`,
      notes
    });

    saveState(appState);
    e.target.reset();
    document.getElementById("transferDate").value = todayISO();
    showToast("Transfer completed.");
    refreshBudgetModule();
  });

  // Income Form
  document.getElementById("incomeForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!guardOwnerAction()) return;
    const editId = document.getElementById("editIncomeId").value;
    const source = document.getElementById("incomeSource").value.trim();
    const category = document.getElementById("incomeCategory").value;
    const accountId = document.getElementById("incomeAccount").value;
    const amount = Number(document.getElementById("incomeAmount").value);
    const date = document.getElementById("incomeDate").value;
    const notes = document.getElementById("incomeNotes").value.trim();

    if (!isValidAmount(amount)) {
      showToast("Enter a valid income amount.");
      return;
    }

    if (editId) {
      const idx = appState.transactions.findIndex((t) => String(t.id) === String(editId));
      if (idx !== -1) {
        revertTransactionEffect(appState.transactions[idx]);
        appState.transactions[idx] = {
          ...appState.transactions[idx],
          source,
          category,
          accountId,
          amount,
          date,
          description: source,
          notes
        };
        const acc = appState.accounts.find((a) => a.id === accountId);
        if (acc) acc.balance = (Number(acc.balance) || 0) + amount;
      }
      document.getElementById("editIncomeId").value = "";
      document.getElementById("cancelEditIncomeBtn").style.display = "none";
      showToast("Income updated.");
    } else {
      const acc = appState.accounts.find((a) => a.id === accountId);
      if (acc) acc.balance = (Number(acc.balance) || 0) + amount;
      appState.transactions.push({
        id: Date.now(),
        type: "income",
        source,
        category,
        accountId,
        amount,
        date,
        description: source,
        notes
      });
      showToast("Income recorded.");
    }

    saveState(appState);
    e.target.reset();
    document.getElementById("incomeDate").value = todayISO();
    refreshBudgetModule();
  });

  document.getElementById("cancelEditIncomeBtn")?.addEventListener("click", () => {
    document.getElementById("editIncomeId").value = "";
    document.getElementById("incomeForm").reset();
    document.getElementById("incomeDate").value = todayISO();
    document.getElementById("cancelEditIncomeBtn").style.display = "none";
  });

  // Expense Form
  document.getElementById("expenseForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!guardOwnerAction()) return;
    const editId = document.getElementById("editExpenseId").value;
    const category = document.getElementById("expenseCategory").value;
    const accountId = document.getElementById("expenseAccount").value;
    const amount = Number(document.getElementById("expenseAmount").value);
    const date = document.getElementById("expenseDate").value;
    const description = document.getElementById("expenseDescription").value.trim();
    const notes = document.getElementById("expenseNotes").value.trim();

    if (!isValidAmount(amount)) {
      showToast("Enter a valid expense amount.");
      return;
    }

    if (editId) {
      const idx = appState.transactions.findIndex((t) => String(t.id) === String(editId));
      if (idx !== -1) {
        revertTransactionEffect(appState.transactions[idx]);
        appState.transactions[idx] = {
          ...appState.transactions[idx],
          category,
          accountId,
          amount,
          date,
          description,
          notes
        };
        const acc = appState.accounts.find((a) => a.id === accountId);
        if (acc) acc.balance = (Number(acc.balance) || 0) - amount;
        syncTuitionFromExpense(appState.transactions[idx]);
      }
      document.getElementById("editExpenseId").value = "";
      document.getElementById("cancelEditExpenseBtn").style.display = "none";
      showToast("Expense updated.");
    } else {
      const acc = appState.accounts.find((a) => a.id === accountId);
      if (acc) acc.balance = (Number(acc.balance) || 0) - amount;
      const newTx = {
        id: Date.now(),
        type: "expense",
        category,
        accountId,
        amount,
        date,
        description,
        notes
      };
      appState.transactions.push(newTx);
      syncTuitionFromExpense(newTx);
      showToast(isTuitionExpense(category, description) ? "Tuition expense recorded & synced!" : "Expense recorded.");
    }

    saveState(appState);
    e.target.reset();
    document.getElementById("expenseDate").value = todayISO();
    refreshBudgetModule();
  });

  document.getElementById("cancelEditExpenseBtn")?.addEventListener("click", () => {
    document.getElementById("editExpenseId").value = "";
    document.getElementById("expenseForm").reset();
    document.getElementById("expenseDate").value = todayISO();
    document.getElementById("cancelEditExpenseBtn").style.display = "none";
  });

  // Add & Delete Expense Categories
  document.getElementById("addCustomCategoryBtn")?.addEventListener("click", () => {
    if (!guardOwnerAction()) return;
    const inp = document.getElementById("newCustomCategoryInput");
    const name = inp.value.trim();
    if (!name) return;
    appState.customExpenseCategories = appState.customExpenseCategories || [];
    if (!appState.customExpenseCategories.includes(name)) {
      appState.customExpenseCategories.push(name);
    }
    saveState(appState);
    inp.value = "";
    refreshBudgetModule();
    showToast(`Category "${name}" added.`);
  });

  document.getElementById("customCategoriesList")?.addEventListener("click", (e) => {
    const delCat = e.target.dataset.delCat;
    if (!delCat || !guardOwnerAction()) return;
    deleteExpenseCategory(appState, delCat);
    saveState(appState);
    refreshBudgetModule();
    showToast(`Category "${delCat}" deleted.`);
  });

  document.getElementById("categoryBudgetsList")?.addEventListener("click", (e) => {
    const delCat = e.target.dataset.delExpCat;
    if (!delCat || !guardOwnerAction()) return;
    deleteExpenseCategory(appState, delCat);
    saveState(appState);
    refreshBudgetModule();
    showToast(`Category "${delCat}" deleted.`);
  });

  // Overall & Category Budgets
  document.getElementById("overallBudgetForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!guardOwnerAction()) return;
    const val = Number(document.getElementById("overallBudgetInput").value);
    if (!Number.isFinite(val) || val < 0) return;
    appState.budgets.overall = val;
    saveState(appState);
    refreshBudgetModule();
    showToast("Overall monthly budget updated.");
  });

  document.getElementById("categoryBudgetForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!guardOwnerAction()) return;
    const cat = document.getElementById("budgetCategorySelect").value;
    const lim = Number(document.getElementById("categoryBudgetLimitInput").value);
    if (!cat || !Number.isFinite(lim) || lim < 0) return;
    appState.budgets.categories = appState.budgets.categories || {};
    appState.budgets.categories[cat] = lim;
    saveState(appState);
    e.target.reset();
    refreshBudgetModule();
    showToast(`Budget limit set for ${cat}.`);
  });

  // Edit / Delete Transactions (Entries & Filtered History)
  ["incomeHistoryList", "expenseHistoryList", "filteredTransactionsList"].forEach((listId) => {
    document.getElementById(listId)?.addEventListener("click", (e) => {
      const editId = e.target.dataset.editTx;
      const delId = e.target.dataset.delTx;
      if (!editId && !delId) return;
      if (!guardOwnerAction()) return;

      if (delId) {
        const idx = appState.transactions.findIndex((t) => String(t.id) === String(delId));
        if (idx !== -1) {
          revertTransactionEffect(appState.transactions[idx]);
          removeLinkedTuitionEntry(delId);
          appState.transactions.splice(idx, 1);
          saveState(appState);
          refreshBudgetModule();
          showToast("Transaction deleted.");
        }
      } else if (editId) {
        const tx = appState.transactions.find((t) => String(t.id) === String(editId));
        if (!tx) return;
        document.querySelector(`.subtab-btn[data-subtab="entries"]`)?.click();
        if (tx.type === "income") {
          document.getElementById("editIncomeId").value = tx.id;
          document.getElementById("incomeSource").value = tx.source || tx.description || "";
          document.getElementById("incomeCategory").value = tx.category || "Salary";
          document.getElementById("incomeAccount").value = tx.accountId;
          document.getElementById("incomeAmount").value = tx.amount;
          document.getElementById("incomeDate").value = tx.date;
          document.getElementById("incomeNotes").value = tx.notes || "";
          document.getElementById("cancelEditIncomeBtn").style.display = "inline-flex";
        } else if (tx.type === "expense") {
          document.getElementById("editExpenseId").value = tx.id;
          document.getElementById("expenseCategory").value = tx.category || "";
          document.getElementById("expenseAccount").value = tx.accountId;
          document.getElementById("expenseAmount").value = tx.amount;
          document.getElementById("expenseDate").value = tx.date;
          document.getElementById("expenseDescription").value = tx.description || "";
          document.getElementById("expenseNotes").value = tx.notes || "";
          document.getElementById("cancelEditExpenseBtn").style.display = "inline-flex";
        }
      }
    });
  });

  // Transaction History Filters
  ["txSearchInput", "txTypeFilter", "txAccountFilter", "txCategoryFilter", "txDateFilter", "txSortOrder"].forEach((id) => {
    document.getElementById(id)?.addEventListener("input", renderFilteredTransactions);
    document.getElementById(id)?.addEventListener("change", renderFilteredTransactions);
  });

  // CREATE SAVINGS GOAL
  document.getElementById("goalForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!guardOwnerAction()) return;
    const name = document.getElementById("goalName").value.trim();
    const target = Number(document.getElementById("goalTarget").value);
    if (!name || !isValidAmount(target)) {
      showToast("Enter a valid goal name and target amount.");
      return;
    }
    appState.savingsGoals = Array.isArray(appState.savingsGoals) ? appState.savingsGoals : [];
    appState.savingsGoals.push({
      id: "goal-" + Date.now(),
      name,
      target,
      saved: 0
    });
    saveState(appState);
    e.target.reset();
    refreshBudgetModule();
    showToast(`Savings goal "${name}" created!`);
  });

  // ADD SAVINGS CONTRIBUTION
  document.getElementById("contributionForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!guardOwnerAction()) return;
    const goalId = document.getElementById("contributionGoalSelect").value;
    const amount = Number(document.getElementById("contributionAmount").value);
    const sourceAccId = document.getElementById("contributionSourceAccount").value;

    if (!goalId) {
      showToast("Please create a savings goal first.");
      return;
    }
    if (!isValidAmount(amount)) {
      showToast("Enter a valid contribution amount.");
      return;
    }

    const goal = (appState.savingsGoals || []).find((g) => String(g.id) === String(goalId));
    if (!goal) return;

    if (sourceAccId) {
      const srcAcc = appState.accounts.find((a) => a.id === sourceAccId);
      if (srcAcc) srcAcc.balance = (Number(srcAcc.balance) || 0) - amount;
    }

    goal.saved = (Number(goal.saved) || 0) + amount;
    saveState(appState);
    e.target.reset();
    refreshBudgetModule();
    showToast(`Added ${formatPeso(amount)} to "${goal.name}".`);
  });

  // DELETE SAVINGS GOAL
  document.getElementById("savingsGoalsList")?.addEventListener("click", (e) => {
    const delGoalId = e.target.dataset.delGoal;
    if (!delGoalId || !guardOwnerAction()) return;
    appState.savingsGoals = (appState.savingsGoals || []).filter((g) => String(g.id) !== String(delGoalId));
    saveState(appState);
    refreshBudgetModule();
    showToast("Savings goal deleted.");
  });

  // BACKUP & EXPORT
  document.getElementById("exportCsvBtn")?.addEventListener("click", () => {
    const rows = [["ID", "Type", "Category", "Description", "Amount", "Date", "Account", "Notes"]];
    appState.transactions.forEach((t) => {
      rows.push([
        t.id,
        t.type,
        t.category || "",
        `"${String(t.description || "").replace(/"/g, '""')}"`,
        t.amount,
        t.date || "",
        getAccountName(t.accountId),
        `"${String(t.notes || "").replace(/"/g, '""')}"`
      ]);
    });
    const blob = new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `anxoni-transactions-${todayISO()}.csv`;
    a.click();
  });

  document.getElementById("exportJsonBtn")?.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(appState, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `anxoni-backup-${todayISO()}.json`;
    a.click();
  });

  document.getElementById("importJsonInput")?.addEventListener("change", (e) => {
    if (!guardOwnerAction()) return;
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        Object.assign(appState, normalizeSyncedState(parsed));
        saveState(appState);
        refreshBudgetModule();
        showToast("Backup restored successfully.");
      } catch {
        showToast("Invalid JSON backup file.");
      }
    };
    reader.readAsText(file);
  });

  document.getElementById("resetDemoDataBtn")?.addEventListener("click", () => {
    if (!guardOwnerAction()) return;
    if (!confirm("Reset all local and cloud records to default?")) return;
    Object.assign(appState, cloneDefault());
    saveState(appState);
    refreshBudgetModule();
    showToast("All records reset.");
  });

  refreshBudgetModule();
});
