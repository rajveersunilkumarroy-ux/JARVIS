/* =====================================================================
   JARVIS Final Prototype — Complete Zen Focus Sanctuary & Job Prep OS
   • Privacy-First Multi-Profile Selector + Salted SHA-256 4-Digit PIN Lock
     (Always asks "Who is entering?" every time index.html is opened)
   • Built-in Prep Vault: Revision Flashcards + Level 1–7 Coding Tracker
   • Job Pipeline Interview CRM (Countdown, Follow-up Due, Resume Ver, Notes)
   • CV Projects (4-Day Countdowns + Pre-Deploy QA & Repo Hygiene Checklist)
   • 365-Day Consistency Heatmap + Daily Goal Progress + Streak Freeze Shield
   • Real-Clock Background Timer + Break Mode + Reflection Note + Scratchpad
   • WhatsApp Backup/Restore with Preview & Storage Meter + 7-Day Reminder
   • Native Mobile Bottom Tab Bar + Desktop Keyboard Shortcuts
   ===================================================================== */

(function() {
  'use strict';

  const STORAGE_PROFILES_KEY = 'jarvis_zen_profiles_final';
  const STORAGE_TIMERS_KEY = 'jarvis_zen_timers_final';

  const RING_CIRCUMFERENCE = 590.6;
  const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const JOB_STAGES = ['Wishlist', 'Applied', 'Coding Round', 'Interview', 'Offer', 'Rejected'];
  const DEFAULT_TITLE = 'JARVIS — Zen Focus Sanctuary & Job Prep';
  const DEFAULT_DASH_FOCUS_MINS = [15, 25, 45, 60];
  const DEFAULT_STUDIO_FOCUS_MINS = [15, 25, 45, 60, 90];
  const DEFAULT_BREAK_MINS = [5, 10, 15];
  const QA_LABELS = [
    'Edge cases & null/input validation tested',
    'No unused variables, console logs, or dead code',
    'Clean README.md with setup steps & screenshots',
    '.gitignore added (no node_modules / secrets)',
    'Live deployment / demo link verified working'
  ];

  let profilesMap = loadAllProfiles();
  let activeProfileId = null; // Strictly in-memory: always asks "Who's entering?" on every fresh open!
  let pendingPinProfileId = null;
  let pendingDeleteUserId = null;
  let userData = null;

  let selectedArchiveId = null;
  let dashGrovePage = 0;
  let fullGrovePage = 0;
  let wakeLockSentinel = null;
  let confirmCallback = null;
  let activeEditContext = null;
  let lastCompletedSessionId = null;
  let reminderDismissedSession = false;

  // Prep Vault UI State
  let fcCurrentIndex = 0;
  let fcFlipped = false;
  let activeCodingLevel = 'all';

  // Timestamp-based Focus Timer State (per profile, immune to background tab throttling)
  const timerState = {
    mode: 'pomodoro', // 'pomodoro' | 'stopwatch' | 'break'
    totalSeconds: 25 * 60,
    remainingSeconds: 25 * 60,
    elapsedSeconds: 0,
    running: false,
    endTimestamp: null,
    startTimestamp: null,
    subject: 'Data Structures',
    linkedTaskId: '',
    tickId: null
  };

  let breatheInterval = null;
  let projectsTickInterval = null;
  let rolloverCheckInterval = null;

  // ===================== CRYPTO (PRIVATE 4-DIGIT PIN HASHING) =====================
  async function hashPin(pin, salt) {
    const text = salt + '::PIN::' + pin + '::JARVIS_ZEN_FINAL';
    if (window.crypto && window.crypto.subtle) {
      try {
        const data = new TextEncoder().encode(text);
        const buf = await window.crypto.subtle.digest('SHA-256', data);
        return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
      } catch (e) {}
    }
    let h1 = 0xdeadbeef ^ text.length, h2 = 0x41c6ce57 ^ text.length;
    for (let i = 0; i < text.length; i++) {
      const ch = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  }

  // ===================== MULTI-PROFILE STORAGE & MIGRATION =====================
  function loadAllProfiles() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_PROFILES_KEY));
      if (raw && typeof raw === 'object') {
        Object.keys(raw).forEach(pid => { raw[pid] = normalizeProfile(raw[pid], pid); });
        return raw;
      }
    } catch (e) {}
    return {};
  }

  function saveAllProfiles() {
    localStorage.setItem(STORAGE_PROFILES_KEY, JSON.stringify(profilesMap));
  }

  function saveUserData() {
    if (!activeProfileId || !userData) return;
    profilesMap[activeProfileId] = userData;
    saveAllProfiles();
  }

  function normalizeProfile(u, forcedId) {
    u.id = forcedId || u.id || uid('prof');
    u.onboarded = true;
    u.pinSalt = u.pinSalt || uid('salt');
    u.pinHash = u.pinHash || null; // null only if migrated without PIN
    u.whatsappBackup = u.whatsappBackup || '';
    u.notificationsEnabled = Boolean(u.notificationsEnabled);
    u.streakFreezes = Math.max(0, Number(u.streakFreezes) || 0);
    u.freezeDatesUsed = Array.isArray(u.freezeDatesUsed) ? u.freezeDatesUsed : [];
    u.scratchpad = typeof u.scratchpad === 'string' ? u.scratchpad : '';
    u.weeklyHistory = Array.isArray(u.weeklyHistory) ? u.weeklyHistory : [];
    u.sessions = Array.isArray(u.sessions) ? u.sessions : [];
    u.customFlashcards = Array.isArray(u.customFlashcards) ? u.customFlashcards : [];
    u.fcStatus = (u.fcStatus && typeof u.fcStatus === 'object') ? u.fcStatus : {}; // id -> { state: 'gotit'|'revise', xpAwarded: bool }
    u.customCoding = Array.isArray(u.customCoding) ? u.customCoding : [];
    u.codingProgress = (u.codingProgress && typeof u.codingProgress === 'object') ? u.codingProgress : {}; // id -> { done, xpAwarded, note }
    u.customFocusPresets = Array.isArray(u.customFocusPresets)
      ? Array.from(new Set(u.customFocusPresets.map(Number).filter(n => n >= 1 && n <= 240))).sort((a, b) => a - b)
      : [];
    u.customBreakPresets = Array.isArray(u.customBreakPresets)
      ? Array.from(new Set(u.customBreakPresets.map(Number).filter(n => n >= 1 && n <= 120))).sort((a, b) => a - b)
      : [];

    u.tasks = (Array.isArray(u.tasks) ? u.tasks : []).map(t => ({
      ...t,
      xpAwarded: t.xpAwarded !== undefined ? Boolean(t.xpAwarded) : Boolean(t.done),
      completedAt: t.completedAt || (t.done ? (t.createdAt || Date.now()) : null)
    }));
    u.jobs = (Array.isArray(u.jobs) ? u.jobs : []).map(j => ({
      ...j,
      createdAt: j.createdAt || j.updatedAt || Date.now(),
      updatedAt: j.updatedAt || Date.now(),
      interviewAt: j.interviewAt || '',
      followUpDate: j.followUpDate || '',
      resumeVer: j.resumeVer || '',
      notes: j.notes || '',
      offerXpAwarded: j.offerXpAwarded !== undefined ? Boolean(j.offerXpAwarded) : (j.status === 'Offer')
    }));
    u.projects = (Array.isArray(u.projects) ? u.projects : []).map(p => ({
      ...p,
      xpAwarded: p.xpAwarded !== undefined ? Boolean(p.xpAwarded) : Boolean(p.completed),
      completedAt: p.completedAt || (p.completed ? (p.deadlineAt || Date.now()) : null),
      qaChecks: Array.isArray(p.qaChecks) && p.qaChecks.length === 5 ? p.qaChecks : [false, false, false, false, false]
    }));
    u.ownedTrees = Array.isArray(u.ownedTrees) && u.ownedTrees.length ? u.ownedTrees : ['peach-blossom', 'sakura-celadon'];
    u.selectedTreeId = u.selectedTreeId || 'peach-blossom';
    u.avatarId = window.JARVIS_AVATARS.some(a => a.id === u.avatarId) ? u.avatarId : 'classic-goku';
    if (!Array.isArray(u.subjects) || !u.subjects.length) {
      u.subjects = [
        { name: 'Data Structures', color: '#D48E7A' },
        { name: 'Spring Boot', color: '#929EB3' },
        { name: 'System Design', color: '#A897A6' },
        { name: 'Mock Interviews', color: '#CBBBA7' },
        { name: 'Resume & Projects', color: '#DF9D8A' }
      ];
    }
    return u;
  }

  function loadTimerStateForProfile(pid) {
    try {
      const all = JSON.parse(localStorage.getItem(STORAGE_TIMERS_KEY)) || {};
      const raw = all[pid];
      if (!raw) {
        timerState.mode = 'pomodoro';
        timerState.totalSeconds = 25 * 60;
        timerState.remainingSeconds = 25 * 60;
        timerState.elapsedSeconds = 0;
        timerState.running = false;
        timerState.endTimestamp = null;
        timerState.startTimestamp = null;
        timerState.subject = (userData && userData.subjects[0]?.name) || 'Data Structures';
        timerState.linkedTaskId = '';
        return;
      }
      timerState.mode = ['pomodoro', 'stopwatch', 'break'].includes(raw.mode) ? raw.mode : 'pomodoro';
      timerState.totalSeconds = Math.max(60, Number(raw.totalSeconds) || 1500);
      timerState.remainingSeconds = Math.max(0, Number(raw.remainingSeconds) || timerState.totalSeconds);
      timerState.elapsedSeconds = Math.max(0, Number(raw.elapsedSeconds) || 0);
      timerState.running = Boolean(raw.running);
      timerState.endTimestamp = raw.endTimestamp || null;
      timerState.startTimestamp = raw.startTimestamp || null;
      timerState.subject = raw.subject || (userData && userData.subjects[0]?.name) || 'Data Structures';
      timerState.linkedTaskId = raw.linkedTaskId || '';
    } catch (e) {}
  }

  function saveTimerState() {
    if (!activeProfileId) return;
    try {
      const all = JSON.parse(localStorage.getItem(STORAGE_TIMERS_KEY)) || {};
      all[activeProfileId] = {
        mode: timerState.mode,
        totalSeconds: timerState.totalSeconds,
        remainingSeconds: timerState.remainingSeconds,
        elapsedSeconds: timerState.elapsedSeconds,
        running: timerState.running,
        endTimestamp: timerState.endTimestamp,
        startTimestamp: timerState.startTimestamp,
        subject: timerState.subject,
        linkedTaskId: timerState.linkedTaskId
      };
      localStorage.setItem(STORAGE_TIMERS_KEY, JSON.stringify(all));
    } catch (e) {}
  }

  // ===================== GENERAL UTILITIES =====================
  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function uid(prefix) {
    return (prefix || 'id') + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
  }

  function showToast(msg) {
    const box = document.getElementById('toast-container');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      setTimeout(() => el.remove(), 240);
    }, 3600);
  }

  function formatDateKey(dateObj) {
    return `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}`;
  }

  function formatShortDate(dateObj) {
    return dateObj.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }

  function getTimeGreeting() {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good morning';
    if (hr < 17) return 'Good day';
    return 'Good evening';
  }

  function normalizeWhatsAppPhone(raw) {
    let digits = String(raw || '').replace(/[^\d]/g, '');
    if (digits.startsWith('0') && digits.length === 11) digits = digits.slice(1);
    if (digits.length === 10 && /^[6-9]/.test(digits)) digits = '91' + digits;
    return digits;
  }

  function computeLocalStorageKB() {
    let totalBytes = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        const v = localStorage.getItem(k) || '';
        totalBytes += (k.length + v.length) * 2;
      }
    } catch (e) {}
    return +(totalBytes / 1024).toFixed(1);
  }

  // ===================== PRIVACY GATE ("WHO'S ENTERING?") =====================
  function showGateSubPanel(which) {
    document.getElementById('gate-picker-panel').classList.toggle('hidden', which !== 'picker');
    document.getElementById('gate-pin-panel').classList.toggle('hidden', which !== 'pin');
    document.getElementById('gate-create-panel').classList.toggle('hidden', which !== 'create');
    document.getElementById('gate-restore-panel').classList.toggle('hidden', which !== 'restore');
    const hasProfiles = Object.keys(profilesMap).length > 0;
    document.getElementById('create-back-btn').classList.toggle('hidden', !hasProfiles);
  }

  function renderPrivacyGate() {
    const ids = Object.keys(profilesMap);
    document.getElementById('privacy-gate').classList.remove('hidden');
    document.getElementById('app-shell').classList.add('hidden');
    document.title = DEFAULT_TITLE;

    if (!ids.length) {
      showGateSubPanel('create');
      return;
    }

    const grid = document.getElementById('gate-profiles-grid');
    grid.innerHTML = ids.map(pid => {
      const p = profilesMap[pid];
      const lvl = calcLevelInfo(p.xp).level;
      return `
        <div class="gate-profile-tile" data-select-profile="${pid}">
          <button type="button" class="gate-tile-del" data-del-gate-profile="${pid}" title="Delete ${escapeHtml(p.name)}'s profile">🗑</button>
          <div class="gate-tile-avatar">${window.renderDBZAvatarSVG(p.avatarId, 'gt_' + pid.slice(-4))}</div>
          <div class="gate-tile-name">${escapeHtml(p.name)}</div>
          <div class="gate-tile-sub">Level ${lvl} • 🔒 PIN</div>
        </div>
      `;
    }).join('');

    grid.querySelectorAll('[data-select-profile]').forEach(tile => {
      tile.addEventListener('click', (e) => {
        if (e.target.closest('[data-del-gate-profile]')) return;
        openPinPromptFor(tile.dataset.selectProfile);
      });
    });

    grid.querySelectorAll('[data-del-gate-profile]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openDeleteUserModal(btn.dataset.delGateProfile);
      });
    });

    showGateSubPanel('picker');
  }

  function openPinPromptFor(pid) {
    const p = profilesMap[pid];
    if (!p) return;
    pendingPinProfileId = pid;
    if (!p.pinHash) {
      // Legacy profile without PIN enters directly and asks to set PIN in Profile
      unlockProfile(pid);
      showToast('Tip: Set a 4-digit Privacy PIN in Profile to protect your account!');
      return;
    }
    document.getElementById('pin-target-avatar').innerHTML = window.renderDBZAvatarSVG(p.avatarId, 'pinav');
    document.getElementById('pin-target-name').textContent = p.name;
    document.getElementById('pin-target-meta').textContent = `Enter your private 4-digit PIN`;
    document.getElementById('pin-unlock-input').value = '';
    document.getElementById('pin-unlock-error').textContent = '';
    showGateSubPanel('pin');
    setTimeout(() => document.getElementById('pin-unlock-input').focus(), 60);
  }

  function showJarvisWelcomePopup(profile, isNewUser) {
    if (!profile) return;
    const first = (profile.name || 'User').split(' ')[0];
    const lvl = calcLevelInfo(profile.xp).level;
    const streak = computeRealStreak(profile);
    const pendingTasks = (profile.tasks || []).filter(t => !t.done).length;
    const greeting = getTimeGreeting();

    // Check if an interview is coming up soon
    const upcomingIv = (profile.jobs || [])
      .map(j => ({ company: j.company, badge: getInterviewBadgeText(j.interviewAt) }))
      .find(x => x.badge);

    document.getElementById('jarvis-welcome-tag').textContent = isNewUser
      ? 'JARVIS SYSTEMS INITIALIZED'
      : 'JARVIS SYSTEMS ONLINE';

    document.getElementById('jarvis-welcome-heading').textContent = isNewUser
      ? `Welcome, ${first}!`
      : `Welcome back, ${first}!`;

    const msgLine = isNewUser
      ? `${greeting}, ${first}. I am JARVIS — your personal focus & job prep assistant. Your Arc Reactor core is online and ready for your first focus sprint.`
      : upcomingIv
        ? `${greeting}, ${first}. All systems operational — heads up: ${upcomingIv.company} (${upcomingIv.badge}). Let's lock in and crush today's session.`
        : `${greeting}, ${first}. All focus systems are calibrated and standing by. Ready to grow your bonsai sanctuary today?`;

    document.getElementById('jarvis-welcome-message').textContent = msgLine;
    document.getElementById('jarvis-welcome-goal-text').textContent = profile.goal || 'Stay focused & consistent every day';
    document.getElementById('jw-level-val').textContent = `Level ${lvl}`;
    document.getElementById('jw-streak-val').textContent = `${streak} ${streak === 1 ? 'Day' : 'Days'}`;
    document.getElementById('jw-tasks-val').textContent = `${pendingTasks} Pending`;
    document.getElementById('jarvis-welcome-enter-btn').textContent = isNewUser
      ? 'Launch My Workspace →'
      : 'Initialize Sanctuary →';

    document.getElementById('jarvis-welcome-modal').classList.remove('hidden');
    try { window.JARVIS_AUDIO && window.JARVIS_AUDIO.playWelcomeChime(); } catch (e) {}
    setTimeout(() => {
      const btn = document.getElementById('jarvis-welcome-enter-btn');
      if (btn) btn.focus();
    }, 80);
  }

  function closeJarvisWelcomePopup() {
    document.getElementById('jarvis-welcome-modal').classList.add('hidden');
  }

  function unlockProfile(pid, isNewUser) {
    activeProfileId = pid;
    userData = profilesMap[pid];
    pendingPinProfileId = null;
    selectedArchiveId = null;
    dashGrovePage = 0;
    fullGrovePage = 0;
    reminderDismissedSession = false;

    document.getElementById('privacy-gate').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');
    applyTheme(userData.theme || 'light');
    syncWeeklyRollover();
    loadTimerStateForProfile(pid);
    renderAll();

    if (timerState.running) {
      acquireWakeLock();
      ensureTickerRunning();
      syncTimerFromClock();
    }
    switchView('dashboard');
    showJarvisWelcomePopup(userData, Boolean(isNewUser));
  }

  function lockActiveProfile() {
    clearInterval(timerState.tickId);
    releaseWakeLock();
    window.JARVIS_AUDIO.stopAmbient();
    closeMobileSidebar();
    closeJarvisWelcomePopup();
    activeProfileId = null;
    userData = null;
    renderPrivacyGate();
    showToast('🔒 Sanctuary locked. Select profile to unlock.');
  }

  function openDeleteUserModal(pid) {
    const p = profilesMap[pid];
    if (!p) return;
    pendingDeleteUserId = pid;
    document.getElementById('del-user-desc').textContent =
      `Enter ${p.name}'s 4-digit PIN to permanently delete this profile and all its focus & prep data from this device.`;
    document.getElementById('del-user-pin-input').value = '';
    document.getElementById('del-user-error').textContent = '';
    document.getElementById('del-user-pin-group').classList.toggle('hidden', !p.pinHash);
    document.getElementById('delete-user-modal').classList.remove('hidden');
    if (p.pinHash) setTimeout(() => document.getElementById('del-user-pin-input').focus(), 60);
  }

  function closeDeleteUserModal() {
    document.getElementById('delete-user-modal').classList.add('hidden');
    pendingDeleteUserId = null;
  }

  function permanentlyDeleteUserById(pid) {
    const p = profilesMap[pid];
    const uname = p ? p.name : 'User';
    delete profilesMap[pid];
    saveAllProfiles();
    try {
      const allTimers = JSON.parse(localStorage.getItem(STORAGE_TIMERS_KEY)) || {};
      delete allTimers[pid];
      localStorage.setItem(STORAGE_TIMERS_KEY, JSON.stringify(allTimers));
    } catch (e) {}
    if (activeProfileId === pid) {
      lockActiveProfile();
    } else {
      renderPrivacyGate();
    }
    showToast(`🗑 Permanently deleted ${uname}'s profile.`);
  }

  // ===================== CUSTOM ZEN CONFIRMATION MODAL =====================
  function openConfirmModal(title, message, onConfirm, okLabel) {
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-message').textContent = message;
    document.getElementById('confirm-ok-btn').textContent = okLabel || 'Confirm';
    confirmCallback = onConfirm;
    document.getElementById('confirm-modal').classList.remove('hidden');
  }
  function closeConfirmModal() {
    document.getElementById('confirm-modal').classList.add('hidden');
    confirmCallback = null;
  }

  // ===================== WAKE LOCK & BACKGROUND NOTIFICATIONS =====================
  async function acquireWakeLock() {
    if (!('wakeLock' in navigator) || wakeLockSentinel) return;
    try {
      wakeLockSentinel = await navigator.wakeLock.request('screen');
      wakeLockSentinel.addEventListener('release', () => { wakeLockSentinel = null; });
    } catch (e) {}
  }
  function releaseWakeLock() {
    if (!wakeLockSentinel) return;
    try { wakeLockSentinel.release(); } catch (e) {}
    wakeLockSentinel = null;
  }

  async function toggleNotificationsPreference(desired) {
    if (!userData) return;
    if (!('Notification' in window)) {
      showToast('Browser notifications are not supported on this device.');
      userData.notificationsEnabled = false;
      saveUserData();
      syncNotificationUI();
      return;
    }
    if (desired) {
      let perm = Notification.permission;
      if (perm === 'default') perm = await Notification.requestPermission();
      if (perm === 'granted') {
        userData.notificationsEnabled = true;
        showToast('🔔 Background completion alerts enabled!');
      } else {
        userData.notificationsEnabled = false;
        showToast('Notification permission denied in browser settings.');
      }
    } else {
      userData.notificationsEnabled = false;
      showToast('Background alerts muted.');
    }
    saveUserData();
    syncNotificationUI();
  }

  function syncNotificationUI() {
    const enabled = Boolean(userData && userData.notificationsEnabled && ('Notification' in window) && Notification.permission === 'granted');
    const toggle = document.getElementById('notify-toggle');
    const btn = document.getElementById('dash-notify-btn');
    const note = document.getElementById('notify-status-note');
    if (toggle) toggle.checked = enabled;
    if (btn) {
      btn.textContent = enabled ? '🔔 Alerts On' : '🔕 Alerts';
      btn.classList.toggle('active-pill', enabled);
    }
    if (note) {
      note.textContent = enabled
        ? 'Active — you will get an alert when your bonsai finishes in background.'
        : 'Enable to receive a notification when your timer completes while minimised.';
    }
  }

  function fireCompletionNotification(title, body) {
    if (!userData || !userData.notificationsEnabled) return;
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    try { new Notification(title, { body, icon: 'icons/icon-192.png' }); } catch (e) {}
  }

  // ===================== LEVEL, XP & STREAK FREEZE ENGINE =====================
  function calcLevelInfo(xp) {
    const safeXP = Math.max(0, Number(xp) || 0);
    const level = Math.max(1, Math.floor(safeXP / 350) + 1);
    const levelStart = (level - 1) * 350;
    const nextNeed = level * 350;
    const inLevel = safeXP - levelStart;
    const pct = Math.min(100, Math.round((inLevel / 350) * 100));
    let tier = 'BASE WARRIOR';
    if (level >= 15) tier = 'FUSION BLUE MASTER';
    else if (level >= 12) tier = 'SUPER SAIYAN ROSÉ';
    else if (level >= 8) tier = 'ULTRA INSTINCT';
    else if (level >= 5) tier = 'SUPER SAIYAN GRADE 2';
    else if (level >= 3) tier = 'SUPER SAIYAN TIER';
    return { level, xp: safeXP, inLevel, nextNeed, pct, tier };
  }

  // Computes real streak with automatic 1-day Streak Freeze Shield protection
  function computeRealStreak(user) {
    const valid = (user.sessions || []).filter(s => !s.withered && s.minutes > 0);
    if (!valid.length) return 0;
    const daySet = new Set(valid.map(s => formatDateKey(new Date(s.createdAt))));
    const freezeSet = new Set(user.freezeDatesUsed || []);

    let streak = 0;
    const cursor = new Date();
    cursor.setHours(0, 0, 0, 0);

    // If today has no session yet, check yesterday; if yesterday also missed but day before had one & freeze available, auto-apply shield!
    const todayKey = formatDateKey(cursor);
    if (!daySet.has(todayKey)) {
      cursor.setDate(cursor.getDate() - 1);
      const yestKey = formatDateKey(cursor);
      const dayBefore = new Date(cursor.getTime() - 86400000);
      const dayBeforeKey = formatDateKey(dayBefore);
      if (!daySet.has(yestKey) && !freezeSet.has(yestKey) && daySet.has(dayBeforeKey) && (user.streakFreezes || 0) > 0) {
        user.streakFreezes--;
        user.freezeDatesUsed.push(yestKey);
        freezeSet.add(yestKey);
        saveUserData();
        showToast('🛡 Streak Freeze Shield automatically protected your streak for yesterday!');
      }
    }

    let guard = 0;
    while (guard < 400) {
      const k = formatDateKey(cursor);
      if (daySet.has(k) || freezeSet.has(k)) {
        streak++;
        cursor.setDate(cursor.getDate() - 1);
        guard++;
      } else {
        break;
      }
    }
    return streak;
  }

  function grantXP(amount, coins, reason) {
    if (!userData) return;
    const prevLvl = calcLevelInfo(userData.xp).level;
    const multiplier = (userData.hyperbolicActive && prevLvl >= 5) ? 2 : 1;
    const gainedXP = Math.round(amount * multiplier);
    userData.xp = Math.max(0, (userData.xp || 0) + gainedXP);
    if (coins) userData.coins = Math.max(0, (userData.coins || 0) + coins);
    userData.streak = computeRealStreak(userData);
    const newLvl = calcLevelInfo(userData.xp).level;
    saveUserData();
    if (newLvl > prevLvl) {
      launchConfetti();
      showToast(`⚡ Level Up! You reached Level ${newLvl}!`);
    } else if (reason) {
      showToast(`${reason} (+${gainedXP} XP${coins ? `, +${coins} FC` : ''})`);
    }
  }

  // ===================== CONFETTI =====================
  function launchConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ['#F7C5CE', '#CF8874', '#929EB3', '#A8BC86', '#E8C589'];
    const particles = Array.from({ length: 68 }, () => ({
      x: canvas.width / 2 + (Math.random() - 0.5) * 180,
      y: canvas.height / 2,
      vx: (Math.random() - 0.5) * 10,
      vy: Math.random() * -10 - 3,
      size: Math.random() * 6 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 1,
      rot: Math.random() * Math.PI
    }));
    let frames = 0;
    function step() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.alpha -= 0.015; p.rot += 0.09;
        if (p.alpha > 0) {
          ctx.save(); ctx.globalAlpha = p.alpha; ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.fillStyle = p.color; ctx.beginPath(); ctx.ellipse(0, 0, p.size * 0.65, p.size * 0.4, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      });
      frames++;
      if (frames < 80) requestAnimationFrame(step);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(step);
  }

  // ===================== WEEKLY WINDOWS & AUTO-ARCHIVE =====================
  function getWeekWindowForDate(refDate, weekStartDay) {
    const d = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());
    const diff = (d.getDay() - weekStartDay + 7) % 7;
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate() - diff);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start.getTime() + 7 * 86400000 - 1);
    const endDateDisplay = new Date(start.getTime() + 6 * 86400000);
    const endDow = (weekStartDay + 6) % 7;
    return {
      weekKey: formatDateKey(start),
      start, end,
      rangeShort: `${DAY_SHORT[weekStartDay]} - ${DAY_SHORT[endDow]}`,
      dateLabel: `${formatShortDate(start)} – ${formatShortDate(endDateDisplay)}, ${endDateDisplay.getFullYear()}`
    };
  }

  function inWindow(ts, win) {
    if (!ts) return false;
    const t = typeof ts === 'number' ? ts : new Date(ts).getTime();
    return t >= win.start.getTime() && t <= win.end.getTime();
  }

  function getSessionsInWindow(user, win) {
    return user.sessions.filter(s => !s.withered && inWindow(s.createdAt, win));
  }

  function aggregateHoursBySubject(user, sessionsList) {
    const map = {};
    user.subjects.forEach(s => { map[s.name] = { label: s.name, hours: 0, color: s.color }; });
    sessionsList.forEach(sess => {
      if (!map[sess.subject]) map[sess.subject] = { label: sess.subject, hours: 0, color: '#D48E7A' };
      map[sess.subject].hours += sess.minutes / 60;
    });
    return Object.values(map).sort((a, b) => b.hours - a.hours);
  }

  function buildReportRecordForWindow(user, win, isLiveCurrent) {
    const sessions = getSessionsInWindow(user, win);
    const totalMins = sessions.reduce((s, x) => s + x.minutes, 0);
    const totalHours = +(totalMins / 60).toFixed(1);
    const dailyAvg = +(totalHours / 7).toFixed(1);
    const bySubj = aggregateHoursBySubject(user, sessions).filter(x => x.hours > 0);
    const completedTasksInWeek = user.tasks.filter(t => t.done && inWindow(t.completedAt, win)).length;
    const createdOrPendingInWeek = user.tasks.filter(t => !t.done && inWindow(t.createdAt, win)).length;
    const totalProjectsDone = user.projects.filter(p => p.completed).length;
    const jobsActiveInWeek = user.jobs.filter(j => inWindow(j.updatedAt, win) || inWindow(j.createdAt, win));
    const interviewsAndOffers = jobsActiveInWeek.filter(j => j.status === 'Interview' || j.status === 'Offer').length;
    const lvl = calcLevelInfo(user.xp);

    const headline = totalHours === 0
      ? `🌱 0-Hour Reset Week — Koi baat nahi! Kal sirf ek 25-minute bonsai nurture karke fresh rhythm banao.`
      : `🌸 Calm Consistency — Is hafte aapne ${totalHours} hrs focus kiya aur ${sessions.length} bonsai ${sessions.length === 1 ? 'tree' : 'trees'} nurture kiye!`;

    return {
      id: isLiveCurrent ? 'current' : uid('wk'),
      weekKey: win.weekKey,
      dateLabel: win.dateLabel,
      rangeShort: win.rangeShort,
      totalMins, totalHours, dailyAvg,
      trees: sessions.length,
      bySubj,
      topSubject: bySubj[0] ? bySubj[0].label : 'None',
      completedTasks: completedTasksInWeek,
      pendingTasks: isLiveCurrent ? user.tasks.filter(t => !t.done).length : createdOrPendingInWeek,
      totalJobs: isLiveCurrent ? user.jobs.length : jobsActiveInWeek.length,
      interviewsAndOffers,
      completedProjects: totalProjectsDone,
      level: lvl.level,
      headline,
      isLiveCurrent: Boolean(isLiveCurrent),
      savedAt: new Date().toISOString()
    };
  }

  function syncWeeklyRollover() {
    if (!userData) return;
    const wsd = userData.weekStartDay ?? 1;
    const currentWin = getWeekWindowForDate(new Date(), wsd);
    userData.weeklyHistory = userData.weeklyHistory || [];
    if (!userData.lastTrackedWeekKey) {
      userData.lastTrackedWeekKey = currentWin.weekKey;
      saveUserData();
      return;
    }
    if (userData.lastTrackedWeekKey < currentWin.weekKey) {
      const parts = userData.lastTrackedWeekKey.split('-').map(Number);
      let cursor = new Date(parts[0], parts[1] - 1, parts[2]);
      let guard = 0;
      while (formatDateKey(cursor) < currentWin.weekKey && guard < 52) {
        const pastWin = getWeekWindowForDate(cursor, wsd);
        const alreadyArchived = userData.weeklyHistory.some(h => h.weekKey === pastWin.weekKey && !h.isManualSnapshot);
        if (!alreadyArchived) {
          const rec = buildReportRecordForWindow(userData, pastWin, false);
          rec.isManualSnapshot = false;
          userData.weeklyHistory.unshift(rec);
        }
        cursor = new Date(cursor.getTime() + 7 * 86400000);
        guard++;
      }
      userData.lastTrackedWeekKey = currentWin.weekKey;
      saveUserData();
      showToast('📊 New week started! Last week\'s report was archived automatically.');
    }
  }

  // ===================== WHATSAPP DATA BACKUP & INTEGRITY PREVIEW =====================
  function encodeBackupCode(profileObj) {
    const json = JSON.stringify(profileObj);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    bytes.forEach(b => { binary += String.fromCharCode(b); });
    return `JARVIS_BACKUP::${btoa(binary)}::END`;
  }

  function decodeBackupCode(rawText) {
    const trimmed = String(rawText || '').trim();
    if (!trimmed) throw new Error('Paste your backup code first.');
    const match = trimmed.match(/JARVIS_BACKUP::([A-Za-z0-9+/=]+)::END/);
    let jsonStr = '';
    if (match) {
      const binary = atob(match[1]);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      jsonStr = new TextDecoder().decode(bytes);
    } else if (trimmed.startsWith('{')) {
      jsonStr = trimmed;
    } else {
      throw new Error('Invalid code. Expecting JARVIS_BACKUP::...::END or JSON.');
    }
    const parsed = JSON.parse(jsonStr);
    if (!parsed || typeof parsed !== 'object' || !parsed.name || !Array.isArray(parsed.sessions)) {
      throw new Error('Backup data is incomplete or corrupted.');
    }
    return normalizeProfile(parsed, parsed.id);
  }

  function describeBackupPreview(p) {
    const trees = p.sessions.filter(s => !s.withered).length;
    const doneProjs = p.projects.filter(pr => pr.completed).length;
    const lvl = calcLevelInfo(p.xp).level;
    const dt = p.lastBackupAt ? new Date(p.lastBackupAt).toLocaleDateString('en-IN') : 'Recent';
    return `Profile: ${p.name} (Level ${lvl}) • Saved: ${dt} • ${trees} Bonsai Trees • ${p.tasks.length} Tasks • ${doneProjs}/5 CV Projects • ${p.jobs.length} Jobs`;
  }

  function downloadJSONFile() {
    if (!userData) return '';
    const filename = `JARVIS_Backup_${userData.name.replace(/[^a-z0-9]/gi, '_')}_${formatDateKey(new Date())}.json`;
    userData.lastBackupAt = new Date().toISOString();
    saveUserData();
    const blob = new Blob([JSON.stringify(userData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
    renderProfileView();
    checkBackupReminder();
    return filename;
  }

  function sendBackupToWhatsApp() {
    if (!userData) return;
    const inputVal = document.getElementById('backup-wa-number').value.trim() || userData.whatsappBackup;
    const digits = normalizeWhatsAppPhone(inputVal);
    if (digits.length < 10) {
      showToast('Enter a valid WhatsApp number first (e.g., +91 98765 43210).');
      return;
    }
    userData.whatsappBackup = inputVal;
    userData.lastBackupAt = new Date().toISOString();
    saveUserData();
    renderProfileView();
    checkBackupReminder();

    const code = encodeBackupCode(userData);
    const treeCount = userData.sessions.filter(s => !s.withered).length;
    const headerMsg = `🌸 *JARVIS Data Backup* (${formatDateKey(new Date())})\n👤 ${userData.name} | Level ${calcLevelInfo(userData.xp).level} | ${treeCount} Bonsai Trees\n\n`;
    const fullMsg = headerMsg + code;

    if (encodeURIComponent(fullMsg).length <= 3600) {
      window.open(`https://api.whatsapp.com/send?phone=${digits}&text=${encodeURIComponent(fullMsg)}`, '_blank', 'noopener,noreferrer');
      showToast('💬 WhatsApp opened with your complete backup code — tap Send to save it!');
    } else {
      navigator.clipboard?.writeText(code);
      const fname = downloadJSONFile();
      const shortNote = headerMsg + `Full restore code copied to clipboard & saved as ${fname}. Paste or attach it in this chat!`;
      window.open(`https://api.whatsapp.com/send?phone=${digits}&text=${encodeURIComponent(shortNote)}`, '_blank', 'noopener,noreferrer');
      showToast(`Large backup copied & saved as ${fname} — paste/attach in WhatsApp!`);
    }
  }

  function checkBackupReminder() {
    const bar = document.getElementById('backup-reminder-bar');
    if (!bar || !userData || reminderDismissedSession) {
      if (bar) bar.classList.add('hidden');
      return;
    }
    const treeCount = userData.sessions.filter(s => !s.withered).length;
    const daysSince = userData.lastBackupAt
      ? (Date.now() - new Date(userData.lastBackupAt).getTime()) / 86400000
      : 999;

    const shouldShow = (userData.lastBackupAt && daysSince >= 7) || (!userData.lastBackupAt && treeCount >= 3);
    bar.classList.toggle('hidden', !shouldShow);
    if (shouldShow) {
      document.getElementById('backup-reminder-text').textContent = userData.lastBackupAt
        ? `💬 It's been ${Math.floor(daysSince)} days since your last WhatsApp backup — save your progress now!`
        : `💬 You've nurtured ${treeCount} bonsai trees! Save a quick WhatsApp backup in Profile so you never lose progress.`;
    }
  }

  // ===================== NAVIGATION, SIDEBAR & MOBILE BOTTOM BAR =====================
  function closeMobileSidebar() {
    document.getElementById('sidebar').classList.remove('mobile-open');
    document.getElementById('sidebar-backdrop').classList.add('hidden');
  }
  function openMobileSidebar() {
    document.getElementById('sidebar').classList.add('mobile-open');
    document.getElementById('sidebar-backdrop').classList.remove('hidden');
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    if (userData) {
      userData.theme = theme;
      saveUserData();
    }
  }

  function switchView(viewName) {
    document.querySelectorAll('.view-section').forEach(sec => {
      sec.classList.toggle('hidden', sec.id !== 'view-' + viewName);
    });
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });
    document.querySelectorAll('.mnav-item[data-mview]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mview === viewName);
    });
    closeMobileSidebar();
    if (viewName === 'dashboard') renderDashboard();
    if (viewName === 'forest') renderForestView();
    if (viewName === 'prep') renderPrepVaultView();
    if (viewName === 'reports') renderReportsView();
    if (viewName === 'projects') renderProjectsView();
    if (viewName === 'levels') renderLevelsView();
    if (viewName === 'profile') renderProfileView();
  }

  // ===================== HEADER & GLOBAL SEARCH =====================
  function renderHeader() {
    if (!userData) return;
    userData.streak = computeRealStreak(userData);
    const first = userData.name.split(' ')[0];
    const lvl = calcLevelInfo(userData.xp);

    document.getElementById('header-greeting').textContent = getTimeGreeting();
    document.getElementById('header-first-name').textContent = first;
    document.getElementById('header-subtitle').textContent = timerState.running
      ? (timerState.mode === 'break' ? 'Zen Break Active • Recharge your mind' : `Focusing on ${timerState.subject} • Counting in background`)
      : 'Focus Sanctuary Active';

    document.getElementById('header-avatar-slot').innerHTML = window.renderDBZAvatarSVG(userData.avatarId, 'hdr');
    document.getElementById('header-xp-text').textContent = `Level ${lvl.level} • ${lvl.xp.toLocaleString()} / ${lvl.nextNeed.toLocaleString()} XP`;
    document.getElementById('header-goal-text').textContent = `Goal: ${userData.goal || 'Set your goal'}`;
    document.getElementById('header-coins-text').textContent = `${userData.coins} Focus Coins`;
    checkBackupReminder();
  }

  function handleGlobalSearch(q) {
    const drop = document.getElementById('search-results-dropdown');
    if (!q.trim() || !userData) { drop.classList.add('hidden'); return; }
    const term = q.toLowerCase();
    const hits = [];

    userData.tasks.forEach(t => {
      if (t.title.toLowerCase().includes(term) || t.subject.toLowerCase().includes(term)) hits.push({ label: t.title, type: 'Task', view: 'tasks' });
    });
    userData.jobs.forEach(j => {
      if (j.company.toLowerCase().includes(term) || j.role.toLowerCase().includes(term)) hits.push({ label: `${j.company} — ${j.role}`, type: j.status, view: 'jobs' });
    });
    userData.projects.forEach(p => {
      if (p.title.toLowerCase().includes(term) || p.stack.toLowerCase().includes(term)) hits.push({ label: p.title, type: 'CV Project', view: 'projects' });
    });
    getAllFlashcards().forEach(fc => {
      if (fc.q.toLowerCase().includes(term) || fc.a.toLowerCase().includes(term)) hits.push({ label: fc.q, type: 'Flashcard', view: 'prep' });
    });
    getAllCodingProblems().forEach(cp => {
      if (cp.title.toLowerCase().includes(term) || cp.topic.toLowerCase().includes(term)) hits.push({ label: cp.title, type: `L${cp.level} Code`, view: 'prep' });
    });

    if (!hits.length) {
      drop.innerHTML = `<div class="search-hit"><span class="tiny-muted">No matches for "${escapeHtml(q)}"</span></div>`;
    } else {
      drop.innerHTML = hits.slice(0, 8).map(h => `
        <div class="search-hit" data-jump-view="${h.view}">
          <span>${escapeHtml(h.label)}</span>
          <span class="zen-badge">${escapeHtml(h.type)}</span>
        </div>
      `).join('');
      drop.querySelectorAll('.search-hit[data-jump-view]').forEach(el => {
        el.addEventListener('click', () => {
          switchView(el.dataset.jumpView);
          drop.classList.add('hidden');
          document.getElementById('global-search').value = '';
        });
      });
    }
    drop.classList.remove('hidden');
  }

  // ===================== DASHBOARD RENDER (EXACT UI.PNG + DAILY GOAL STRIP) =====================
  function renderDashboard() {
    if (!userData) return;
    const todayStr = new Date().toDateString();
    const todayMins = userData.sessions
      .filter(s => !s.withered && new Date(s.createdAt).toDateString() === todayStr)
      .reduce((sum, s) => sum + s.minutes, 0);
    const todayHrs = +(todayMins / 60).toFixed(1);
    const targetHrs = Math.max(0.5, Number(userData.dailyTargetHours) || 4);
    const goalPct = Math.min(100, Math.round((todayHrs / targetHrs) * 100));

    document.getElementById('dash-today-goal-text').textContent = `${todayHrs}h / ${targetHrs}h (${goalPct}%)`;
    document.getElementById('dash-today-goal-bar').style.width = `${goalPct}%`;
    document.getElementById('dash-streak-badge').textContent = `🔥 ${userData.streak}-Day Streak`;
    document.getElementById('dash-freeze-badge').textContent = `🛡 ${userData.streakFreezes || 0} Freeze${(userData.streakFreezes || 0) === 1 ? '' : 's'}`;

    const win = getWeekWindowForDate(new Date(), userData.weekStartDay ?? 1);
    const validTrees = userData.sessions.filter(s => !s.withered);
    const treeMeta = window.JARVIS_FOREST.getTreeMeta(userData.selectedTreeId);

    document.getElementById('dash-blossom-ico').textContent = treeMeta.emoji;
    document.getElementById('dash-nurture-label').textContent = `Bonsai: ${treeMeta.name} • Tap to Switch Species`;
    document.getElementById('dash-forest-subtitle').textContent = `${validTrees.length} ${validTrees.length === 1 ? 'Tree' : 'Trees'} Nurtured`;
    document.getElementById('dash-tree-inspector').textContent = validTrees.length
      ? 'Click any potted bonsai on your island to inspect its focus session & note'
      : 'Complete a focus session to nurture your first Peach Blossom Bonsai';

    const groveMeta = window.JARVIS_FOREST.renderBonsaiIsland(
      document.getElementById('dash-bonsai-stage'),
      userData.sessions,
      (sess) => {
        const tm = window.JARVIS_FOREST.getTreeMeta(sess.treeId);
        const dt = new Date(sess.createdAt).toLocaleDateString();
        const notePart = sess.note ? ` • "${sess.note}"` : '';
        document.getElementById('dash-tree-inspector').textContent = `${tm.emoji} ${tm.name} • ${sess.subject} • ${sess.minutes}m (${dt})${notePart}`;
      },
      dashGrovePage
    );
    dashGrovePage = groveMeta.page;
    const dashPager = document.getElementById('dash-grove-pager');
    dashPager.classList.toggle('hidden', groveMeta.totalPages <= 1);
    if (groveMeta.totalPages > 1) {
      document.getElementById('dash-grove-label').textContent = `Grove ${groveMeta.page + 1} of ${groveMeta.totalPages} (Trees ${groveMeta.startNum}–${groveMeta.endNum})`;
      document.getElementById('dash-grove-prev').disabled = groveMeta.page === 0;
      document.getElementById('dash-grove-next').disabled = groveMeta.page >= groveMeta.totalPages - 1;
    }

    // Weekly Focus Analysis
    const weekSessions = getSessionsInWindow(userData, win);
    const totalWeekHrs = (weekSessions.reduce((s, x) => s + x.minutes, 0) / 60).toFixed(1);
    const chartData = aggregateHoursBySubject(userData, weekSessions);
    window.JARVIS_CHARTS.renderHorizontalBars(document.getElementById('dash-subject-bars'), chartData);
    window.JARVIS_CHARTS.renderZenDonut(document.getElementById('dash-donut-chart'), chartData);
    document.getElementById('dash-week-total-hrs').textContent = `${totalWeekHrs}h`;

    // Daily Intentions
    const doneCount = userData.tasks.filter(t => t.done).length;
    document.getElementById('dash-tasks-ratio').textContent = `${doneCount} of ${userData.tasks.length} Done`;
    const listEl = document.getElementById('dash-task-list');
    if (!userData.tasks.length) {
      listEl.innerHTML = `<div class="tiny-muted text-center" style="padding:26px 8px;">No daily intentions yet — click <strong>+ Add</strong> above to plan your study tasks.</div>`;
    } else {
      listEl.innerHTML = userData.tasks.slice(0, 4).map(t => `
        <div class="intention-row ${t.done ? 'done' : ''}">
          <div class="intention-left">
            <button type="button" class="zen-check-btn ${t.done ? 'checked' : ''}" data-toggle-task="${t.id}">${t.done ? '✓' : ''}</button>
            <span class="intention-title">${escapeHtml(t.title)}</span>
          </div>
          ${t.done ? `<span class="intention-xp">(+50 XP)</span>` : ''}
        </div>
      `).join('');
      listEl.querySelectorAll('[data-toggle-task]').forEach(btn => {
        btn.addEventListener('click', () => toggleTaskDone(btn.dataset.toggleTask));
      });
    }

    // Application Milestones
    const stepperStages = [
      { key: 'Wishlist', label: 'Wishlist' },
      { key: 'Applied', label: 'Applied' },
      { key: 'Coding Round', label: 'Coding' },
      { key: 'Interview', label: 'Interview' },
      { key: 'Offer', label: 'Offer' }
    ];
    document.getElementById('dash-milestones-stepper').innerHTML = stepperStages.map((st, idx) => {
      const cnt = userData.jobs.filter(j => j.status === st.key).length;
      const dotCls = cnt > 0 ? (idx < 3 ? 'filled-terra' : 'filled-sand') : '';
      return `<div class="milestone-step" title="${st.key}: ${cnt}"><div class="milestone-dot ${dotCls}">${cnt > 0 ? cnt : ''}</div><span class="milestone-label">${st.label}</span></div>`;
    }).join('');

    const recentJobsEl = document.getElementById('dash-recent-jobs');
    const recent = userData.jobs.slice(0, 2);
    if (!recent.length) {
      recentJobsEl.innerHTML = `<div class="tiny-muted text-center" style="grid-column:1/-1;padding:10px;">Add applications in Job Pipeline</div>`;
    } else {
      recentJobsEl.innerHTML = recent.map(j => {
        const ivBadge = getInterviewBadgeText(j.interviewAt);
        return `
          <div class="milestone-job-pill" data-jump="jobs" title="${escapeHtml(j.company)} — ${escapeHtml(j.role)} (${escapeHtml(j.status)})">
            ${escapeHtml(j.company)} — ${ivBadge ? ivBadge : escapeHtml(j.role)}
          </div>
        `;
      }).join('');
      recentJobsEl.querySelectorAll('[data-jump="jobs"]').forEach(c => c.addEventListener('click', () => switchView('jobs')));
    }

    syncNotificationUI();
    updateTimerDisplays();
  }

  // ===================== FOCUS TIMER + AUTO-BREAK + REFLECTION + SCRATCHPAD =====================
  function formatClock(totalSec) {
    const safe = Math.max(0, Math.floor(totalSec));
    const hrs = Math.floor(safe / 3600);
    const mins = Math.floor((safe % 3600) / 60);
    const secs = safe % 60;
    if (hrs > 0) return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function syncTimerFromClock() {
    if (!timerState.running) return;
    const now = Date.now();
    if (timerState.mode === 'pomodoro' || timerState.mode === 'break') {
      if (!timerState.endTimestamp) timerState.endTimestamp = now + timerState.remainingSeconds * 1000;
      const leftMs = timerState.endTimestamp - now;
      timerState.remainingSeconds = Math.max(0, Math.ceil(leftMs / 1000));
      if (leftMs <= 0) {
        if (timerState.mode === 'break') completeBreakSession();
        else completeFocusSession();
        return;
      }
    } else {
      if (!timerState.startTimestamp) timerState.startTimestamp = now - timerState.elapsedSeconds * 1000;
      timerState.elapsedSeconds = Math.max(0, Math.floor((now - timerState.startTimestamp) / 1000));
    }
    updateTimerDisplays();
  }

  function updateTimerDisplays() {
    const subj = timerState.mode === 'break' ? 'Zen Break ☕' : (timerState.subject || (userData && userData.subjects[0]?.name) || 'Data Structures');
    const treeId = (userData && userData.selectedTreeId) || 'peach-blossom';

    const displaySecs = (timerState.mode === 'pomodoro' || timerState.mode === 'break') ? timerState.remainingSeconds : timerState.elapsedSeconds;
    const text = formatClock(displaySecs);
    const progress = (timerState.mode === 'pomodoro' || timerState.mode === 'break')
      ? Math.max(0, Math.min(1, 1 - timerState.remainingSeconds / Math.max(1, timerState.totalSeconds)))
      : ((timerState.elapsedSeconds % 1500) / 1500);

    const visualProgress = (!timerState.running && progress === 0) ? 0.58 : progress;
    const offset = RING_CIRCUMFERENCE * (1 - visualProgress);

    document.getElementById('dash-timer-display').textContent = text;
    document.getElementById('full-timer-display').textContent = text;
    document.getElementById('dash-timer-subject-label').textContent = subj;
    document.getElementById('dash-ring-progress').style.strokeDashoffset = offset.toFixed(1);
    document.getElementById('full-ring-progress').style.strokeDashoffset = offset.toFixed(1);

    const stageIdx = Math.min(3, Math.floor(progress * 3.99));
    const stageLabels = ['Stage 1 • Sprouting Seed', 'Stage 2 • Young Sapling', 'Stage 3 • Forming Branches', 'Stage 4 • Blooming Bonsai'];
    const stageLabel = timerState.mode === 'break' ? '☕ Relax, stretch & hydrate' : stageLabels[stageIdx];
    document.getElementById('dash-stage-caption').textContent = stageLabel;
    document.getElementById('full-timer-stage-label').textContent = stageLabel;

    const seedlingSvg = window.JARVIS_FOREST.renderSeedlingStageSVG(timerState.mode === 'break' ? 3 : stageIdx, treeId);
    document.getElementById('dash-seedling-slot').innerHTML = seedlingSvg;
    document.getElementById('full-seedling-slot').innerHTML = seedlingSvg;

    document.getElementById('dash-start-btn').textContent = timerState.running ? '● Running...' : (timerState.mode === 'break' ? '▶ Start Break' : '▶ Start Focus');
    document.getElementById('full-start-btn').textContent = timerState.mode === 'break' ? '▶ Start Break' : '▶ Start Focus';
    document.getElementById('full-start-btn').classList.toggle('hidden', timerState.running);
    document.getElementById('full-pause-btn').classList.toggle('hidden', !timerState.running);
    document.getElementById('full-finish-sw-btn').classList.toggle('hidden', !(timerState.mode === 'stopwatch' && timerState.elapsedSeconds >= 60));

    const minsNow = Math.round(timerState.totalSeconds / 60);
    document.querySelectorAll('.mini-dur-pill').forEach(b => b.classList.toggle('active', timerState.mode === 'pomodoro' && Number(b.dataset.dashMins) === minsNow));
    document.querySelectorAll('.preset-pill[data-mins]').forEach(b => b.classList.toggle('active', timerState.mode === 'pomodoro' && Number(b.dataset.mins) === minsNow));
    document.querySelectorAll('.preset-pill[data-break-mins]').forEach(b => b.classList.toggle('active', timerState.mode === 'break' && Number(b.dataset.breakMins) === minsNow));

    document.title = timerState.running ? `${text} • ${subj} — JARVIS` : DEFAULT_TITLE;
  }

  function ensureTickerRunning() {
    clearInterval(timerState.tickId);
    timerState.tickId = setInterval(syncTimerFromClock, 250);
  }

  function startFocusTimer() {
    if (timerState.running) return;
    const now = Date.now();
    timerState.running = true;
    if (timerState.mode === 'pomodoro' || timerState.mode === 'break') {
      if (timerState.remainingSeconds <= 0) timerState.remainingSeconds = timerState.totalSeconds;
      timerState.endTimestamp = now + timerState.remainingSeconds * 1000;
      timerState.startTimestamp = null;
    } else {
      timerState.startTimestamp = now - timerState.elapsedSeconds * 1000;
      timerState.endTimestamp = null;
    }
    saveTimerState();
    acquireWakeLock();
    renderHeader();
    updateTimerDisplays();
    ensureTickerRunning();
  }

  function pauseFocusTimer() {
    if (!timerState.running) return;
    syncTimerFromClock();
    timerState.running = false;
    timerState.endTimestamp = null;
    timerState.startTimestamp = null;
    clearInterval(timerState.tickId);
    releaseWakeLock();
    saveTimerState();
    renderHeader();
    updateTimerDisplays();
  }

  function performResetTimer(witherIfRunning) {
    const wasRunning = timerState.running;
    const wasFocus = timerState.mode !== 'break';
    timerState.running = false;
    timerState.endTimestamp = null;
    timerState.startTimestamp = null;
    clearInterval(timerState.tickId);
    releaseWakeLock();

    if (wasRunning && witherIfRunning && wasFocus && userData) {
      userData.sessions.unshift({
        id: uid('sess'),
        subject: timerState.subject || userData.subjects[0]?.name || 'General',
        treeId: userData.selectedTreeId,
        minutes: 0,
        withered: true,
        createdAt: new Date().toISOString()
      });
      saveUserData();
      showToast('🍂 Session reset early. Ready whenever you want to begin again.');
    }
    timerState.remainingSeconds = timerState.totalSeconds;
    timerState.elapsedSeconds = 0;
    saveTimerState();
    renderHeader();
    updateTimerDisplays();
    renderDashboard();
  }

  function requestResetTimer() {
    if (timerState.running && timerState.mode !== 'break') {
      openConfirmModal(
        'Stop Active Focus Session?',
        'Your bonsai is still growing! Stopping early will reset the timer and record an interrupted session.',
        () => performResetTimer(true),
        'Stop & Reset'
      );
    } else {
      performResetTimer(false);
    }
  }

  function completeBreakSession() {
    timerState.running = false;
    timerState.endTimestamp = null;
    clearInterval(timerState.tickId);
    releaseWakeLock();
    window.JARVIS_AUDIO.playSuccessChime();
    fireCompletionNotification('☕ Zen Break Complete!', 'Refreshed and ready for your next focus sprint.');
    // Switch smoothly back to 25m Pomodoro
    timerState.mode = 'pomodoro';
    timerState.totalSeconds = 25 * 60;
    timerState.remainingSeconds = 25 * 60;
    saveTimerState();
    populateTimerSelects();
    renderHeader();
    updateTimerDisplays();
    showToast('☕ Break finished! Ready for your next focus block.');
  }

  function startZenBreak(mins) {
    pauseFocusTimer();
    timerState.mode = 'break';
    timerState.totalSeconds = mins * 60;
    timerState.remainingSeconds = mins * 60;
    saveTimerState();
    populateTimerSelects();
    startFocusTimer();
    showToast(`☕ Started ${mins}-minute Zen Break!`);
  }

  function completeFocusSession() {
    timerState.running = false;
    timerState.endTimestamp = null;
    timerState.startTimestamp = null;
    clearInterval(timerState.tickId);
    releaseWakeLock();

    if (!userData) return;
    const subj = timerState.subject || userData.subjects[0]?.name || 'Data Structures';
    const loggedMins = timerState.mode === 'pomodoro'
      ? Math.max(1, Math.round(timerState.totalSeconds / 60))
      : Math.max(1, Math.round(timerState.elapsedSeconds / 60));
    const treeMeta = window.JARVIS_FOREST.getTreeMeta(userData.selectedTreeId);
    const newSessId = uid('sess');

    userData.sessions.unshift({
      id: newSessId,
      subject: subj,
      treeId: userData.selectedTreeId,
      minutes: loggedMins,
      withered: false,
      note: '',
      createdAt: new Date().toISOString()
    });
    lastCompletedSessionId = newSessId;

    if (timerState.linkedTaskId) {
      const task = userData.tasks.find(t => t.id === timerState.linkedTaskId);
      if (task && !task.done) {
        task.done = true;
        task.completedAt = Date.now();
        task.xpAwarded = true;
      }
      timerState.linkedTaskId = '';
    }

    timerState.remainingSeconds = timerState.totalSeconds;
    timerState.elapsedSeconds = 0;
    dashGrovePage = 0;
    fullGrovePage = 0;
    saveTimerState();
    window.JARVIS_AUDIO.playSuccessChime();
    launchConfetti();
    fireCompletionNotification(`${treeMeta.emoji} ${treeMeta.name} Ready!`, `${loggedMins}m of ${subj} completed! Bonsai nurtured.`);
    const earnedXP = Math.max(15, Math.min(500, Math.round(loggedMins * 4)));
    const earnedCoins = Math.max(5, Math.min(180, Math.round(loggedMins * 1.4)));
    grantXP(earnedXP, earnedCoins, `🌸 Nurtured a Bonsai for ${subj} (${loggedMins}m)`);
    renderAll();

    // Open Reflection + Auto-Break Zen Modal
    document.getElementById('reflection-summary-text').textContent =
      `${treeMeta.emoji} ${treeMeta.name} planted for ${loggedMins} mins of ${subj}! Want to save a quick 1-line note or take a short Zen break?`;
    document.getElementById('reflection-note-input').value = '';
    document.getElementById('reflection-modal').classList.remove('hidden');
  }

  function saveReflectionAndClose(breakMins) {
    if (userData && lastCompletedSessionId) {
      const note = document.getElementById('reflection-note-input').value.trim();
      if (note) {
        const sess = userData.sessions.find(s => s.id === lastCompletedSessionId);
        if (sess) {
          sess.note = note;
          saveUserData();
          renderForestView();
          renderDashboard();
        }
      }
    }
    lastCompletedSessionId = null;
    document.getElementById('reflection-modal').classList.add('hidden');
    if (breakMins) startZenBreak(breakMins);
  }

  function formatPresetLabel(mins) {
    if (mins >= 60 && mins % 60 === 0) return `${mins / 60}h`;
    if (mins > 60) return `${Math.floor(mins / 60)}h ${mins % 60}m`;
    return `${mins}m`;
  }

  function setTimerDurationMinutes(mins, targetMode) {
    const cleanMins = Math.max(1, Math.min(240, Math.round(Number(mins) || 25)));
    const modeToUse = targetMode === 'break' ? 'break' : 'pomodoro';
    const apply = () => {
      pauseFocusTimer();
      timerState.mode = modeToUse;
      timerState.totalSeconds = cleanMins * 60;
      timerState.remainingSeconds = cleanMins * 60;
      saveTimerState();
      populateTimerSelects();
      updateTimerDisplays();
    };
    if (timerState.running) {
      const lbl = formatPresetLabel(cleanMins);
      openConfirmModal(
        `Switch Timer to ${lbl}?`,
        'Switching duration will pause and reset your currently running session.',
        apply,
        `Switch to ${lbl}`
      );
    } else {
      apply();
    }
  }

  function parseCustomHoursMinutes(hrsInputId, minsInputId, maxTotalMins) {
    const rawH = document.getElementById(hrsInputId)?.value;
    const rawM = document.getElementById(minsInputId)?.value;
    const h = Math.max(0, Math.floor(Number(rawH) || 0));
    const m = Math.max(0, Math.floor(Number(rawM) || 0));
    const total = h * 60 + m;
    if (total < 1) {
      showToast('Please enter at least 1 minute for your custom timer.');
      return null;
    }
    if (total > maxTotalMins) {
      showToast(`Maximum allowed duration is ${maxTotalMins} minutes (${formatPresetLabel(maxTotalMins)}).`);
      return null;
    }
    return total;
  }

  function addCustomTimerPreset(mins, isBreak) {
    if (!userData) return;
    if (isBreak) {
      const defaults = DEFAULT_BREAK_MINS;
      if (!defaults.includes(mins) && !userData.customBreakPresets.includes(mins)) {
        userData.customBreakPresets.push(mins);
        userData.customBreakPresets.sort((a, b) => a - b);
        saveUserData();
        showToast(`☕ Saved ${formatPresetLabel(mins)} Break preset!`);
      } else {
        showToast(`${formatPresetLabel(mins)} Break preset is already available.`);
      }
      setTimerDurationMinutes(mins, 'break');
    } else {
      const defaults = DEFAULT_STUDIO_FOCUS_MINS;
      if (!defaults.includes(mins) && !userData.customFocusPresets.includes(mins)) {
        userData.customFocusPresets.push(mins);
        userData.customFocusPresets.sort((a, b) => a - b);
        saveUserData();
        showToast(`⏱ Saved ${formatPresetLabel(mins)} custom timer preset!`);
      } else {
        showToast(`${formatPresetLabel(mins)} timer is already in your presets.`);
      }
      setTimerDurationMinutes(mins, 'pomodoro');
    }
  }

  function removeCustomTimerPreset(mins, isBreak) {
    if (!userData) return;
    if (isBreak) {
      userData.customBreakPresets = userData.customBreakPresets.filter(x => x !== mins);
    } else {
      userData.customFocusPresets = userData.customFocusPresets.filter(x => x !== mins);
    }
    saveUserData();
    renderDurationPresets();
    updateTimerDisplays();
    showToast(`Removed ${formatPresetLabel(mins)} custom preset.`);
  }

  function renderDurationPresets() {
    if (!userData) return;
    const customFocus = userData.customFocusPresets || [];
    const customBreaks = userData.customBreakPresets || [];
    const minsNow = Math.round(timerState.totalSeconds / 60);

    // 1. Dashboard Zen Focus Timer presets + "+ Custom" toggle pill
    const dashWrap = document.getElementById('dash-duration-presets');
    if (dashWrap) {
      const dashList = Array.from(new Set([...DEFAULT_DASH_FOCUS_MINS, ...customFocus])).sort((a, b) => a - b);
      const customBarOpen = !document.getElementById('dash-custom-timer-form')?.classList.contains('hidden');
      dashWrap.innerHTML = dashList.map(m => {
        const isCustom = !DEFAULT_DASH_FOCUS_MINS.includes(m);
        const active = timerState.mode === 'pomodoro' && minsNow === m;
        return `
          <button type="button" class="mini-dur-pill ${active ? 'active' : ''}" data-dash-mins="${m}">
            ${formatPresetLabel(m)}${isCustom ? `<span class="preset-del-x" data-del-focus-preset="${m}" title="Remove custom timer">×</span>` : ''}
          </button>
        `;
      }).join('') + `
        <button type="button" id="dash-toggle-custom-btn" class="mini-dur-pill custom-toggle-pill ${customBarOpen ? 'active' : ''}" title="Set or add custom focus timer">+ Custom</button>
      `;

      dashWrap.querySelectorAll('.mini-dur-pill[data-dash-mins]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          if (e.target.closest('[data-del-focus-preset]')) return;
          setTimerDurationMinutes(Number(btn.dataset.dashMins), 'pomodoro');
        });
      });
      dashWrap.querySelectorAll('[data-del-focus-preset]').forEach(xBtn => {
        xBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          removeCustomTimerPreset(Number(xBtn.dataset.delFocusPreset), false);
        });
      });
      const toggleBtn = document.getElementById('dash-toggle-custom-btn');
      if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
          const form = document.getElementById('dash-custom-timer-form');
          const willOpen = form.classList.contains('hidden');
          form.classList.toggle('hidden', !willOpen);
          toggleBtn.classList.toggle('active', willOpen);
          if (willOpen) {
            const curM = Math.round(timerState.totalSeconds / 60);
            document.getElementById('dash-custom-hrs').value = Math.floor(curM / 60) || '';
            document.getElementById('dash-custom-mins').value = curM % 60 || (curM < 60 ? curM : 0);
            setTimeout(() => document.getElementById('dash-custom-mins').focus(), 40);
          }
        });
      }
    }

    // 2. Zen Focus Studio Pomodoro presets
    const studioWrap = document.getElementById('duration-presets');
    if (studioWrap) {
      const studioList = Array.from(new Set([...DEFAULT_STUDIO_FOCUS_MINS, ...customFocus])).sort((a, b) => a - b);
      studioWrap.innerHTML = studioList.map(m => {
        const isCustom = !DEFAULT_STUDIO_FOCUS_MINS.includes(m);
        const active = timerState.mode === 'pomodoro' && minsNow === m;
        return `
          <button type="button" class="preset-pill ${active ? 'active' : ''}" data-mins="${m}">
            ${formatPresetLabel(m)}${isCustom ? `<span class="preset-del-x" data-del-focus-preset="${m}" title="Remove custom preset">×</span>` : ''}
          </button>
        `;
      }).join('');

      studioWrap.querySelectorAll('.preset-pill[data-mins]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          if (e.target.closest('[data-del-focus-preset]')) return;
          setTimerDurationMinutes(Number(btn.dataset.mins), 'pomodoro');
        });
      });
      studioWrap.querySelectorAll('[data-del-focus-preset]').forEach(xBtn => {
        xBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          removeCustomTimerPreset(Number(xBtn.dataset.delFocusPreset), false);
        });
      });
    }

    // 3. Zen Focus Studio Break presets
    const breakWrap = document.getElementById('break-presets');
    if (breakWrap) {
      const breakList = Array.from(new Set([...DEFAULT_BREAK_MINS, ...customBreaks])).sort((a, b) => a - b);
      const breakLabels = { 5: '5m Zen Break', 10: '10m Stretch', 15: '15m Recharge' };
      breakWrap.innerHTML = breakList.map(m => {
        const isCustom = !DEFAULT_BREAK_MINS.includes(m);
        const active = timerState.mode === 'break' && minsNow === m;
        const lbl = breakLabels[m] || `${formatPresetLabel(m)} Break`;
        return `
          <button type="button" class="preset-pill ${active ? 'active' : ''}" data-break-mins="${m}">
            ${lbl}${isCustom ? `<span class="preset-del-x" data-del-break-preset="${m}" title="Remove custom break">×</span>` : ''}
          </button>
        `;
      }).join('');

      breakWrap.querySelectorAll('.preset-pill[data-break-mins]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          if (e.target.closest('[data-del-break-preset]')) return;
          setTimerDurationMinutes(Number(btn.dataset.breakMins), 'break');
        });
      });
      breakWrap.querySelectorAll('[data-del-break-preset]').forEach(xBtn => {
        xBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          removeCustomTimerPreset(Number(xBtn.dataset.delBreakPreset), true);
        });
      });
    }

    // Show/hide Studio Custom Timer bar depending on mode (visible in Pomodoro & Break, hidden in Stopwatch)
    const studioForm = document.getElementById('studio-custom-timer-form');
    const studioLbl = document.getElementById('studio-custom-label');
    if (studioForm) {
      studioForm.classList.toggle('hidden', timerState.mode === 'stopwatch');
      if (studioLbl) {
        studioLbl.textContent = timerState.mode === 'break' ? 'Custom Break:' : 'Custom Focus:';
      }
    }
  }

  function populateTimerSelects() {
    if (!userData) return;
    const optionsHtml = userData.subjects.map(s => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)}</option>`).join('');
    const subjSel = document.getElementById('timer-subject-select');
    const dashSubjSel = document.getElementById('dash-subject-select');
    subjSel.innerHTML = optionsHtml;
    dashSubjSel.innerHTML = optionsHtml;

    if (timerState.subject && userData.subjects.some(s => s.name === timerState.subject)) {
      subjSel.value = timerState.subject;
      dashSubjSel.value = timerState.subject;
    } else if (userData.subjects[0]) {
      timerState.subject = userData.subjects[0].name;
      subjSel.value = timerState.subject;
      dashSubjSel.value = timerState.subject;
    }

    document.getElementById('timer-tree-select').innerHTML = window.JARVIS_TREES
      .filter(t => userData.ownedTrees.includes(t.id))
      .map(t => `<option value="${t.id}" ${t.id === userData.selectedTreeId ? 'selected' : ''}>${t.emoji} ${t.name}</option>`).join('');

    const pending = userData.tasks.filter(t => !t.done);
    document.getElementById('timer-task-link').innerHTML = `<option value="">— No Linked Task —</option>` +
      pending.map(t => `<option value="${t.id}" ${t.id === timerState.linkedTaskId ? 'selected' : ''}>${escapeHtml(t.title)}</option>`).join('');

    document.getElementById('deep-focus-toggle').checked = Boolean(userData.strictTabLock);
    document.getElementById('focus-scratchpad').value = userData.scratchpad || '';
    syncNotificationUI();

    const lvl = calcLevelInfo(userData.xp).level;
    const hypToggle = document.getElementById('hyperbolic-toggle');
    hypToggle.disabled = lvl < 5;
    hypToggle.checked = userData.hyperbolicActive && lvl >= 5;
    document.getElementById('hyperbolic-lock-note').textContent = lvl >= 5
      ? 'Unlocked! Earn 2x Power Level XP on every session.'
      : `Unlocks at Level 5 (Current: Level ${lvl})`;

    document.querySelectorAll('.mode-btn[data-timer-mode]').forEach(b => b.classList.toggle('active', b.dataset.timerMode === timerState.mode));
    document.getElementById('duration-presets').classList.toggle('hidden', timerState.mode !== 'pomodoro');
    document.getElementById('break-presets').classList.toggle('hidden', timerState.mode !== 'break');
    renderDurationPresets();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (timerState.running && timerState.mode !== 'break' && userData && userData.strictTabLock) performResetTimer(true);
    } else if (userData) {
      syncTimerFromClock();
      syncWeeklyRollover();
      if (timerState.running) acquireWakeLock();
    }
  });
  window.addEventListener('focus', () => { if (userData) { syncTimerFromClock(); syncWeeklyRollover(); } });
  window.addEventListener('pageshow', () => { if (userData) syncTimerFromClock(); });

  // ===================== PREP VAULT: FLASHCARDS & LEVEL 1-7 CODING TRACKER =====================
  function getAllFlashcards() {
    const builtIn = window.JARVIS_FLASHCARDS || [];
    const custom = (userData && userData.customFlashcards) || [];
    return [...custom, ...builtIn];
  }

  function getFilteredFlashcards() {
    const filter = document.getElementById('fc-category-filter').value || 'all';
    const all = getAllFlashcards();
    if (filter === 'all') return all;
    if (filter === 'revise') {
      return all.filter(c => userData && userData.fcStatus[c.id]?.state === 'revise');
    }
    return all.filter(c => c.cat === filter);
  }

  function renderFlashcardsSubTab() {
    if (!userData) return;
    const all = getAllFlashcards();
    const masteredAll = all.filter(c => userData.fcStatus[c.id]?.state === 'gotit').length;
    document.getElementById('fc-progress-badge').textContent = `${masteredAll} / ${all.length} Mastered`;

    const list = getFilteredFlashcards();
    const box = document.getElementById('flashcard-box');
    const ansPanel = document.getElementById('fc-answer-panel');
    const flipHint = document.getElementById('fc-flip-hint');

    if (!list.length) {
      document.getElementById('fc-cat-pill').textContent = 'Empty Queue';
      document.getElementById('fc-counter').textContent = '0 cards';
      document.getElementById('fc-question-text').textContent = 'No cards in this filter yet! Switch to All Categories or add a custom card.';
      ansPanel.classList.add('hidden');
      flipHint.textContent = '';
    } else {
      if (fcCurrentIndex >= list.length) fcCurrentIndex = 0;
      if (fcCurrentIndex < 0) fcCurrentIndex = list.length - 1;
      const card = list[fcCurrentIndex];
      const st = userData.fcStatus[card.id]?.state;
      document.getElementById('fc-cat-pill').textContent = `${card.cat}${st === 'gotit' ? ' • ✓ Mastered' : st === 'revise' ? ' • ↻ Revise' : ''}`;
      document.getElementById('fc-counter').textContent = `Card ${fcCurrentIndex + 1} of ${list.length}`;
      document.getElementById('fc-question-text').textContent = card.q;
      document.getElementById('fc-answer-text').textContent = card.a;
      ansPanel.classList.toggle('hidden', !fcFlipped);
      flipHint.textContent = fcFlipped ? 'Tap card to hide answer ↑' : 'Tap card to reveal answer ↓';
    }

    // Mastery bars by category
    const cats = ['Core Java & OOPs', 'Spring & Spring Boot', 'Aptitude Shortcuts', 'System Design & SQL'];
    const colors = ['#D48E7A', '#929EB3', '#A897A6', '#B7A48F'];
    const barsEl = document.getElementById('fc-mastery-bars');
    barsEl.innerHTML = cats.map((cat, idx) => {
      const catCards = all.filter(c => c.cat === cat);
      if (!catCards.length) return '';
      const done = catCards.filter(c => userData.fcStatus[c.id]?.state === 'gotit').length;
      const pct = Math.round((done / catCards.length) * 100);
      return `
        <div class="zen-hbar-item">
          <div class="zen-hbar-head">
            <span class="zen-hbar-name">${escapeHtml(cat)}</span>
            <span class="zen-hbar-val">${done}/${catCards.length} (${pct}%)</span>
          </div>
          <div class="zen-hbar-track">
            <div class="zen-hbar-fill" style="width:${pct}%;background:${colors[idx % colors.length]};"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  function getAllCodingProblems() {
    const builtIn = window.JARVIS_CODING_BANK || [];
    const custom = (userData && userData.customCoding) || [];
    return [...custom, ...builtIn];
  }

  function renderCodingSubTab() {
    if (!userData) return;
    const all = getAllCodingProblems();
    const solvedTotal = all.filter(p => userData.codingProgress[p.id]?.done).length;
    const pctTotal = all.length ? Math.round((solvedTotal / all.length) * 100) : 0;

    document.getElementById('coding-overall-text').textContent = `${solvedTotal} / ${all.length} Problems Solved (${pctTotal}%) • +20 XP per problem`;
    document.getElementById('coding-overall-bar').style.width = `${pctTotal}%`;

    // Level 1-7 Filter Pills
    const pillsEl = document.getElementById('coding-level-pills');
    let pillsHtml = `<button type="button" class="level-filter-pill ${activeCodingLevel === 'all' ? 'active' : ''}" data-clvl="all">All (${solvedTotal}/${all.length})</button>`;
    for (let lv = 1; lv <= 7; lv++) {
      const lvlList = all.filter(p => Number(p.level) === lv);
      const lvlDone = lvlList.filter(p => userData.codingProgress[p.id]?.done).length;
      pillsHtml += `<button type="button" class="level-filter-pill ${String(activeCodingLevel) === String(lv) ? 'active' : ''}" data-clvl="${lv}">L${lv} (${lvlDone}/${lvlList.length})</button>`;
    }
    pillsEl.innerHTML = pillsHtml;
    pillsEl.querySelectorAll('[data-clvl]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCodingLevel = btn.dataset.clvl;
        renderCodingSubTab();
      });
    });

    const query = (document.getElementById('coding-search-input').value || '').trim().toLowerCase();
    const filtered = all.filter(p => {
      const lvlMatch = activeCodingLevel === 'all' || String(p.level) === String(activeCodingLevel);
      const qMatch = !query || p.title.toLowerCase().includes(query) || p.topic.toLowerCase().includes(query);
      return lvlMatch && qMatch;
    });

    document.getElementById('coding-list-heading').textContent = activeCodingLevel === 'all'
      ? `All Coding Problems (${filtered.length})`
      : `${window.JARVIS_LEVEL_NAMES[activeCodingLevel] || 'Level ' + activeCodingLevel} (${filtered.length})`;

    const listEl = document.getElementById('coding-problems-list');
    if (!filtered.length) {
      listEl.innerHTML = `<div class="tiny-muted text-center" style="padding:20px;">No coding problems match your filter.</div>`;
      return;
    }

    listEl.innerHTML = filtered.map(p => {
      const prog = userData.codingProgress[p.id] || {};
      const done = Boolean(prog.done);
      const note = prog.note || '';
      const isCustom = String(p.id).startsWith('cust_');
      return `
        <div class="task-row-full" style="align-items:flex-start;">
          <div style="flex:1;min-width:220px;">
            <div class="intention-left">
              <button type="button" class="zen-check-btn ${done ? 'checked' : ''}" data-toggle-code="${p.id}">${done ? '✓' : ''}</button>
              <div>
                <strong style="${done ? 'text-decoration:line-through;opacity:0.72;' : ''}">${escapeHtml(p.title)}</strong>
                <div class="tiny-muted">Level ${p.level} • ${escapeHtml(p.topic)}</div>
              </div>
            </div>
            ${note ? `<div class="coding-note-preview">💡 ${escapeHtml(note)}</div>` : ''}
          </div>
          <div class="btn-row" style="gap:6px;">
            <button type="button" class="zen-mini-pill" data-note-code="${p.id}">${note ? '✎ Edit Note' : '+ Logic Note'}</button>
            ${isCustom ? `<button type="button" class="icon-action-btn del" data-del-code="${p.id}" title="Delete">✕</button>` : ''}
          </div>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('[data-toggle-code]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.toggleCode;
        const cur = userData.codingProgress[pid] || { done: false, xpAwarded: false, note: '' };
        cur.done = !cur.done;
        if (cur.done && !cur.xpAwarded) {
          cur.xpAwarded = true;
          userData.codingProgress[pid] = cur;
          saveUserData();
          grantXP(20, 8, '💻 Coding Problem Solved!');
        } else {
          userData.codingProgress[pid] = cur;
          saveUserData();
        }
        renderCodingSubTab();
        renderHeader();
      });
    });

    listEl.querySelectorAll('[data-note-code]').forEach(btn => {
      btn.addEventListener('click', () => openEditModal('codingNote', btn.dataset.noteCode));
    });

    listEl.querySelectorAll('[data-del-code]').forEach(btn => {
      btn.addEventListener('click', () => {
        userData.customCoding = userData.customCoding.filter(c => c.id !== btn.dataset.delCode);
        saveUserData();
        renderCodingSubTab();
      });
    });
  }

  function renderPrepVaultView() {
    renderFlashcardsSubTab();
    renderCodingSubTab();
  }

  // ===================== OFFLINE STUDY LOGGER & EDIT MODAL =====================
  function openOfflineLogModal() {
    if (!userData) return;
    document.getElementById('offline-subject').innerHTML = userData.subjects.map(s => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)}</option>`).join('');
    document.getElementById('offline-tree').innerHTML = window.JARVIS_TREES
      .filter(t => userData.ownedTrees.includes(t.id))
      .map(t => `<option value="${t.id}" ${t.id === userData.selectedTreeId ? 'selected' : ''}>${t.emoji} ${t.name}</option>`).join('');
    document.getElementById('offline-mins').value = 30;
    document.getElementById('offline-date').value = formatDateKey(new Date());
    document.getElementById('offline-note').value = '';
    document.getElementById('offline-log-modal').classList.remove('hidden');
  }
  function closeOfflineLogModal() { document.getElementById('offline-log-modal').classList.add('hidden'); }

  function openEditModal(type, id) {
    if (!userData) return;
    const fieldsEl = document.getElementById('edit-modal-fields');
    const titleEl = document.getElementById('edit-modal-title');
    activeEditContext = { type, id };

    if (type === 'project') {
      const p = userData.projects.find(x => x.id === id);
      if (!p) return;
      titleEl.textContent = 'Edit CV Project';
      fieldsEl.innerHTML = `
        <div class="field-group"><label>Project Title</label><input type="text" id="ed-proj-title" value="${escapeHtml(p.title)}" required /></div>
        <div class="field-group"><label>Tech Stack</label><input type="text" id="ed-proj-stack" value="${escapeHtml(p.stack)}" required /></div>
        <div class="field-group"><label>GitHub / Live URL</label><input type="url" id="ed-proj-repo" value="${escapeHtml(p.repo || '')}" placeholder="https://github.com/..." /></div>
        <div class="field-group"><label>CV Bullet Impact</label><textarea id="ed-proj-impact" rows="3">${escapeHtml(p.impact || '')}</textarea></div>
      `;
    } else if (type === 'task') {
      const t = userData.tasks.find(x => x.id === id);
      if (!t) return;
      titleEl.textContent = 'Edit Daily Intention';
      fieldsEl.innerHTML = `
        <div class="field-group"><label>Task Title</label><input type="text" id="ed-task-title" value="${escapeHtml(t.title)}" required /></div>
        <div class="field-group"><label>Subject</label>
          <select id="ed-task-subject">${userData.subjects.map(s => `<option value="${escapeHtml(s.name)}" ${s.name === t.subject ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}</select>
        </div>
        <div class="two-field-row">
          <div class="field-group"><label>Priority</label>
            <select id="ed-task-prio">${['High', 'Medium', 'Low'].map(pr => `<option value="${pr}" ${pr === t.priority ? 'selected' : ''}>${pr}</option>`).join('')}</select>
          </div>
          <div class="field-group"><label>Est. Minutes</label><input type="number" id="ed-task-mins" min="5" max="180" value="${t.estMins}" required /></div>
        </div>
      `;
    } else if (type === 'job') {
      const j = userData.jobs.find(x => x.id === id);
      if (!j) return;
      titleEl.textContent = 'Edit Application & Interview CRM';
      fieldsEl.innerHTML = `
        <div class="two-field-row">
          <div class="field-group"><label>Company</label><input type="text" id="ed-job-company" value="${escapeHtml(j.company)}" required /></div>
          <div class="field-group"><label>Role</label><input type="text" id="ed-job-role" value="${escapeHtml(j.role)}" required /></div>
        </div>
        <div class="two-field-row">
          <div class="field-group"><label>Pipeline Stage</label>
            <select id="ed-job-status">${JOB_STAGES.map(st => `<option value="${st}" ${st === j.status ? 'selected' : ''}>${st}</option>`).join('')}</select>
          </div>
          <div class="field-group"><label>CTC / Location</label><input type="text" id="ed-job-pkg" value="${escapeHtml(j.package || '')}" /></div>
        </div>
        <div class="two-field-row">
          <div class="field-group"><label>Interview Date & Time</label><input type="datetime-local" id="ed-job-iv" value="${escapeHtml(j.interviewAt || '')}" /></div>
          <div class="field-group"><label>Follow-up Date</label><input type="date" id="ed-job-fu" value="${escapeHtml(j.followUpDate || '')}" /></div>
        </div>
        <div class="field-group"><label>Resume Version Used</label><input type="text" id="ed-job-res" value="${escapeHtml(j.resumeVer || '')}" placeholder="e.g., Java_Backend_v3.pdf" /></div>
        <div class="field-group"><label>Interview Round Notes</label><textarea id="ed-job-notes" rows="3" placeholder="Questions asked, recruiter name, feedback...">${escapeHtml(j.notes || '')}</textarea></div>
      `;
    } else if (type === 'codingNote') {
      const cp = getAllCodingProblems().find(x => x.id === id);
      if (!cp) return;
      const curNote = userData.codingProgress[id]?.note || '';
      titleEl.textContent = 'Logic / Hint Note';
      fieldsEl.innerHTML = `
        <p class="tiny-muted mb-12"><strong>${escapeHtml(cp.title)}</strong></p>
        <div class="field-group"><label>Your Approach / Time Complexity / Key Trick</label>
          <textarea id="ed-code-note" rows="4" placeholder="e.g., Use HashMap for O(n) lookup, watch out for empty array edge case...">${escapeHtml(curNote)}</textarea>
        </div>
      `;
    }
    document.getElementById('edit-modal').classList.remove('hidden');
  }
  function closeEditModal() { document.getElementById('edit-modal').classList.add('hidden'); activeEditContext = null; }

  // ===================== BOX BREATHING =====================
  function openBreathingModal() {
    const modal = document.getElementById('breathing-modal');
    const circle = document.getElementById('breathe-circle');
    const phaseEl = document.getElementById('breathe-phase-text');
    const countEl = document.getElementById('breathe-count');
    modal.classList.remove('hidden');
    const phases = [{ label: 'Inhale', expand: true }, { label: 'Hold', expand: true }, { label: 'Exhale', expand: false }, { label: 'Hold', expand: false }];
    let phaseIdx = 0, sec = 4;
    function tick() {
      const p = phases[phaseIdx];
      phaseEl.textContent = p.label; countEl.textContent = sec;
      circle.classList.toggle('expand', p.expand);
      sec--; if (sec <= 0) { sec = 4; phaseIdx = (phaseIdx + 1) % phases.length; }
    }
    tick(); clearInterval(breatheInterval); breatheInterval = setInterval(tick, 1000);
  }
  function closeBreathingModal() { document.getElementById('breathing-modal').classList.add('hidden'); clearInterval(breatheInterval); }

  // ===================== FOREST GARDEN & HISTORY =====================
  function deleteSessionById(sessionId) {
    if (!userData) return;
    userData.sessions = userData.sessions.filter(s => s.id !== sessionId);
    userData.streak = computeRealStreak(userData);
    saveUserData();
    renderAll();
    showToast('Removed session from Forest Garden.');
  }

  function renderForestView() {
    if (!userData) return;
    const period = document.getElementById('forest-period-filter').value;
    const now = new Date();
    const curWin = getWeekWindowForDate(now, userData.weekStartDay ?? 1);
    let list = userData.sessions;
    if (period === 'today') list = userData.sessions.filter(s => new Date(s.createdAt).toDateString() === now.toDateString());
    else if (period === 'week') list = getSessionsInWindow(userData, curWin);

    const healthyCount = list.filter(s => !s.withered).length;
    const totalHrs = (list.reduce((sum, s) => sum + (s.withered ? 0 : s.minutes), 0) / 60).toFixed(1);
    document.getElementById('forest-ground-stats').textContent = `${healthyCount} bonsai trees nurtured • ${totalHrs} total focus hours shown`;
    document.getElementById('forest-coins-chip').textContent = `✦ ${userData.coins} Focus Coins`;
    document.getElementById('history-count-badge').textContent = `${list.length} sessions`;
    document.getElementById('full-tree-inspector').innerHTML = `<span>Select any bonsai tree in your garden to view its study details, reflection note, or delete it.</span>`;

    const groveMeta = window.JARVIS_FOREST.renderBonsaiIsland(
      document.getElementById('full-bonsai-stage'),
      list,
      (sess) => {
        const tm = window.JARVIS_FOREST.getTreeMeta(sess.treeId);
        const noteHtml = sess.note ? `<br/><span class="tiny-muted">📝 "${escapeHtml(sess.note)}"</span>` : '';
        const bar = document.getElementById('full-tree-inspector');
        bar.innerHTML = `
          <span><strong>${tm.emoji} ${tm.name}</strong> • ${escapeHtml(sess.subject)} • <strong>${sess.minutes} mins</strong>${sess.offline ? ' (Offline)' : ''} • ${new Date(sess.createdAt).toLocaleString()}${noteHtml}</span>
          <button type="button" class="btn-danger-soft" id="delete-inspected-tree-btn">🗑 Delete Tree</button>
        `;
        document.getElementById('delete-inspected-tree-btn').addEventListener('click', () => {
          openConfirmModal('Delete Bonsai Tree?', 'Remove this focus session and tree from your forest?', () => deleteSessionById(sess.id), 'Delete');
        });
      },
      fullGrovePage
    );
    fullGrovePage = groveMeta.page;
    const fullPager = document.getElementById('full-grove-pager');
    fullPager.classList.toggle('hidden', groveMeta.totalPages <= 1);
    if (groveMeta.totalPages > 1) {
      document.getElementById('full-grove-label').textContent = `Grove ${groveMeta.page + 1} of ${groveMeta.totalPages} (Trees ${groveMeta.startNum}–${groveMeta.endNum})`;
      document.getElementById('full-grove-prev').disabled = groveMeta.page === 0;
      document.getElementById('full-grove-next').disabled = groveMeta.page >= groveMeta.totalPages - 1;
    }

    const histEl = document.getElementById('forest-history-list');
    if (!list.length) {
      histEl.innerHTML = `<div class="tiny-muted text-center" style="padding:20px;">No focus sessions yet. Start a timer or log an offline study session!</div>`;
    } else {
      histEl.innerHTML = list.slice(0, 50).map(s => {
        const tm = window.JARVIS_FOREST.getTreeMeta(s.treeId);
        return `
          <div class="history-row">
            <div>
              <strong>${s.withered ? '🍂 Reset Session' : `${tm.emoji} ${tm.name}`}</strong>${s.offline ? ' <span class="tiny-muted">(Offline)</span>' : ''}
              <div class="tiny-muted">${escapeHtml(s.subject)} • ${new Date(s.createdAt).toLocaleString()}</div>
              ${s.note ? `<div class="tiny-muted" style="color:var(--text-primary);margin-top:2px;">📝 "${escapeHtml(s.note)}"</div>` : ''}
            </div>
            <div class="btn-row">
              <span class="zen-badge">${s.withered ? 'Stopped' : s.minutes + ' mins'}</span>
              <button type="button" class="icon-action-btn del" data-del-sess="${s.id}" title="Delete">✕</button>
            </div>
          </div>
        `;
      }).join('');
      histEl.querySelectorAll('[data-del-sess]').forEach(btn => btn.addEventListener('click', () => deleteSessionById(btn.dataset.delSess)));
    }

    const lvl = calcLevelInfo(userData.xp).level;
    const storeEl = document.getElementById('tree-store-grid');
    storeEl.innerHTML = window.JARVIS_TREES.map(t => {
      const owned = userData.ownedTrees.includes(t.id);
      const selected = userData.selectedTreeId === t.id;
      const lockedByLvl = lvl < t.unlockLevel && !owned;
      let btnHtml = '';
      if (selected) btnHtml = `<button class="btn-zen-outline full-width" disabled>Selected ✓</button>`;
      else if (owned) btnHtml = `<button class="btn-zen-outline full-width" data-select-tree="${t.id}">Equip</button>`;
      else if (lockedByLvl) btnHtml = `<button class="btn-zen-outline full-width" disabled>Lvl ${t.unlockLevel}+</button>`;
      else btnHtml = `<button class="btn-terracotta full-width" data-buy-tree="${t.id}">Unlock • ${t.price} FC</button>`;
      return `<div class="store-card ${owned ? 'owned' : ''}"><div style="font-size:1.9rem">${t.emoji}</div><strong style="font-size:0.82rem">${t.name}</strong><span class="tiny-muted">Level ${t.unlockLevel}+</span>${btnHtml}</div>`;
    }).join('');

    storeEl.querySelectorAll('[data-select-tree]').forEach(btn => {
      btn.addEventListener('click', () => {
        userData.selectedTreeId = btn.dataset.selectTree;
        saveUserData(); populateTimerSelects(); renderForestView(); renderDashboard();
        showToast('Equipped new Bonsai variety!');
      });
    });
    storeEl.querySelectorAll('[data-buy-tree]').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = window.JARVIS_FOREST.getTreeMeta(btn.dataset.buyTree);
        if (userData.coins < t.price) { showToast(`Need ${t.price - userData.coins} more Focus Coins!`); return; }
        userData.coins -= t.price; userData.ownedTrees.push(t.id); userData.selectedTreeId = t.id;
        saveUserData(); launchConfetti(); populateTimerSelects(); renderForestView(); renderDashboard();
        showToast(`Unlocked & equipped ${t.emoji} ${t.name}!`);
      });
    });
  }

  // ===================== CV PROJECTS (4-DAY COUNTDOWN + PRE-DEPLOY QA HYGIENE) =====================
  function formatCountdown(msLeft) {
    if (msLeft <= 0) return { text: '0d 00h 00m 00s (Overdue)', cls: 'urgent' };
    const totalSecs = Math.floor(msLeft / 1000);
    const d = Math.floor(totalSecs / 86400);
    const h = Math.floor((totalSecs % 86400) / 3600);
    const m = Math.floor((totalSecs % 3600) / 60);
    const s = totalSecs % 60;
    const text = `${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
    const hoursLeft = msLeft / 3600000;
    return { text, cls: hoursLeft <= 24 ? 'urgent' : hoursLeft <= 48 ? 'warn' : '' };
  }

  function renderProjectsView() {
    if (!userData) return;
    const doneCount = userData.projects.filter(p => p.completed).length;
    document.getElementById('cv-goal-count').textContent = `${doneCount} / 5 Completed`;
    document.getElementById('cv-goal-bar').style.width = `${Math.min(100, Math.round((doneCount / 5) * 100))}%`;

    const grid = document.getElementById('projects-grid');
    if (!userData.projects.length) {
      grid.innerHTML = `<div class="zen-card pad-lg" style="grid-column:1/-1;text-align:center;">Add your first CV project above to start a live 4-day (96-hour) sprint timer!</div>`;
      return;
    }

    const now = Date.now();
    grid.innerHTML = userData.projects.map(p => {
      const cd = p.completed ? { text: 'Completed • CV Ready ✓', cls: 'completed' } : formatCountdown(p.deadlineAt - now);
      const milestonesHtml = ['Day 1: Arch', 'Day 2: Core', 'Day 3: Polish', 'Day 4: Deploy'].map((lbl, idx) => `
        <button type="button" class="day-step-btn ${p.daysDone && p.daysDone[idx] ? 'done' : ''}" data-proj-step="${p.id}:${idx}">
          ${p.daysDone && p.daysDone[idx] ? '✓ ' : ''}${lbl}
        </button>
      `).join('');
      const qaArr = p.qaChecks || [false, false, false, false, false];
      const qaDone = qaArr.filter(Boolean).length;
      const qaHtml = QA_LABELS.map((lbl, idx) => `
        <label class="qa-item">
          <input type="checkbox" data-proj-qa="${p.id}:${idx}" ${qaArr[idx] ? 'checked' : ''} />
          <span>${lbl}</span>
        </label>
      `).join('');

      return `
        <article class="zen-card project-card">
          <div class="card-head">
            <div><h3 class="card-title">${escapeHtml(p.title)}</h3><p class="tiny-muted">${escapeHtml(p.stack)}</p></div>
            <div class="btn-row" style="gap:4px;">
              <button type="button" class="icon-action-btn" data-edit-proj="${p.id}" title="Edit Project">✎</button>
              <button type="button" class="icon-action-btn del" data-del-proj="${p.id}" title="Delete Project">✕</button>
            </div>
          </div>
          <div class="countdown-box ${cd.cls}" data-countdown-box="${p.id}">
            <span class="tiny-muted" style="font-weight:700">${p.completed ? 'Sprint Status' : '4-Day Time Left'}</span>
            <span class="countdown-digits" data-countdown-id="${p.id}">${cd.text}</span>
          </div>
          <div class="day-milestones">${milestonesHtml}</div>
          <details class="qa-box">
            <summary class="qa-summary"><span>🛡 Pre-Deploy QA &amp; Repo Hygiene</span><span>${qaDone}/5</span></summary>
            <div class="qa-list">${qaHtml}</div>
          </details>
          ${p.impact ? `<p class="muted-text" style="font-size:0.82rem;"><strong>CV Bullet:</strong> ${escapeHtml(p.impact)}</p>` : ''}
          <div class="btn-row mt-auto">
            ${!p.completed
              ? `<button type="button" class="btn-terracotta pill-sm" data-complete-proj="${p.id}">✓ Mark Completed (+300 XP)</button>`
              : `<button type="button" class="btn-zen-outline pill-sm" data-copy-cv="${p.id}">📋 Copy ATS CV Bullet</button>`}
            ${p.repo ? `<a href="${escapeHtml(p.repo)}" target="_blank" rel="noopener noreferrer" class="btn-zen-outline pill-sm" style="text-decoration:none;">🔗 Repo</a>` : ''}
          </div>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('[data-edit-proj]').forEach(btn => btn.addEventListener('click', () => openEditModal('project', btn.dataset.editProj)));
    grid.querySelectorAll('[data-proj-step]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [pid, idxStr] = btn.dataset.projStep.split(':');
        const proj = userData.projects.find(x => x.id === pid);
        if (!proj) return;
        proj.daysDone = proj.daysDone || [false, false, false, false];
        proj.daysDone[Number(idxStr)] = !proj.daysDone[Number(idxStr)];
        saveUserData(); renderProjectsView();
      });
    });
    grid.querySelectorAll('[data-proj-qa]').forEach(chk => {
      chk.addEventListener('change', () => {
        const [pid, idxStr] = chk.dataset.projQa.split(':');
        const proj = userData.projects.find(x => x.id === pid);
        if (!proj) return;
        proj.qaChecks = proj.qaChecks || [false, false, false, false, false];
        proj.qaChecks[Number(idxStr)] = chk.checked;
        saveUserData();
        const summary = chk.closest('.qa-box')?.querySelector('.qa-summary span:last-child');
        if (summary) summary.textContent = `${proj.qaChecks.filter(Boolean).length}/5`;
      });
    });
    grid.querySelectorAll('[data-complete-proj]').forEach(btn => {
      btn.addEventListener('click', () => {
        const proj = userData.projects.find(x => x.id === btn.dataset.completeProj);
        if (!proj || proj.completed) return;
        proj.completed = true; proj.completedAt = Date.now(); proj.daysDone = [true, true, true, true];
        if (!proj.xpAwarded) {
          proj.xpAwarded = true;
          userData.sessions.unshift({ id: uid('sess'), subject: 'Resume & Projects', treeId: 'golden-ginkgo', minutes: 60, withered: false, note: `Completed CV Project: ${proj.title}`, createdAt: new Date().toISOString() });
          saveUserData(); window.JARVIS_AUDIO.playSuccessChime(); launchConfetti();
          grantXP(300, 100, `🚀 CV Project Completed! Nurtured a Golden Zen Bonsai`);
        } else { saveUserData(); }
        renderAll();
      });
    });
    grid.querySelectorAll('[data-copy-cv]').forEach(btn => {
      btn.addEventListener('click', () => {
        const proj = userData.projects.find(x => x.id === btn.dataset.copyCv);
        if (!proj) return;
        navigator.clipboard?.writeText(`• ${proj.title} (${proj.stack}): ${proj.impact || 'Designed, built, and deployed end-to-end within a 4-day sprint.'}`);
        showToast('Copied ATS-ready CV bullet!');
      });
    });
    grid.querySelectorAll('[data-del-proj]').forEach(btn => {
      btn.addEventListener('click', () => {
        openConfirmModal('Delete CV Project?', 'Remove this project from your CV Sprint Tracker?', () => {
          userData.projects = userData.projects.filter(x => x.id !== btn.dataset.delProj);
          saveUserData(); renderProjectsView(); renderReportsView();
        }, 'Delete');
      });
    });
  }

  function startProjectCountdownTicker() {
    clearInterval(projectsTickInterval);
    projectsTickInterval = setInterval(() => {
      if (!userData) return;
      const now = Date.now();
      userData.projects.forEach(p => {
        if (p.completed) return;
        const el = document.querySelector(`[data-countdown-id="${p.id}"]`);
        const box = document.querySelector(`[data-countdown-box="${p.id}"]`);
        if (!el || !box) return;
        const cd = formatCountdown(p.deadlineAt - now);
        el.textContent = cd.text; box.className = `countdown-box ${cd.cls}`;
      });
    }, 1000);
  }

  // ===================== DAILY TASKS =====================
  function toggleTaskDone(taskId) {
    if (!userData) return;
    const t = userData.tasks.find(x => x.id === taskId);
    if (!t) return;
    t.done = !t.done;
    if (t.done) {
      t.completedAt = Date.now();
      if (!t.xpAwarded) {
        t.xpAwarded = true; saveUserData();
        grantXP(50, 15, `✓ Completed "${t.title}"`);
      } else { saveUserData(); showToast(`✓ Marked "${t.title}" completed.`); }
    } else { t.completedAt = null; saveUserData(); }
    renderAll();
  }

  function renderTasksView() {
    if (!userData) return;
    const total = userData.tasks.length;
    const done = userData.tasks.filter(t => t.done).length;
    document.getElementById('task-stat-total').textContent = total;
    document.getElementById('task-stat-pending').textContent = total - done;
    document.getElementById('task-stat-done').textContent = done;
    document.getElementById('task-stat-rate').textContent = `${total ? Math.round((done / total) * 100) : 0}%`;

    const subjSel = document.getElementById('task-subject');
    const filterSel = document.getElementById('task-subject-filter');
    const currentFilter = filterSel.value || 'all';
    subjSel.innerHTML = userData.subjects.map(s => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)}</option>`).join('');
    filterSel.innerHTML = `<option value="all">All Subjects</option>` + userData.subjects.map(s => `<option value="${escapeHtml(s.name)}" ${s.name === currentFilter ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('');

    const filteredPending = userData.tasks.filter(t => !t.done && (currentFilter === 'all' || t.subject === currentFilter));
    const completed = userData.tasks.filter(t => t.done);
    document.getElementById('pending-list-count').textContent = filteredPending.length;
    document.getElementById('completed-list-count').textContent = completed.length;

    document.getElementById('pending-tasks-list').innerHTML = filteredPending.length ? filteredPending.map(t => `
      <div class="task-row-full">
        <div class="intention-left">
          <button type="button" class="zen-check-btn" data-toggle-task="${t.id}"></button>
          <div><strong>${escapeHtml(t.title)}</strong><div class="tiny-muted">${escapeHtml(t.subject)} • ${t.estMins}m</div></div>
        </div>
        <div class="btn-row" style="gap:6px;">
          <span class="priority-pill prio-${t.priority}">${t.priority}</span>
          <button type="button" class="btn-zen-outline pill-sm" data-focus-task="${t.id}">⏱ Focus</button>
          <button type="button" class="icon-action-btn" data-edit-task="${t.id}" title="Edit">✎</button>
          <button type="button" class="icon-action-btn del" data-del-task="${t.id}" title="Delete">✕</button>
        </div>
      </div>
    `).join('') : `<div class="tiny-muted text-center" style="padding:20px;">No pending tasks. Add one above!</div>`;

    document.getElementById('completed-tasks-list').innerHTML = completed.length ? completed.map(t => `
      <div class="task-row-full">
        <div class="intention-left">
          <button type="button" class="zen-check-btn checked" data-toggle-task="${t.id}">✓</button>
          <div><strong style="text-decoration:line-through;opacity:0.7;">${escapeHtml(t.title)}</strong><div class="tiny-muted">${escapeHtml(t.subject)} • +50 XP Earned</div></div>
        </div>
        <div class="btn-row" style="gap:4px;">
          <button type="button" class="icon-action-btn" data-edit-task="${t.id}" title="Edit">✎</button>
          <button type="button" class="icon-action-btn del" data-del-task="${t.id}" title="Delete">✕</button>
        </div>
      </div>
    `).join('') : `<div class="tiny-muted text-center" style="padding:20px;">Completed tasks appear here.</div>`;

    document.querySelectorAll('#view-tasks [data-toggle-task]').forEach(btn => btn.addEventListener('click', () => toggleTaskDone(btn.dataset.toggleTask)));
    document.querySelectorAll('#view-tasks [data-edit-task]').forEach(btn => btn.addEventListener('click', () => openEditModal('task', btn.dataset.editTask)));
    document.querySelectorAll('#view-tasks [data-del-task]').forEach(btn => btn.addEventListener('click', () => {
      userData.tasks = userData.tasks.filter(x => x.id !== btn.dataset.delTask); saveUserData(); renderAll();
    }));
    document.querySelectorAll('#view-tasks [data-focus-task]').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = userData.tasks.find(x => x.id === btn.dataset.focusTask);
        if (!t) return;
        pauseFocusTimer();
        timerState.linkedTaskId = t.id; timerState.mode = 'pomodoro';
        timerState.totalSeconds = Math.max(5, t.estMins) * 60; timerState.remainingSeconds = timerState.totalSeconds;
        timerState.subject = t.subject;
        saveTimerState(); populateTimerSelects(); updateTimerDisplays(); switchView('timer');
        showToast(`Loaded "${t.title}" into Zen Focus Studio!`);
      });
    });
  }

  // ===================== JOB PIPELINE (INTERVIEW CRM) =====================
  function getInterviewBadgeText(interviewAt) {
    if (!interviewAt) return '';
    const diffMs = new Date(interviewAt).getTime() - Date.now();
    if (isNaN(diffMs)) return '';
    if (diffMs < -3600000) return '';
    if (diffMs <= 0) return 'Interview Now!';
    const hrs = Math.floor(diffMs / 3600000);
    if (hrs < 24) return `Interview in ${hrs}h`;
    const days = Math.floor(hrs / 24);
    return `Interview in ${days}d ${hrs % 24}h`;
  }

  function isFollowUpDue(followUpDate, status) {
    if (!followUpDate || status === 'Offer' || status === 'Rejected') return false;
    return followUpDate <= formatDateKey(new Date());
  }

  function renderJobsView() {
    if (!userData) return;
    document.getElementById('jobs-pipeline-summary').innerHTML = JOB_STAGES.map(st =>
      `<span class="zen-badge">${st}: ${userData.jobs.filter(j => j.status === st).length}</span>`
    ).join('');

    const filter = document.getElementById('job-status-filter').value;
    const list = filter === 'all' ? userData.jobs : userData.jobs.filter(j => j.status === filter);
    const box = document.getElementById('jobs-table-list');

    if (!list.length) {
      box.innerHTML = `<div class="tiny-muted text-center" style="padding:20px;">No applications logged yet. Add a company above.</div>`;
      return;
    }

    box.innerHTML = list.map(j => {
      const ivText = getInterviewBadgeText(j.interviewAt);
      const fuDue = isFollowUpDue(j.followUpDate, j.status);
      return `
        <div class="job-row-card" style="align-items:flex-start;">
          <div style="flex:1;min-width:220px;">
            <div class="btn-row" style="gap:7px;">
              <strong>${escapeHtml(j.company)}</strong> — ${escapeHtml(j.role)}
              ${ivText ? `<span class="zen-badge terra-badge">🗓 ${escapeHtml(ivText)}</span>` : ''}
              ${fuDue ? `<span class="zen-badge urgent-badge">⏰ Follow-up Due</span>` : ''}
            </div>
            <div class="tiny-muted mt-4">
              ${escapeHtml(j.package || 'Package TBD')}
              ${j.resumeVer ? ` • 📄 ${escapeHtml(j.resumeVer)}` : ''}
              ${j.followUpDate ? ` • Follow-up: ${escapeHtml(j.followUpDate)}` : ''}
            </div>
            ${j.notes ? `<div class="coding-note-preview">📝 ${escapeHtml(j.notes)}</div>` : ''}
          </div>
          <div class="btn-row" style="gap:6px;">
            <select class="compact-select" data-job-stage="${j.id}">
              ${JOB_STAGES.map(st => `<option value="${st}" ${st === j.status ? 'selected' : ''}>${st}</option>`).join('')}
            </select>
            <button type="button" class="icon-action-btn" data-edit-job="${j.id}" title="Edit CRM Details">✎</button>
            <button type="button" class="icon-action-btn del" data-del-job="${j.id}" title="Delete">✕</button>
          </div>
        </div>
      `;
    }).join('');

    box.querySelectorAll('[data-job-stage]').forEach(sel => {
      sel.addEventListener('change', () => {
        const job = userData.jobs.find(x => x.id === sel.dataset.jobStage);
        if (!job) return;
        job.status = sel.value; job.updatedAt = Date.now();
        if (sel.value === 'Offer' && !job.offerXpAwarded) {
          job.offerXpAwarded = true; saveUserData(); launchConfetti();
          grantXP(200, 80, `🎉 Congrats on the Offer from ${job.company}!`);
        } else { saveUserData(); }
        renderAll();
      });
    });
    box.querySelectorAll('[data-edit-job]').forEach(btn => btn.addEventListener('click', () => openEditModal('job', btn.dataset.editJob)));
    box.querySelectorAll('[data-del-job]').forEach(btn => btn.addEventListener('click', () => {
      userData.jobs = userData.jobs.filter(x => x.id !== btn.dataset.delJob); saveUserData(); renderAll();
    }));
  }

  // ===================== WEEKLY REPORT & 365-DAY CONSISTENCY HEATMAP =====================
  function getDisplayedWeeklyRecord() {
    const curWin = getWeekWindowForDate(new Date(), userData.weekStartDay ?? 1);
    if (selectedArchiveId) {
      const found = (userData.weeklyHistory || []).find(r => r.id === selectedArchiveId);
      if (found) return found;
      selectedArchiveId = null;
    }
    return buildReportRecordForWindow(userData, curWin, true);
  }

  function renderReportsView() {
    if (!userData) return;
    syncWeeklyRollover();
    document.getElementById('week-start-select').value = String(userData.weekStartDay ?? 1);

    // 365-Day Heatmap
    const hmStats = window.JARVIS_CHARTS.renderConsistencyHeatmap(
      document.getElementById('consistency-heatmap'),
      userData.sessions
    );
    document.getElementById('heatmap-summary-text').textContent =
      `${hmStats.activeDays} active study days • ${(hmStats.totalMins / 60).toFixed(1)} total hours in the last 365 days`;

    const rec = getDisplayedWeeklyRecord();
    const isViewingPast = !rec.isLiveCurrent;
    document.getElementById('view-current-week-btn').classList.toggle('hidden', !isViewingPast);

    const maxSubjHrs = Math.max(0.5, ...(rec.bySubj || []).map(s => s.hours));
    const subjectBarsHtml = rec.bySubj && rec.bySubj.length
      ? `<div class="subject-bars-list">${rec.bySubj.map(s => `
          <div class="zen-hbar-item">
            <div class="zen-hbar-head"><span class="zen-hbar-name">${escapeHtml(s.label)}</span><span class="zen-hbar-val">${s.hours.toFixed(1)} hrs</span></div>
            <div class="zen-hbar-track"><div class="zen-hbar-fill" style="width:${Math.min(100, Math.round((s.hours / maxSubjHrs) * 100))}%;background:${s.color || '#D48E7A'}"></div></div>
          </div>`).join('')}</div>`
      : `<p class="tiny-muted mt-12">0.0 hours logged for this week. Completed Focus Timer &amp; Offline sessions appear here automatically.</p>`;

    document.getElementById('active-weekly-report-panel').innerHTML = `
      <div class="card-head wrap-head">
        <div>
          <span class="zen-badge">${isViewingPast ? '📁 Archived Weekly Record' : '🌸 Live Current Week'} • ${rec.rangeShort}</span>
          <h3 class="section-heading mt-8">${escapeHtml(rec.dateLabel)}</h3>
          <p class="muted-text mt-4">${escapeHtml(rec.headline)}</p>
        </div>
        <span class="zen-badge">Level ${rec.level} • Daily Avg: ${rec.dailyAvg}h</span>
      </div>
      <div class="report-metrics-grid">
        <div class="report-metric-tile"><strong>${rec.totalHours}h</strong><span>Focus Time</span></div>
        <div class="report-metric-tile"><strong>${rec.trees}</strong><span>Bonsai Nurtured</span></div>
        <div class="report-metric-tile"><strong>${rec.completedTasks}</strong><span>Tasks Done This Week</span></div>
        <div class="report-metric-tile"><strong>${rec.completedProjects} / 5</strong><span>Total CV Projects</span></div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:8px;">
        <strong>Subject-Wise Focus Breakdown</strong>
        <span class="tiny-muted">Job Activity: ${rec.totalJobs} (${rec.interviewsAndOffers} Interview/Offer)</span>
      </div>
      ${subjectBarsHtml}
    `;

    const hist = userData.weeklyHistory || [];
    document.getElementById('past-reports-count').textContent = hist.length;
    const grid = document.getElementById('weekly-history-grid');
    if (!hist.length) {
      grid.innerHTML = `<div class="tiny-muted" style="grid-column:1/-1;padding:18px;text-align:center;">No previous week records yet. Finished weeks are archived automatically — or click <strong>"📌 Save Snapshot"</strong> anytime.</div>`;
    } else {
      grid.innerHTML = hist.map(item => `
        <div class="history-week-card ${selectedArchiveId === item.id ? 'selected' : ''}" data-open-week="${item.id}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <strong style="font-size:0.88rem;">${escapeHtml(item.dateLabel)}</strong>
            <button type="button" class="icon-action-btn del" data-del-week="${item.id}" title="Delete record">✕</button>
          </div>
          <div class="history-week-stats"><span>⏱ ${item.totalHours}h</span><span>🌸 ${item.trees} Trees</span><span>☑ ${item.completedTasks} Tasks</span><span>🚀 ${item.completedProjects}/5 CV</span></div>
          <div class="tiny-muted">Top: <strong>${escapeHtml(item.topSubject || 'None')}</strong> • ${item.isManualSnapshot ? 'Snapshot' : 'Auto-Archived'}</div>
        </div>
      `).join('');

      grid.querySelectorAll('[data-open-week]').forEach(card => {
        card.addEventListener('click', (e) => {
          if (e.target.closest('[data-del-week]')) return;
          selectedArchiveId = card.dataset.openWeek;
          renderReportsView();
        });
      });
      grid.querySelectorAll('[data-del-week]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const delId = btn.dataset.delWeek;
          userData.weeklyHistory = userData.weeklyHistory.filter(x => x.id !== delId);
          if (selectedArchiveId === delId) selectedArchiveId = null;
          saveUserData(); renderReportsView(); showToast('Deleted weekly record.');
        });
      });
    }
  }

  function exportReportPNG() {
    if (!userData) return;
    const rec = getDisplayedWeeklyRecord();
    const canvas = document.createElement('canvas');
    canvas.width = 900; canvas.height = 540;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#F4F0E8'; ctx.fillRect(0, 0, 900, 540);
    ctx.fillStyle = '#FAF8F4'; ctx.strokeStyle = '#E6DFD5'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(40, 40, 820, 460, 24); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#2A2421'; ctx.font = '700 28px sans-serif'; ctx.fillText('JARVIS • Weekly Focus Report', 76, 102);
    ctx.fillStyle = '#6E665E'; ctx.font = '500 17px sans-serif'; ctx.fillText(`${userData.name}  |  ${rec.dateLabel}  |  Level ${rec.level}`, 76, 134);

    const tiles = [
      { v: `${rec.totalHours}h`, l: 'Focus Logged', c: '#CF8874' },
      { v: `${rec.trees}`, l: 'Bonsai Trees', c: '#929EB3' },
      { v: `${rec.completedTasks}`, l: 'Tasks Done', c: '#A897A6' },
      { v: `${rec.completedProjects}/5`, l: 'CV Projects', c: '#8EA46C' }
    ];
    tiles.forEach((t, i) => {
      const x = 76 + i * 190;
      ctx.fillStyle = '#F5F1EA'; ctx.beginPath(); ctx.roundRect(x, 168, 174, 108, 16); ctx.fill();
      ctx.fillStyle = t.c; ctx.font = '700 30px sans-serif'; ctx.fillText(t.v, x + 20, 222);
      ctx.fillStyle = '#6E665E'; ctx.font = '600 14px sans-serif'; ctx.fillText(t.l, x + 20, 252);
    });

    ctx.fillStyle = '#2A2421'; ctx.font = '700 18px sans-serif'; ctx.fillText('Subject Breakdown:', 76, 326);
    const subs = rec.bySubj && rec.bySubj.length ? rec.bySubj.slice(0, 4) : [{ label: '0-Hour Reset Week — Fresh start ahead!', hours: 0 }];
    subs.forEach((s, i) => {
      ctx.fillStyle = '#5D564F'; ctx.font = '500 16px sans-serif';
      ctx.fillText(`• ${s.label}${s.hours ? ': ' + s.hours.toFixed(1) + ' hrs' : ''}`, 84, 360 + i * 30);
    });

    const link = document.createElement('a');
    link.download = `JARVIS_Weekly_Report_${rec.weekKey}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('Downloaded Zen Weekly Report PNG!');
  }

  // ===================== LEVELS & STREAK FREEZE SHIELD =====================
  function renderLevelsView() {
    if (!userData) return;
    const lvl = calcLevelInfo(userData.xp);
    const treeCount = userData.sessions.filter(s => !s.withered).length;

    document.getElementById('levels-avatar-slot').innerHTML = window.renderDBZAvatarSVG(userData.avatarId, 'lvl');
    document.getElementById('levels-tier-badge').textContent = lvl.tier;
    document.getElementById('levels-current-num').textContent = lvl.level;
    document.getElementById('levels-xp-detail').textContent = `${lvl.xp.toLocaleString()} / ${lvl.nextNeed.toLocaleString()} XP to Level ${lvl.level + 1} • ${treeCount} Bonsai Trees Nurtured`;
    document.getElementById('levels-xp-bar').style.width = `${lvl.pct}%`;
    document.getElementById('freeze-owned-count').textContent = userData.streakFreezes || 0;

    const perks = [
      { title: 'SSJ2 Teen Gohan Avatar', req: 'Level 3 or 5 Trees', unlocked: lvl.level >= 3 || treeCount >= 5, desc: 'Crackling lightning Saiyan portrait for your Profile.' },
      { title: 'Hyperbolic 2x XP Focus Mode', req: 'Level 5', unlocked: lvl.level >= 5, desc: 'Double all XP earned during Focus Studio sessions.' },
      { title: 'Future Trunks SSJ Avatar', req: 'Level 5 or 10 Trees', unlocked: lvl.level >= 5 || treeCount >= 10, desc: 'Capsule Corp warrior portrait with sword silhouette.' },
      { title: 'Golden Zen Bonsai Tree', req: 'Level 6', unlocked: lvl.level >= 6, desc: 'Radiant golden ginkgo bonsai unlocked in Conservatory.' },
      { title: 'Ultra Instinct Goku Avatar', req: 'Level 8 or 15 Trees', unlocked: lvl.level >= 8 || treeCount >= 15, desc: 'Calm silver-aura Ultra Instinct portrait.' },
      { title: 'SSJ Rosé Goku Black Avatar', req: 'Level 12 or 24 Trees', unlocked: lvl.level >= 12 || treeCount >= 24, desc: 'Rose-crimson divine Ki portrait with Potara earring.' },
      { title: 'Gogeta Blue Avatar', req: 'Level 15 or 36 Trees', unlocked: lvl.level >= 15 || treeCount >= 36, desc: 'Metamoran fusion cobalt-aura DBZ portrait.' }
    ];
    document.getElementById('unlocks-grid').innerHTML = perks.map(p => `
      <div class="unlock-card ${p.unlocked ? 'unlocked' : ''}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <strong style="font-size:0.88rem">${p.title}</strong>
          <span class="zen-badge">${p.unlocked ? 'Unlocked ✓' : '🔒 ' + p.req}</span>
        </div>
        <p class="tiny-muted">${p.desc}</p>
      </div>
    `).join('');
  }

  // ===================== PROFILE & STORAGE METER =====================
  function renderProfileView() {
    if (!userData) return;
    const lvl = calcLevelInfo(userData.xp);
    const treeCount = userData.sessions.filter(s => !s.withered).length;
    userData.streak = computeRealStreak(userData);

    document.getElementById('profile-avatar-preview').innerHTML = window.renderDBZAvatarSVG(userData.avatarId, 'prof');
    document.getElementById('profile-name-display').textContent = userData.name;
    document.getElementById('profile-age-badge').textContent = `Age ${userData.age}`;
    document.getElementById('profile-goal-display').textContent = `Goal: ${userData.goal || 'Not set'}`;
    document.getElementById('profile-level-chip').textContent = `Level ${lvl.level}`;
    document.getElementById('profile-trees-chip').textContent = `🌸 ${treeCount} Trees`;
    document.getElementById('profile-streak-chip').textContent = `🔥 ${userData.streak}-Day Streak`;

    document.getElementById('prof-edit-name').value = userData.name || '';
    document.getElementById('prof-edit-age').value = userData.age || '';
    document.getElementById('prof-edit-goal').value = userData.goal || '';
    document.getElementById('prof-edit-daily').value = userData.dailyTargetHours || 4;
    document.getElementById('prof-edit-why').value = userData.whyUse || '';
    document.getElementById('prof-new-pin').value = '';
    document.getElementById('backup-wa-number').value = userData.whatsappBackup || '';
    document.getElementById('storage-meter-badge').textContent = `Storage: ${computeLocalStorageKB()} KB / 5 MB`;
    document.getElementById('last-backup-label').textContent = userData.lastBackupAt
      ? `Last backup: ${new Date(userData.lastBackupAt).toLocaleString()}`
      : 'Last backup: Not created yet';

    const picker = document.getElementById('avatar-picker-grid');
    picker.innerHTML = window.JARVIS_AVATARS.map(a => {
      const unlocked = lvl.level >= a.unlockLevel || treeCount >= a.unlockTrees;
      const selected = userData.avatarId === a.id;
      return `
        <div class="avatar-option-card ${selected ? 'selected' : ''} ${unlocked ? '' : 'locked'}" data-pick-avatar="${a.id}">
          <div class="avatar-thumb">${window.renderDBZAvatarSVG(a.id, 'pick')}</div>
          <div class="avatar-name">${a.name}</div>
          ${unlocked ? (selected ? `<span class="tiny-muted">Equipped</span>` : `<span class="tiny-muted">Unlocked</span>`)
            : `<span class="avatar-lock-tag">🔒 Lvl ${a.unlockLevel} / ${a.unlockTrees} Trees</span>`}
        </div>
      `;
    }).join('');
    picker.querySelectorAll('[data-pick-avatar]').forEach(card => {
      card.addEventListener('click', () => {
        const av = window.JARVIS_AVATARS.find(x => x.id === card.dataset.pickAvatar);
        if (!av) return;
        if (!(lvl.level >= av.unlockLevel || treeCount >= av.unlockTrees)) {
          showToast(`Unlock ${av.name} at Level ${av.unlockLevel} or ${av.unlockTrees} trees!`);
          return;
        }
        userData.avatarId = av.id; saveUserData(); renderHeader(); renderProfileView();
        showToast(`Equipped ${av.name}!`);
      });
    });

    const subjBox = document.getElementById('subjects-chip-list');
    subjBox.innerHTML = userData.subjects.map(s => `
      <span class="subject-chip">
        <span class="subject-dot" style="background:${s.color}"></span>${escapeHtml(s.name)}
        <button type="button" class="chip-del" data-del-subj="${escapeHtml(s.name)}" title="Remove">×</button>
      </span>
    `).join('');
    subjBox.querySelectorAll('[data-del-subj]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (userData.subjects.length <= 1) { showToast('Keep at least one study subject.'); return; }
        userData.subjects = userData.subjects.filter(x => x.name !== btn.dataset.delSubj);
        saveUserData(); renderAll();
      });
    });

    const achs = [
      { lbl: '🌱 First Bonsai', ok: treeCount >= 1 },
      { lbl: '🌸 10+ Bonsai Sanctuary', ok: treeCount >= 10 },
      { lbl: '💻 10+ Coding Solved', ok: getAllCodingProblems().filter(p => userData.codingProgress[p.id]?.done).length >= 10 },
      { lbl: '🚀 CV Sprint Builder', ok: userData.projects.some(p => p.completed) },
      { lbl: '💼 Active Applicant', ok: userData.jobs.length >= 3 }
    ];
    document.getElementById('profile-achievements-list').innerHTML = achs.map(a =>
      `<span class="zen-badge" style="opacity:${a.ok ? 1 : 0.42}">${a.lbl}</span>`
    ).join('');
  }

  // ===================== MASTER RENDER & EVENTS =====================
  function renderAll() {
    if (!userData) return;
    renderHeader();
    populateTimerSelects();
    renderDashboard();
    renderForestView();
    renderPrepVaultView();
    renderProjectsView();
    renderTasksView();
    renderJobsView();
    renderReportsView();
    renderLevelsView();
    renderProfileView();
  }

  function bindEvents() {
    // Privacy Gate Controls
    document.getElementById('gate-open-create-btn').addEventListener('click', () => showGateSubPanel('create'));
    document.getElementById('create-back-btn').addEventListener('click', () => showGateSubPanel('picker'));
    document.getElementById('pin-back-btn').addEventListener('click', () => { pendingPinProfileId = null; showGateSubPanel('picker'); });
    document.getElementById('gate-open-restore-btn').addEventListener('click', () => {
      document.getElementById('gate-restore-textarea').value = '';
      document.getElementById('gate-restore-error').textContent = '';
      showGateSubPanel('restore');
    });
    document.getElementById('gate-restore-back-btn').addEventListener('click', () => {
      showGateSubPanel(Object.keys(profilesMap).length ? 'picker' : 'create');
    });

    // PIN Unlock Submit
    document.getElementById('pin-unlock-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = document.getElementById('pin-unlock-error');
      err.textContent = '';
      const p = profilesMap[pendingPinProfileId];
      if (!p) return;
      const entered = document.getElementById('pin-unlock-input').value.trim();
      if (!/^\d{4}$/.test(entered)) { err.textContent = 'Enter a 4-digit numeric PIN.'; return; }
      const h = await hashPin(entered, p.pinSalt);
      if (h !== p.pinHash) {
        err.textContent = 'Incorrect 4-digit PIN. Please try again.';
        document.getElementById('pin-unlock-input').value = '';
        return;
      }
      unlockProfile(pendingPinProfileId);
    });

    // Create Private Profile Submit
    document.getElementById('onboarding-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = document.getElementById('onboard-error');
      err.textContent = '';
      const name = document.getElementById('onboard-name').value.trim();
      const age = Number(document.getElementById('onboard-age').value);
      const goal = document.getElementById('onboard-goal').value.trim();
      const why = document.getElementById('onboard-why').value.trim();
      const pin = document.getElementById('onboard-pin').value.trim();
      const wa = document.getElementById('onboard-wa').value.trim();

      if (name.length < 2) { err.textContent = 'Please enter your name.'; return; }
      if (!age || age < 10 || age > 99) { err.textContent = 'Please enter a valid age (10–99).'; return; }
      if (goal.length < 2) { err.textContent = 'Please enter your main goal.'; return; }
      if (why.length < 3) { err.textContent = 'Please share briefly why you want to use this website.'; return; }
      if (!/^\d{4}$/.test(pin)) { err.textContent = 'Set a private 4-digit numeric PIN to lock your profile.'; return; }

      const pid = uid('prof');
      const salt = uid('salt');
      const pinHash = await hashPin(pin, salt);
      const weekStartDay = 1;
      const win = getWeekWindowForDate(new Date(), weekStartDay);
      const newProf = normalizeProfile({
        id: pid, onboarded: true, name, age, goal, whyUse: why, whatsappBackup: wa,
        pinSalt: salt, pinHash, dailyTargetHours: 4, theme: 'light', avatarId: 'classic-goku',
        xp: 0, coins: 0, streak: 0, streakFreezes: 0, freezeDatesUsed: [], weekStartDay,
        lastTrackedWeekKey: win.weekKey, lastBackupAt: null, weeklyHistory: [],
        sessions: [], tasks: [], jobs: [], projects: []
      }, pid);

      profilesMap[pid] = newProf;
      saveAllProfiles();
      e.target.reset();
      launchConfetti();
      unlockProfile(pid, true);
    });

    // Gate Direct Restore (for new device/APK)
    function handleGateRestoreData(rawStr) {
      const err = document.getElementById('gate-restore-error');
      err.textContent = '';
      try {
        const restored = decodeBackupCode(rawStr);
        openConfirmModal(
          'Restore Profile on This Device?',
          describeBackupPreview(restored),
          () => {
            profilesMap[restored.id] = restored;
            saveAllProfiles();
            unlockProfile(restored.id);
            launchConfetti();
            showToast(`📥 Restored ${restored.name}'s sanctuary!`);
          },
          'Restore & Open'
        );
      } catch (e) { err.textContent = e.message; }
    }
    document.getElementById('gate-restore-submit-btn').addEventListener('click', () => {
      handleGateRestoreData(document.getElementById('gate-restore-textarea').value);
    });
    document.getElementById('gate-restore-file-input').addEventListener('change', (e) => {
      const file = e.target.files[0]; if (!file) return;
      const r = new FileReader();
      r.onload = () => handleGateRestoreData(r.result);
      r.readAsText(file);
      e.target.value = '';
    });

    // Sidebar, Mobile Drawer & Mobile Bottom Nav
    document.querySelectorAll('.nav-item').forEach(btn => btn.addEventListener('click', () => switchView(btn.dataset.view)));
    document.querySelectorAll('.mnav-item[data-mview]').forEach(btn => btn.addEventListener('click', () => switchView(btn.dataset.mview)));
    document.getElementById('mnav-more-btn').addEventListener('click', openMobileSidebar);
    document.getElementById('logo-home-btn').addEventListener('click', () => switchView('dashboard'));
    document.getElementById('header-profile-card').addEventListener('click', () => switchView('profile'));
    document.querySelectorAll('[data-jump]').forEach(el => el.addEventListener('click', () => switchView(el.dataset.jump)));
    document.getElementById('mobile-menu-btn').addEventListener('click', () => {
      const sb = document.getElementById('sidebar');
      if (sb.classList.contains('mobile-open')) closeMobileSidebar();
      else openMobileSidebar();
    });
    document.getElementById('sidebar-backdrop').addEventListener('click', closeMobileSidebar);

    // Lock Profile Triggers
    document.getElementById('sidebar-lock-btn').addEventListener('click', lockActiveProfile);
    document.getElementById('prof-lock-switch-btn').addEventListener('click', lockActiveProfile);

    // Desktop Keyboard Shortcuts (Space = Focus Toggle, / or Ctrl+K = Search, Shift+L = Lock, Esc = Close)
    document.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName || '').toLowerCase();
      const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable;

      if (e.key === 'Escape') {
        closeConfirmModal(); closeOfflineLogModal(); closeEditModal(); closeBreathingModal(); closeMobileSidebar(); closeDeleteUserModal(); closeJarvisWelcomePopup();
        document.getElementById('reflection-modal').classList.add('hidden');
        return;
      }
      if (!userData) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        document.getElementById('global-search').focus();
        return;
      }
      if (isTyping) return;

      if (e.key === '/') {
        e.preventDefault();
        document.getElementById('global-search').focus();
      } else if (e.code === 'Space') {
        e.preventDefault();
        timerState.running ? pauseFocusTimer() : startFocusTimer();
      } else if (e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        lockActiveProfile();
      }
    });

    // Confirm Modal
    document.getElementById('confirm-cancel-btn').addEventListener('click', closeConfirmModal);
    document.getElementById('confirm-ok-btn').addEventListener('click', () => {
      const fn = confirmCallback; closeConfirmModal();
      if (typeof fn === 'function') fn();
    });

    // Reflection + Auto-Break Modal
    document.getElementById('reflect-break-5-btn').addEventListener('click', () => saveReflectionAndClose(5));
    document.getElementById('reflect-break-10-btn').addEventListener('click', () => saveReflectionAndClose(10));
    document.getElementById('reflect-save-close-btn').addEventListener('click', () => saveReflectionAndClose(0));

    // Backup Reminder Banner
    document.getElementById('reminder-backup-now-btn').addEventListener('click', () => switchView('profile'));
    document.getElementById('reminder-dismiss-btn').addEventListener('click', () => {
      reminderDismissedSession = true;
      document.getElementById('backup-reminder-bar').classList.add('hidden');
    });

    // Theme Switch
    document.getElementById('theme-toggle-pill').addEventListener('click', () => {
      applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });

    // Global Search
    const searchInp = document.getElementById('global-search');
    searchInp.addEventListener('input', () => handleGlobalSearch(searchInp.value));
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-wrap')) document.getElementById('search-results-dropdown').classList.add('hidden');
    });

    // Dashboard Quick Controls
    document.getElementById('dash-subject-select').addEventListener('change', (e) => {
      timerState.subject = e.target.value;
      document.getElementById('timer-subject-select').value = e.target.value;
      saveTimerState(); updateTimerDisplays();
    });
    // Dashboard Custom Timer Form (Set / Save Preset)
    document.getElementById('dash-custom-timer-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const total = parseCustomHoursMinutes('dash-custom-hrs', 'dash-custom-mins', 240);
      if (!total) return;
      setTimerDurationMinutes(total, 'pomodoro');
      document.getElementById('dash-custom-timer-form').classList.add('hidden');
      showToast(`⏱ Zen Focus Timer set to ${formatPresetLabel(total)}!`);
    });
    document.getElementById('dash-save-preset-btn').addEventListener('click', () => {
      const total = parseCustomHoursMinutes('dash-custom-hrs', 'dash-custom-mins', 240);
      if (!total) return;
      addCustomTimerPreset(total, false);
      document.getElementById('dash-custom-timer-form').classList.add('hidden');
    });
    document.getElementById('dash-nurture-btn').addEventListener('click', () => {
      if (!userData || !userData.ownedTrees.length) return;
      const idx = userData.ownedTrees.indexOf(userData.selectedTreeId);
      const nextId = userData.ownedTrees[(idx + 1) % userData.ownedTrees.length];
      userData.selectedTreeId = nextId; saveUserData();
      const tm = window.JARVIS_FOREST.getTreeMeta(nextId);
      populateTimerSelects(); renderDashboard(); renderForestView();
      showToast(`Switched active bonsai to ${tm.emoji} ${tm.name}`);
    });

    // Notifications Toggle
    document.getElementById('dash-notify-btn').addEventListener('click', () => {
      const on = Boolean(userData && userData.notificationsEnabled && ('Notification' in window) && Notification.permission === 'granted');
      toggleNotificationsPreference(!on);
    });
    document.getElementById('notify-toggle').addEventListener('change', (e) => toggleNotificationsPreference(e.target.checked));

    // Focus Timer & Break Controls
    document.getElementById('dash-start-btn').addEventListener('click', startFocusTimer);
    document.getElementById('dash-pause-btn').addEventListener('click', pauseFocusTimer);
    document.getElementById('dash-reset-btn').addEventListener('click', requestResetTimer);
    document.getElementById('full-start-btn').addEventListener('click', startFocusTimer);
    document.getElementById('full-pause-btn').addEventListener('click', pauseFocusTimer);
    document.getElementById('full-finish-sw-btn').addEventListener('click', completeFocusSession);
    document.getElementById('full-reset-btn').addEventListener('click', requestResetTimer);

    document.querySelectorAll('.mode-btn[data-timer-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        pauseFocusTimer();
        timerState.mode = btn.dataset.timerMode;
        if (timerState.mode === 'break') {
          timerState.totalSeconds = 5 * 60; timerState.remainingSeconds = 5 * 60;
        } else if (timerState.mode === 'pomodoro') {
          timerState.totalSeconds = 25 * 60; timerState.remainingSeconds = 25 * 60;
        } else {
          timerState.elapsedSeconds = 0;
        }
        saveTimerState(); populateTimerSelects(); updateTimerDisplays();
      });
    });

    // Zen Focus Studio Custom Timer Form (Set / Save Preset — works for both Focus & Break!)
    document.getElementById('studio-custom-timer-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const isBreak = timerState.mode === 'break';
      const total = parseCustomHoursMinutes('studio-custom-hrs', 'studio-custom-mins', isBreak ? 120 : 240);
      if (!total) return;
      setTimerDurationMinutes(total, isBreak ? 'break' : 'pomodoro');
      showToast(`${isBreak ? '☕ Break' : '⏱ Focus'} Timer set to ${formatPresetLabel(total)}!`);
    });
    document.getElementById('studio-save-preset-btn').addEventListener('click', () => {
      const isBreak = timerState.mode === 'break';
      const total = parseCustomHoursMinutes('studio-custom-hrs', 'studio-custom-mins', isBreak ? 120 : 240);
      if (!total) return;
      addCustomTimerPreset(total, isBreak);
    });

    document.getElementById('timer-subject-select').addEventListener('change', (e) => {
      timerState.subject = e.target.value; document.getElementById('dash-subject-select').value = e.target.value;
      saveTimerState(); updateTimerDisplays();
    });
    document.getElementById('timer-tree-select').addEventListener('change', (e) => {
      if (!userData) return;
      userData.selectedTreeId = e.target.value; saveUserData(); updateTimerDisplays(); renderDashboard();
    });
    document.getElementById('timer-task-link').addEventListener('change', (e) => { timerState.linkedTaskId = e.target.value; saveTimerState(); });
    document.getElementById('deep-focus-toggle').addEventListener('change', (e) => {
      if (!userData) return;
      userData.strictTabLock = e.target.checked; saveUserData();
      showToast(userData.strictTabLock ? 'Strict Tab-Lock ON' : 'Strict Tab-Lock OFF (runs smoothly in background)');
    });
    document.getElementById('hyperbolic-toggle').addEventListener('change', (e) => {
      if (!userData) return;
      userData.hyperbolicActive = e.target.checked; saveUserData(); updateTimerDisplays();
    });

    // Distraction Brain-Dump Scratchpad
    document.getElementById('focus-scratchpad').addEventListener('input', (e) => {
      if (!userData) return;
      userData.scratchpad = e.target.value;
      saveUserData();
    });
    document.getElementById('scratchpad-clear-btn').addEventListener('click', () => {
      if (!userData) return;
      userData.scratchpad = ''; document.getElementById('focus-scratchpad').value = ''; saveUserData();
    });
    document.getElementById('scratchpad-to-task-btn').addEventListener('click', () => {
      if (!userData) return;
      const raw = document.getElementById('focus-scratchpad').value.trim();
      if (!raw) { showToast('Write a quick thought in the scratchpad first.'); return; }
      const firstLine = raw.split('\n')[0].slice(0, 120);
      userData.tasks.unshift({
        id: uid('tsk'), title: firstLine, subject: timerState.subject || userData.subjects[0]?.name || 'General',
        priority: 'Medium', estMins: 25, done: false, xpAwarded: false, completedAt: null, createdAt: Date.now()
      });
      userData.scratchpad = ''; document.getElementById('focus-scratchpad').value = '';
      saveUserData(); renderAll();
      showToast('Moved thought into Daily Intentions!');
    });

    document.querySelectorAll('.sound-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const active = window.JARVIS_AUDIO.startAmbient(btn.dataset.sound);
        document.querySelectorAll('.sound-pill').forEach(b => b.classList.toggle('active', b.dataset.sound === active));
      });
    });

    document.getElementById('full-breathe-open').addEventListener('click', openBreathingModal);
    document.getElementById('close-breathe-btn').addEventListener('click', closeBreathingModal);

    // Prep Vault Sub-tabs & Flashcards & Coding
    document.querySelectorAll('.mode-btn[data-prep-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.prepTab;
        document.querySelectorAll('.mode-btn[data-prep-tab]').forEach(b => b.classList.toggle('active', b === btn));
        document.getElementById('prep-tab-flashcards').classList.toggle('hidden', tab !== 'flashcards');
        document.getElementById('prep-tab-coding').classList.toggle('hidden', tab !== 'coding');
      });
    });

    document.getElementById('fc-category-filter').addEventListener('change', () => { fcCurrentIndex = 0; fcFlipped = false; renderFlashcardsSubTab(); });
    document.getElementById('flashcard-box').addEventListener('click', () => { fcFlipped = !fcFlipped; renderFlashcardsSubTab(); });
    document.getElementById('fc-prev-btn').addEventListener('click', () => { fcCurrentIndex--; fcFlipped = false; renderFlashcardsSubTab(); });
    document.getElementById('fc-next-btn').addEventListener('click', () => { fcCurrentIndex++; fcFlipped = false; renderFlashcardsSubTab(); });
    document.getElementById('fc-revise-btn').addEventListener('click', () => {
      const list = getFilteredFlashcards(); if (!list.length) return;
      const card = list[fcCurrentIndex];
      const cur = userData.fcStatus[card.id] || { xpAwarded: false };
      cur.state = 'revise'; userData.fcStatus[card.id] = cur; saveUserData();
      fcCurrentIndex++; fcFlipped = false; renderFlashcardsSubTab();
      showToast('Marked for Revise Again queue ↻');
    });
    document.getElementById('fc-gotit-btn').addEventListener('click', () => {
      const list = getFilteredFlashcards(); if (!list.length) return;
      const card = list[fcCurrentIndex];
      const cur = userData.fcStatus[card.id] || { xpAwarded: false };
      cur.state = 'gotit';
      if (!cur.xpAwarded) {
        cur.xpAwarded = true; userData.fcStatus[card.id] = cur; saveUserData();
        grantXP(10, 4, '📚 Flashcard Mastered!');
      } else { userData.fcStatus[card.id] = cur; saveUserData(); }
      fcCurrentIndex++; fcFlipped = false; renderFlashcardsSubTab(); renderHeader();
    });

    document.getElementById('custom-fc-form').addEventListener('submit', (e) => {
      e.preventDefault(); if (!userData) return;
      userData.customFlashcards.unshift({
        id: uid('cfc'),
        cat: document.getElementById('new-fc-cat').value,
        q: document.getElementById('new-fc-q').value.trim(),
        a: document.getElementById('new-fc-a').value.trim()
      });
      saveUserData(); e.target.reset(); fcCurrentIndex = 0; fcFlipped = false;
      renderFlashcardsSubTab(); showToast('Added custom flashcard to Vault!');
    });

    document.getElementById('custom-coding-form').addEventListener('submit', (e) => {
      e.preventDefault(); if (!userData) return;
      const lvl = Number(document.getElementById('new-code-level').value) || 7;
      userData.customCoding.unshift({
        id: 'cust_' + uid('cd'),
        level: lvl,
        topic: 'Custom',
        title: document.getElementById('new-code-title').value.trim()
      });
      saveUserData(); e.target.reset(); renderCodingSubTab();
      showToast('Added custom problem to Level ' + lvl + '!');
    });
    document.getElementById('coding-search-input').addEventListener('input', renderCodingSubTab);

    // Offline Logger
    document.getElementById('dash-offline-log-btn').addEventListener('click', openOfflineLogModal);
    document.getElementById('studio-offline-log-btn').addEventListener('click', openOfflineLogModal);
    document.getElementById('forest-offline-log-btn').addEventListener('click', openOfflineLogModal);
    document.getElementById('close-offline-modal-btn').addEventListener('click', closeOfflineLogModal);
    document.getElementById('cancel-offline-btn').addEventListener('click', closeOfflineLogModal);
    document.getElementById('offline-log-form').addEventListener('submit', (e) => {
      e.preventDefault(); if (!userData) return;
      const subj = document.getElementById('offline-subject').value;
      const mins = Math.max(5, Math.min(480, Number(document.getElementById('offline-mins').value) || 30));
      const dateStr = document.getElementById('offline-date').value;
      const treeId = document.getElementById('offline-tree').value;
      const note = document.getElementById('offline-note').value.trim();
      const dParts = dateStr ? dateStr.split('-').map(Number) : null;
      const when = dParts && dParts.length === 3 ? new Date(dParts[0], dParts[1] - 1, dParts[2], 12, 0, 0) : new Date();

      userData.sessions.unshift({ id: uid('sess'), subject: subj, treeId, minutes: mins, withered: false, offline: true, note, createdAt: when.toISOString() });
      userData.sessions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      dashGrovePage = 0; fullGrovePage = 0; closeOfflineLogModal();
      grantXP(Math.min(200, Math.max(40, Math.round(mins * 3))), Math.min(70, Math.max(15, Math.round(mins * 1.1))), `🌸 Logged ${mins}m offline study for ${subj}`);
      renderAll();
    });

    // Universal Edit Modal
    document.getElementById('close-edit-modal-btn').addEventListener('click', closeEditModal);
    document.getElementById('cancel-edit-btn').addEventListener('click', closeEditModal);
    document.getElementById('edit-modal-form').addEventListener('submit', (e) => {
      e.preventDefault(); if (!userData || !activeEditContext) return;
      const { type, id } = activeEditContext;
      if (type === 'project') {
        const p = userData.projects.find(x => x.id === id);
        if (p) {
          p.title = document.getElementById('ed-proj-title').value.trim() || p.title;
          p.stack = document.getElementById('ed-proj-stack').value.trim() || p.stack;
          p.repo = document.getElementById('ed-proj-repo').value.trim();
          p.impact = document.getElementById('ed-proj-impact').value.trim();
        }
      } else if (type === 'task') {
        const t = userData.tasks.find(x => x.id === id);
        if (t) {
          t.title = document.getElementById('ed-task-title').value.trim() || t.title;
          t.subject = document.getElementById('ed-task-subject').value;
          t.priority = document.getElementById('ed-task-prio').value;
          t.estMins = Number(document.getElementById('ed-task-mins').value) || t.estMins;
        }
      } else if (type === 'job') {
        const j = userData.jobs.find(x => x.id === id);
        if (j) {
          j.company = document.getElementById('ed-job-company').value.trim() || j.company;
          j.role = document.getElementById('ed-job-role').value.trim() || j.role;
          j.status = document.getElementById('ed-job-status').value;
          j.package = document.getElementById('ed-job-pkg').value.trim();
          j.interviewAt = document.getElementById('ed-job-iv').value;
          j.followUpDate = document.getElementById('ed-job-fu').value;
          j.resumeVer = document.getElementById('ed-job-res').value.trim();
          j.notes = document.getElementById('ed-job-notes').value.trim();
          j.updatedAt = Date.now();
        }
      } else if (type === 'codingNote') {
        const cur = userData.codingProgress[id] || { done: false, xpAwarded: false, note: '' };
        cur.note = document.getElementById('ed-code-note').value.trim();
        userData.codingProgress[id] = cur;
      }
      saveUserData(); closeEditModal(); renderAll(); showToast('Saved changes!');
    });

    // Grove Pagination & Forest Clear
    document.getElementById('dash-grove-prev').addEventListener('click', () => { dashGrovePage = Math.max(0, dashGrovePage - 1); renderDashboard(); });
    document.getElementById('dash-grove-next').addEventListener('click', () => { dashGrovePage++; renderDashboard(); });
    document.getElementById('full-grove-prev').addEventListener('click', () => { fullGrovePage = Math.max(0, fullGrovePage - 1); renderForestView(); });
    document.getElementById('full-grove-next').addEventListener('click', () => { fullGrovePage++; renderForestView(); });
    document.getElementById('forest-period-filter').addEventListener('change', () => { fullGrovePage = 0; renderForestView(); });
    document.getElementById('clear-forest-history-btn').addEventListener('click', () => {
      if (!userData || !userData.sessions.length) return;
      openConfirmModal('Clear Forest History?', 'Remove all planted bonsai trees and focus sessions?', () => {
        userData.sessions = []; userData.streak = 0; dashGrovePage = 0; fullGrovePage = 0;
        saveUserData(); renderAll(); showToast('Forest history cleared.');
      }, 'Clear All');
    });

    // CV Projects Form
    document.getElementById('project-form').addEventListener('submit', (e) => {
      e.preventDefault(); if (!userData) return;
      const now = Date.now();
      userData.projects.unshift({
        id: uid('prj'), title: document.getElementById('proj-title').value.trim(),
        stack: document.getElementById('proj-stack').value.trim(), repo: document.getElementById('proj-repo').value.trim(),
        impact: document.getElementById('proj-impact').value.trim(), startedAt: now, deadlineAt: now + 4 * 86400000,
        completed: false, completedAt: null, xpAwarded: false, daysDone: [false, false, false, false], qaChecks: [false, false, false, false, false]
      });
      saveUserData(); e.target.reset(); renderProjectsView();
      showToast('🚀 4-Day (96-Hour) sprint timer started!');
    });

    // Tasks Form
    document.getElementById('task-form').addEventListener('submit', (e) => {
      e.preventDefault(); if (!userData) return;
      userData.tasks.unshift({
        id: uid('tsk'), title: document.getElementById('task-title').value.trim(), subject: document.getElementById('task-subject').value,
        priority: document.getElementById('task-priority').value, estMins: Number(document.getElementById('task-est-mins').value) || 25,
        done: false, xpAwarded: false, completedAt: null, createdAt: Date.now()
      });
      saveUserData(); e.target.reset(); renderAll(); showToast('Added to Daily Intentions!');
    });
    document.getElementById('task-subject-filter').addEventListener('change', renderTasksView);
    document.getElementById('clear-completed-btn').addEventListener('click', () => {
      if (!userData || !userData.tasks.some(t => t.done)) return;
      openConfirmModal('Clear Completed Tasks?', 'Remove all checked-off tasks from your list?', () => {
        userData.tasks = userData.tasks.filter(t => !t.done); saveUserData(); renderAll();
      }, 'Clear');
    });

    // Jobs CRM Form
    document.getElementById('job-form').addEventListener('submit', (e) => {
      e.preventDefault(); if (!userData) return;
      const status = document.getElementById('job-status').value;
      const now = Date.now();
      userData.jobs.unshift({
        id: uid('job'), company: document.getElementById('job-company').value.trim(), role: document.getElementById('job-role').value.trim(),
        status, package: document.getElementById('job-package').value.trim(),
        interviewAt: document.getElementById('job-interview-dt').value, followUpDate: document.getElementById('job-followup-date').value,
        resumeVer: document.getElementById('job-resume-ver').value.trim(), notes: '',
        createdAt: now, updatedAt: now, offerXpAwarded: status === 'Offer'
      });
      saveUserData(); e.target.reset();
      grantXP(40, 10, '💼 Application added to Interview CRM');
      renderAll();
    });
    document.getElementById('job-status-filter').addEventListener('change', renderJobsView);

    // Weekly Report Controls
    document.getElementById('week-start-select').addEventListener('change', (e) => {
      if (!userData) return;
      userData.weekStartDay = Number(e.target.value);
      userData.lastTrackedWeekKey = getWeekWindowForDate(new Date(), userData.weekStartDay).weekKey;
      saveUserData(); renderAll(); showToast('Updated Week Start Day!');
    });
    document.getElementById('save-week-snapshot-btn').addEventListener('click', () => {
      if (!userData) return;
      const snap = buildReportRecordForWindow(userData, getWeekWindowForDate(new Date(), userData.weekStartDay ?? 1), false);
      snap.isManualSnapshot = true;
      userData.weeklyHistory = userData.weeklyHistory || [];
      userData.weeklyHistory.unshift(snap);
      saveUserData(); renderReportsView(); showToast('📌 Saved snapshot into Weekly Report history!');
    });
    document.getElementById('view-current-week-btn').addEventListener('click', () => { selectedArchiveId = null; renderReportsView(); });
    document.getElementById('download-report-png-btn').addEventListener('click', exportReportPNG);

    // Streak Freeze Shield Purchase
    document.getElementById('buy-freeze-btn').addEventListener('click', () => {
      if (!userData) return;
      if (userData.coins < 150) { showToast(`Need ${150 - userData.coins} more Focus Coins to buy a Streak Freeze Shield!`); return; }
      userData.coins -= 150;
      userData.streakFreezes = (userData.streakFreezes || 0) + 1;
      saveUserData(); launchConfetti(); renderAll();
      showToast('🛡 Purchased Streak Freeze Shield! Your streak is now protected.');
    });

    // Profile Save, PIN Change, Backup, Reset & Delete Profile
    document.getElementById('save-profile-btn').addEventListener('click', async () => {
      if (!userData) return;
      userData.name = document.getElementById('prof-edit-name').value.trim() || userData.name;
      userData.age = Number(document.getElementById('prof-edit-age').value) || userData.age;
      userData.goal = document.getElementById('prof-edit-goal').value.trim();
      userData.dailyTargetHours = Number(document.getElementById('prof-edit-daily').value) || 4;
      userData.whyUse = document.getElementById('prof-edit-why').value.trim();
      userData.whatsappBackup = document.getElementById('backup-wa-number').value.trim();

      const newPin = document.getElementById('prof-new-pin').value.trim();
      if (newPin) {
        if (!/^\d{4}$/.test(newPin)) { showToast('Privacy PIN must be exactly 4 digits.'); return; }
        userData.pinSalt = uid('salt');
        userData.pinHash = await hashPin(newPin, userData.pinSalt);
        showToast('Profile & new 4-digit Privacy PIN updated!');
      } else {
        showToast('Profile details saved!');
      }
      saveUserData(); renderAll();
    });

    document.getElementById('wa-send-backup-btn').addEventListener('click', sendBackupToWhatsApp);
    document.getElementById('wa-copy-backup-btn').addEventListener('click', () => {
      if (!userData) return;
      navigator.clipboard?.writeText(encodeBackupCode(userData));
      userData.lastBackupAt = new Date().toISOString(); saveUserData(); renderProfileView(); checkBackupReminder();
      showToast('📋 Backup code copied! Paste it into your personal WhatsApp chat.');
    });
    document.getElementById('wa-restore-btn').addEventListener('click', () => {
      const raw = document.getElementById('wa-restore-input').value;
      try {
        const restored = decodeBackupCode(raw);
        openConfirmModal(
          'Preview & Confirm Restore',
          `${describeBackupPreview(restored)}. Overwrite current profile data on this device?`,
          () => {
            restored.id = activeProfileId;
            restored.pinSalt = userData.pinSalt;
            restored.pinHash = userData.pinHash;
            userData = restored;
            saveUserData(); applyTheme(userData.theme || 'light');
            document.getElementById('wa-restore-input').value = '';
            renderAll(); launchConfetti();
            showToast('📥 Backup restored cleanly!');
          },
          'Restore Now'
        );
      } catch (err) { showToast(`Restore failed: ${err.message}`); }
    });
    document.getElementById('json-download-btn').addEventListener('click', () => {
      const fname = downloadJSONFile(); showToast(`⬇ Saved local backup: ${fname}`);
    });
    document.getElementById('json-import-input').addEventListener('change', (e) => {
      const file = e.target.files[0]; if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const restored = decodeBackupCode(reader.result);
          openConfirmModal('Preview & Import JSON', describeBackupPreview(restored), () => {
            restored.id = activeProfileId; restored.pinSalt = userData.pinSalt; restored.pinHash = userData.pinHash;
            userData = restored; saveUserData(); applyTheme(userData.theme || 'light');
            renderAll(); launchConfetti(); showToast('⬆ JSON backup restored cleanly!');
          }, 'Import Now');
        } catch (err) { showToast(`Import failed: ${err.message}`); }
      };
      reader.readAsText(file); e.target.value = '';
    });

    document.getElementById('subject-form').addEventListener('submit', (e) => {
      e.preventDefault(); if (!userData) return;
      const name = document.getElementById('new-subject-name').value.trim();
      const color = document.getElementById('new-subject-color').value;
      if (!name) return;
      if (userData.subjects.some(s => s.name.toLowerCase() === name.toLowerCase())) { showToast('Subject already exists.'); return; }
      userData.subjects.push({ name, color }); saveUserData(); e.target.reset(); renderAll();
      showToast(`Added subject "${name}"`);
    });

    document.getElementById('wipe-all-data-btn').addEventListener('click', () => {
      if (!userData) return;
      openConfirmModal('Reset All Prep Data?', 'Clear all bonsai trees, tasks, job apps, CV projects, coding progress, weekly history, XP, and coins back to zero?', () => {
        performResetTimer(false);
        userData.sessions = []; userData.tasks = []; userData.jobs = []; userData.projects = [];
        userData.weeklyHistory = []; userData.fcStatus = {}; userData.codingProgress = {};
        userData.xp = 0; userData.coins = 0; userData.streak = 0; userData.streakFreezes = 0; userData.freezeDatesUsed = [];
        userData.ownedTrees = ['peach-blossom', 'sakura-celadon']; userData.selectedTreeId = 'peach-blossom';
        selectedArchiveId = null; dashGrovePage = 0; fullGrovePage = 0;
        saveUserData(); renderAll(); showToast('All prep data reset cleanly!');
      }, 'Reset Data');
    });

    document.getElementById('delete-profile-btn').addEventListener('click', () => {
      if (!userData || !activeProfileId) return;
      const targetPid = activeProfileId;
      openConfirmModal('Delete This Profile?', `Permanently delete ${userData.name}'s profile and all data from this browser?`, () => {
        permanentlyDeleteUserById(targetPid);
      }, 'Delete Profile');
    });

    // JARVIS Welcome Pop-Up close handlers
    document.getElementById('jarvis-welcome-enter-btn').addEventListener('click', closeJarvisWelcomePopup);
    document.getElementById('jarvis-welcome-modal').addEventListener('click', (e) => {
      if (e.target && e.target.id === 'jarvis-welcome-modal') closeJarvisWelcomePopup();
    });

    // Delete User Modal (from Privacy Gate)
    document.getElementById('close-del-user-btn').addEventListener('click', closeDeleteUserModal);
    document.getElementById('cancel-del-user-btn').addEventListener('click', closeDeleteUserModal);
    document.getElementById('del-user-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = document.getElementById('del-user-error');
      err.textContent = '';
      const pid = pendingDeleteUserId;
      const p = profilesMap[pid];
      if (!p) { closeDeleteUserModal(); return; }
      if (p.pinHash) {
        const entered = document.getElementById('del-user-pin-input').value.trim();
        if (!/^\d{4}$/.test(entered)) { err.textContent = 'Enter the 4-digit PIN to delete.'; return; }
        const h = await hashPin(entered, p.pinSalt);
        if (h !== p.pinHash) { err.textContent = 'Incorrect PIN.'; return; }
      }
      closeDeleteUserModal();
      permanentlyDeleteUserById(pid);
    });

    document.getElementById('force-del-user-btn').addEventListener('click', () => {
      const pid = pendingDeleteUserId;
      const p = profilesMap[pid];
      if (!p) return;
      closeDeleteUserModal();
      openConfirmModal(
        `Force Delete ${p.name}?`,
        `This will permanently erase ${p.name}'s entire JARVIS profile and data without PIN.`,
        () => permanentlyDeleteUserById(pid),
        'Force Delete'
      );
    });
  }

  // ===================== BOOTSTRAP =====================
  function registerServiceWorker() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  function init() {
    // Clean up legacy Notes Vault IndexedDB if present from earlier test builds
    try { if (window.indexedDB && indexedDB.deleteDatabase) indexedDB.deleteDatabase('jarvis_notes_vault_db'); } catch (e) {}
    registerServiceWorker();
    bindEvents();
    startProjectCountdownTicker();
    // Privacy-first: ALWAYS start on the "Who is entering today?" Profile + PIN Gate!
    renderPrivacyGate();
    clearInterval(rolloverCheckInterval);
    rolloverCheckInterval = setInterval(() => { if (userData) syncWeeklyRollover(); }, 60000);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
