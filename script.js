/* STATE */
let entries = [];
let compassItems = [];
let achievements = [];
let currentEntryId = null;
let currentTab = 'check-in';
let autosaveTimer = null;
let activeMoodFilter = 'all';
let currentTheme = 'light';
let currentFont = 'font-sans-custom';
let currentFontSize = 16;
let masterPasswordHash = null;
let isLocked = false;

const THERAPY_PROMPTS = [
    "What emotion am I naming right now, and where do I feel it physically?",
"What boundary would protect my peace today?",
"What am I holding onto that isn't actually mine to carry?",
"What went slightly better than expected recently?",
"If a trusted friend felt what I feel right now, what would I say to them?",
"What small act of self-respect can I do in the next hour?"
];

const ZEN_THOUGHTS = [
    "One step is enough for today.",
"You have survived 100% of your hardest days.",
"Progress is not always linear.",
"Feelings are real signals, not always permanent facts.",
"Rest is part of the work, not a detour from it."
];

window.addEventListener('DOMContentLoaded', () => {
    loadSettings();
    loadAllData();
    setZenThought();
    switchTab('check-in');
    checkSecurityOnStartup();
    setupAutoLockOnIdle();
});

/* SECURITY */
async function hashPassword(password) {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    if (window.crypto && window.crypto.subtle) {
        const digest = await window.crypto.subtle.digest('SHA-256', data);
        return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
    return btoa(password);
}

function checkSecurityOnStartup() {
    masterPasswordHash = localStorage.getItem('grounded_master_pass');
    if (masterPasswordHash) {
        lockApp();
    } else {
        unlockAppSuccess();
    }
}

async function handleUnlock(e) {
    e.preventDefault();
    masterPasswordHash = localStorage.getItem('grounded_master_pass');
    if (!masterPasswordHash) {
        unlockAppSuccess();
        return;
    }
    const inputPass = document.getElementById('lock-password-input').value;
    const inputHash = await hashPassword(inputPass);

    if (inputHash === masterPasswordHash) {
        document.getElementById('lock-error').classList.add('hidden');
        document.getElementById('lock-password-input').value = '';
        unlockAppSuccess();
    } else {
        document.getElementById('lock-error').classList.remove('hidden');
    }
}

function lockApp() {
    masterPasswordHash = localStorage.getItem('grounded_master_pass');
    if (!masterPasswordHash) {
        alert('Set a password in Settings first before locking.');
        openSettingsModal();
        return;
    }

    isLocked = true;
    const lockScreen = document.getElementById('lock-screen');
    lockScreen.classList.remove('hidden', 'opacity-0', 'pointer-events-none');
    document.getElementById('app-container').classList.add('opacity-0');
    document.getElementById('lock-password-input').focus();
}

function unlockAppSuccess() {
    isLocked = false;
    document.getElementById('lock-screen').classList.add('opacity-0', 'pointer-events-none');
    document.getElementById('app-container').classList.remove('opacity-0');

    if (entries.length === 0) {
        createNewEntry();
    } else if (!currentEntryId) {
        selectEntry(entries[0].id);
    }

    renderCompassAndTada();
    renderAchievements();
    updateStreakCounter();maybeShowIntroScreen();
}

/* TABS */
function switchTab(tabName) {
    currentTab = tabName;
    document.querySelectorAll('.tab-panel').forEach(panel => panel.classList.add('hidden'));
    const activePanel = document.getElementById(`tab-${tabName}`);
    if (activePanel) activePanel.classList.remove('hidden');

    document.querySelectorAll('.nav-tab').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
}

/* DAILY CHECK-IN & ENTRIES */
function createNewEntry() {
    const newEntry = {
        id: 'entry_' + Date.now(),
        title: 'Daily Check-In',
        date: new Date().toISOString().slice(0, 16),
        mood: '😌',
        tags: '',
        around: '',
        intention: '',
        reality: '',
        content: '',
        lastModified: Date.now()
    };

    entries.unshift(newEntry);
    saveEntriesToStorage();
    renderEntriesList();
    selectEntry(newEntry.id);
    switchTab('check-in');
    document.getElementById('entry-around').focus();
}

function selectEntry(id) {
    currentEntryId = id;
    const entry = entries.find(e => e.id === id);
    if (!entry) return;

    document.getElementById('entry-title').value = entry.title || '';
    document.getElementById('entry-date').value = entry.date || new Date().toISOString().slice(0, 16);
    document.getElementById('entry-tags').value = entry.tags || '';
    document.getElementById('entry-around').value = entry.around || '';
    document.getElementById('entry-intention').value = entry.intention || '';
    document.getElementById('entry-reality').value = entry.reality || '';
    document.getElementById('editor').innerHTML = entry.content || '';

    updateMoodUI(entry.mood || '😌');
    updateCounts();
    renderEntriesList();
}

function handleContentChange() {
    if (!currentEntryId) return;
    const entry = entries.find(e => e.id === currentEntryId);
    if (!entry) return;

    entry.title = document.getElementById('entry-title').value || 'Daily Check-In';
    entry.date = document.getElementById('entry-date').value;
    entry.tags = document.getElementById('entry-tags').value;
    entry.around = document.getElementById('entry-around').value;
    entry.intention = document.getElementById('entry-intention').value;
    entry.reality = document.getElementById('entry-reality').value;
    entry.content = document.getElementById('editor').innerHTML;
    entry.lastModified = Date.now();

    updateCounts();
    showSavingIndicator();

    clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(() => {
        saveEntriesToStorage();
        renderEntriesList();
        showSavedIndicator();
        updateStreakCounter();
    }, 500);
}

function updateEntryMetadata() {
    handleContentChange();
}

function deleteCurrentEntry() {
    if (!currentEntryId) return;
    if (!confirm('Delete this check-in entry?')) return;

    entries = entries.filter(e => e.id !== currentEntryId);
    saveEntriesToStorage();
    if (entries.length > 0) {
        selectEntry(entries[0].id);
    } else {
        createNewEntry();
    }
}

/* LIFE COMPASS (ACTIONS) & TADA! */
function addCompassItem() {
    const input = document.getElementById('compass-input');
    const pillar = document.getElementById('compass-pillar').value;
    const text = input.value.trim();
    if (!text) return;

    compassItems.unshift({
        id: 'cmp_' + Date.now(),
                         text,
                         pillar,
                         completed: false
    });
    input.value = '';
    saveCompassToStorage();
    renderCompassAndTada();
}

function toggleCompassItem(id) {
    const item = compassItems.find(i => i.id === id);
    if (!item) return;
    item.completed = !item.completed;
    saveCompassToStorage();
    renderCompassAndTada();
}

function deleteCompassItem(id) {
    compassItems = compassItems.filter(i => i.id !== id);
    saveCompassToStorage();
    renderCompassAndTada();
}

function clearTada() {
    compassItems = compassItems.filter(i => !i.completed);
    saveCompassToStorage();
    renderCompassAndTada();
}

function promoteToHallOfFame(id) {
    const item = compassItems.find(i => i.id === id);
    if (!item || !item.completed) return;

    achievements.unshift({
        id: 'ach_' + Date.now(),
                         text: `✨ ${item.text} (${item.pillar})`,
                         date: new Date().toLocaleDateString()
    });
    compassItems = compassItems.filter(i => i.id !== id);
    saveCompassToStorage();
    saveAchievementsToStorage();
    renderCompassAndTada();
    renderAchievements();
}

function renderCompassAndTada() {
    const compassList = document.getElementById('compass-list');
    const tadaList = document.getElementById('tada-list');
    const activeItems = compassItems.filter(i => !i.completed);
    const doneItems = compassItems.filter(i => i.completed);

    const total = compassItems.length;
    const pct = total > 0 ? Math.round((doneItems.length / total) * 100) : 0;
    document.getElementById('progress-bar').style.width = `${pct}%`;
    document.getElementById('progress-label').textContent = `${pct}% Complete`;

    compassList.innerHTML = activeItems.length === 0
    ? `<li class="text-xs py-4 text-center" style="color: var(--text-faint);">No active steps yet. Add one small thing above.</li>`
    : activeItems.map(item => `
    <li class="p-3 rounded-xl border flex items-center justify-between gap-3" style="background-color: var(--bg-input); border-color: var(--border);">
    <div class="min-w-0">
    <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-500 mr-2">${escapeHtml(item.pillar || 'Life')}</span>
    <span class="text-sm break-words">${escapeHtml(item.text)}</span>
    </div>
    <div class="flex items-center gap-1.5 shrink-0">
    <button onclick="toggleCompassItem('${item.id}')" class="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-medium">Done</button>
    <button onclick="deleteCompassItem('${item.id}')" class="px-2.5 py-1 rounded-lg bg-red-500/15 text-red-400 text-xs">Del</button>
    </div>
    </li>
    `).join('');

    tadaList.innerHTML = doneItems.length === 0
    ? `<li class="text-xs py-4 text-center" style="color: var(--text-faint);">Completed wins show up here.</li>`
    : doneItems.map(item => `
    <li class="p-3 rounded-xl border flex items-center justify-between gap-3" style="background-color: var(--bg-input); border-color: var(--border);">
    <div class="min-w-0">
    <span class="text-sm line-through opacity-80 break-words">${escapeHtml(item.text)}</span>
    </div>
    <div class="flex items-center gap-1.5 shrink-0">
    <button onclick="promoteToHallOfFame('${item.id}')" class="px-2.5 py-1 rounded-lg bg-amber-300 text-slate-900 text-xs font-semibold">Hall of Fame</button>
    <button onclick="toggleCompassItem('${item.id}')" class="px-2.5 py-1 rounded-lg border text-xs" style="border-color: var(--border);">Undo</button>
    </div>
    </li>
    `).join('');
}

/* HALL OF FAME */
function saveAchievement() {
    const input = document.getElementById('achievement-input');
    const text = input.value.trim();
    if (!text) return;

    achievements.unshift({
        id: 'ach_' + Date.now(),
                         text,
                         date: new Date().toLocaleDateString()
    });
    input.value = '';
    saveAchievementsToStorage();
    renderAchievements();
}

function deleteAchievement(id) {
    achievements = achievements.filter(a => a.id !== id);
    saveAchievementsToStorage();
    renderAchievements();
}

function renderAchievements() {
    const container = document.getElementById('achievements-display');
    if (achievements.length === 0) {
        container.innerHTML = `<div class="p-6 rounded-2xl border text-center text-xs" style="background-color: var(--bg-surface-2); border-color: var(--border); color: var(--text-faint);">Your Hall of Fame is empty. Add a win or promote a completed Tada item.</div>`;
        return;
    }

    container.innerHTML = achievements.map(a => `
    <div class="p-4 rounded-2xl border flex items-start justify-between gap-3" style="background-color: var(--bg-surface-2); border-color: var(--border);">
    <div>
    <div class="text-xs font-semibold text-amber-500 mb-1">${escapeHtml(a.date)}</div>
    <p class="text-sm whitespace-pre-wrap">${escapeHtml(a.text)}</p>
    </div>
    <button onclick="deleteAchievement('${a.id}')" class="text-xs text-red-400 hover:text-red-600 shrink-0">Delete</button>
    </div>
    `).join('');
}

/* STORAGE & LIST */
function saveEntriesToStorage() {
    localStorage.setItem('grounded_entries_data', JSON.stringify(entries));
}

function saveCompassToStorage() {
    localStorage.setItem('grounded_compass_data', JSON.stringify(compassItems));
}

function saveAchievementsToStorage() {
    localStorage.setItem('grounded_achievements_data', JSON.stringify(achievements));
}

function readArray(key) {
    try {
        const raw = localStorage.getItem(key);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function loadAllData() {
    entries = readArray('grounded_entries_data');
    compassItems = readArray('grounded_compass_data');
    achievements = readArray('grounded_achievements_data');
}

function renderEntriesList() {
    const container = document.getElementById('entries-list');
    const searchVal = document.getElementById('search-input').value.toLowerCase();

    const filtered = entries.filter(entry => {
        const hay = `${entry.title || ''} ${entry.tags || ''} ${entry.around || ''} ${entry.intention || ''} ${entry.reality || ''} ${entry.content || ''}`.toLowerCase();
        const matchesSearch = hay.includes(searchVal);
        const matchesMood = activeMoodFilter === 'all' || entry.mood === activeMoodFilter;
        return matchesSearch && matchesMood;
    });

    document.getElementById('total-entries-count').textContent = `${entries.length} Entries`;

    if (filtered.length === 0) {
        container.innerHTML = `<div class="text-center py-8 text-xs" style="color: var(--text-faint);">No matching entries.</div>`;
        return;
    }

    container.innerHTML = filtered.map(entry => {
        const isSelected = entry.id === currentEntryId;
        const dateLabel = new Date(entry.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
        const preview = entry.intention || entry.around || stripHtml(entry.content) || 'No notes yet...';

        return `
        <div onclick="selectEntry('${entry.id}'); switchTab('check-in');"
        class="p-3 rounded-xl border transition cursor-pointer ${isSelected ? 'border-indigo-400 shadow-sm' : ''}"
        style="background-color: var(--bg-surface-2); border-color: ${isSelected ? '#818cf8' : 'var(--border)'};">
        <div class="flex items-center justify-between mb-1">
        <span class="text-xs font-semibold" style="color: var(--text-muted);">${dateLabel}</span>
        <span class="text-sm">${entry.mood || '😌'}</span>
        </div>
        <h4 class="text-sm font-bold truncate mb-1">${escapeHtml(entry.title || 'Daily Check-In')}</h4>
        <p class="text-xs line-clamp-2" style="color: var(--text-muted);">${escapeHtml(preview)}</p>
        </div>
        `;
    }).join('');
}

function filterEntries() {
    const val = document.getElementById('search-input').value;
    document.getElementById('clear-search-btn').classList.toggle('hidden', val.length === 0);
    renderEntriesList();
}

function clearSearch() {
    document.getElementById('search-input').value = '';
    document.getElementById('clear-search-btn').classList.add('hidden');
    renderEntriesList();
}

function toggleMoodFilter(mood) {
    activeMoodFilter = mood;
    renderEntriesList();
}

/* EDITOR & FORMATTING */
function formatText(command, value = null) {
    document.execCommand(command, false, value);
    document.getElementById('editor').focus();
    handleContentChange();
}

function insertWritingPrompt() {
    const prompt = THERAPY_PROMPTS[Math.floor(Math.random() * THERAPY_PROMPTS.length)];
    const editor = document.getElementById('editor');
    editor.innerHTML += `<blockquote><strong>Prompt:</strong> ${escapeHtml(prompt)}</blockquote><p><br></p>`;
    handleContentChange();
}

function selectMood(mood) {
    if (!currentEntryId) return;
    const entry = entries.find(e => e.id === currentEntryId);
    if (!entry) return;
    entry.mood = mood;
    updateMoodUI(mood);
    handleContentChange();
}

function updateMoodUI(activeMood) {
    document.querySelectorAll('.mood-opt').forEach(btn => {
        const match = btn.textContent.trim() === activeMood;
        btn.classList.toggle('bg-white', match);
        btn.classList.toggle('dark:bg-slate-700', match);
        btn.classList.toggle('shadow-sm', match);
        btn.classList.toggle('scale-110', match);
    });
}

function updateCounts() {
    const parts = [
        document.getElementById('entry-around').value,
        document.getElementById('entry-intention').value,
        document.getElementById('entry-reality').value,
        document.getElementById('editor').innerText || ''
    ];
    const combined = parts.join(' ').trim();
    const words = combined ? combined.split(/\s+/).length : 0;
    document.getElementById('word-count').textContent = `${words} words`;
    document.getElementById('char-count').textContent = `${combined.length} characters`;
}

/* THEMES & TYPOGRAPHY */
const DARK_THEMES = new Set(['dark', 'forest', 'cachy', 'oled', 'nord', 'mocha']);

function setTheme(theme) {
    currentTheme = theme;
    const body = document.getElementById('app-body');
    body.classList.remove('dark');
    body.setAttribute('data-theme', theme);
    if (DARK_THEMES.has(theme)) body.classList.add('dark');
    localStorage.setItem('grounded_theme', theme);
}

function changeFontFamily(fontClass) {
    currentFont = fontClass;
    const editor = document.getElementById('editor');
    editor.classList.remove('font-sans-custom', 'font-serif-custom', 'font-mono-custom', 'font-handwriting-custom', 'font-dyslexic-custom');
    editor.classList.add(fontClass);
    document.getElementById('quick-font-select').value = fontClass;
    document.getElementById('modal-font-select').value = fontClass;
    localStorage.setItem('grounded_font', fontClass);
}

function adjustFontSize(delta) {
    currentFontSize = Math.min(Math.max(12, currentFontSize + delta), 28);
    applyFontSize();
}

function updateFontSizeFromSlider(val) {
    currentFontSize = parseInt(val, 10);
    applyFontSize();
}

function applyFontSize() {
    const editor = document.getElementById('editor');
    editor.style.fontSize = `${currentFontSize}px`;
    document.getElementById('font-size-label').textContent = `${currentFontSize}px`;
    document.getElementById('font-size-modal-label').textContent = `${currentFontSize}px`;
    document.getElementById('font-size-slider').value = currentFontSize;
    localStorage.setItem('grounded_font_size', String(currentFontSize));
}

function loadSettings() {
    setTheme(localStorage.getItem('grounded_theme') || 'light');
    changeFontFamily(localStorage.getItem('grounded_font') || 'font-sans-custom');
    currentFontSize = parseInt(localStorage.getItem('grounded_font_size') || '16', 10);
    applyFontSize();
}

/* PASSWORD & IDLE LOCK */
async function promptSetPassword() {
    const pass = prompt('Enter a new Password or PIN:');
    if (pass && pass.trim().length > 0) {
        masterPasswordHash = await hashPassword(pass.trim());
        localStorage.setItem('grounded_master_pass', masterPasswordHash);
        updateSecurityBadges();
        alert('Password lock enabled.');
    }
}

function removePassword() {
    if (!confirm('Remove password lock?')) return;
    localStorage.removeItem('grounded_master_pass');
    masterPasswordHash = null;
    updateSecurityBadges();
}

function updateSecurityBadges() {
    const badge = document.getElementById('lock-status-badge');
    const removeBtn = document.getElementById('remove-pass-btn');
    if (masterPasswordHash) {
        badge.textContent = 'Active';
        badge.className = 'px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700';
        removeBtn.classList.remove('hidden');
    } else {
        badge.textContent = 'Off';
        badge.className = 'px-2.5 py-1 rounded-full text-xs font-medium bg-slate-200 text-slate-600';
        removeBtn.classList.add('hidden');
    }
}

function setupAutoLockOnIdle() {
    let timer;
    const reset = () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            if (masterPasswordHash && !isLocked) lockApp();
        }, 15 * 60 * 1000);
    };
    ['load', 'mousemove', 'mousedown', 'touchstart', 'click', 'keypress'].forEach(evt => window.addEventListener(evt, reset));
}

/* BACKUP & RESTORE (supports both Grounded and legacy Zen backups) */
function exportData() {
    const payload = {
        app: 'grounded',
        entries,
        compassItems,
        achievements,
        exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `grounded_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function importData(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);
            if (Array.isArray(data)) {
                entries = data;
            } else {
                if (Array.isArray(data.entries)) entries = data.entries;
                if (Array.isArray(data.compassItems)) compassItems = data.compassItems;
                if (Array.isArray(data.todos)) {
                    compassItems = data.todos.map((t, i) => ({
                        id: 'imp_' + Date.now() + '_' + i,
                                                             text: t.text || '',
                                                             pillar: 'Life',
                                                             completed: Boolean(t.completed)
                    }));
                }
                if (Array.isArray(data.achievements)) {
                    achievements = data.achievements.map((a, i) => ({
                        id: a.id || ('ach_imp_' + Date.now() + '_' + i),
                                                                    text: a.text || '',
                                                                    date: a.date || new Date().toLocaleDateString()
                    }));
                }
                if (Array.isArray(data.journal) && entries.length === 0) {
                    entries = data.journal.map((j, i) => ({
                        id: 'j_imp_' + Date.now() + '_' + i,
                                                          title: 'Imported Reflection',
                                                          date: new Date().toISOString().slice(0, 16),
                                                          mood: '😌',
                                                          tags: 'zen-import',
                                                          around: '',
                                                          intention: '',
                                                          reality: '',
                                                          content: `<p>${escapeHtml(j.text || '')}</p>`,
                                                          lastModified: Date.now()
                    }));
                }
            }

            saveEntriesToStorage();
            saveCompassToStorage();
            saveAchievementsToStorage();
            renderEntriesList();
            renderCompassAndTada();
            renderAchievements();
            if (entries.length > 0) selectEntry(entries[0].id);
            alert('Backup restored successfully.');
            closeSettingsModal();
        } catch {
            alert('Could not parse backup JSON.');
        } finally {
            event.target.value = '';
        }
    };
    reader.readAsText(file);
}

/* HELPERS */
function setZenThought() {
    const thought = ZEN_THOUGHTS[Math.floor(Math.random() * ZEN_THOUGHTS.length)];
    document.getElementById('zen-thought').textContent = `"${thought}"`;
}

function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('-translate-x-full');
}

function openSettingsModal() {
    updateSecurityBadges();
    document.getElementById('settings-modal').classList.remove('hidden');
}

function closeSettingsModal() {
    document.getElementById('settings-modal').classList.add('hidden');
}

function showSavingIndicator() {
    document.getElementById('autosave-status').innerHTML = `<i class="fa-solid fa-spinner animate-spin text-indigo-500"></i> <span>Saving...</span>`;
}

function showSavedIndicator() {
    document.getElementById('autosave-status').innerHTML = `<i class="fa-solid fa-check text-emerald-500"></i> <span>Saved</span>`;
}

function updateStreakCounter() {
    const days = new Set(entries.map(e => new Date(e.date).toDateString()));
    document.getElementById('streak-counter').textContent = `${days.size} Days Active`;
}

function stripHtml(html) {
    const div = document.createElement('div');
    div.innerHTML = html || '';
    return div.textContent || div.innerText || '';
}

function escapeHtml(str) {
    return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}


function maybeShowIntroScreen() {
    if (localStorage.getItem('grounded_intro_seen') === 'true') return;
    const intro = document.getElementById('intro-screen');
    if (intro) intro.classList.remove('hidden');
}

function dismissIntroScreen(openSecuritySettings = false) {
    const checkbox = document.getElementById('intro-dismiss-forever');
    if (!checkbox || checkbox.checked) {
        localStorage.setItem('grounded_intro_seen', 'true');
    }
    const intro = document.getElementById('intro-screen');
    if (intro) intro.classList.add('hidden');

    if (openSecuritySettings) {
        openSettingsModal();
    }
}
