/* ============================================================================
   CATEGORY 1: GLOBAL STATE, TOASTS & THEME SWITCHER (DARK & LIGHT BLUE MODE)
   ============================================================================ */
const appState = loadState();

function showToast(msg) {
  const container = document.getElementById("toastContainer");
  if (!container) return;
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

function getInitials(name) {
  const parts = String(name || "AR").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "AR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function updateTopbarFormatting() {
  const isMobile = window.innerWidth <= 860;
  const dateEl = document.getElementById("currentDate");
  if (dateEl) {
    dateEl.textContent = new Date().toLocaleDateString(
      "en-PH",
      isMobile
        ? { month: "short", day: "numeric" }
        : { weekday: "short", year: "numeric", month: "long", day: "numeric" }
    );
  }

  const btn = document.getElementById("themeToggle");
  if (btn) {
    const mode = appState.theme === "light" ? "light" : "dark";
    if (isMobile) {
      btn.textContent = mode === "dark" ? "☀️" : "🌙";
      btn.setAttribute("aria-label", mode === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode");
    } else {
      btn.textContent = mode === "dark" ? "☀️ Light Mode" : "🌙 Dark Mode";
    }
  }
}

function applyTheme(theme) {
  const mode = theme === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", mode);
  appState.theme = mode;
  saveState(appState);
  updateTopbarFormatting();
}

/* ============================================================================
   CATEGORY 2: RESPONSIVE SIDEBAR & MOBILE VIEWPORT LAYOUT FIX
   ============================================================================ */
function syncResponsiveSidebarPlacement() {
  const appShell = document.querySelector(".app-shell");
  const sidebar = document.getElementById("sidebar");
  const backdrop = document.getElementById("sidebarBackdrop");
  if (!appShell || !sidebar || !backdrop) return;

  const isMobile = window.innerWidth <= 860;

  if (isMobile) {
    if (sidebar.parentElement !== document.body) {
      document.body.appendChild(sidebar);
    }
  } else {
    sidebar.classList.remove("open");
    backdrop.classList.remove("open");
    if (sidebar.parentElement !== appShell) {
      appShell.insertBefore(sidebar, appShell.firstChild);
    }
  }

  let styleTag = document.getElementById("responsiveSidebarOverrideStyle");
  if (!styleTag) {
    styleTag = document.createElement("style");
    styleTag.id = "responsiveSidebarOverrideStyle";
    styleTag.textContent = `
      @media (min-width: 861px) {
        .app-shell {
          display: flex !important;
          align-items: flex-start !important;
        }
        #sidebar.sidebar {
          position: sticky !important;
          top: 0 !important;
          left: 0 !important;
          width: 256px !important;
          height: 100vh !important;
          transform: none !important;
          z-index: 25 !important;
        }
      }
      @media (max-width: 860px) {
        html, body, .app-shell, .main-wrapper {
          width: 100% !important;
          max-width: 100vw !important;
          overflow-x: hidden !important;
        }
        .topbar {
          width: 100% !important;
          padding: 0 10px !important;
          height: 58px !important;
          gap: 6px !important;
        }
        .topbar-left, .topbar-right {
          gap: 6px !important;
        }
        .date-badge {
          font-size: 0.74rem !important;
          padding: 5px 9px !important;
          max-width: none !important;
          overflow: visible !important;
        }
        #themeToggle {
          padding: 6px 9px !important;
          font-size: 0.85rem !important;
        }
        .profile-chip {
          padding: 4px 9px 4px 4px !important;
          font-size: 0.76rem !important;
          max-width: 145px !important;
        }
        .profile-chip #headerName {
          overflow: hidden !important;
          text-overflow: ellipsis !important;
          white-space: nowrap !important;
        }
        .content-area {
          width: 100% !important;
          max-width: 100% !important;
          padding: 12px !important;
          gap: 12px !important;
        }
        .card, .hero-card, .dashboard-split, .two-col-grid {
          width: 100% !important;
          max-width: 100% !important;
          min-width: 0 !important;
        }
        .dashboard-split, .two-col-grid {
          grid-template-columns: 1fr !important;
        }
        .kpi-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          gap: 10px !important;
        }
        canvas {
          width: 100% !important;
          max-width: 100% !important;
          display: block !important;
        }
        .list-row {
          flex-wrap: wrap !important;
          gap: 6px !important;
        }
        .sidebar-backdrop {
          display: none !important;
          position: fixed !important;
          inset: 0 !important;
          background: rgba(2, 10, 23, 0.65) !important;
          z-index: 9990 !important;
        }
        .sidebar-backdrop.open {
          display: block !important;
        }
        #sidebar.sidebar {
          position: fixed !important;
          top: 0 !important;
          left: 0 !important;
          bottom: 0 !important;
          width: 265px !important;
          max-width: 80vw !important;
          height: 100dvh !important;
          z-index: 10000 !important;
          background: #071428 !important;
          border-right: 1px solid #38bdf8 !important;
          box-shadow: 12px 0 36px rgba(0, 0, 0, 0.7) !important;
          transform: translateX(-105%) !important;
          pointer-events: auto !important;
        }
        [data-theme="light"] #sidebar.sidebar {
          background: #f0f9ff !important;
          border-right: 1px solid #0284c7 !important;
        }
        #sidebar.sidebar.open {
          transform: translateX(0) !important;
        }
        #sidebar.sidebar .nav-link {
          pointer-events: auto !important;
          cursor: pointer !important;
          position: relative !important;
          z-index: 10001 !important;
        }
      }
    `;
    document.head.appendChild(styleTag);
  }
}

/* ============================================================================
   CATEGORY 3: EDIT PROFILE MODAL & LIVE PROFILE SYNC ACROSS ALL PAGES
   ============================================================================ */
function renderProfileInfo() {
  const p = appState.profile || {};
  const fullName = p.fullName || "Antonie De Leon";
  const brandTitle = p.brandTitle || "ANXONI";
  const subtitle = p.subtitle || "Web Developer & Student Builder";
  const intro = p.intro || "Full-stack enthusiast and web builder crafting practical tools for personal budgeting, semi-monthly payroll, and cloud sync.";
  const initials = getInitials(fullName);

  document.querySelectorAll("#headerName, #heroName, #aboutFullName").forEach((el) => {
    if (el) el.textContent = fullName;
  });

  document.querySelectorAll(".brand-title").forEach((el) => {
    if (el) el.textContent = brandTitle;
  });

  document.querySelectorAll(".avatar-mini, .avatar-lg").forEach((el) => {
    if (el) el.textContent = initials;
  });

  const heroIntro = document.getElementById("heroIntro");
  if (heroIntro) heroIntro.textContent = intro;

  const aboutSub = document.querySelector(".profile-banner .muted");
  if (aboutSub) aboutSub.textContent = subtitle;
}

function initEditProfileFeature() {
  if (!document.getElementById("editProfileModal")) {
    const modal = document.createElement("div");
    modal.id = "editProfileModal";
    modal.style.cssText =
      "display:none;position:fixed;inset:0;background:rgba(2,10,23,0.72);backdrop-filter:blur(4px);z-index:11000;align-items:center;justify-content:center;padding:16px;";
    modal.innerHTML = `
      <div class="card" style="width:100%;max-width:460px;margin:auto;position:relative;">
        <div class="card-header-row" style="margin-bottom:12px;">
          <h2>Edit Profile</h2>
          <button type="button" id="closeProfileModalBtn" class="icon-btn" aria-label="Close">✕</button>
        </div>
        <form id="editProfileForm" class="form-grid">
          <div class="form-group">
            <label for="profBrandInput">Brand / Sidebar Title</label>
            <input type="text" id="profBrandInput" class="input" placeholder="e.g., ANXONI" required />
          </div>
          <div class="form-group">
            <label for="profNameInput">Full Name</label>
            <input type="text" id="profNameInput" class="input" placeholder="Your Full Name" required />
          </div>
          <div class="form-group">
            <label for="profSubtitleInput">Role &amp; Location Subtitle</label>
            <input type="text" id="profSubtitleInput" class="input" placeholder="e.g., Web Builder — Lipa City, Batangas" />
          </div>
          <div class="form-group">
            <label for="profIntroInput">Dashboard Bio / Intro</label>
            <textarea id="profIntroInput" class="input" rows="3" placeholder="Short bio displayed on your dashboard"></textarea>
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn-primary">Save Profile</button>
            <button type="button" id="cancelProfileModalBtn" class="btn btn-outline">Cancel</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(modal);

    const openModal = () => {
      const p = appState.profile || {};
      document.getElementById("profBrandInput").value = p.brandTitle || "ANXONI";
      document.getElementById("profNameInput").value = p.fullName || "Antonie De Leon";
      document.getElementById("profSubtitleInput").value = p.subtitle || "Web Developer & Student Builder";
      document.getElementById("profIntroInput").value = p.intro || "";
      modal.style.display = "flex";
    };

    const closeModal = () => {
      modal.style.display = "none";
    };

    document.getElementById("closeProfileModalBtn")?.addEventListener("click", closeModal);
    document.getElementById("cancelProfileModalBtn")?.addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });

    document.getElementById("editProfileForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      appState.profile = {
        ...appState.profile,
        brandTitle: document.getElementById("profBrandInput").value.trim() || "ANXONI",
        fullName: document.getElementById("profNameInput").value.trim() || "Antonie De Leon",
        subtitle: document.getElementById("profSubtitleInput").value.trim(),
        intro: document.getElementById("profIntroInput").value.trim()
      };
      saveState(appState);
      renderProfileInfo();
      closeModal();
      showToast("Profile updated & synced!");
    });

    document.querySelectorAll(".profile-chip").forEach((chip) => {
      chip.title = "Edit Profile";
      chip.addEventListener("click", (e) => {
        e.preventDefault();
        openModal();
      });
    });

    const banner = document.querySelector(".profile-banner");
    if (banner && !document.getElementById("aboutEditProfileBtn")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "aboutEditProfileBtn";
      btn.className = "btn btn-primary btn-sm";
      btn.textContent = "✏️ Edit Profile";
      btn.style.marginTop = "12px";
      btn.addEventListener("click", openModal);
      banner.appendChild(btn);
    }
  }
}

/* ============================================================================
   CATEGORY 4: SHARED CHROME, DATE BADGE & MOBILE DRAWER EVENTS
   ============================================================================ */
function initSharedChrome() {
  applyTheme(appState.theme);
  syncResponsiveSidebarPlacement();
  updateTopbarFormatting();

  window.addEventListener("resize", () => {
    syncResponsiveSidebarPlacement();
    updateTopbarFormatting();
  });

  renderProfileInfo();
  initEditProfileFeature();

  document.getElementById("themeToggle")?.addEventListener("click", () => {
    applyTheme(appState.theme === "dark" ? "light" : "dark");
    if (typeof renderAllCharts === "function") renderAllCharts();
    if (typeof renderHomeDashboard === "function") renderHomeDashboard();
  });

  const sidebar = document.getElementById("sidebar");
  const backdrop = document.getElementById("sidebarBackdrop");
  const closeDrawer = () => {
    sidebar?.classList.remove("open");
    backdrop?.classList.remove("open");
  };

  document.getElementById("menuToggle")?.addEventListener("click", (e) => {
    e.stopPropagation();
    syncResponsiveSidebarPlacement();
    sidebar?.classList.toggle("open");
    backdrop?.classList.toggle("open");
  });

  backdrop?.addEventListener("click", closeDrawer);

  sidebar?.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => {
      closeDrawer();
    });
  });
}

/* ============================================================================
   CATEGORY 5: CANVAS BAR CHARTS (RESPONSIVE MOBILE-SAFE WIDTH)
   ============================================================================ */
function drawSimpleBarChart(canvasId, labels, values, colors) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  const parentW = canvas.parentElement ? canvas.parentElement.clientWidth - 32 : 300;
  const width = Math.max(240, Math.min(parentW, window.innerWidth - 48));
  const height = Number(canvas.getAttribute("height")) || 180;
  canvas.style.width = "100%";
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, width, height);

  const maxVal = Math.max(10, ...values.map((v) => Math.abs(Number(v) || 0)));
  const padTop = 20;
  const padBottom = 34;
  const chartH = height - padTop - padBottom;
  const slotW = width / Math.max(1, labels.length);
  const barW = Math.min(54, slotW * 0.5);

  const isLight = document.documentElement.getAttribute("data-theme") === "light";
  ctx.strokeStyle = isLight ? "rgba(2, 132, 199, 0.25)" : "rgba(56, 189, 248, 0.25)";
  ctx.beginPath();
  ctx.moveTo(10, height - padBottom);
  ctx.lineTo(width - 10, height - padBottom);
  ctx.stroke();

  labels.forEach((lbl, idx) => {
    const val = Math.max(0, Number(values[idx]) || 0);
    const barH = (val / maxVal) * chartH;
    const x = idx * slotW + (slotW - barW) / 2;
    const y = height - padBottom - barH;

    ctx.fillStyle = colors[idx % colors.length] || (isLight ? "#0284c7" : "#38bdf8");
    ctx.beginPath();
    ctx.roundRect(x, y, barW, barH, 8);
    ctx.fill();

    ctx.fillStyle = isLight ? "#082f49" : "#f0f9ff";
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(lbl, x + barW / 2, height - 14);
    ctx.fillText("₱" + Math.round(val).toLocaleString(), x + barW / 2, Math.max(12, y - 5));
  });
}

/* ============================================================================
   CATEGORY 6: HOME DASHBOARD, PORTFOLIO FILTERS & CONTACT FORM
   ============================================================================ */
function renderHomeDashboard() {
  renderProfileInfo();

  const totalBalance = appState.accounts.reduce((s, a) => s + (Number(a.balance) || 0), 0);
  const savingsAcc = appState.accounts.find((a) => a.id === "acc-savings");
  const goalSaved = (appState.savingsGoals || []).reduce((s, g) => s + (Number(g.saved) || 0), 0);
  const totalSavings = (savingsAcc ? Number(savingsAcc.balance) || 0 : 0) + goalSaved;

  const totalIncome = appState.transactions
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + (Number(t.amount) || 0), 0);

  const totalExpenses = appState.transactions
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + (Number(t.amount) || 0), 0);

  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  setText("homeTotalBalance", formatPeso(totalBalance));
  setText("homeTotalIncome", formatPeso(totalIncome));
  setText("homeTotalExpenses", formatPeso(totalExpenses));
  setText("homeTotalSavings", formatPeso(totalSavings));

  const cap = Number(appState.budgets.overall) || 0;
  const pct = cap > 0 ? Math.min(100, Math.round((totalExpenses / cap) * 100)) : 0;
  setText("homeBudgetSpent", `${formatPeso(totalExpenses)} spent`);
  setText("homeBudgetCap", `Budget: ${formatPeso(cap)}`);
  setText("homeBudgetRemaining", `Remaining: ${formatPeso(Math.max(0, cap - totalExpenses))}`);

  const bar = document.getElementById("homeBudgetBar");
  if (bar) {
    bar.style.width = `${pct}%`;
    bar.style.backgroundColor = pct >= 100 ? "var(--negative)" : pct >= 80 ? "var(--warning)" : "var(--accent)";
  }

  const recentTxEl = document.getElementById("homeRecentTransactions");
  if (recentTxEl) {
    if (!appState.transactions.length) {
      recentTxEl.innerHTML = `<p class="muted small-text">No transactions recorded yet.</p>`;
    } else {
      recentTxEl.innerHTML = appState.transactions
        .slice(-5)
        .reverse()
        .map((tx) => {
          const sign = tx.type === "income" ? "+" : tx.type === "expense" ? "-" : "⇄";
          const cls = tx.type === "income" ? "positive" : tx.type === "expense" ? "negative" : "accent";
          return `<div class="list-row">
            <div><strong>${tx.category || tx.type}</strong> <span class="muted small-text">· ${tx.date || ""}</span></div>
            <strong class="${cls}">${sign}${formatPeso(tx.amount)}</strong>
          </div>`;
        })
        .join("");
    }
  }

  const recentPayEl = document.getElementById("homeRecentPayroll");
  if (recentPayEl) {
    const saved = appState.payroll.savedPayrolls || [];
    if (!saved.length) {
      recentPayEl.innerHTML = `<p class="muted small-text">No saved payroll records yet.</p>`;
    } else {
      recentPayEl.innerHTML = saved
        .slice(-3)
        .reverse()
        .map((p) => `<div class="list-row"><span>${p.periodLabel}</span><strong>${formatPeso(p.netPay)}</strong></div>`)
        .join("");
    }
  }

  const isLight = document.documentElement.getAttribute("data-theme") === "light";
  drawSimpleBarChart(
    "homeSummaryChart",
    ["Income", "Expenses", "Savings"],
    [totalIncome, totalExpenses, totalSavings],
    ["#34d399", "#f87171", isLight ? "#0284c7" : "#38bdf8"]
  );
}

function renderPortfolioPage(filter = "All") {
  const grid = document.getElementById("portfolioGrid");
  if (!grid) return;

  const list = filter === "All"
    ? DEFAULT_PROJECTS
    : DEFAULT_PROJECTS.filter((p) => p.stack.includes(filter));

  grid.innerHTML = list
    .map(
      (proj) => `<article class="card">
        <div class="project-thumb">${proj.stack.join(" · ")}</div>
        <h3>${proj.title}</h3>
        <p class="muted small-text" style="margin: 8px 0 12px;">${proj.description}</p>
        <div class="skill-tags" style="margin-bottom: 12px;">
          ${proj.stack.map((s) => `<span class="tag">${s}</span>`).join("")}
        </div>
        <a href="${proj.link}" class="link-accent">Open Project →</a>
      </article>`
    )
    .join("");
}

function initPortfolioFilters() {
  const group = document.getElementById("projectFilterGroup");
  if (!group) return;
  renderPortfolioPage("All");
  group.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-filter]");
    if (!btn) return;
    group.querySelectorAll("button").forEach((b) => {
      b.classList.remove("btn-primary");
      b.classList.add("btn-outline");
    });
    btn.classList.remove("btn-outline");
    btn.classList.add("btn-primary");
    renderPortfolioPage(btn.dataset.filter);
  });
}

function initContactPage() {
  const form = document.getElementById("contactForm");
  if (!form) return;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const sender = document.getElementById("contactSender").value.trim();
    const email = document.getElementById("contactEmail").value.trim();
    const message = document.getElementById("contactMessage").value.trim();
    if (!sender || !email || !message) return;

    appState.messages = appState.messages || [];
    appState.messages.push({ id: Date.now(), sender, email, message, date: todayISO() });
    saveState(appState);
    form.reset();
    const status = document.getElementById("contactStatus");
    if (status) status.textContent = "Message saved locally in your browser storage.";
    showToast("Message saved locally.");
  });
}

/* ============================================================================
   CATEGORY 7: PREMIUM MONEY CURSOR HALO, TRAIL & CLICK RIPPLE (PC ONLY)
   ============================================================================ */
function spawnMoneyParticle(x, y, burst = false) {
  const moneyIcons = ["💵", "💸", "🪙", "💰", "₱", "💎", "✨"];
  const particle = document.createElement("span");
  particle.className = "money-cursor-particle";

  const icon = moneyIcons[Math.floor(Math.random() * moneyIcons.length)];
  particle.textContent = icon;
  if (icon === "₱") {
    particle.classList.add("money-cursor-peso");
  }

  particle.style.left = `${x}px`;
  particle.style.top = `${y}px`;

  const spread = burst ? 115 : 54;
  const driftX = (Math.random() - 0.5) * spread;
  const rotation = (Math.random() - 0.5) * 90;
  particle.style.setProperty("--drift-x", `${driftX}px`);
  particle.style.setProperty("--rot", `${rotation}deg`);

  document.body.appendChild(particle);

  setTimeout(() => {
    particle.remove();
  }, 1150);
}

function spawnClickRipple(x, y) {
  const ripple = document.createElement("span");
  ripple.className = "money-click-ripple";
  ripple.style.left = `${x}px`;
  ripple.style.top = `${y}px`;
  document.body.appendChild(ripple);
  setTimeout(() => ripple.remove(), 650);
}

function initMoneyCursorTrail() {
  const isDesktop = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (!isDesktop) return;

  const halo = document.createElement("div");
  halo.className = "cursor-glow-orb";
  halo.style.opacity = "0";
  document.body.appendChild(halo);

  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let hasMoved = false;

  function animateHalo() {
    if (hasMoved) {
      currentX += (targetX - currentX) * 0.22;
      currentY += (targetY - currentY) * 0.22;
      halo.style.left = `${currentX}px`;
      halo.style.top = `${currentY}px`;
    }
    requestAnimationFrame(animateHalo);
  }
  requestAnimationFrame(animateHalo);

  let lastSpawnTime = 0;
  const spawnInterval = 36;

  document.addEventListener("mousemove", (e) => {
    targetX = e.clientX;
    targetY = e.clientY;
    if (!hasMoved) {
      currentX = targetX;
      currentY = targetY;
      hasMoved = true;
      halo.style.opacity = "1";
    }

    const now = Date.now();
    if (now - lastSpawnTime < spawnInterval) return;
    lastSpawnTime = now;
    spawnMoneyParticle(e.clientX, e.clientY, false);
  });

  document.addEventListener("mouseleave", () => {
    halo.style.opacity = "0";
  });

  document.addEventListener("mouseenter", () => {
    if (hasMoved) halo.style.opacity = "1";
  });

  document.addEventListener("click", (e) => {
    halo.classList.add("clicking");
    setTimeout(() => halo.classList.remove("clicking"), 200);
    spawnClickRipple(e.clientX, e.clientY);

    for (let i = 0; i < 6; i++) {
      spawnMoneyParticle(e.clientX, e.clientY, true);
    }
  });
}

/* ============================================================================
   CATEGORY 8: APP INITIALIZATION
   ============================================================================ */
document.addEventListener("DOMContentLoaded", () => {
  initSharedChrome();
  renderHomeDashboard();
  initPortfolioFilters();
  initContactPage();
  initMoneyCursorTrail();
});
