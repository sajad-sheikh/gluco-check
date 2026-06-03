/**
 * Blood Sugar Monitoring App - Main Application Logic
 * Data layer: Firebase Firestore (cross-device sync)
 * UI layer:   Pure DOM rendering (unchanged from v1)
 */

// ─────────────────────────────────────────────
// GLOBAL STATE
// ─────────────────────────────────────────────
let AppState = {
  profiles: [],
  activeProfileId: "",
  readings: [],
  theme: "light",
  currentView: "dashboard",
  editingReadingId: null
};

let currentUserId       = null;   // Firebase Auth UID
let unsubscribeListeners = [];    // Firestore onSnapshot unsubscribers

// ─────────────────────────────────────────────
// FIRESTORE HELPERS
// ─────────────────────────────────────────────

/** Returns the base user document reference */
function userRef() {
  if (!currentUserId || currentUserId === 'demo_user') return null;
  return db.collection('users').doc(currentUserId);
}

/**
 * Loads all data from Firestore and sets up real-time onSnapshot listeners.
 * Returns a Promise that resolves once the initial data is received for all
 * three collections (profiles, readings, settings).
 */
function loadFromFirestore(uid) {
  if (uid === 'demo_user') return Promise.resolve();
  currentUserId = uid;
  return new Promise((resolve) => {
    const loaded = { profiles: false, readings: false, settings: false };
    const base   = db.collection('users').doc(uid);

    const checkDone = () => {
      if (loaded.profiles && loaded.readings && loaded.settings) resolve();
    };

    // --- Profiles listener ---
    const unsubProfiles = base.collection('profiles').onSnapshot(snap => {
      AppState.profiles = snap.docs.map(d => d.data());
      if (!loaded.profiles) { loaded.profiles = true; checkDone(); }
      else { refreshCurrentView(); }
    });

    // --- Readings listener ---
    const unsubReadings = base.collection('readings').onSnapshot(snap => {
      AppState.readings = snap.docs.map(d => d.data());
      if (!loaded.readings) { loaded.readings = true; checkDone(); }
      else { refreshCurrentView(); }
    });

    // --- Settings listener ---
    const unsubSettings = base.collection('settings').doc('preferences').onSnapshot(snap => {
      if (snap.exists) {
        const d = snap.data();
        AppState.theme           = d.theme           || 'light';
        AppState.activeProfileId = d.activeProfileId || '';
        document.body.setAttribute('data-theme', AppState.theme);
      }
      if (!loaded.settings) { loaded.settings = true; checkDone(); }
    });

    unsubscribeListeners = [unsubProfiles, unsubReadings, unsubSettings];
  });
}

/** Unsubscribes all Firestore listeners (called on sign-out) */
function teardownRealtimeListeners() {
  unsubscribeListeners.forEach(fn => fn && fn());
  unsubscribeListeners = [];
}

/** Re-renders whichever view is currently active (called by onSnapshot) */
function refreshCurrentView() {
  if (AppState.currentView) showView(AppState.currentView);
}

// ─── Granular Firestore write operations ───

/** Persist theme + activeProfileId */
async function saveSettings() {
  if (!currentUserId || currentUserId === 'demo_user') return;
  await userRef().collection('settings').doc('preferences').set({
    theme:           AppState.theme           || 'light',
    activeProfileId: AppState.activeProfileId || ''
  });
}

/** Upsert a single profile document */
async function saveProfileToFirestore(profile) {
  if (!currentUserId || currentUserId === 'demo_user') return;
  await userRef().collection('profiles').doc(profile.id).set(profile);
}

/** Delete a profile + all its readings from Firestore */
async function deleteProfileFromFirestore(profileId) {
  if (!currentUserId || currentUserId === 'demo_user') return;
  const base = userRef();

  // Delete profile doc
  await base.collection('profiles').doc(profileId).delete();

  // Delete all readings belonging to that profile
  const snap = await base.collection('readings')
    .where('profileId', '==', profileId).get();

  if (!snap.empty) {
    const batch = db.batch();
    snap.docs.forEach(doc => batch.delete(doc.ref));
    await batch.commit();
  }
}

/** Upsert a single reading document */
async function saveReadingToFirestore(reading) {
  if (!currentUserId || currentUserId === 'demo_user') return;
  await userRef().collection('readings').doc(reading.id).set(reading);
}

/** Delete a single reading document */
async function deleteReadingFromFirestore(id) {
  if (!currentUserId || currentUserId === 'demo_user') return;
  await userRef().collection('readings').doc(id).delete();
}

/**
 * Batch-write the entire AppState (profiles + readings + settings) to Firestore.
 * Used after loading demo data for a first-time user.
 */
async function persistAppStateToFirestore() {
  if (!currentUserId || currentUserId === 'demo_user') return;
  const base = userRef();
  let batch  = db.batch();
  let ops    = 0;

  const flush = async () => { await batch.commit(); batch = db.batch(); ops = 0; };

  AppState.profiles.forEach(p => {
    batch.set(base.collection('profiles').doc(p.id), p);
    ops++;
  });

  for (const r of AppState.readings) {
    if (ops >= 490) await flush();
    batch.set(base.collection('readings').doc(r.id), r);
    ops++;
  }

  batch.set(base.collection('settings').doc('preferences'), {
    theme:           AppState.theme           || 'light',
    activeProfileId: AppState.activeProfileId || ''
  });

  await batch.commit();
}

/** Delete ALL user data from Firestore (used by "Wipe" button) */
async function clearUserDataFromFirestore() {
  if (!currentUserId || currentUserId === 'demo_user') return;
  const base = userRef();

  const [readSnap, profSnap] = await Promise.all([
    base.collection('readings').get(),
    base.collection('profiles').get()
  ]);

  const batch = db.batch();
  readSnap.docs.forEach(d => batch.delete(d.ref));
  profSnap.docs.forEach(d => batch.delete(d.ref));
  batch.delete(base.collection('settings').doc('preferences'));
  await batch.commit();
}

// ─────────────────────────────────────────────
// INITIAL DATA — Sajad's real readings from CSV
// ─────────────────────────────────────────────
function loadDemoData() {
  const selfId = 'p_sajad_' + Date.now();

  AppState.profiles = [
    {
      id: selfId, name: 'Sajad (Self)', relationship: 'Self', unit: 'mg/dL',
      targetRanges: { fasting: { low: 70, high: 100 }, postMeal: { low: 70, high: 140 } }
    }
  ];
  AppState.activeProfileId = selfId;
  AppState.readings        = [];
  AppState.theme           = 'light';

  // Real readings imported from blood-sugar-Sajad-2026-06-03.csv
  AppState.readings = [
    { id: 'r_csv_1',  profileId: selfId, value: 111, timestamp: '2026-05-31T22:30:00+05:30', type: 'After Meal', notes: 'After dinner' },
    { id: 'r_csv_2',  profileId: selfId, value: 141, timestamp: '2026-05-29T18:18:00+05:30', type: 'After Meal', notes: 'After lunch' },
    { id: 'r_csv_3',  profileId: selfId, value: 107, timestamp: '2026-05-21T07:54:00+05:30', type: 'Fasting',    notes: '' },
    { id: 'r_csv_4',  profileId: selfId, value: 142, timestamp: '2026-05-09T12:25:00+05:30', type: 'After Meal', notes: 'After breakfast' },
    { id: 'r_csv_5',  profileId: selfId, value: 118, timestamp: '2026-05-08T08:34:00+05:30', type: 'Fasting',    notes: '' },
    { id: 'r_csv_6',  profileId: selfId, value: 161, timestamp: '2026-05-07T22:10:00+05:30', type: 'After Meal', notes: 'After dinner' },
    { id: 'r_csv_7',  profileId: selfId, value: 124, timestamp: '2026-04-30T03:22:00+05:30', type: 'Fasting',    notes: '' },
    { id: 'r_csv_8',  profileId: selfId, value: 125, timestamp: '2026-04-29T02:19:00+05:30', type: 'Fasting',    notes: '' },
    { id: 'r_csv_9',  profileId: selfId, value: 114, timestamp: '2026-04-27T02:23:00+05:30', type: 'Fasting',    notes: '' },
    { id: 'r_csv_10', profileId: selfId, value: 116, timestamp: '2026-04-25T02:26:00+05:30', type: 'Fasting',    notes: '' },
    { id: 'r_csv_11', profileId: selfId, value: 153, timestamp: '2026-04-03T18:11:00+05:30', type: 'Random',     notes: '' },
  ];
}

// ─────────────────────────────────────────────
// VIEW ROUTING & NAVIGATION
// ─────────────────────────────────────────────
function showView(viewName) {
  if (!currentUserId) {
    if (typeof showLoginScreen === 'function') showLoginScreen();
    return;
  }
  AppState.currentView = viewName;

  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  const activeView = document.getElementById('view-' + viewName);
  if (activeView) activeView.classList.add('active');

  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.remove('active');
    if (item.getAttribute('data-target') === viewName) item.classList.add('active');
  });

  if      (viewName === 'dashboard') renderDashboard();
  else if (viewName === 'history')   renderHistory();
  else if (viewName === 'analytics') renderAnalytics();
  else if (viewName === 'food')      renderFoodSearch();
  else if (viewName === 'reports')   renderReports();
  else if (viewName === 'settings')  renderSettings();

  window.scrollTo({ top: 0 });
}

// ─────────────────────────────────────────────
// EVENT LISTENERS
// ─────────────────────────────────────────────
function setupEventListeners() {
  // Bottom nav
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
      const target = item.getAttribute('data-target');
      if (target) { AppState.editingReadingId = null; showView(target); }
    });
  });

  // FAB add button
  const addBtn = document.querySelector('.nav-item-add');
  if (addBtn) addBtn.addEventListener('click', openAddReadingModal);

  // Close modals on overlay click
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => {
      if (e.target === overlay) overlay.classList.remove('active');
    });
  });

  // Profile pill → settings
  const profilePill = document.getElementById('profile-pill-trigger');
  if (profilePill) {
    profilePill.addEventListener('click', () => {
      showView('settings');
      const el = document.getElementById('settings-profile-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    });
  }

  // Add/edit reading form
  const readingForm = document.getElementById('reading-form');
  if (readingForm) readingForm.addEventListener('submit', e => { e.preventDefault(); saveReadingForm(); });

  document.getElementById('reading-cancel-btn')?.addEventListener('click', closeReadingForm);

  document.getElementById('reading-delete-btn')?.addEventListener('click', () => {
    if (AppState.editingReadingId) { deleteReading(AppState.editingReadingId); closeReadingForm(); }
  });

  // Food search
  const foodSearch = document.getElementById('food-search-input');
  if (foodSearch) foodSearch.addEventListener('input', e => renderFoodList(e.target.value));

  // Reports
  document.getElementById('report-filter-form')?.addEventListener('change', updateReportPreview);
  document.getElementById('report-export-btn')?.addEventListener('click', () => ClinicalReports.print());
}

// ─────────────────────────────────────────────
// RENDER APP
// ─────────────────────────────────────────────
function renderApp() {
  if (!currentUserId) {
    if (typeof showLoginScreen === 'function') showLoginScreen();
    return;
  }
  showView(AppState.currentView || 'dashboard');
}

// ─────────────────────────────────────────────
// VIEW: DASHBOARD
// ─────────────────────────────────────────────
function renderDashboard() {
  const profile = getActiveProfile();
  if (!profile) return;

  const factor    = profile.unit === 'mmol/L' ? 1 / 18.0182 : 1;
  const formatVal = v => (v * factor).toFixed(profile.unit === 'mmol/L' ? 1 : 0);

  // Greeting
  const h = new Date().getHours();
  const greet = h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening';
  const el = document.getElementById('dashboard-greeting');
  if (el) el.textContent = `${greet}, ${profile.name.split(' ')[0]}`;

  // Profile pill
  const charEl = document.getElementById('profile-indicator-char');
  const nameEl = document.getElementById('profile-indicator-name');
  if (charEl) charEl.textContent = profile.name.charAt(0);
  if (nameEl) nameEl.textContent = profile.name;

  // Readings for active profile
  const profileReadings = AppState.readings.filter(r => r.profileId === profile.id);
  const sorted = [...profileReadings].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  const stats  = ClinicalReports.calculateStats(profileReadings, profile.unit);

  // Latest reading
  const latestValEl  = document.getElementById('metric-latest-val');
  const latestUnitEl = document.getElementById('metric-latest-unit');
  const latestMetaEl = document.getElementById('metric-latest-meta');
  const latestBadge  = document.getElementById('metric-latest-badge');

  if (sorted.length > 0) {
    const latest = sorted[0];
    const meta   = BloodSugarCharts.getReadingColorClass(latest.value, latest.type);
    if (latestValEl)  latestValEl.textContent  = formatVal(latest.value);
    if (latestUnitEl) latestUnitEl.textContent = profile.unit;
    if (latestMetaEl) latestMetaEl.textContent = `${latest.type} • ${getRelativeTime(new Date(latest.timestamp))}`;
    if (latestBadge) {
      latestBadge.className = `status-pill ${meta.class}`;
      latestBadge.innerHTML = `<span class="status-badge dot-${meta.name.toLowerCase()}"></span>${meta.name}`;
    }
  } else {
    if (latestValEl)  latestValEl.textContent  = '--';
    if (latestUnitEl) latestUnitEl.textContent = profile.unit;
    if (latestMetaEl) latestMetaEl.textContent = 'No readings logged yet';
    if (latestBadge)  { latestBadge.className = 'status-pill bg-low'; latestBadge.textContent = 'No Data'; }
  }

  // Average
  const avgEl = document.getElementById('metric-avg-val');
  if (avgEl) avgEl.textContent = stats ? formatVal(stats.average) : '--';

  // HbA1c
  const hba1cEl   = document.getElementById('metric-hba1c-val');
  const hba1cDesc = document.getElementById('metric-hba1c-desc');
  if (hba1cEl)   hba1cEl.textContent   = stats?.estimatedHbA1c ? stats.estimatedHbA1c.toFixed(1) + '%' : '--';
  if (hba1cDesc) hba1cDesc.textContent = stats ? stats.hbA1cText : 'Needs 7 readings min';

  // Trend
  const trendVal  = document.getElementById('metric-trend-val');
  const trendDesc = document.getElementById('metric-trend-desc');
  if (profileReadings.length >= 10) {
    const chrono    = [...profileReadings].sort((a,b) => new Date(a.timestamp)-new Date(b.timestamp));
    const recent7   = chrono.slice(-7);
    const prev7     = chrono.slice(-14, -7);
    if (prev7.length > 0) {
      const rAvg = recent7.reduce((s,r) => s+r.value, 0) / recent7.length;
      const pAvg = prev7.reduce((s,r)   => s+r.value, 0) / prev7.length;
      const diff  = rAvg - pAvg;
      const text  = diff > 8 ? 'Worsening' : diff < -8 ? 'Improving' : 'Stable';
      const cls   = diff > 8 ? 'text-high'  : diff < -8 ? 'text-normal' : 'text-low';
      const arrow = diff > 8 ? '↗' : diff < -8 ? '↘' : '→';
      if (trendVal)  { trendVal.className = `metric-value ${cls}`; trendVal.innerHTML = `${text} <span style="font-size:18px">${arrow}</span>`; }
      if (trendDesc) trendDesc.textContent = `Avg changed by ${Math.abs(Math.round(diff * factor))} ${profile.unit}`;
    }
  } else {
    if (trendVal)  { trendVal.className = 'metric-value text-secondary'; trendVal.innerHTML = 'Stable'; }
    if (trendDesc) trendDesc.textContent = 'Requires 10+ readings';
  }

  // Alerts
  const alertCont = document.getElementById('dashboard-alerts-container');
  if (alertCont) {
    alertCont.innerHTML = '';
    if (sorted.length > 0) {
      const l = sorted[0];
      if (l.value < 70) {
        alertCont.innerHTML = `
          <div class="alert-banner bg-low">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
            </svg>
            <div>
              <div class="alert-banner-title">Critical Low: ${formatVal(l.value)} ${profile.unit}</div>
              <div class="alert-banner-desc">Eat 15g fast-acting carbs (juice, sweets) and retest in 15 min.</div>
            </div>
          </div>`;
      } else if (l.value > 180) {
        alertCont.innerHTML = `
          <div class="alert-banner bg-high">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
            </svg>
            <div>
              <div class="alert-banner-title">High Blood Sugar: ${formatVal(l.value)} ${profile.unit}</div>
              <div class="alert-banner-desc">Hydrate, restrict carbs, consider light walking. Consult doctor if >250.</div>
            </div>
          </div>`;
      }
    }
  }

  // Trend Chart
  const graphReadings = [...profileReadings].sort((a,b) => new Date(a.timestamp)-new Date(b.timestamp)).slice(-10);
  BloodSugarCharts.renderTrend('dashboard-trend-chart', graphReadings, profile.unit);

  // Recent logs list
  const logsList = document.getElementById('dashboard-recent-logs');
  if (logsList) {
    logsList.innerHTML = '';
    const recent = sorted.slice(0, 4);
    if (recent.length === 0) {
      logsList.innerHTML = `<div style="text-align:center;padding:20px;font-size:13px;color:var(--text-secondary);">No logs. Tap + to record glucose.</div>`;
    } else {
      recent.forEach(r => {
        const meta    = BloodSugarCharts.getReadingColorClass(r.value, r.type);
        const timeStr = new Date(r.timestamp).toLocaleTimeString(undefined, { hour:'2-digit', minute:'2-digit' });
        const dateStr = new Date(r.timestamp).toLocaleDateString(undefined, { month:'short', day:'numeric' });
        const item    = document.createElement('div');
        item.className = 'log-item';
        item.innerHTML = `
          <div class="log-item-left">
            <div class="log-item-title">${r.type}</div>
            <div class="log-item-time">${dateStr} at ${timeStr}</div>
            ${r.notes ? `<div class="log-item-notes">"${r.notes}"</div>` : ''}
          </div>
          <div class="log-item-right">
            <div class="log-item-value ${meta.class.replace('bg-','text-')}">${formatVal(r.value)}</div>
            <span class="status-pill ${meta.class}">${meta.name}</span>
          </div>`;
        item.addEventListener('click', () => openEditReadingModal(r.id));
        logsList.appendChild(item);
      });
    }
  }
}

// ─────────────────────────────────────────────
// VIEW: HISTORY
// ─────────────────────────────────────────────
let HistoryFilters = { type: 'All', days: '30', search: '' };

function renderHistory() {
  const profile = getActiveProfile();
  if (!profile) return;

  const factor    = profile.unit === 'mmol/L' ? 1 / 18.0182 : 1;
  const formatVal = v => (v * factor).toFixed(profile.unit === 'mmol/L' ? 1 : 0);

  // Type pills
  const typeContainer = document.getElementById('history-type-filters');
  if (typeContainer) {
    typeContainer.innerHTML = '';
    ['All','Fasting','Before Meal','After Meal','Bedtime','Random'].forEach(t => {
      const pill = document.createElement('div');
      pill.className = `category-pill ${HistoryFilters.type === t ? 'active' : ''}`;
      pill.textContent = t;
      pill.addEventListener('click', () => { HistoryFilters.type = t; renderHistory(); });
      typeContainer.appendChild(pill);
    });
  }

  // Date-range pills
  document.querySelectorAll('.history-date-filter').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-days') === HistoryFilters.days);
    btn.onclick = () => { HistoryFilters.days = btn.getAttribute('data-days'); renderHistory(); };
  });

  // Search
  const searchEl = document.getElementById('history-search');
  if (searchEl) searchEl.oninput = e => { HistoryFilters.search = e.target.value.toLowerCase(); renderFilteredLogs(); };

  renderFilteredLogs();

  function renderFilteredLogs() {
    const container = document.getElementById('history-logs-container');
    if (!container) return;
    container.innerHTML = '';

    const cutOff = new Date();
    if (HistoryFilters.days !== 'All') cutOff.setDate(cutOff.getDate() - parseInt(HistoryFilters.days));
    else cutOff.setTime(0);

    let filtered = AppState.readings.filter(r => r.profileId === profile.id && new Date(r.timestamp) >= cutOff);
    if (HistoryFilters.type !== 'All') filtered = filtered.filter(r => r.type === HistoryFilters.type);
    if (HistoryFilters.search.trim()) filtered = filtered.filter(r => r.notes?.toLowerCase().includes(HistoryFilters.search));
    filtered.sort((a,b) => new Date(b.timestamp) - new Date(a.timestamp));

    if (filtered.length === 0) {
      container.innerHTML = `<div class="card" style="text-align:center;padding:20px;font-size:14px;font-weight:500;color:var(--text-secondary);">No readings match the selected filters.</div>`;
      return;
    }

    const grouped = {};
    filtered.forEach(r => {
      const key = new Date(r.timestamp).toLocaleDateString(undefined, { dateStyle:'full' });
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(r);
    });

    Object.entries(grouped).forEach(([dateStr, dayReadings]) => {
      const group = document.createElement('div');
      group.style.marginBottom = '20px';
      group.innerHTML = `
        <div style="font-size:11.5px;font-weight:700;color:var(--text-secondary);text-transform:uppercase;margin-bottom:8px;padding-left:4px;letter-spacing:0.5px;">${dateStr}</div>
        <div class="logs-list"></div>`;

      const listEl = group.querySelector('.logs-list');
      dayReadings.forEach(r => {
        const meta    = BloodSugarCharts.getReadingColorClass(r.value, r.type);
        const timeStr = new Date(r.timestamp).toLocaleTimeString(undefined, { hour:'2-digit', minute:'2-digit' });
        const item    = document.createElement('div');
        item.className = 'log-item';
        item.innerHTML = `
          <div class="log-item-left">
            <div class="log-item-title">${r.type}</div>
            <div class="log-item-time">${timeStr}</div>
            ${r.notes ? `<div class="log-item-notes">"${r.notes}"</div>` : ''}
          </div>
          <div class="log-item-right">
            <div class="log-item-value ${meta.class.replace('bg-','text-')}">${formatVal(r.value)}</div>
            <span class="status-pill ${meta.class}">${meta.name}</span>
          </div>`;
        item.onclick = () => openEditReadingModal(r.id);
        listEl.appendChild(item);
      });

      container.appendChild(group);
    });
  }
}

// ─────────────────────────────────────────────
// VIEW: ANALYTICS
// ─────────────────────────────────────────────
let AnalyticsTimeRange = '30';

function renderAnalytics() {
  const profile = getActiveProfile();
  if (!profile) return;

  document.querySelectorAll('.analytics-date-filter').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-days') === AnalyticsTimeRange);
    btn.onclick = () => { AnalyticsTimeRange = btn.getAttribute('data-days'); renderAnalytics(); };
  });

  const cutOff = new Date();
  if (AnalyticsTimeRange !== 'All') cutOff.setDate(cutOff.getDate() - parseInt(AnalyticsTimeRange));
  else cutOff.setTime(0);

  const filtered = AppState.readings.filter(r => r.profileId === profile.id && new Date(r.timestamp) >= cutOff);

  BloodSugarCharts.renderDonut('analytics-donut-chart', filtered);
  BloodSugarCharts.renderScatter('analytics-scatter-chart', filtered, profile.unit);

  // Insights
  const insightCard = document.getElementById('analytics-insights-card');
  if (!insightCard) return;
  const stats = ClinicalReports.calculateStats(filtered, profile.unit);

  if (!stats || filtered.length === 0) {
    insightCard.innerHTML = `<h3 style="font-size:16px;font-weight:700;margin-bottom:8px;">Health Recommendations</h3><p style="font-size:13px;color:var(--text-secondary);">Log at least 5 entries to unlock personalized insights.</p>`;
    return;
  }

  const recs = [];
  if (stats.hypoEvents > 0)   recs.push("⚠️ <strong>Hypoglycemia Episodes:</strong> You had readings under 70 mg/dL. Keep fast-acting carbs nearby and consult your physician about medication dosing.");
  if (stats.hyperEvents > 1)  recs.push("⚠️ <strong>Post-Meal Spikes:</strong> Multiple readings above 180 mg/dL detected. Consider swapping white-carb meals with lentils, quinoa, or low-GI alternatives.");
  if (stats.inRangePercent < 70) recs.push(`📈 <strong>Time In Range ${stats.inRangePercent}%:</strong> Below the recommended 70% clinical benchmark. Map your meal timings and activity to isolate spikes.`);
  else recs.push(`✅ <strong>Time In Range ${stats.inRangePercent}%:</strong> Meeting the 70% threshold. Continue your current dietary planning.`);
  const sdThreshold = profile.unit === 'mg/dL' ? 30 : 1.7;
  if (stats.stdDev > sdThreshold) recs.push("⚖️ <strong>High Variability:</strong> Significant glucose swings detected. Adding lean proteins or nuts to snacks can stabilize glucose release.");

  insightCard.innerHTML = `
    <h3 style="font-size:16px;font-weight:700;margin-bottom:12px;">Personalized Health Insights</h3>
    <ul style="display:flex;flex-direction:column;gap:10px;list-style:none;padding:0;font-size:13px;line-height:1.4;">
      ${recs.map(r => `<li style="background:var(--border-color);padding:10px 14px;border-radius:14px;border-left:4px solid var(--color-green);">${r}</li>`).join('')}
    </ul>`;
}

// ─────────────────────────────────────────────
// VIEW: FOOD SEARCH
// ─────────────────────────────────────────────
let ActiveFoodCategory = 'All';

function renderFoodSearch() {
  const catContainer = document.getElementById('food-category-filters');
  if (catContainer) {
    catContainer.innerHTML = '';
    ['All','Vegetables','Fruits','Juices','Rice','Bread','Snacks','Fast Food','Homemade Meals'].forEach(cat => {
      const pill = document.createElement('div');
      pill.className = `category-pill ${ActiveFoodCategory === cat ? 'active' : ''}`;
      pill.textContent = cat;
      pill.addEventListener('click', () => { ActiveFoodCategory = cat; renderFoodSearch(); });
      catContainer.appendChild(pill);
    });
  }
  const searchEl = document.getElementById('food-search-input');
  renderFoodList(searchEl ? searchEl.value : '');
}

function renderFoodList(query = '') {
  const container = document.getElementById('food-list-container');
  if (!container) return;
  container.innerHTML = '';

  const q = query.toLowerCase().trim();
  let filtered = FOOD_DATABASE;
  if (ActiveFoodCategory !== 'All') filtered = filtered.filter(f => f.category === ActiveFoodCategory);
  if (q) filtered = filtered.filter(f => f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q));

  if (filtered.length === 0) {
    container.innerHTML = `<div style="text-align:center;padding:40px;color:var(--text-secondary);font-size:14px;font-weight:500;">No food items found.</div>`;
    return;
  }

  filtered.forEach(food => {
    const sc  = food.status === 'Moderate' ? 'bg-elevated' : food.status === 'Avoid' ? 'bg-high' : 'bg-normal';
    const card = document.createElement('div');
    card.className = 'card food-card card-clickable';
    card.innerHTML = `
      <div class="food-card-left">
        <div class="food-title">${food.name}</div>
        <div class="food-meta">${food.category} • GI: ${food.gi}${food.gl !== undefined ? ` • GL: ${food.gl}` : ''}</div>
      </div>
      <div class="food-card-right">
        <span class="status-pill ${sc}">${food.status}</span>
        <svg style="width:16px;height:16px;stroke:var(--text-secondary);stroke-width:2.5;fill:none;" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
      </div>`;
    card.addEventListener('click', () => openFoodDetailModal(food));
    container.appendChild(card);
  });
}

function openFoodDetailModal(food) {
  const overlay = document.getElementById('food-detail-modal');
  if (!overlay) return;

  document.getElementById('food-modal-name').textContent  = food.name;
  const sc = food.status === 'Moderate' ? 'bg-elevated' : food.status === 'Avoid' ? 'bg-high' : 'bg-normal';
  const badge = document.getElementById('food-modal-badge');
  badge.className = `status-pill ${sc}`;
  badge.textContent = food.status;

  document.getElementById('food-modal-gi').textContent   = food.gi;
  document.getElementById('food-modal-gl').textContent   = food.gl !== undefined ? food.gl : 'N/A';
  document.getElementById('food-modal-size').textContent = food.servingSize;
  document.getElementById('food-modal-qty').textContent  = food.suggestedQty;
  document.getElementById('nutr-carbs').textContent      = food.nutrition.carbs;
  document.getElementById('nutr-fiber').textContent      = food.nutrition.fiber;
  document.getElementById('nutr-protein').textContent    = food.nutrition.protein;
  document.getElementById('nutr-calories').textContent   = food.nutrition.calories;
  document.getElementById('food-modal-desc').textContent = food.explanation;

  const altContainer = document.getElementById('food-modal-alts-container');
  const altTitle     = document.getElementById('food-modal-alts-title');
  if (altContainer) {
    altContainer.innerHTML = '';
    if (food.alternatives?.length > 0) {
      if (altTitle) altTitle.style.display = 'block';
      food.alternatives.forEach(name => {
        const alt = FOOD_DATABASE.find(f => f.name === name);
        const asc = alt?.status === 'Moderate' ? 'bg-elevated' : alt?.status === 'Avoid' ? 'bg-high' : 'bg-normal';
        const div = document.createElement('div');
        div.className = 'alt-item';
        div.innerHTML = `<span>${name}</span><span class="status-pill ${asc}">${alt?.status || 'Recommended'}</span>`;
        altContainer.appendChild(div);
      });
    } else {
      if (altTitle) altTitle.style.display = 'none';
    }
  }

  overlay.classList.add('active');
  document.getElementById('food-modal-close').onclick = () => overlay.classList.remove('active');
}

// ─────────────────────────────────────────────
// VIEW: REPORTS
// ─────────────────────────────────────────────
function renderReports() {
  const profile = getActiveProfile();
  if (!profile) return;

  const sInput = document.getElementById('report-start-date');
  const eInput = document.getElementById('report-end-date');
  if (sInput && eInput && !sInput.value) {
    const fmt = d => d.toISOString().split('T')[0];
    const today = new Date(), ago30 = new Date();
    ago30.setDate(ago30.getDate() - 30);
    sInput.value = fmt(ago30);
    eInput.value = fmt(today);
  }
  updateReportPreview();
}

function updateReportPreview() {
  const profile = getActiveProfile();
  if (!profile) return;
  const sVal = document.getElementById('report-start-date')?.value || null;
  const eVal = document.getElementById('report-end-date')?.value   || null;
  ClinicalReports.generatePrintReport(AppState.readings, profile, sVal, eVal, profile.unit);
  const preview = document.getElementById('report-card-preview');
  if (preview) preview.innerHTML = document.getElementById('print-area').innerHTML;
}

// ─────────────────────────────────────────────
// VIEW: SETTINGS
// ─────────────────────────────────────────────
let ProfileEditingId = null;

function renderSettings() {
  // Theme toggle
  const themeSwitch = document.getElementById('settings-theme-switch');
  if (themeSwitch) {
    themeSwitch.checked = AppState.theme === 'dark';
    themeSwitch.onchange = e => {
      AppState.theme = e.target.checked ? 'dark' : 'light';
      document.body.setAttribute('data-theme', AppState.theme);
      saveSettings(); // ← Firestore write
    };
  }

  // Profile list
  const profList = document.getElementById('settings-profiles-list');
  if (profList) {
    profList.innerHTML = '';
    AppState.profiles.forEach(p => {
      const isActive = p.id === AppState.activeProfileId;
      const div = document.createElement('div');
      div.className = 'profile-manage-item';
      div.innerHTML = `
        <div class="profile-manage-left">
          <div class="profile-avatar">${p.name.charAt(0)}</div>
          <div class="profile-manage-info">
            <div class="profile-manage-name">${p.name}${isActive ? ' (Active)' : ''}</div>
            <div class="profile-manage-rel">${p.relationship} • ${p.unit}</div>
          </div>
        </div>
        <button class="profile-manage-edit-btn" onclick="openProfileEditor('${p.id}')">Edit</button>`;
      if (!isActive) {
        div.style.cursor = 'pointer';
        div.onclick = (e) => {
          if (e.target.classList.contains('profile-manage-edit-btn')) return;
          selectActiveProfile(p.id);
        };
      }
      profList.appendChild(div);
    });
  }

  // Unit toggle
  const profile     = getActiveProfile();
  const mgBtn       = document.getElementById('settings-unit-mgdl');
  const mmolBtn     = document.getElementById('settings-unit-mmol');
  if (mgBtn && mmolBtn && profile) {
    mgBtn.classList.toggle('active',   profile.unit === 'mg/dL');
    mmolBtn.classList.toggle('active', profile.unit === 'mmol/L');
    mgBtn.onclick   = () => toggleProfileUnit('mg/dL');
    mmolBtn.onclick = () => toggleProfileUnit('mmol/L');
  }

  // Demo / Clear buttons
  const demoBtn = document.getElementById('settings-demo-data-btn');
  if (demoBtn) {
    demoBtn.onclick = async () => {
      if (confirm('Reset all records and reload demo data?')) {
        await clearUserDataFromFirestore();
        loadDemoData();
        await persistAppStateToFirestore();
        showView('dashboard');
      }
    };
  }

  const clearBtn = document.getElementById('settings-clear-data-btn');
  if (clearBtn) {
    clearBtn.onclick = async () => {
      if (confirm('Warning: This permanently deletes all your profiles and readings. Proceed?')) {
        await clearUserDataFromFirestore();
        AppState.profiles        = [];
        AppState.readings        = [];
        AppState.activeProfileId = '';
        showView('dashboard');
      }
    };
  }

  document.getElementById('settings-new-profile-btn')?.addEventListener('click', () => openProfileEditor());
}

function selectActiveProfile(id) {
  AppState.activeProfileId = id;
  saveSettings(); // ← Firestore write
  renderSettings();
  renderDashboard();
}

function toggleProfileUnit(unit) {
  const profile = getActiveProfile();
  if (profile) {
    profile.unit = unit;
    saveProfileToFirestore(profile); // ← Firestore write
    renderSettings();
    renderDashboard();
  }
}

// ─────────────────────────────────────────────
// PROFILE MODAL (Add / Edit)
// ─────────────────────────────────────────────
function openProfileEditor(profileId = null) {
  ProfileEditingId = profileId;
  const modal     = document.getElementById('profile-edit-modal');
  const title     = document.getElementById('profile-modal-title');
  const nameInput = document.getElementById('profile-edit-name');
  const relSelect = document.getElementById('profile-edit-rel');
  const unitSelect= document.getElementById('profile-edit-unit');
  const deleteBtn = document.getElementById('profile-edit-delete-btn');
  if (!modal) return;

  if (profileId) {
    title.textContent = 'Edit User Profile';
    const p = AppState.profiles.find(x => x.id === profileId);
    if (p) { nameInput.value = p.name; relSelect.value = p.relationship; unitSelect.value = p.unit; }
    deleteBtn.style.display = AppState.profiles.length > 1 ? 'block' : 'none';
  } else {
    title.textContent = 'Create New Profile';
    nameInput.value = ''; relSelect.value = 'Self'; unitSelect.value = 'mg/dL';
    deleteBtn.style.display = 'none';
  }

  modal.classList.add('active');

  document.getElementById('profile-edit-form').onsubmit = e => { e.preventDefault(); saveProfileForm(); };
  document.getElementById('profile-edit-cancel').onclick  = () => modal.classList.remove('active');
  deleteBtn.onclick = () => {
    if (confirm('Delete this profile and all its readings permanently?')) {
      deleteProfile(ProfileEditingId);
      modal.classList.remove('active');
    }
  };
}

async function saveProfileForm() {
  const modal     = document.getElementById('profile-edit-modal');
  const nameVal   = document.getElementById('profile-edit-name').value.trim();
  const relVal    = document.getElementById('profile-edit-rel').value;
  const unitVal   = document.getElementById('profile-edit-unit').value;
  if (!nameVal) { alert('Please enter a name'); return; }

  if (ProfileEditingId) {
    const p = AppState.profiles.find(x => x.id === ProfileEditingId);
    if (p) { p.name = nameVal; p.relationship = relVal; p.unit = unitVal; }
    await saveProfileToFirestore(p); // ← Firestore write
  } else {
    const newId = 'p_' + Date.now();
    const newProfile = {
      id: newId, name: nameVal, relationship: relVal, unit: unitVal,
      targetRanges: { fasting: { low:70, high:100 }, postMeal: { low:70, high:140 } }
    };
    AppState.profiles.push(newProfile);
    AppState.activeProfileId = newId;
    await saveProfileToFirestore(newProfile); // ← Firestore write
    await saveSettings();                     // ← Firestore write
  }

  modal.classList.remove('active');
  renderSettings();
  renderDashboard();
}

async function deleteProfile(profileId) {
  AppState.readings  = AppState.readings.filter(r => r.profileId !== profileId);
  AppState.profiles  = AppState.profiles.filter(p => p.id !== profileId);
  if (AppState.activeProfileId === profileId && AppState.profiles.length > 0) {
    AppState.activeProfileId = AppState.profiles[0].id;
  }
  await deleteProfileFromFirestore(profileId); // ← Firestore write (deletes profile + its readings)
  await saveSettings();                        // ← Firestore write
  renderSettings();
}

// ─────────────────────────────────────────────
// READING MODAL (Add / Edit)
// ─────────────────────────────────────────────
function openAddReadingModal() {
  AppState.editingReadingId = null;
  const profile = getActiveProfile();
  if (!profile) return;
  const modal = document.getElementById('reading-add-modal');
  if (!modal) return;

  document.getElementById('reading-modal-title').textContent = 'Log Blood Sugar Reading';
  document.getElementById('reading-value-input').value       = '';
  document.getElementById('reading-unit-label').textContent  = profile.unit;
  document.getElementById('reading-notes-input').value       = '';
  document.getElementById('reading-delete-btn').style.display = 'none';

  const tzOffset   = (new Date()).getTimezoneOffset() * 60000;
  const localISO   = new Date(Date.now() - tzOffset).toISOString().slice(0, 16);
  document.getElementById('reading-time-input').value = localISO;

  document.querySelectorAll('.reading-type-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-type') === 'Fasting');
  });
  bindTypeButtons();
  modal.classList.add('active');
}

function openEditReadingModal(readingId) {
  AppState.editingReadingId = readingId;
  const reading = AppState.readings.find(r => r.id === readingId);
  const profile = AppState.profiles.find(p => p.id === reading?.profileId);
  if (!reading || !profile) return;

  const modal = document.getElementById('reading-add-modal');
  if (!modal) return;

  const factor = profile.unit === 'mmol/L' ? 1/18.0182 : 1;
  document.getElementById('reading-modal-title').textContent = 'Edit Blood Sugar Reading';
  document.getElementById('reading-value-input').value = (reading.value * factor).toFixed(profile.unit === 'mmol/L' ? 1 : 0);
  document.getElementById('reading-unit-label').textContent = profile.unit;
  document.getElementById('reading-notes-input').value = reading.notes || '';
  document.getElementById('reading-delete-btn').style.display = 'block';

  const tzOffset = new Date(reading.timestamp).getTimezoneOffset() * 60000;
  document.getElementById('reading-time-input').value = new Date(new Date(reading.timestamp) - tzOffset).toISOString().slice(0, 16);

  document.querySelectorAll('.reading-type-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-type') === reading.type);
  });
  bindTypeButtons();
  modal.classList.add('active');
}

function bindTypeButtons() {
  document.querySelectorAll('.reading-type-btn').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.reading-type-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    };
  });
}

async function saveReadingForm() {
  const profile  = getActiveProfile();
  const rawValue = parseFloat(document.getElementById('reading-value-input').value);
  if (!profile || isNaN(rawValue) || rawValue <= 0) { alert('Please enter a valid glucose reading.'); return; }

  const valueInMg   = profile.unit === 'mmol/L' ? rawValue * 18.0182 : rawValue;
  const type        = document.querySelector('.reading-type-btn.active')?.getAttribute('data-type') || 'Random';
  const timestamp   = new Date(document.getElementById('reading-time-input').value).toISOString();
  const notes       = document.getElementById('reading-notes-input').value.trim();
  const modal       = document.getElementById('reading-add-modal');

  if (AppState.editingReadingId) {
    const reading = AppState.readings.find(r => r.id === AppState.editingReadingId);
    if (reading) { reading.value = valueInMg; reading.timestamp = timestamp; reading.type = type; reading.notes = notes; }
    await saveReadingToFirestore(reading); // ← Firestore write
  } else {
    const newReading = { id: 'r_' + Date.now(), profileId: profile.id, value: valueInMg, timestamp, type, notes };
    AppState.readings.push(newReading);
    await saveReadingToFirestore(newReading); // ← Firestore write
  }

  modal?.classList.remove('active');
  showView(AppState.currentView);
}

function closeReadingForm() {
  document.getElementById('reading-add-modal')?.classList.remove('active');
}

async function deleteReading(id) {
  AppState.readings = AppState.readings.filter(r => r.id !== id);
  await deleteReadingFromFirestore(id); // ← Firestore write
  showView(AppState.currentView);
}

// ─────────────────────────────────────────────
// UTILITIES
// ─────────────────────────────────────────────
function getActiveProfile() {
  return AppState.profiles.find(p => p.id === AppState.activeProfileId);
}

function getRelativeTime(date) {
  const diff  = Date.now() - date;
  const mins  = Math.floor(diff / 60000);
  const hours = Math.floor(mins / 60);
  const days  = Math.floor(hours / 24);
  if (mins < 1)  return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24)return `${hours}h ago`;
  if (days === 1)return 'Yesterday';
  return `${days} days ago`;
}

// ─────────────────────────────────────────────
// DOM READY  — only wire up event listeners here.
// Data loading + renderApp() is called by auth.js
// after Firebase confirms the user is signed in.
// ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
});

// ─────────────────────────────────────────────
// GLOBAL EXPOSE (for inline onclick attributes)
// ─────────────────────────────────────────────
window.openProfileEditor = openProfileEditor;
window.selectActiveProfile = selectActiveProfile;
window.editReading = openEditReadingModal;
window.showView    = showView;
