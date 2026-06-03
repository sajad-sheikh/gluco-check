/**
 * Blood Sugar Monitoring App - Firebase Authentication & Cloud Sync
 * Handles Google Sign-In, Firestore sync, and localStorage migration.
 *
 * ⚠️  IMPORTANT: Replace the placeholder values below with your
 *     Firebase project config before pushing to GitHub.
 */

// =======================================================
//  PASTE YOUR FIREBASE CONFIG HERE  (from Firebase Console
//  → Project Settings → Your Apps → Web App → SDK setup)
// =======================================================
const firebaseConfig = {
  apiKey: "AIzaSyATxoIoI8SLltWpqFGjl2yLbVA17vqpG5k",
  authDomain: "blood-monitor-a7d8d.firebaseapp.com",
  projectId: "blood-monitor-a7d8d",
  storageBucket: "blood-monitor-a7d8d.firebasestorage.app",
  messagingSenderId: "801719096261",
  appId: "1:801719096261:web:43f8e2214731fb44be71ac",
  measurementId: "G-ZVSRFMPBK6"
};
// =======================================================

// --- INIT FIREBASE ---
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// Enable offline persistence so the app works without internet
// and automatically syncs when connection is restored.
db.enablePersistence({ synchronizeTabs: true }).catch(err => {
  if (err.code !== 'failed-precondition' && err.code !== 'unimplemented') {
    console.warn('Firestore persistence error:', err.code);
  }
});

// --- GOOGLE SIGN-IN ---
function signInWithGoogle() {
  const errEl = document.getElementById('login-error');
  if (firebaseConfig.apiKey === "PASTE_YOUR_API_KEY_HERE" || firebaseConfig.apiKey.includes("PASTE_YOUR")) {
    if (errEl) {
      errEl.innerHTML = '<strong>Config Required:</strong> Firebase credentials are not set up. Please update the config in <code>js/auth.js</code>, or use <strong>Try Demo Mode</strong> to test locally.';
      errEl.style.display = 'block';
    }
    return;
  }

  const btn = document.getElementById('google-signin-btn');
  if (btn) { btn.disabled = true; btn.textContent = 'Signing in…'; }

  const provider = new firebase.auth.GoogleAuthProvider();
  auth.signInWithPopup(provider).catch(err => {
    console.error('Sign-in error:', err);
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = getGoogleBtnHTML();
    }
    if (errEl) { errEl.textContent = 'Sign-in failed. Please try again.'; errEl.style.display = 'block'; }
  });
}

// --- SIGN OUT ---
function signOut() {
  if (confirm('Sign out of Aura Glucose?')) {
    teardownRealtimeListeners();
    if (currentUserId === 'demo_user') {
      currentUserId = null;
      // Reset AppState to empty
      AppState.profiles = [];
      AppState.readings = [];
      AppState.activeProfileId = '';
      showLoginScreen();
    } else {
      auth.signOut();
    }
  }
}

// --- SCREEN MANAGEMENT ---
function showLoadingScreen() {
  document.getElementById('loading-screen').style.display = 'flex';
  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('app-container').style.display = 'none';
  document.getElementById('bottom-navbar').style.display = 'none';
}

function hideLoadingScreen() {
  document.getElementById('loading-screen').style.display = 'none';
}

function showLoginScreen() {
  document.getElementById('login-screen').style.display = 'flex';
  document.getElementById('app-container').style.display = 'none';
  document.getElementById('bottom-navbar').style.display = 'none';
}

function showAppScreen() {
  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('app-container').style.display = 'flex';
  document.getElementById('bottom-navbar').style.display = 'flex';
}

// --- LOCALSTORAGE → FIRESTORE MIGRATION ---
function checkLocalDataMigration(uid) {
  const raw = localStorage.getItem('blood_sugar_app_data');
  if (!raw) return;

  let parsed;
  try { parsed = JSON.parse(raw); } catch (e) {
    localStorage.removeItem('blood_sugar_app_data');
    return;
  }

  const count = (parsed.readings || []).length;
  if (count === 0) { localStorage.removeItem('blood_sugar_app_data'); return; }

  const banner = document.getElementById('migration-banner');
  const countEl = document.getElementById('migration-reading-count');
  if (!banner) return;

  if (countEl) countEl.textContent = count;
  banner.style.display = 'flex';

  document.getElementById('migration-import-btn').onclick = () => migrateLocalData(uid, parsed);
  document.getElementById('migration-dismiss-btn').onclick = () => {
    banner.style.display = 'none';
    localStorage.removeItem('blood_sugar_app_data');
  };
}

async function migrateLocalData(uid, localData) {
  const importBtn = document.getElementById('migration-import-btn');
  if (importBtn) { importBtn.disabled = true; importBtn.textContent = 'Importing…'; }

  try {
    const userRef = db.collection('users').doc(uid);

    // --- Profiles ---
    let batch = db.batch();
    let opCount = 0;

    (localData.profiles || []).forEach(p => {
      batch.set(userRef.collection('profiles').doc(p.id), p);
      opCount++;
    });

    // --- Readings (Firestore batch limit = 500 ops) ---
    for (const r of (localData.readings || [])) {
      if (opCount >= 490) { await batch.commit(); batch = db.batch(); opCount = 0; }
      batch.set(userRef.collection('readings').doc(r.id), r);
      opCount++;
    }

    // --- Settings ---
    batch.set(userRef.collection('settings').doc('preferences'), {
      theme: localData.theme || 'light',
      activeProfileId: localData.activeProfileId || ''
    });

    await batch.commit();
    localStorage.removeItem('blood_sugar_app_data');

    const banner = document.getElementById('migration-banner');
    if (banner) banner.style.display = 'none';

    // onSnapshot listeners will automatically update AppState & re-render

  } catch (e) {
    console.error('Migration error:', e);
    if (importBtn) { importBtn.disabled = false; importBtn.textContent = 'Retry Import'; }
    alert('Import failed. Check your internet connection and try again.');
  }
}

// --- GOOGLE BUTTON INNER HTML ---
function getGoogleBtnHTML() {
  return `
    <svg style="width:20px;height:20px;flex-shrink:0;" viewBox="0 0 24 24">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
    </svg>
    Continue with Google`;
}

// --- AUTH STATE OBSERVER (Main entry-point of the whole app) ---
showLoadingScreen(); // Immediately show spinner while Firebase checks session

// --- GUEST / DEMO SIGN-IN ---
async function signInAsGuest() {
  const btn = document.getElementById('demo-signin-btn');
  const errEl = document.getElementById('login-error');
  if (errEl) errEl.style.display = 'none';
  if (btn) { btn.disabled = true; btn.textContent = 'Launching Demo…'; }

  // Simulate network delay for premium feel
  await new Promise(resolve => setTimeout(resolve, 800));

  currentUserId = 'demo_user';

  // Update header avatar
  const charEl = document.getElementById('auth-user-char');
  const nameEl = document.getElementById('auth-user-display');
  if (charEl) charEl.textContent = 'D';
  if (nameEl) nameEl.textContent = 'Demo';

  // Load demo/mock data
  loadDemoData();

  if (btn) { btn.disabled = false; btn.textContent = 'Try Demo Mode (Local Only)'; }

  showAppScreen();
  renderApp();
}

auth.onAuthStateChanged(async (user) => {
  hideLoadingScreen();

  if (user) {
    // Update header avatar
    const charEl = document.getElementById('auth-user-char');
    const nameEl = document.getElementById('auth-user-display');
    if (charEl) charEl.textContent = user.displayName ? user.displayName.charAt(0).toUpperCase() : 'U';
    if (nameEl) nameEl.textContent = user.displayName ? user.displayName.split(' ')[0] : 'User';

    // Load data from Firestore (sets up real-time listeners)
    await loadFromFirestore(user.uid);

    // First-time user: seed with demo data
    if (AppState.profiles.length === 0) {
      loadDemoData();              // populates AppState in-memory
      persistAppStateToFirestore(); // async fire-and-forget write to Firestore
    }

    showAppScreen();
    renderApp();

    // Offer to import any old localStorage data
    checkLocalDataMigration(user.uid);

  } else {
    // Only sign out and show login screen if we are NOT currently signed in as a demo/guest user!
    if (currentUserId !== 'demo_user') {
      currentUserId = null;
      teardownRealtimeListeners();
      showLoginScreen();
    }
  }
});

// --- EXPOSE GLOBALS ---
window.signInWithGoogle = signInWithGoogle;
window.signInAsGuest = signInAsGuest;
window.signOut = signOut;
