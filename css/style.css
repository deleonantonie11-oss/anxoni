/* ============================================================================
   CATEGORY 1: GLOBAL STATE, TOASTS & CIRCULAR THEME SWITCHER (DARK / LIGHT)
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
  const parts = String(name || "AD").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "AD";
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

  const mode = appState.theme === "light" ? "light" : "dark";
  const btn = document.getElementById("themeToggle");
  if (btn) {
    if (isMobile) {
      btn.textContent = mode === "dark" ? "☀️" : "🌙";
      btn.setAttribute("aria-label", mode === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode");
    } else {
      btn.textContent = mode === "dark" ? "☀️ Light Mode" : "🌙 Dark Mode";
    }
  }

  const lockThemeBtn = document.getElementById("lockScreenThemeBtn");
  if (lockThemeBtn) {
    lockThemeBtn.textContent = mode === "dark" ? "☀️" : "🌙";
    lockThemeBtn.setAttribute("aria-label", mode === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode");
  }
}

function applyTheme(theme) {
  const mode = theme === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", mode);
  appState.theme = mode;
  saveState(appState);
  updateTopbarFormatting();
}

function toggleThemeWithRipple(event) {
  const next = appState.theme === "dark" ? "light" : "dark";
  const btn = event?.currentTarget || document.getElementById("themeToggle");

  if (!document.startViewTransition || !btn) {
    applyTheme(next);
    if (typeof renderAllCharts === "function") renderAllCharts();
    if (typeof renderHomeDashboard === "function") renderHomeDashboard();
    return;
  }

  const r = btn.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const end = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  const transition = document.startViewTransition(() => {
    applyTheme(next);
    if (typeof renderAllCharts === "function") renderAllCharts();
    if (typeof renderHomeDashboard === "function") renderHomeDashboard();
  });

  transition.ready.then(() => {
    document.documentElement.animate(
      {
        clipPath: [
          `circle(0px at ${x}px ${y}px)`,
          `circle(${end}px at ${x}px ${y}px)`
        ]
      },
      {
        duration: 580,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        pseudoElement: "::view-transition-new(root)"
      }
    );
  });
}

/* ============================================================================
   CATEGORY 2: SINGLE FULL-SITE LOCK GUARD (UNLOCKS ENTIRE WEBSITE AT ONCE)
   ============================================================================ */
function updateAccessModeUI() {
  const isOwner = typeof isOwnerAuthenticated === "function" && isOwnerAuthenticated();
  document.body.classList.toggle("site-locked", !isOwner);
  document.body.classList.toggle("site-unlocked", isOwner);

  const lockScreen = document.getElementById("fullSiteLockScreen");
  if (lockScreen) {
    lockScreen.style.display = isOwner ? "none" : "flex";
    if (!isOwner) {
      setTimeout(() => document.getElementById("fullLockPasswordInput")?.focus(), 80);
    }
  }

  const authBtn = document.getElementById("ownerAuthBtn");
  if (authBtn) {
    const isMobile = window.innerWidth <= 860;
    authBtn.textContent = isMobile ? "🔒" : "🔒 Lock Site";
    authBtn.title = "Lock entire website";
    authBtn.classList.remove("btn-outline");
    authBtn.classList.add("btn-primary");
    authBtn.style.display = isOwner ? "inline-flex" : "none";
  }

  if (typeof updateSyncStatusBadge === "function") {
    updateSyncStatusBadge("Cloud Synced", true);
  }
}

function initOwnerAuthUI() {
  if (!document.getElementById("fullSiteLockStyle")) {
    const style = document.createElement("style");
    style.id = "fullSiteLockStyle";
    style.textContent = `
      body.site-locked {
        overflow: hidden !important;
      }
      body.site-locked .app-shell,
      body.site-locked #sidebar {
        filter: blur(18px);
        pointer-events: none !important;
        user-select: none !important;
      }
      #fullSiteLockScreen {
        position: fixed;
        inset: 0;
        z-index: 20000;
        background:
          radial-gradient(circle at top, rgba(56, 189, 248, 0.16), transparent 60%),
          var(--bg-main);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
      }
      .full-lock-card {
        width: 100%;
        max-width: 410px;
        background: var(--bg-card);
        border: 1px solid var(--border-color);
        border-radius: 24px;
        padding: 28px 24px;
        box-shadow: var(--shadow-hover);
      }
      .full-lock-badge {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 5px 12px;
        border-radius: 999px;
        background: var(--bg-main);
        border: 1px solid var(--border-color);
        font-size: 0.76rem;
        font-weight: 700;
        letter-spacing: 0.06em;
        color: var(--accent-2);
      }
    `;
    document.head.appendChild(style);
  }

  const topbarRight = document.querySelector(".topbar-right");
  if (topbarRight && !document.getElementById("ownerAuthBtn")) {
    const authBtn = document.createElement("button");
    authBtn.type = "button";
    authBtn.id = "ownerAuthBtn";
    authBtn.className = "btn btn-primary btn-sm";
    topbarRight.insertBefore(authBtn, topbarRight.firstChild);

    authBtn.addEventListener("click", () => {
      if (typeof isOwnerAuthenticated === "function" && isOwnerAuthenticated()) {
        logoutOwner();
        updateAccessModeUI();
        showToast("Website locked.");
      }
    });
  }

  if (!document.getElementById("fullSiteLockScreen")) {
    const lockOverlay = document.createElement("div");
    lockOverlay.id = "fullSiteLockScreen";
    lockOverlay.innerHTML = `
      <div class="full-lock-card">
        <div class="card-header-row" style="margin-bottom:18px;">
          <span class="full-lock-badge">
            <span class="brand-dot"></span>
            <span>ANXONI · PRIVATE HUB</span>
          </span>
          <button type="button" id="lockScreenThemeBtn" class="icon-btn" aria-label="Toggle Theme">☀️</button>
        </div>

        <h2 style="font-size:1.35rem;margin-bottom:6px;">🔒 Website Locked</h2>
        <p class="muted small-text" style="margin-bottom:18px;">
          Enter your Firebase Owner credentials to unlock the entire dashboard, schedule, budget, and payroll system.
        </p>

        <form id="fullLockLoginForm" class="form-grid">
          <div class="form-group">
            <label for="fullLockEmailInput">Owner Email</label>
            <input type="email" id="fullLockEmailInput" class="input" value="deleonantonie11@gmail.com" required />
          </div>
          <div class="form-group">
            <label for="fullLockPasswordInput">Password</label>
            <input type="password" id="fullLockPasswordInput" class="input" placeholder="Enter your password" required />
          </div>
          <p id="fullLockLoginError" class="negative small-text" style="display:none;"></p>
          <button type="submit" id="fullLockSubmitBtn" class="btn btn-primary" style="width:100%;margin-top:4px;padding:11px 18px;">
            🔓 Unlock Entire Website
          </button>
        </form>
      </div>
    `;
    document.body.appendChild(lockOverlay);

    document.getElementById("lockScreenThemeBtn")?.addEventListener("click", toggleThemeWithRipple);

    document.getElementById("fullLockLoginForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("fullLockEmailInput").value.trim();
      const password = document.getElementById("fullLockPasswordInput").value;
      const errEl = document.getElementById("fullLockLoginError");
      const submitBtn = document.getElementById("fullLockSubmitBtn");

      submitBtn.disabled = true;
      submitBtn.textContent = "Unlocking...";
      errEl.style.display = "none";

      try {
        await loginAsOwner(email, password);
        document.getElementById("fullLockPasswordInput").value = "";
        updateAccessModeUI();
        showToast("Welcome back, Antonie! Website unlocked.");
      } catch (err) {
        errEl.textContent = err.message || "Incorrect password or login failed.";
        errEl.style.display = "block";
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "🔓 Unlock Entire Website";
      }
    });
  }

  updateAccessModeUI();
}

/* ============================================================================
   CATEGORY 3: RESPONSIVE TOP PILL NAV & MOBILE DRAWER PLACEMENT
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
}

/* ============================================================================
   CATEGORY 4: EDIT PROFILE MODAL & LIVE PROFILE SYNC ACROSS ALL PAGES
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
      "display:none;position:fixed;inset:0;background:rgba(6,13,31,0.78);backdrop-filter:blur(5px);z-index:11000;align-items:center;justify-content:center;padding:16px;";
    modal.innerHTML = `
      <div class="card" style="width:100%;max-width:460px;margin:auto;position:relative;">
        <div class="card-header-row" style="margin-bottom:12px;">
          <h2>Edit Profile</h2>
          <button type="button" id="closeProfileModalBtn" class="icon-btn" aria-label="Close">✕</button>
        </div>
        <form id="editProfileForm" class="form-grid">
          <div class="form-group">
            <label for="profBrandInput">Brand / Navbar Title</label>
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
      if (typeof isOwnerAuthenticated === "function" && !isOwnerAuthenticated()) return;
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
      if (typeof isOwnerAuthenticated === "function" && !isOwnerAuthenticated()) return;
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
   CATEGORY 5: SHARED CHROME, DATE BADGE & MOBILE DRAWER EVENTS
   ============================================================================ */
function initSharedChrome() {
  applyTheme(appState.theme);
  syncResponsiveSidebarPlacement();
  initOwnerAuthUI();
  updateTopbarFormatting();
  updateAccessModeUI();

  window.addEventListener("resize", () => {
    syncResponsiveSidebarPlacement();
    updateTopbarFormatting();
    updateAccessModeUI();
  });

  renderProfileInfo();
  initEditProfileFeature();

  document.getElementById("themeToggle")?.addEventListener("click", toggleThemeWithRipple);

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
   CATEGORY 6: CANVAS BAR CHARTS (BLUE PALETTE)
   ============================================================================ */
function drawSimpleBarChart(canvasId, labels, values, colors) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  const parentW = canvas.parentElement ? canvas.parentElement.clientWidth - 32 : 300;
  const width = Math.max(240, Math.min(parentW, window.innerWidth - 56));
  const height = window.innerWidth <= 860 ? 150 : (Number(canvas.getAttribute("height")) || 180);
  canvas.style.width = width + "px";
  canvas.style.height = height + "px";
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, width, height);

  const maxVal = Math.max(10, ...values.map((v) => Math.abs(Number(v) || 0)));
  const padTop = 20;
  const padBottom = 34;
  const chartH = height - padTop - padBottom;
  const slotW = width / Math.max(1, labels.length);
  const barW = Math.min(52, slotW * 0.48);

  const isLight = document.documentElement.getAttribute("data-theme") === "light";
  ctx.strokeStyle = isLight ? "rgba(37, 99, 235, 0.18)" : "rgba(56, 189, 248, 0.2)";
  ctx.beginPath();
  ctx.moveTo(10, height - padBottom);
  ctx.lineTo(width - 10, height - padBottom);
  ctx.stroke();

  labels.forEach((lbl, idx) => {
    const val = Math.max(0, Number(values[idx]) || 0);
    const barH = (val / maxVal) * chartH;
    const x = idx * slotW + (slotW - barW) / 2;
    const y = height - padBottom - barH;

    ctx.fillStyle = colors[idx % colors.length] || (isLight ? "#2563eb" : "#38bdf8");
    ctx.beginPath();
    ctx.roundRect(x, y, barW, barH, 8);
    ctx.fill();

    ctx.fillStyle = isLight ? "#0a1936" : "#f0f6ff";
    ctx.font = "11px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(lbl, x + barW / 2, height - 14);
    ctx.fillText("₱" + Math.round(val).toLocaleString(), x + barW / 2, Math.max(12, y - 5));
  });
}

/* ============================================================================
   CATEGORY 7: HOME DASHBOARD, PORTFOLIO FILTERS & CONTACT FORM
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
    bar.style.background =
      pct >= 100
        ? "var(--negative)"
        : pct >= 80
        ? "var(--warning)"
        : "linear-gradient(90deg, var(--accent), var(--accent-2))";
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

  drawSimpleBarChart(
    "homeSummaryChart",
    ["Income", "Expenses", "Savings"],
    [totalIncome, totalExpenses, totalSavings],
    ["#34d399", "#f87171", "#38bdf8"]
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
   CATEGORY 8: BLUE CURSOR SPOTLIGHT & CLICK RIPPLE (PC ONLY)
   ============================================================================ */
function spawnMoneyParticle(x, y, burst = false) {
  const moneyIcons = ["₱", "•", "✦"];
  const particle = document.createElement("span");
  particle.className = "money-cursor-particle";

  const icon = moneyIcons[Math.floor(Math.random() * moneyIcons.length)];
  particle.textContent = icon;
  if (icon === "₱") {
    particle.classList.add("money-cursor-peso");
  }

  particle.style.left = `${x}px`;
  particle.style.top = `${y}px`;

  const spread = burst ? 90 : 42;
  const driftX = (Math.random() - 0.5) * spread;
  const rotation = (Math.random() - 0.5) * 60;
  particle.style.setProperty("--drift-x", `${driftX}px`);
  particle.style.setProperty("--rot", `${rotation}deg`);

  document.body.appendChild(particle);

  setTimeout(() => {
    particle.remove();
  }, 1000);
}

function spawnClickRipple(x, y) {
  const ripple = document.createElement("span");
  ripple.className = "money-click-ripple";
  ripple.style.left = `${x}px`;
  ripple.style.top = `${y}px`;
  document.body.appendChild(ripple);
  setTimeout(() => ripple.remove(), 600);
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
      currentX += (targetX - currentX) * 0.24;
      currentY += (targetY - currentY) * 0.24;
      halo.style.left = `${currentX}px`;
      halo.style.top = `${currentY}px`;
    }
    requestAnimationFrame(animateHalo);
  }
  requestAnimationFrame(animateHalo);

  let lastSpawnTime = 0;
  const spawnInterval = 55;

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
    setTimeout(() => halo.classList.remove("clicking"), 180);
    spawnClickRipple(e.clientX, e.clientY);

    for (let i = 0; i < 4; i++) {
      spawnMoneyParticle(e.clientX, e.clientY, true);
    }
  });
}

/* ============================================================================
   CATEGORY 9: APP INITIALIZATION
   ============================================================================ */
document.addEventListener("DOMContentLoaded", () => {
  initSharedChrome();
  renderHomeDashboard();
  initPortfolioFilters();
  initContactPage();
  initMoneyCursorTrail();
});

// Register PWA Service Worker
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((err) => {
      console.warn("Service worker registration failed:", err);
    });
  });
}
