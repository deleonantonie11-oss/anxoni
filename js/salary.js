let payrollYM = currentMonthYM();
let activeCutoff = 1; // 1 = 1st-15th, 2 = 16th-End
let selectedDateStr = todayISO();

function daysInMonth(ym) {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m, 0).getDate();
}

function getCutoffDates(ym, cutoffNum) {
  const maxDay = daysInMonth(ym);
  const start = cutoffNum === 1 ? 1 : 16;
  const end = cutoffNum === 1 ? Math.min(15, maxDay) : maxDay;
  const dates = [];
  for (let d = start; d <= end; d++) {
    dates.push(`${ym}-${String(d).padStart(2, "0")}`);
  }
  return dates;
}

function getReleaseDateText(ym, cutoffNum) {
  const [y, m] = ym.split("-").map(Number);
  if (cutoffNum === 1) {
    return `${ym}-17`;
  }
  const nextMonthDate = new Date(y, m, 2);
  const ny = nextMonthDate.getFullYear();
  const nm = String(nextMonthDate.getMonth() + 1).padStart(2, "0");
  return `${ny}-${nm}-02`;
}

function parseMinutes(hhmm) {
  if (!hhmm || !hhmm.includes(":")) return null;
  const [h, min] = hhmm.split(":").map(Number);
  return h * 60 + min;
}

function computeDailyWorkHours(rec) {
  if (!rec || rec.status === "Absent" || rec.status === "Day Off") return 0;
  const inMin = parseMinutes(rec.timeIn);
  const outMin = parseMinutes(rec.timeOut);
  if (inMin === null || outMin === null) return 0;

  let diff = outMin - inMin;
  if (diff <= 0) diff += 24 * 60; // Overnight shift support

  const bStart = parseMinutes(rec.breakStart);
  const bEnd = parseMinutes(rec.breakEnd);
  if (bStart !== null && bEnd !== null) {
    let breakDiff = bEnd - bStart;
    if (breakDiff < 0) breakDiff += 24 * 60;
    diff = Math.max(0, diff - breakDiff);
  }
  return Number((diff / 60).toFixed(2));
}

function guardSalaryOwnerAction() {
  if (typeof isOwnerAuthenticated === "function" && !isOwnerAuthenticated()) {
    showToast("View-Only Mode: Please login as Owner to edit payroll.");
    return false;
  }
  return true;
}

function applySalaryOwnerLock() {
  // Hide interactive editing cards/buttons in salary.html when in Public View-Only mode
  ["payrollSettingsForm", "attendanceForm"].forEach((formId) => {
    const form = document.getElementById(formId);
    if (form) {
      const card = form.closest(".card");
      if (card) card.setAttribute("data-owner-only", "true");
      else form.setAttribute("data-owner-only", "true");
    }
  });

  ["loadSamplePayrollBtn", "deleteAttendanceBtn", "savePayrollBtn"].forEach((btnId) => {
    const btn = document.getElementById(btnId);
    if (btn) btn.setAttribute("data-owner-only", "true");
  });

  // Lock deduction & earnings adjustment inputs for public viewers
  const adjInput = document.getElementById("addEarningsInput");
  if (adjInput) {
    const adjCard = adjInput.closest(".card");
    if (adjCard) adjCard.setAttribute("data-owner-only", "true");
  }
}

function populatePayrollSettingsForm() {
  const p = appState.payroll;
  const hourly = (Number(p.dailyRate) || 645) / (Number(p.regularHoursRef) || 8);

  document.getElementById("setEmployeeName").value = p.employeeName || appState.profile.fullName;
  document.getElementById("setDailyRate").value = p.dailyRate;
  document.getElementById("setRegHours").value = p.regularHoursRef;
  document.getElementById("setHourlyRate").value = formatPeso(hourly);
  document.getElementById("setMealRate").value = p.mealDeductionPerMeal;
  document.getElementById("setOtMult").value = p.overtimeMultiplier;
  document.getElementById("setSpecialRate").value = p.holidayRates.specialNonWorking;
  document.getElementById("setRegHolRate").value = p.holidayRates.regularHoliday;
  document.getElementById("slipEmployeeName").textContent = p.employeeName || appState.profile.fullName;
}

function renderCalendarAndSummary() {
  const dates = getCutoffDates(payrollYM, activeCutoff);
  if (!dates.includes(selectedDateStr)) {
    selectedDateStr = dates[0];
  }

  document.getElementById("calendarTitle").textContent =
    activeCutoff === 1 ? `1st Cutoff Calendar (${payrollYM} · Days 1–15)` : `2nd Cutoff Calendar (${payrollYM} · Days 16–${daysInMonth(payrollYM)})`;
  document.getElementById("cutoffSummaryTitle").textContent =
    activeCutoff === 1 ? "1st Cutoff Attendance Summary" : "2nd Cutoff Attendance Summary";

  const attMap = appState.payroll.attendance || {};
  const calGrid = document.getElementById("attendanceCalendarGrid");

  calGrid.innerHTML = dates
    .map((dStr) => {
      const rec = attMap[dStr];
      const dayNum = Number(dStr.slice(-2));
      const status = rec ? rec.status : "Unset";
      const hrs = rec ? computeDailyWorkHours(rec) : 0;
      const badgeCls =
        status === "Present"
          ? "badge-present"
          : status === "Day Off"
          ? "badge-dayoff"
          : status === "Absent"
          ? "badge-absent"
          : status === "Holiday"
          ? "badge-holiday"
          : "";

      return `<button type="button" class="cal-day ${dStr === selectedDateStr ? "selected" : ""}" data-cal-date="${dStr}">
        <span class="cal-day-num">Day ${dayNum}</span>
        <span class="cal-day-meta">${dStr}</span>
        ${badgeCls ? `<span class="${badgeCls}">${status}</span>` : `<span class="cal-day-meta">No log</span>`}
        ${hrs > 0 ? `<span class="cal-day-meta">${hrs.toFixed(2)}h</span>` : ""}
      </button>`;
    })
    .join("");

  // Populate editor for selectedDateStr
  const rec = attMap[selectedDateStr] || {
    status: "Present",
    timeIn: "09:00",
    timeOut: "18:00",
    breakStart: "13:00",
    breakEnd: "14:00",
    overtime: 0,
    meals: 0,
    holidayType: "regularWorkday",
    notes: ""
  };

  document.getElementById("attDate").value = selectedDateStr;
  document.getElementById("attStatus").value = rec.status || "Present";
  document.getElementById("attTimeIn").value = rec.timeIn || "";
  document.getElementById("attTimeOut").value = rec.timeOut || "";
  document.getElementById("attBreakStart").value = rec.breakStart || "";
  document.getElementById("attBreakEnd").value = rec.breakEnd || "";
  document.getElementById("attOvertime").value = rec.overtime ?? 0;
  document.getElementById("attMeals").value = rec.meals ?? 0;
  document.getElementById("attHolidayType").value = rec.holidayType || "regularWorkday";
  document.getElementById("attNotes").value = rec.notes || "";
  document.getElementById("attComputedHours").value = `${computeDailyWorkHours(rec).toFixed(2)} hrs`;

  toggleShiftFields();

  // Compute cutoff totals
  const p = appState.payroll;
  const regRef = Number(p.regularHoursRef) || 8;
  const hourlyRate = (Number(p.dailyRate) || 645) / regRef;
  const otRate = hourlyRate * (Number(p.overtimeMultiplier) || 1.25);

  let totalDays = 0;
  let totalHours = 0;
  let totalRegHours = 0;
  let totalOtHours = 0;
  let totalMeals = 0;
  let daysPresent = 0;
  let daysDayOff = 0;
  let daysAbsent = 0;
  let daysHoliday = 0;
  let holidayBonusPay = 0;

  dates.forEach((dStr) => {
    const r = attMap[dStr];
    if (!r) return;
    totalDays += 1;
    if (r.status === "Present") daysPresent += 1;
    else if (r.status === "Day Off") daysDayOff += 1;
    else if (r.status === "Absent") daysAbsent += 1;
    else if (r.status === "Holiday") daysHoliday += 1;

    const workHrs = computeDailyWorkHours(r);
    const regH = Math.min(regRef, workHrs);
    const otH = Number(r.overtime) || 0;
    const meals = Number(r.meals) || 0;

    totalHours += workHrs + otH;
    totalRegHours += regH;
    totalOtHours += otH;
    totalMeals += meals;

    const hMult = p.holidayRates[r.holidayType] || 1.0;
    if (hMult > 1.0 && regH > 0) {
      holidayBonusPay += regH * hourlyRate * (hMult - 1.0);
    }
  });

  document.getElementById("sumTotalDays").textContent = String(totalDays);
  document.getElementById("sumTotalHours").textContent = totalHours.toFixed(2);
  document.getElementById("sumRegHours").textContent = totalRegHours.toFixed(2);
  document.getElementById("sumOtHours").textContent = totalOtHours.toFixed(2);
  document.getElementById("sumMeals").textContent = String(totalMeals);
  document.getElementById("sumPresent").textContent = String(daysPresent);
  document.getElementById("sumDayOff").textContent = String(daysDayOff);
  document.getElementById("sumAbsent").textContent = String(daysAbsent);
  document.getElementById("sumHoliday").textContent = String(daysHoliday);

  const mealDedEl = document.getElementById("mealDedAdjInput");
  if (!mealDedEl.dataset.manualOverride) {
    mealDedEl.value = (totalMeals * (Number(p.mealDeductionPerMeal) || 0)).toFixed(2);
  }

  const basicPay = totalRegHours * hourlyRate;
  const otPay = totalOtHours * otRate;
  const addEarn = Number(document.getElementById("addEarningsInput").value) || 0;
  const grossPay = basicPay + otPay + holidayBonusPay + addEarn;

  const mealDed = Number(mealDedEl.value) || 0;
  const sss = Number(document.getElementById("sssInput").value) || 0;
  const philhealth = Number(document.getElementById("philhealthInput").value) || 0;
  const pagibig = Number(document.getElementById("pagibigInput").value) || 0;
  const otherDed = Number(document.getElementById("otherDedInput").value) || 0;
  const totalDeductions = mealDed + sss + philhealth + pagibig + otherDed;
  const netPay = grossPay - totalDeductions;

  document.getElementById("salaryBreakdownBox").innerHTML = `
    <div class="payroll-line"><span>Regular Hours Pay (${totalRegHours.toFixed(2)}h)</span><strong>${formatPeso(basicPay)}</strong></div>
    <div class="payroll-line"><span>Overtime Pay (${totalOtHours.toFixed(2)}h)</span><strong>${formatPeso(otPay)}</strong></div>
    <div class="payroll-line"><span>Holiday Differential Pay</span><strong>${formatPeso(holidayBonusPay)}</strong></div>
    <div class="payroll-line"><span>Additional Earnings</span><strong>${formatPeso(addEarn)}</strong></div>
    <div class="payroll-line"><span>Gross Salary</span><strong>${formatPeso(grossPay)}</strong></div>
    <div class="payroll-line"><span>Meal Deduction</span><span class="negative">-${formatPeso(mealDed)}</span></div>
    <div class="payroll-line"><span>SSS / PhilHealth / Pag-IBIG</span><span class="negative">-${formatPeso(sss + philhealth + pagibig)}</span></div>
    <div class="payroll-line"><span>Other Deductions</span><span class="negative">-${formatPeso(otherDed)}</span></div>
    <div class="payroll-line"><span>Total Deductions</span><strong class="negative">-${formatPeso(totalDeductions)}</strong></div>
    <div class="payroll-line payroll-total"><span>NET PAY</span><span class="accent">${formatPeso(netPay)}</span></div>
  `;

  const relDate = getReleaseDateText(payrollYM, activeCutoff);
  const periodLabel = `${payrollYM} · Cutoff ${activeCutoff} (${dates[0]} to ${dates[dates.length - 1]})`;
  document.getElementById("slipReleaseDate").textContent = `Release Date: ${relDate}`;
  document.getElementById("payslipBody").innerHTML = `
    <div class="list-row"><span>Payroll Period</span><strong>${periodLabel}</strong></div>
    <div class="list-row"><span>Total Days / Total Hours</span><strong>${totalDays} days / ${totalHours.toFixed(2)} hrs</strong></div>
    <div class="list-row"><span>Total Meals</span><strong>${totalMeals}</strong></div>
    <div class="list-row"><span>Gross Salary</span><strong>${formatPeso(grossPay)}</strong></div>
    <div class="list-row"><span>Meal Deduction</span><span>${formatPeso(mealDed)}</span></div>
    <div class="list-row"><span>SSS / PhilHealth / Pag-IBIG</span><span>${formatPeso(sss)} / ${formatPeso(philhealth)} / ${formatPeso(pagibig)}</span></div>
    <div class="list-row"><span>Other Deductions</span><span>${formatPeso(otherDed)}</span></div>
    <div class="list-row"><span>Total Deductions</span><strong class="negative">${formatPeso(totalDeductions)}</strong></div>
    <div class="list-row"><span>Net Pay</span><strong class="accent">${formatPeso(netPay)}</strong></div>
  `;

  const monthSaved = (appState.payroll.savedPayrolls || []).filter((r) => (r.periodLabel || "").startsWith(payrollYM));
  const combinedMonthNet = monthSaved.reduce((s, r) => s + (Number(r.netPay) || 0), 0);
  document.getElementById("combinedMonthlySalaryText").textContent =
    `Combined Saved Monthly Net Pay (${payrollYM}): ${formatPeso(combinedMonthNet)}`;

  renderSavedPayrolls();
  return { periodLabel, relDate, totalDays, totalHours, totalMeals, grossPay, mealDed, sss, philhealth, pagibig, otherDed, totalDeductions, netPay };
}

function toggleShiftFields() {
  const status = document.getElementById("attStatus").value;
  const disableTimes = status === "Day Off" || status === "Absent";
  ["attTimeIn", "attTimeOut", "attBreakStart", "attBreakEnd"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.disabled = disableTimes;
  });
}

function renderSavedPayrolls() {
  const list = appState.payroll.savedPayrolls || [];
  const el = document.getElementById("savedPayrollsList");
  if (!el) return;
  el.innerHTML = list.length
    ? list
        .slice()
        .reverse()
        .map(
          (p) => `<div class="list-row">
            <div>
              <div><strong>${p.periodLabel}</strong></div>
              <div class="muted small-text">Release: ${p.relDate} · Hrs: ${Number(p.totalHours).toFixed(2)} · Meals: ${p.totalMeals}</div>
            </div>
            <div class="inline-controls">
              <strong>${formatPeso(p.netPay)}</strong>
              <button type="button" class="btn btn-danger-outline btn-sm delete-btn" data-del-payroll="${p.id}">Delete</button>
            </div>
          </div>`
        )
        .join("")
    : `<p class="muted small-text">No saved payroll records yet.</p>`;
}

document.addEventListener("DOMContentLoaded", () => {
  const monthEl = document.getElementById("payrollMonthSelect");
  if (!monthEl) return;

  monthEl.value = payrollYM;
  populatePayrollSettingsForm();
  renderCalendarAndSummary();
  applySalaryOwnerLock();

  monthEl.addEventListener("change", () => {
    payrollYM = monthEl.value || currentMonthYM();
    delete document.getElementById("mealDedAdjInput").dataset.manualOverride;
    renderCalendarAndSummary();
  });

  document.getElementById("cutoff1Btn")?.addEventListener("click", () => {
    activeCutoff = 1;
    document.getElementById("cutoff1Btn").className = "btn btn-primary btn-sm";
    document.getElementById("cutoff2Btn").className = "btn btn-outline btn-sm";
    delete document.getElementById("mealDedAdjInput").dataset.manualOverride;
    renderCalendarAndSummary();
  });

  document.getElementById("cutoff2Btn")?.addEventListener("click", () => {
    activeCutoff = 2;
    document.getElementById("cutoff2Btn").className = "btn btn-primary btn-sm";
    document.getElementById("cutoff1Btn").className = "btn btn-outline btn-sm";
    delete document.getElementById("mealDedAdjInput").dataset.manualOverride;
    renderCalendarAndSummary();
  });

  document.getElementById("payrollSettingsForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!guardSalaryOwnerAction()) return;
    appState.payroll.employeeName = document.getElementById("setEmployeeName").value.trim() || appState.profile.fullName;
    appState.payroll.dailyRate = Number(document.getElementById("setDailyRate").value) || 645;
    appState.payroll.regularHoursRef = Number(document.getElementById("setRegHours").value) || 8;
    appState.payroll.mealDeductionPerMeal = Number(document.getElementById("setMealRate").value) || 0;
    appState.payroll.overtimeMultiplier = Number(document.getElementById("setOtMult").value) || 1.25;
    appState.payroll.holidayRates.specialNonWorking = Number(document.getElementById("setSpecialRate").value) || 1.3;
    appState.payroll.holidayRates.regularHoliday = Number(document.getElementById("setRegHolRate").value) || 2.0;

    saveState(appState);
    populatePayrollSettingsForm();
    delete document.getElementById("mealDedAdjInput").dataset.manualOverride;
    renderCalendarAndSummary();
    showToast("Payroll settings saved.");
  });

  document.getElementById("loadSamplePayrollBtn")?.addEventListener("click", () => {
    if (!guardSalaryOwnerAction()) return;
    document.getElementById("addEarningsInput").value = "0";
    document.getElementById("mealDedAdjInput").value = "1458.00";
    document.getElementById("mealDedAdjInput").dataset.manualOverride = "true";
    document.getElementById("sssInput").value = "517.12";
    document.getElementById("philhealthInput").value = "0.00";
    document.getElementById("pagibigInput").value = "0.00";
    document.getElementById("otherDedInput").value = "0.00";
    renderCalendarAndSummary();
    showToast("Sample reference deductions loaded (₱1,458.00 meal, ₱517.12 SS/PH/PB).");
  });

  document.getElementById("attendanceCalendarGrid")?.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-cal-date]");
    if (!btn) return;
    selectedDateStr = btn.dataset.calDate;
    renderCalendarAndSummary();
  });

  document.getElementById("attStatus")?.addEventListener("change", toggleShiftFields);

  document.getElementById("attendanceForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!guardSalaryOwnerAction()) return;
    const dStr = document.getElementById("attDate").value;
    if (!dStr) return;
    selectedDateStr = dStr;
    if (!dStr.startsWith(payrollYM)) {
      payrollYM = dStr.slice(0, 7);
      monthEl.value = payrollYM;
    }

    appState.payroll.attendance[dStr] = {
      status: document.getElementById("attStatus").value,
      timeIn: document.getElementById("attTimeIn").value,
      timeOut: document.getElementById("attTimeOut").value,
      breakStart: document.getElementById("attBreakStart").value,
      breakEnd: document.getElementById("attBreakEnd").value,
      overtime: Number(document.getElementById("attOvertime").value) || 0,
      meals: Number(document.getElementById("attMeals").value) || 0,
      holidayType: document.getElementById("attHolidayType").value,
      notes: document.getElementById("attNotes").value.trim()
    };

    saveState(appState);
    delete document.getElementById("mealDedAdjInput").dataset.manualOverride;
    renderCalendarAndSummary();
    showToast(`Attendance saved for ${dStr}.`);
  });

  document.getElementById("deleteAttendanceBtn")?.addEventListener("click", () => {
    if (!guardSalaryOwnerAction()) return;
    if (!selectedDateStr || !appState.payroll.attendance[selectedDateStr]) return;
    if (!confirm(`Delete attendance record for ${selectedDateStr}?`)) return;
    delete appState.payroll.attendance[selectedDateStr];
    saveState(appState);
    delete document.getElementById("mealDedAdjInput").dataset.manualOverride;
    renderCalendarAndSummary();
    showToast("Attendance record deleted.");
  });

  ["addEarningsInput", "sssInput", "philhealthInput", "pagibigInput", "otherDedInput"].forEach((id) => {
    document.getElementById(id)?.addEventListener("input", renderCalendarAndSummary);
  });

  document.getElementById("mealDedAdjInput")?.addEventListener("input", (e) => {
    e.target.dataset.manualOverride = "true";
    renderCalendarAndSummary();
  });

  document.getElementById("savePayrollBtn")?.addEventListener("click", () => {
    if (!guardSalaryOwnerAction()) return;
    const summary = renderCalendarAndSummary();
    appState.payroll.savedPayrolls.push({
      id: Date.now(),
      ...summary
    });
    saveState(appState);
    renderSavedPayrolls();
    showToast("Payroll record saved.");
  });

  document.getElementById("savedPayrollsList")?.addEventListener("click", (e) => {
    const delId = e.target.dataset.delPayroll;
    if (!delId || !guardSalaryOwnerAction()) return;
    if (!confirm("Delete this saved payroll record?")) return;
    appState.payroll.savedPayrolls = (appState.payroll.savedPayrolls || []).filter(
      (p) => String(p.id) !== String(delId)
    );
    saveState(appState);
    renderCalendarAndSummary();
    showToast("Saved payroll record deleted.");
  });

  document.getElementById("printPayslipBtn")?.addEventListener("click", () => {
    window.print();
  });
});
