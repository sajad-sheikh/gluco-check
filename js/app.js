/**
 * Blood Sugar Monitoring App - Main Application Logic
 * Manages client-side database, state, routing, UI rendering, calculations and events.
 */

// --- GLOBAL APPLICATION STATE ---
let AppState = {
  profiles: [],
  activeProfileId: "",
  readings: [],
  theme: "light",
  currentView: "dashboard",
  editingReadingId: null // Stores reading ID if editing
};

// --- INITIALIZATION & LIFECYCLE ---
document.addEventListener("DOMContentLoaded", () => {
  initAppState();
  setupEventListeners();
  renderApp();
});

// Load state or inject demo data
function initAppState() {
  const localData = localStorage.getItem("blood_sugar_app_data");
  
  if (localData) {
    try {
      AppState = JSON.parse(localData);
      // Ensure default view is dashboard on load
      AppState.currentView = "dashboard";
      AppState.editingReadingId = null;
    } catch (e) {
      console.error("Error loading local storage data, resetting.", e);
      loadDemoData();
    }
  } else {
    loadDemoData();
  }

  // Apply Theme
  document.body.setAttribute("data-theme", AppState.theme);
}

// Write to storage
function saveState() {
  localStorage.setItem("blood_sugar_app_data", JSON.stringify(AppState));
}

// Generate Realistic Clinical Demo Data
function loadDemoData() {
  const selfProfileId = "p_self_" + Date.now();
  const fatherProfileId = "p_father_" + (Date.now() + 1);

  AppState.profiles = [
    {
      id: selfProfileId,
      name: "Sarah (Self)",
      relationship: "Self",
      unit: "mg/dL",
      targetRanges: {
        fasting: { low: 70, high: 100 },
        postMeal: { low: 70, high: 140 }
      }
    },
    {
      id: fatherProfileId,
      name: "Robert (Father)",
      relationship: "Father",
      unit: "mg/dL",
      targetRanges: {
        fasting: { low: 70, high: 110 }, // Elderly slightly adjusted targets
        postMeal: { low: 70, high: 150 }
      }
    }
  ];

  AppState.activeProfileId = selfProfileId;
  AppState.readings = [];
  AppState.theme = "light";

  // Create readings for Sarah (Self) - 15 readings, mostly normal/stable control
  const now = new Date();
  const makeDate = (daysAgo, hour) => {
    const d = new Date(now);
    d.setDate(d.getDate() - daysAgo);
    d.setHours(hour, 0, 0, 0);
    return d.toISOString();
  };

  const selfReadings = [
    { id: "r1", profileId: selfProfileId, value: 88, timestamp: makeDate(6, 8), type: "Fasting", notes: "Felt good, slept well." },
    { id: "r2", profileId: selfProfileId, value: 125, timestamp: makeDate(6, 13), type: "After Meal", notes: "Lentil soup and roti." },
    { id: "r3", profileId: selfProfileId, value: 92, timestamp: makeDate(5, 8), type: "Fasting", notes: "" },
    { id: "r4", profileId: selfProfileId, value: 145, timestamp: makeDate(5, 14), type: "After Meal", notes: "Had a small slice of mango." },
    { id: "r5", profileId: selfProfileId, value: 110, timestamp: makeDate(5, 21), type: "Bedtime", notes: "Stable bedtime level." },
    { id: "r6", profileId: selfProfileId, value: 95, timestamp: makeDate(4, 8), type: "Fasting", notes: "" },
    { id: "r7", profileId: selfProfileId, value: 115, timestamp: makeDate(4, 13), type: "Before Meal", notes: "Before lunch." },
    { id: "r8", profileId: selfProfileId, value: 132, timestamp: makeDate(4, 15), type: "After Meal", notes: "Chicken salad." },
    { id: "r9", profileId: selfProfileId, value: 98, timestamp: makeDate(3, 8), type: "Fasting", notes: "" },
    { id: "r10", profileId: selfProfileId, value: 165, timestamp: makeDate(3, 13), type: "After Meal", notes: "Pizza lunch - high carbs!" },
    { id: "r11", profileId: selfProfileId, value: 90, timestamp: makeDate(2, 8), type: "Fasting", notes: "" },
    { id: "r12", profileId: selfProfileId, value: 128, timestamp: makeDate(2, 14), type: "After Meal", notes: "Oatmeal with berries." },
    { id: "r13", profileId: selfProfileId, value: 105, timestamp: makeDate(1, 8), type: "Fasting", notes: "Late night snack yesterday." },
    { id: "r14", profileId: selfProfileId, value: 138, timestamp: makeDate(1, 13), type: "After Meal", notes: "" },
    { id: "r15", profileId: selfProfileId, value: 94, timestamp: makeDate(0, 8), type: "Fasting", notes: "Fasting check." }
  ];

  // Create readings for Robert (Father) - 10 readings, elevated & high readings showing diabetes management
  const fatherReadings = [
    { id: "r101", profileId: fatherProfileId, value: 122, timestamp: makeDate(5, 8), type: "Fasting", notes: "Fasting glucose elevated." },
    { id: "r102", profileId: fatherProfileId, value: 185, timestamp: makeDate(5, 14), type: "After Meal", notes: "Had white rice for lunch." },
    { id: "r103", profileId: fatherProfileId, value: 130, timestamp: makeDate(4, 8), type: "Fasting", notes: "" },
    { id: "r104", profileId: fatherProfileId, value: 210, timestamp: makeDate(4, 14), type: "After Meal", notes: "Starch-heavy lunch, missed walk." },
    { id: "r105", profileId: fatherProfileId, value: 168, timestamp: makeDate(4, 21), type: "Bedtime", notes: "Checked before sleeping." },
    { id: "r106", profileId: fatherProfileId, value: 118, timestamp: makeDate(3, 8), type: "Fasting", notes: "Better sleep." },
    { id: "r107", profileId: fatherProfileId, value: 152, timestamp: makeDate(3, 14), type: "After Meal", notes: "Roti and vegetable curry." },
    { id: "r108", profileId: fatherProfileId, value: 125, timestamp: makeDate(2, 8), type: "Fasting", notes: "" },
    { id: "r109", profileId: fatherProfileId, value: 195, timestamp: makeDate(2, 14), type: "After Meal", notes: "Noodles. Need alternative grain." },
    { id: "r110", profileId: fatherProfileId, value: 112, timestamp: makeDate(1, 8), type: "Fasting", notes: "Morning check." }
  ];

  AppState.readings = [...selfReadings, ...fatherReadings];
  saveState();
}

// --- VIEW ROUTING & NAVIGATION ---
function showView(viewName) {
  AppState.currentView = viewName;
  
  // Update view classes
  document.querySelectorAll(".view").forEach(view => {
    view.classList.remove("active");
  });
  const activeView = document.getElementById(`view-${viewName}`);
  if (activeView) activeView.classList.add("active");

  // Update navigation highlights
  document.querySelectorAll(".nav-item").forEach(item => {
    item.classList.remove("active");
    if (item.getAttribute("data-target") === viewName) {
      item.classList.add("active");
    }
  });

  // Load view-specific components
  if (viewName === "dashboard") {
    renderDashboard();
  } else if (viewName === "history") {
    renderHistory();
  } else if (viewName === "analytics") {
    renderAnalytics();
  } else if (viewName === "food") {
    renderFoodSearch();
  } else if (viewName === "reports") {
    renderReports();
  } else if (viewName === "settings") {
    renderSettings();
  }

  // Scroll to top
  window.scrollTo({ top: 0 });
}

// --- SETUP EVENT LISTENERS ---
function setupEventListeners() {
  // Bottom Nav Bar Items
  document.querySelectorAll(".nav-item").forEach(item => {
    item.addEventListener("click", () => {
      const target = item.getAttribute("data-target");
      if (target) {
        // Reset edit states
        AppState.editingReadingId = null;
        showView(target);
      }
    });
  });

  // FAB button
  const addBtn = document.querySelector(".nav-item-add");
  if (addBtn) {
    addBtn.addEventListener("click", () => {
      openAddReadingModal();
    });
  }

  // Close Modals
  document.querySelectorAll(".modal-overlay").forEach(overlay => {
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) {
        overlay.classList.remove("active");
      }
    });
  });

  // Profile Selection dropdown clicks
  const profilePill = document.getElementById("profile-pill-trigger");
  if (profilePill) {
    profilePill.addEventListener("click", () => {
      // Toggle a dropdown selection list inside settings, or slide to settings profile edit
      showView("settings");
      // Scroll directly to profile switcher in settings
      const switcherEl = document.getElementById("settings-profile-section");
      if (switcherEl) switcherEl.scrollIntoView({ behavior: 'smooth' });
    });
  }

  // Add/Edit Reading Form submission
  const readingForm = document.getElementById("reading-form");
  if (readingForm) {
    readingForm.addEventListener("submit", (e) => {
      e.preventDefault();
      saveReadingForm();
    });
  }

  // Cancel form button
  const cancelFormBtn = document.getElementById("reading-cancel-btn");
  if (cancelFormBtn) {
    cancelFormBtn.addEventListener("click", () => {
      closeReadingForm();
    });
  }

  // Delete reading button
  const deleteFormBtn = document.getElementById("reading-delete-btn");
  if (deleteFormBtn) {
    deleteFormBtn.addEventListener("click", () => {
      if (AppState.editingReadingId) {
        deleteReading(AppState.editingReadingId);
        closeReadingForm();
      }
    });
  }

  // Food Search query listener
  const foodSearchInput = document.getElementById("food-search-input");
  if (foodSearchInput) {
    foodSearchInput.addEventListener("input", (e) => {
      renderFoodList(e.target.value);
    });
  }

  // Reports filters listener
  const reportForm = document.getElementById("report-filter-form");
  if (reportForm) {
    reportForm.addEventListener("change", () => {
      updateReportPreview();
    });
  }

  // Report Export Button
  const exportPdfBtn = document.getElementById("report-export-btn");
  if (exportPdfBtn) {
    exportPdfBtn.addEventListener("click", () => {
      ClinicalReports.print();
    });
  }
}

// --- RENDER APPLICATION CORE ---
function renderApp() {
  showView(AppState.currentView);
}

// --- VIEW IMPLEMENTATION: DASHBOARD ---
function renderDashboard() {
  const profile = getActiveProfile();
  if (!profile) return;

  // Global Info Greeting & Unit
  const greetingEl = document.getElementById("dashboard-greeting");
  const timeHours = new Date().getHours();
  let greetText = "Good Day";
  if (timeHours < 12) greetText = "Good Morning";
  else if (timeHours < 17) greetText = "Good Afternoon";
  else greetText = "Good Evening";

  const firstName = profile.name.split(" ")[0];
  if (greetingEl) greetingEl.textContent = `${greetText}, ${firstName}`;

  // Update profile indicator name and character
  const profileNameEl = document.getElementById("profile-indicator-name");
  const profileCharEl = document.getElementById("profile-indicator-char");
  if (profileNameEl) profileNameEl.textContent = profile.name;
  if (profileCharEl) profileCharEl.textContent = profile.name.charAt(0);

  // Filter readings for active profile
  const profileReadings = AppState.readings.filter(r => r.profileId === profile.id);
  const sortedReadings = [...profileReadings].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  // Compute metrics
  const stats = ClinicalReports.calculateStats(profileReadings, profile.unit);
  const displayFactor = profile.unit === "mmol/L" ? 1 / 18.0182 : 1;
  const formatVal = (val) => (val * displayFactor).toFixed(profile.unit === "mmol/L" ? 1 : 0);

  // Latest Reading Card
  const latestValEl = document.getElementById("metric-latest-val");
  const latestUnitEl = document.getElementById("metric-latest-unit");
  const latestMetaEl = document.getElementById("metric-latest-meta");
  const latestBadgeEl = document.getElementById("metric-latest-badge");

  if (sortedReadings.length > 0) {
    const latest = sortedReadings[0];
    const latestMeta = BloodSugarCharts.getReadingColorClass(latest.value, latest.type);
    
    if (latestValEl) latestValEl.textContent = formatVal(latest.value);
    if (latestUnitEl) latestUnitEl.textContent = profile.unit;
    
    const timeDiff = getRelativeTime(new Date(latest.timestamp));
    if (latestMetaEl) latestMetaEl.textContent = `${latest.type} • ${timeDiff}`;

    // Apply color badge
    if (latestBadgeEl) {
      latestBadgeEl.className = `status-pill ${latestMeta.class}`;
      latestBadgeEl.innerHTML = `<span class="status-badge dot-${latestMeta.name.toLowerCase()}"></span>${latestMeta.name}`;
    }
  } else {
    if (latestValEl) latestValEl.textContent = "--";
    if (latestUnitEl) latestUnitEl.textContent = profile.unit;
    if (latestMetaEl) latestMetaEl.textContent = "No readings logged yet";
    if (latestBadgeEl) {
      latestBadgeEl.className = "status-pill bg-low";
      latestBadgeEl.innerHTML = "No Data";
    }
  }

  // Average Reading Card
  const avgValEl = document.getElementById("metric-avg-val");
  if (avgValEl) {
    avgValEl.textContent = stats ? formatVal(stats.average) : "--";
  }

  // Estimated HbA1c Card
  const hba1cValEl = document.getElementById("metric-hba1c-val");
  const hba1cDescEl = document.getElementById("metric-hba1c-desc");
  if (hba1cValEl) {
    hba1cValEl.textContent = (stats && stats.estimatedHbA1c) ? stats.estimatedHbA1c.toFixed(1) + '%' : "--";
  }
  if (hba1cDescEl) {
    hba1cDescEl.textContent = stats ? stats.hbA1cText : "Needs 7 readings min";
  }

  // Trend Indicator logic (Comparing latest 7 vs previous 7)
  const trendValEl = document.getElementById("metric-trend-val");
  const trendDescEl = document.getElementById("metric-trend-desc");
  
  if (profileReadings.length >= 10) {
    const chrono = [...profileReadings].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    const recent7 = chrono.slice(-7);
    const prev7 = chrono.slice(-14, -7);

    if (prev7.length > 0) {
      const recentAvg = recent7.reduce((sum, r) => sum + r.value, 0) / recent7.length;
      const prevAvg = prev7.reduce((sum, r) => sum + r.value, 0) / prev7.length;

      const diff = recentAvg - prevAvg;
      let trendText = "Stable";
      let trendColorClass = "text-low";
      let arrowStr = "→";

      if (diff > 8) {
        trendText = "Worsening";
        trendColorClass = "text-high";
        arrowStr = "↗";
      } else if (diff < -8) {
        trendText = "Improving";
        trendColorClass = "text-normal";
        arrowStr = "↘";
      }

      if (trendValEl) {
        trendValEl.className = `metric-value ${trendColorClass}`;
        trendValEl.innerHTML = `${trendText} <span style="font-size:18px; margin-left:2px;">${arrowStr}</span>`;
      }
      if (trendDescEl) trendDescEl.textContent = `Avg changed by ${(diff * displayFactor).toFixed(0)} ${profile.unit}`;
    } else {
      if (trendValEl) trendValEl.innerHTML = "Stable";
      if (trendDescEl) trendDescEl.textContent = "Awaiting history";
    }
  } else {
    if (trendValEl) {
      trendValEl.className = "metric-value text-secondary";
      trendValEl.innerHTML = "Stable";
    }
    if (trendDescEl) trendDescEl.textContent = "Requires 10+ readings";
  }

  // Abnormal Glucose Alerts Banner
  const alertContainer = document.getElementById("dashboard-alerts-container");
  if (alertContainer) {
    alertContainer.innerHTML = "";
    if (sortedReadings.length > 0) {
      const latest = sortedReadings[0];
      if (latest.value < 70) {
        // Hypoglycemia alert
        alertContainer.innerHTML = `
          <div class="alert-banner bg-low">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div>
              <div class="alert-banner-title">Alert: Critical Low Reading (${formatVal(latest.value)} ${profile.unit})</div>
              <div class="alert-banner-desc">Eat 15g of fast-acting carbs (e.g. fruit juice, sweets) and retest in 15 minutes. Avoid exercising.</div>
            </div>
          </div>
        `;
      } else if (latest.value > 180) {
        // Hyperglycemia alert
        alertContainer.innerHTML = `
          <div class="alert-banner bg-high">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div>
              <div class="alert-banner-title">Alert: High Blood Sugar Detected (${formatVal(latest.value)} ${profile.unit})</div>
              <div class="alert-banner-desc">Hydrate well, restrict carb consumption, and consider light walking. If reading remains >250, check ketones or consult doctor.</div>
            </div>
          </div>
        `;
      }
    }
  }

  // Render SVG Trend Graph (Limit to last 10 chronological readings for neat layout)
  const graphReadings = [...profileReadings].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp)).slice(-10);
  BloodSugarCharts.renderTrend("dashboard-trend-chart", graphReadings, profile.unit);

  // Render Recent Logs Summary List (last 4 readings)
  const recentLogsList = document.getElementById("dashboard-recent-logs");
  if (recentLogsList) {
    recentLogsList.innerHTML = "";
    const displayReadings = sortedReadings.slice(0, 4);

    if (displayReadings.length === 0) {
      recentLogsList.innerHTML = `<div style="text-align:center; padding:20px; font-size:13px; color:var(--text-secondary);">No logs. Click the green + button to log glucose.</div>`;
    } else {
      displayReadings.forEach(reading => {
        const meta = BloodSugarCharts.getReadingColorClass(reading.value, reading.type);
        const timeStr = new Date(reading.timestamp).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
        const dateStr = new Date(reading.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        
        const logItem = document.createElement("div");
        logItem.className = "log-item";
        logItem.innerHTML = `
          <div class="log-item-left">
            <div class="log-item-title">${reading.type}</div>
            <div class="log-item-time">${dateStr} at ${timeStr}</div>
            ${reading.notes ? `<div class="log-item-notes">"${reading.notes}"</div>` : ''}
          </div>
          <div class="log-item-right">
            <div class="log-item-value ${meta.class.replace('bg-', 'text-')}">${formatVal(reading.value)}</div>
            <span class="status-pill ${meta.class}">${meta.name}</span>
          </div>
        `;
        logItem.addEventListener("click", () => {
          openEditReadingModal(reading.id);
        });
        recentLogsList.appendChild(logItem);
      });
    }
  }
}

// --- VIEW IMPLEMENTATION: HISTORY ---
let HistoryFilters = {
  type: "All",
  days: "30",
  search: ""
};

function renderHistory() {
  const profile = getActiveProfile();
  if (!profile) return;

  const profileReadings = AppState.readings.filter(r => r.profileId === profile.id);
  const displayFactor = profile.unit === "mmol/L" ? 1 / 18.0182 : 1;
  const formatVal = (val) => (val * displayFactor).toFixed(profile.unit === "mmol/L" ? 1 : 0);

  // Setup dynamic category filter tabs (All, Fasting, Bedtime, etc.)
  const typeFilterContainer = document.getElementById("history-type-filters");
  if (typeFilterContainer) {
    const types = ["All", "Fasting", "Before Meal", "After Meal", "Bedtime", "Random"];
    typeFilterContainer.innerHTML = "";
    types.forEach(t => {
      const tab = document.createElement("div");
      tab.className = `category-pill ${HistoryFilters.type === t ? 'active' : ''}`;
      tab.textContent = t;
      tab.addEventListener("click", () => {
        HistoryFilters.type = t;
        renderHistory();
      });
      typeFilterContainer.appendChild(tab);
    });
  }

  // Setup Time Range pill bindings
  document.querySelectorAll(".history-date-filter").forEach(btn => {
    btn.classList.remove("active");
    if (btn.getAttribute("data-days") === HistoryFilters.days) {
      btn.classList.add("active");
    }
  });

  // Time Range selector triggers
  const datePills = document.querySelectorAll(".history-date-filter");
  datePills.forEach(pill => {
    pill.onclick = (e) => {
      HistoryFilters.days = pill.getAttribute("data-days");
      renderHistory();
    };
  });

  // Search input listeners
  const historySearch = document.getElementById("history-search");
  if (historySearch) {
    historySearch.oninput = (e) => {
      HistoryFilters.search = e.target.value.toLowerCase();
      filterAndRenderLogs();
    };
  }

  filterAndRenderLogs();

  function filterAndRenderLogs() {
    const logsContainer = document.getElementById("history-logs-container");
    if (!logsContainer) return;
    logsContainer.innerHTML = "";

    // 1. Time boundary filtering
    const cutOffDate = new Date();
    if (HistoryFilters.days !== "All") {
      cutOffDate.setDate(cutOffDate.getDate() - parseInt(HistoryFilters.days));
    } else {
      cutOffDate.setTime(0); // All time
    }

    let filtered = profileReadings.filter(r => {
      return new Date(r.timestamp) >= cutOffDate;
    });

    // 2. Type filtering
    if (HistoryFilters.type !== "All") {
      filtered = filtered.filter(r => r.type === HistoryFilters.type);
    }

    // 3. Search notes filtering
    if (HistoryFilters.search.trim() !== "") {
      filtered = filtered.filter(r => r.notes && r.notes.toLowerCase().includes(HistoryFilters.search));
    }

    // Sort Reverse Chronological
    filtered.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    if (filtered.length === 0) {
      logsContainer.innerHTML = `
        <div class="card flex flex-col items-center justify-center p-8 text-center text-secondary">
          <p style="font-weight: 500; font-size:14px;">No readings match the selected filters.</p>
        </div>
      `;
      return;
    }

    // Group readings by Calendar Date
    const grouped = {};
    filtered.forEach(r => {
      const dateString = new Date(r.timestamp).toLocaleDateString(undefined, { dateStyle: 'full' });
      if (!grouped[dateString]) grouped[dateString] = [];
      grouped[dateString].push(r);
    });

    // Render Grouped list
    for (const [dateHeader, dayReadings] of Object.entries(grouped)) {
      const groupDiv = document.createElement("div");
      groupDiv.style.marginBottom = "20px";
      groupDiv.innerHTML = `
        <div style="font-size:11.5px; font-weight:700; color:var(--text-secondary); text-transform:uppercase; margin-bottom:8px; padding-left:4px; letter-spacing:0.5px;">${dateHeader}</div>
        <div class="logs-list"></div>
      `;
      
      const listContainer = groupDiv.querySelector(".logs-list");

      dayReadings.forEach(reading => {
        const meta = BloodSugarCharts.getReadingColorClass(reading.value, reading.type);
        const timeStr = new Date(reading.timestamp).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
        
        const logItem = document.createElement("div");
        logItem.className = "log-item";
        logItem.innerHTML = `
          <div class="log-item-left">
            <div class="log-item-title">${reading.type}</div>
            <div class="log-item-time">${timeStr}</div>
            ${reading.notes ? `<div class="log-item-notes">"${reading.notes}"</div>` : ''}
          </div>
          <div class="log-item-right">
            <div class="log-item-value ${meta.class.replace('bg-', 'text-')}">${formatVal(reading.value)}</div>
            <span class="status-pill ${meta.class}">${meta.name}</span>
          </div>
        `;
        logItem.onclick = () => openEditReadingModal(reading.id);
        listContainer.appendChild(logItem);
      });

      logsContainer.appendChild(groupDiv);
    }
  }
}

// --- VIEW IMPLEMENTATION: ANALYTICS ---
let AnalyticsTimeRange = "30";

function renderAnalytics() {
  const profile = getActiveProfile();
  if (!profile) return;

  const profileReadings = AppState.readings.filter(r => r.profileId === profile.id);

  // Setup Time Range tabs in analytics view
  document.querySelectorAll(".analytics-date-filter").forEach(btn => {
    btn.classList.remove("active");
    if (btn.getAttribute("data-days") === AnalyticsTimeRange) {
      btn.classList.add("active");
    }
  });

  const rangeButtons = document.querySelectorAll(".analytics-date-filter");
  rangeButtons.forEach(btn => {
    btn.onclick = () => {
      AnalyticsTimeRange = btn.getAttribute("data-days");
      renderAnalytics();
    };
  });

  // Filter readings based on selection
  const cutOffDate = new Date();
  if (AnalyticsTimeRange !== "All") {
    cutOffDate.setDate(cutOffDate.getDate() - parseInt(AnalyticsTimeRange));
  } else {
    cutOffDate.setTime(0);
  }

  const filtered = profileReadings.filter(r => new Date(r.timestamp) >= cutOffDate);

  // Render donut and scatter SVG charts
  BloodSugarCharts.renderDonut("analytics-donut-chart", filtered);
  BloodSugarCharts.renderScatter("analytics-scatter-chart", filtered, profile.unit);

  // Dynamically compile Health Insights recommendations
  const insightCard = document.getElementById("analytics-insights-card");
  if (insightCard) {
    const stats = ClinicalReports.calculateStats(filtered, profile.unit);
    if (!stats || filtered.length === 0) {
      insightCard.innerHTML = `
        <h3 style="font-size:16px; font-weight:700; margin-bottom:8px;">Health Recommendations</h3>
        <p style="font-size:13px; color:var(--text-secondary);">Log at least 5 glucose entries within this timeframe to unlock personalized medical insights.</p>
      `;
      return;
    }

    let recommendations = [];
    
    // Evaluate Hypoglycemia risk
    if (stats.hypoEvents > 0) {
      recommendations.push("⚠️ <strong>Hypoglycemia Spans:</strong> You logged critical low values (&lt;70 mg/dL). Always keep glucose tables, honey, or whole juices nearby. Consult a physician about adjusting insulin/metformin dosing.");
    }

    // Evaluate Hyperglycemia risk
    if (stats.hyperEvents > 1) {
      recommendations.push("⚠️ <strong>Post-Meal Glucosuria Risk:</strong> Noted several spikes above 180 mg/dL. We suggest swapping white flour items with slow-absorbing options like lentils or quinoa.");
    }

    // Target Range evaluation
    if (stats.inRangePercent < 70) {
      recommendations.push("📈 <strong>Glycemic Control:</strong> Your Time In Range is ${stats.inRangePercent}%, below the ideal clinical benchmark of 70%. Focus on mapping meal timing and logging activity to isolate spikes.");
    } else {
      recommendations.push("✅ <strong>Great Glycemic Control:</strong> Time In Range is ${stats.inRangePercent}%, meeting the 70% threshold. Continue with your current dietary planning.");
    }

    // Glycemic Variability (SD) evaluation
    const sdThreshold = profile.unit === "mg/dL" ? 30 : 1.7;
    if (stats.stdDev > sdThreshold) {
      recommendations.push("⚖️ <strong>High Variability:</strong> High Standard Deviation indicates unstable swings between highs and lows. Consider adding lean proteins or nuts to snacks to stabilize glucose release.");
    }

    // Format HTML inside list
    insightCard.innerHTML = `
      <h3 style="font-size:16px; font-weight:700; margin-bottom:12px;">Personalized Health Insights</h3>
      <ul style="display:flex; flex-direction:column; gap:10px; list-style-type:none; padding-left:0; font-size:13px; line-height:1.4;">
        ${recommendations.map(rec => `<li style="background:var(--border-color); padding:10px 14px; border-radius:14px; border-left:4px solid var(--color-green);">${rec}</li>`).join("")}
      </ul>
    `;
  }
}

// --- VIEW IMPLEMENTATION: FOOD SEARCH ---
let ActiveFoodCategory = "All";

function renderFoodSearch() {
  const categoryScroll = document.getElementById("food-category-filters");
  if (categoryScroll) {
    const categories = ["All", "Vegetables", "Fruits", "Juices", "Rice", "Bread", "Snacks", "Fast Food", "Homemade Meals"];
    categoryScroll.innerHTML = "";
    categories.forEach(cat => {
      const pill = document.createElement("div");
      pill.className = `category-pill ${ActiveFoodCategory === cat ? 'active' : ''}`;
      pill.textContent = cat;
      pill.addEventListener("click", () => {
        ActiveFoodCategory = cat;
        renderFoodSearch();
      });
      categoryScroll.appendChild(pill);
    });
  }

  // Force render food cards list
  const searchBar = document.getElementById("food-search-input");
  renderFoodList(searchBar ? searchBar.value : "");
}

function renderFoodList(query = "") {
  const container = document.getElementById("food-list-container");
  if (!container) return;
  container.innerHTML = "";

  const trimmedQuery = query.toLowerCase().trim();

  // Filter items
  let filtered = FOOD_DATABASE;
  
  // Category Filter mapping
  if (ActiveFoodCategory !== "All") {
    // Some category mismatch helper
    filtered = filtered.filter(f => f.category === ActiveFoodCategory);
  }

  // Text Query filter
  if (trimmedQuery !== "") {
    filtered = filtered.filter(f => f.name.toLowerCase().includes(trimmedQuery) || f.category.toLowerCase().includes(trimmedQuery));
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding:40px; color:var(--text-secondary); font-size:14px; font-weight:500;">
        No food items found matching your search.
      </div>
    `;
    return;
  }

  // Render food list items
  filtered.forEach(food => {
    // Style coding for status
    let statusClass = "bg-normal";
    if (food.status === "Moderate") statusClass = "bg-elevated";
    else if (food.status === "Avoid") statusClass = "bg-high";

    const card = document.createElement("div");
    card.className = "card food-card card-clickable";
    card.innerHTML = `
      <div class="food-card-left">
        <div class="food-title">${food.name}</div>
        <div class="food-meta">${food.category} • GI: ${food.gi} ${food.gl !== undefined ? `• GL: ${food.gl}` : ''}</div>
      </div>
      <div class="food-card-right">
        <span class="status-pill ${statusClass}">${food.status}</span>
        <svg style="width:16px; height:16px; stroke:var(--text-secondary); stroke-width:2.5; fill:none;" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </div>
    `;
    card.addEventListener("click", () => openFoodDetailModal(food));
    container.appendChild(card);
  });
}

function openFoodDetailModal(food) {
  const modalOverlay = document.getElementById("food-detail-modal");
  const nameEl = document.getElementById("food-modal-name");
  const badgeEl = document.getElementById("food-modal-badge");
  const giEl = document.getElementById("food-modal-gi");
  const glEl = document.getElementById("food-modal-gl");
  const sizeEl = document.getElementById("food-modal-size");
  const qtyEl = document.getElementById("food-modal-qty");
  
  // Nutrients
  const carbEl = document.getElementById("nutr-carbs");
  const fibEl = document.getElementById("nutr-fiber");
  const protEl = document.getElementById("nutr-protein");
  const calEl = document.getElementById("nutr-calories");

  // Descriptions
  const descEl = document.getElementById("food-modal-desc");
  const altContainer = document.getElementById("food-modal-alts-container");

  if (!modalOverlay) return;

  nameEl.textContent = food.name;
  
  let statusClass = "bg-normal";
  if (food.status === "Moderate") statusClass = "bg-elevated";
  else if (food.status === "Avoid") statusClass = "bg-high";
  badgeEl.className = `status-pill ${statusClass}`;
  badgeEl.innerHTML = food.status;

  giEl.textContent = food.gi;
  glEl.textContent = food.gl !== undefined ? food.gl : "N/A";
  sizeEl.textContent = food.servingSize;
  qtyEl.textContent = food.suggestedQty;

  carbEl.textContent = food.nutrition.carbs;
  fibEl.textContent = food.nutrition.fiber;
  protEl.textContent = food.nutrition.protein;
  calEl.textContent = food.nutrition.calories;

  descEl.textContent = food.explanation;

  // Build alternatives list
  if (altContainer) {
    altContainer.innerHTML = "";
    if (food.alternatives && food.alternatives.length > 0) {
      document.getElementById("food-modal-alts-title").style.display = "block";
      food.alternatives.forEach(altName => {
        // Find in database to get status
        const altObj = FOOD_DATABASE.find(f => f.name === altName || f.id === altName.toLowerCase().replace(" ", "_"));
        let altStatusClass = "bg-normal";
        let altStatus = "Recommended";
        if (altObj) {
          altStatus = altObj.status;
          if (altObj.status === "Moderate") altStatusClass = "bg-elevated";
          else if (altObj.status === "Avoid") altStatusClass = "bg-high";
        }

        const altDiv = document.createElement("div");
        altDiv.className = "alt-item";
        altDiv.innerHTML = `
          <span>${altName}</span>
          <span class="status-pill ${altStatusClass}">${altStatus}</span>
        `;
        altContainer.appendChild(altDiv);
      });
    } else {
      document.getElementById("food-modal-alts-title").style.display = "none";
    }
  }

  // Show modal
  modalOverlay.classList.add("active");
  
  // Modal Close trigger
  const closeBtn = document.getElementById("food-modal-close");
  closeBtn.onclick = () => modalOverlay.classList.remove("active");
}

// --- VIEW IMPLEMENTATION: REPORTS ---
function renderReports() {
  const profile = getActiveProfile();
  if (!profile) return;

  // Default dates: last 30 days
  const sInput = document.getElementById("report-start-date");
  const eInput = document.getElementById("report-end-date");
  
  if (sInput && eInput && !sInput.value && !eInput.value) {
    const today = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Format dates to YYYY-MM-DD
    const formatDate = (d) => d.toISOString().split('T')[0];
    sInput.value = formatDate(thirtyDaysAgo);
    eInput.value = formatDate(today);
  }

  updateReportPreview();
}

function updateReportPreview() {
  const profile = getActiveProfile();
  if (!profile) return;

  const sInput = document.getElementById("report-start-date");
  const eInput = document.getElementById("report-end-date");

  const startVal = sInput ? sInput.value : null;
  const endVal = eInput ? eInput.value : null;

  // Load PDF layout in print container
  ClinicalReports.generatePrintReport(AppState.readings, profile, startVal, endVal, profile.unit);

  // Load preview directly in reports view card container
  const reportPreview = document.getElementById("report-card-preview");
  if (reportPreview) {
    const printArea = document.getElementById("print-area");
    reportPreview.innerHTML = printArea.innerHTML;
  }
}

// --- VIEW IMPLEMENTATION: SETTINGS & PROFILES ---
let ProfileEditingId = null;

function renderSettings() {
  // Switch theme toggle indicator
  const themeSwitch = document.getElementById("settings-theme-switch");
  if (themeSwitch) {
    themeSwitch.checked = AppState.theme === "dark";
    themeSwitch.onchange = (e) => {
      AppState.theme = e.target.checked ? "dark" : "light";
      document.body.setAttribute("data-theme", AppState.theme);
      saveState();
    };
  }

  // Load lists of profiles
  const profilesList = document.getElementById("settings-profiles-list");
  if (profilesList) {
    profilesList.innerHTML = "";
    AppState.profiles.forEach(p => {
      const activeText = p.id === AppState.activeProfileId ? " (Active)" : "";
      const div = document.createElement("div");
      div.className = "profile-manage-item";
      div.innerHTML = `
        <div class="profile-manage-left">
          <div class="profile-avatar">${p.name.charAt(0)}</div>
          <div class="profile-manage-info">
            <div class="profile-manage-name">${p.name}${activeText}</div>
            <div class="profile-manage-rel">${p.relationship} • Units: ${p.unit}</div>
          </div>
        </div>
        <button class="profile-manage-edit-btn" onclick="openProfileEditor('${p.id}')">Edit</button>
      `;
      profilesList.appendChild(div);
    });
  }

  // Global Units Toggle setup
  const profile = getActiveProfile();
  const unitMGDLBtn = document.getElementById("settings-unit-mgdl");
  const unitMMOLBtn = document.getElementById("settings-unit-mmol");

  if (unitMGDLBtn && unitMMOLBtn && profile) {
    // Highlight active unit
    unitMGDLBtn.classList.remove("active");
    unitMMOLBtn.classList.remove("active");
    
    if (profile.unit === "mg/dL") unitMGDLBtn.classList.add("active");
    else unitMMOLBtn.classList.add("active");

    unitMGDLBtn.onclick = () => toggleProfileUnit("mg/dL");
    unitMMOLBtn.onclick = () => toggleProfileUnit("mmol/L");
  }

  // Demo / Clear buttons
  const demoBtn = document.getElementById("settings-demo-data-btn");
  if (demoBtn) {
    demoBtn.onclick = () => {
      if (confirm("Reset current records and load realistic clinical mock data?")) {
        loadDemoData();
        showView("dashboard");
      }
    };
  }

  const clearBtn = document.getElementById("settings-clear-data-btn");
  if (clearBtn) {
    clearBtn.onclick = () => {
      if (confirm("Warning: This will clear all profiles and readings. Proceed?")) {
        localStorage.removeItem("blood_sugar_app_data");
        initAppState();
        showView("dashboard");
      }
    };
  }

  // Binding "New Profile" button
  const newProfileBtn = document.getElementById("settings-new-profile-btn");
  if (newProfileBtn) {
    newProfileBtn.onclick = () => {
      openProfileEditor();
    };
  }
}

// Switch active profile in database settings
function selectActiveProfileInSettings(id) {
  AppState.activeProfileId = id;
  saveState();
  renderSettings();
  renderDashboard();
}

function toggleProfileUnit(unit) {
  const profile = getActiveProfile();
  if (profile) {
    profile.unit = unit;
    saveState();
    renderSettings();
    renderDashboard();
  }
}

// Profile Modal Form bindings
function openProfileEditor(profileId = null) {
  ProfileEditingId = profileId;
  const modal = document.getElementById("profile-edit-modal");
  const title = document.getElementById("profile-modal-title");
  
  const nameInput = document.getElementById("profile-edit-name");
  const relSelect = document.getElementById("profile-edit-rel");
  const unitSelect = document.getElementById("profile-edit-unit");
  const deleteBtn = document.getElementById("profile-edit-delete-btn");

  if (!modal) return;

  if (profileId) {
    title.textContent = "Edit User Profile";
    const p = AppState.profiles.find(x => x.id === profileId);
    if (p) {
      nameInput.value = p.name;
      relSelect.value = p.relationship;
      unitSelect.value = p.unit;
    }
    // Prevent deleting your only profile
    deleteBtn.style.display = AppState.profiles.length > 1 ? "block" : "none";
  } else {
    title.textContent = "Create New Profile";
    nameInput.value = "";
    relSelect.value = "Self";
    unitSelect.value = "mg/dL";
    deleteBtn.style.display = "none";
  }

  modal.classList.add("active");

  // Save binding
  const form = document.getElementById("profile-edit-form");
  form.onsubmit = (e) => {
    e.preventDefault();
    saveProfileForm();
  };

  // Delete profile binding
  deleteBtn.onclick = () => {
    if (confirm("Are you sure you want to delete this profile? All its blood sugar readings will be permanently erased.")) {
      deleteProfile(ProfileEditingId);
      modal.classList.remove("active");
      renderSettings();
    }
  };

  // Close binding
  document.getElementById("profile-edit-cancel").onclick = () => {
    modal.classList.remove("active");
  };
}

function saveProfileForm() {
  const nameInput = document.getElementById("profile-edit-name");
  const relSelect = document.getElementById("profile-edit-rel");
  const unitSelect = document.getElementById("profile-edit-unit");
  const modal = document.getElementById("profile-edit-modal");

  const nameVal = nameInput.value.trim();
  if (!nameVal) {
    alert("Please enter a name");
    return;
  }

  if (ProfileEditingId) {
    // Update
    const p = AppState.profiles.find(x => x.id === ProfileEditingId);
    if (p) {
      p.name = nameVal;
      p.relationship = relSelect.value;
      p.unit = unitSelect.value;
    }
  } else {
    // Create new profile
    const newId = "p_" + Date.now();
    AppState.profiles.push({
      id: newId,
      name: nameVal,
      relationship: relSelect.value,
      unit: unitSelect.value,
      targetRanges: {
        fasting: { low: 70, high: 100 },
        postMeal: { low: 70, high: 140 }
      }
    });
    // Set as active
    AppState.activeProfileId = newId;
  }

  saveState();
  modal.classList.remove("active");
  renderSettings();
  renderDashboard();
}

function deleteProfile(profileId) {
  // Remove readings
  AppState.readings = AppState.readings.filter(r => r.profileId !== profileId);
  // Remove profile
  AppState.profiles = AppState.profiles.filter(p => p.id !== profileId);
  
  // Reset active profile if needed
  if (AppState.activeProfileId === profileId && AppState.profiles.length > 0) {
    AppState.activeProfileId = AppState.profiles[0].id;
  }

  saveState();
}

// --- VIEW IMPLEMENTATION: READINGS ADD / EDIT ---
function openAddReadingModal() {
  AppState.editingReadingId = null;
  const profile = getActiveProfile();
  if (!profile) return;

  const modal = document.getElementById("reading-add-modal");
  const title = document.getElementById("reading-modal-title");
  const valInput = document.getElementById("reading-value-input");
  const unitLbl = document.getElementById("reading-unit-label");
  const timeInput = document.getElementById("reading-time-input");
  const noteInput = document.getElementById("reading-notes-input");
  const deleteBtn = document.getElementById("reading-delete-btn");

  if (!modal) return;

  title.textContent = "Log Blood Sugar Reading";
  valInput.value = "";
  unitLbl.textContent = profile.unit;
  noteInput.value = "";
  deleteBtn.style.display = "none";

  // Pre-fill local date-time local string input format (YYYY-MM-DDTHH:MM)
  const tzoffset = (new Date()).getTimezoneOffset() * 60000; 
  const localISOTime = (new Date(Date.now() - tzoffset)).toISOString().slice(0, 16);
  timeInput.value = localISOTime;

  // Set default type check state (Fasting)
  document.querySelectorAll(".reading-type-btn").forEach(btn => {
    btn.classList.remove("active");
    if (btn.getAttribute("data-type") === "Fasting") btn.classList.add("active");
  });

  // Assign type button triggers
  bindReadingTypeButtons();

  modal.classList.add("active");
}

function openEditReadingModal(readingId) {
  AppState.editingReadingId = readingId;
  const reading = AppState.readings.find(r => r.id === readingId);
  const profile = AppState.profiles.find(p => p.id === reading.profileId);
  if (!reading || !profile) return;

  const modal = document.getElementById("reading-add-modal");
  const title = document.getElementById("reading-modal-title");
  const valInput = document.getElementById("reading-value-input");
  const unitLbl = document.getElementById("reading-unit-label");
  const timeInput = document.getElementById("reading-time-input");
  const noteInput = document.getElementById("reading-notes-input");
  const deleteBtn = document.getElementById("reading-delete-btn");

  if (!modal) return;

  title.textContent = "Edit Blood Sugar Reading";
  
  // Convert value for editing display
  const displayFactor = profile.unit === "mmol/L" ? 1 / 18.0182 : 1;
  valInput.value = (reading.value * displayFactor).toFixed(profile.unit === "mmol/L" ? 1 : 0);
  unitLbl.textContent = profile.unit;
  noteInput.value = reading.notes || "";
  deleteBtn.style.display = "block";

  // Set time
  const tzoffset = (new Date(reading.timestamp)).getTimezoneOffset() * 60000;
  const localISOTime = (new Date(new Date(reading.timestamp) - tzoffset)).toISOString().slice(0, 16);
  timeInput.value = localISOTime;

  // Set type active
  document.querySelectorAll(".reading-type-btn").forEach(btn => {
    btn.classList.remove("active");
    if (btn.getAttribute("data-type") === reading.type) btn.classList.add("active");
  });

  bindReadingTypeButtons();

  modal.classList.add("active");
}

// Help toggle segmented reading types
function bindReadingTypeButtons() {
  document.querySelectorAll(".reading-type-btn").forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll(".reading-type-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
    };
  });
}

function saveReadingForm() {
  const valInput = document.getElementById("reading-value-input");
  const timeInput = document.getElementById("reading-time-input");
  const noteInput = document.getElementById("reading-notes-input");
  const modal = document.getElementById("reading-add-modal");
  const activeTypeBtn = document.querySelector(".reading-type-btn.active");
  const profile = getActiveProfile();

  if (!valInput || !profile) return;

  const valueVal = parseFloat(valInput.value);
  if (isNaN(valueVal) || valueVal <= 0) {
    alert("Please enter a valid numeric glucose reading");
    return;
  }

  // Form values conversions (Internal DB ALWAYS stores in mg/dL)
  let valueInMg = valueVal;
  if (profile.unit === "mmol/L") {
    valueInMg = valueVal * 18.0182;
  }

  const type = activeTypeBtn ? activeTypeBtn.getAttribute("data-type") : "Random";
  const timestamp = new Date(timeInput.value).toISOString();
  const notes = noteInput.value.trim();

  if (AppState.editingReadingId) {
    // Update existing reading
    const reading = AppState.readings.find(r => r.id === AppState.editingReadingId);
    if (reading) {
      reading.value = valueInMg;
      reading.timestamp = timestamp;
      reading.type = type;
      reading.notes = notes;
    }
  } else {
    // Add new reading
    AppState.readings.push({
      id: "r_" + Date.now(),
      profileId: profile.id,
      value: valueInMg,
      timestamp: timestamp,
      type: type,
      notes: notes
    });
  }

  saveState();
  modal.classList.remove("active");
  
  // Reload current views
  showView(AppState.currentView);
}

function closeReadingForm() {
  const modal = document.getElementById("reading-add-modal");
  if (modal) modal.classList.remove("active");
}

function deleteReading(id) {
  AppState.readings = AppState.readings.filter(r => r.id !== id);
  saveState();
  showView(AppState.currentView);
}

// --- UTILITY SYSTEM & HELPER PROCEDURES ---
function getActiveProfile() {
  return AppState.profiles.find(p => p.id === AppState.activeProfileId);
}

// Make relative time text e.g., "1 hour ago", "Just now"
function getRelativeTime(date) {
  const now = new Date();
  const diffMs = now - date;
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 60) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return "Yesterday";
  return `${diffDays} days ago`;
}

// Global functions exposed to inline HTML triggers (e.g. settings)
window.openProfileEditor = openProfileEditor;
window.selectActiveProfileInSettings = selectActiveProfileInSettings;
window.editReading = openEditReadingModal;
