/**
 * MindPrep – Mental Wellness Tracker
 * app.js | Frontend logic, API calls, streak, breathing timer
 * @author MindPrep Team
 */

'use strict';

/* ============================================================
   1. CONSTANTS & CONFIG
   ============================================================ */

/** @type {string} Backend API base URL */
const API_BASE = window.location.origin;

/** @type {string} localStorage key for streak data */
const STREAK_KEY = 'mindprep_streak';

/** @type {string} localStorage key for dark mode preference */
const THEME_KEY = 'mindprep_theme';

/** @type {Object} Breathing exercise phases (seconds each) */
const BREATHING_PHASES = {
  inhale: { label: 'Inhale…',   seconds: 4, class: 'inhale' },
  hold1:  { label: 'Hold…',     seconds: 4, class: 'hold'   },
  exhale: { label: 'Exhale…',   seconds: 4, class: 'exhale' },
  hold2:  { label: 'Hold…',     seconds: 4, class: 'hold2'  },
};

/** @type {string[]} Ordered breathing phase keys */
const PHASE_ORDER = ['inhale', 'hold1', 'exhale', 'hold2'];

/** @type {Object} Mood emoji map */
const MOOD_MAP = {
  happy:     '😊',
  calm:      '😌',
  anxious:   '😰',
  stressed:  '😤',
  'burnt-out': '😞',
};

/* ============================================================
   2. DOM REFERENCES
   ============================================================ */

const $ = (id) => document.getElementById(id);

const DOM = {
  // Form
  form:             $('wellness-form'),
  examType:         $('exam-type'),
  moodInputs:       () => document.querySelectorAll('input[name="mood"]'),
  studySlider:      $('study-hours'),
  studyValue:       $('study-hours-value'),
  sleepSlider:      $('sleep-hours'),
  sleepValue:       $('sleep-hours-value'),
  journal:          $('journal-entry'),
  journalCount:     $('journal-count'),
  submitBtn:        $('submit-btn'),
  resetBtn:         $('reset-btn'),
  moodError:        $('mood-error'),

  // Results
  resultsSection:   $('results-section'),
  resultMood:       $('result-mood'),
  resultStudy:      $('result-study'),
  resultSleep:      $('result-sleep'),
  resultScore:      $('result-score'),
  wellnessProgress: $('wellness-progress'),
  progressPct:      $('progress-pct'),

  // Streak
  streakCount:      $('streak-count'),

  // Breathing
  breathCircle:     $('breath-circle'),
  breathingInstr:   $('breathing-instruction'),
  breathingTimer:   $('breathing-timer'),
  breathingStart:   $('breathing-start'),
  breathingStop:    $('breathing-stop'),
  breathingReset:   $('breathing-reset'),

  // UI
  spinner:          $('loading-spinner'),
  toast:            $('toast'),
  darkToggle:       $('dark-mode-toggle'),
};

/* ============================================================
   3. STATE
   ============================================================ */

/** @type {Object} App state */
const state = {
  breathingActive:   false,
  breathingPhaseIdx: 0,
  breathingInterval: null,
  breathingCountdown: 0,
  currentPhaseTimeout: null,
  lastSubmission:    null,
};

/* ============================================================
   4. UTILITY FUNCTIONS
   ============================================================ */

/**
 * Sanitize user input to prevent XSS
 * @param {string} str - Raw input string
 * @returns {string} Sanitized string
 */
function sanitize(str) {
  const div = document.createElement('div');
  div.textContent = String(str);
  return div.innerHTML;
}

/**
 * Show a toast notification
 * @param {string} message - Message to display
 * @param {number} [duration=3000] - Duration in ms
 */
function showToast(message, duration = 3000) {
  const toast = DOM.toast;
  toast.textContent = message;
  toast.removeAttribute('hidden');
  toast.classList.add('show');
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.setAttribute('hidden', ''), 300);
  }, duration);
}

/**
 * Show or hide the loading spinner
 * @param {boolean} visible
 */
function setSpinner(visible) {
  if (visible) {
    DOM.spinner.removeAttribute('hidden');
  } else {
    DOM.spinner.setAttribute('hidden', '');
  }
}

/**
 * Get the currently selected mood value
 * @returns {string|null}
 */
function getSelectedMood() {
  const checked = document.querySelector('input[name="mood"]:checked');
  return checked ? checked.value : null;
}

/**
 * Scroll element into view smoothly
 * @param {HTMLElement} el
 */
function scrollTo(el) {
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ============================================================
   5. THEME (DARK MODE)
   ============================================================ */

/**
 * Apply theme to document
 * @param {'light'|'dark'} theme
 */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  DOM.darkToggle.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
  DOM.darkToggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  localStorage.setItem(THEME_KEY, theme);
}

/**
 * Toggle between light and dark mode
 */
function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  applyTheme(current === 'light' ? 'dark' : 'light');
}

/**
 * Initialise theme from localStorage or system preference
 */
function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved) {
    applyTheme(saved);
  } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
    applyTheme('dark');
  }
}

/* ============================================================
   6. STREAK TRACKER
   ============================================================ */

/**
 * Load streak data from localStorage
 * @returns {{ count: number, lastDate: string|null }}
 */
function loadStreak() {
  try {
    const raw = localStorage.getItem(STREAK_KEY);
    return raw ? JSON.parse(raw) : { count: 0, lastDate: null };
  } catch {
    return { count: 0, lastDate: null };
  }
}

/**
 * Update streak on successful check-in and persist to localStorage
 * @returns {number} Updated streak count
 */
function updateStreak() {
  const today = new Date().toISOString().slice(0, 10);
  const streak = loadStreak();

  if (streak.lastDate === today) {
    return streak.count; // already checked in today
  }

  const yesterday = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  const newCount = streak.lastDate === yesterday ? streak.count + 1 : 1;
  const updated = { count: newCount, lastDate: today };

  localStorage.setItem(STREAK_KEY, JSON.stringify(updated));
  return newCount;
}

/**
 * Render streak count in header
 */
function renderStreak() {
  const { count } = loadStreak();
  DOM.streakCount.textContent = count;
  DOM.streakCount.setAttribute('aria-label', `${count} days streak`);
}

/* ============================================================
   7. SLIDER UPDATES
   ============================================================ */

/**
 * Update slider output display and ARIA value
 * @param {HTMLInputElement} slider
 * @param {HTMLOutputElement} output
 * @param {string} unit
 */
function updateSlider(slider, output, unit) {
  const val = slider.value;
  output.textContent = `${val} ${unit}`;
  slider.setAttribute('aria-valuenow', val);
}

/**
 * Initialise slider event listeners
 */
function initSliders() {
  DOM.studySlider.addEventListener('input', () =>
    updateSlider(DOM.studySlider, DOM.studyValue, 'hrs'));

  DOM.sleepSlider.addEventListener('input', () =>
    updateSlider(DOM.sleepSlider, DOM.sleepValue, 'hrs'));
}

/* ============================================================
   8. JOURNAL CHARACTER COUNT
   ============================================================ */

/**
 * Update journal character counter
 */
function initJournalCounter() {
  DOM.journal.addEventListener('input', () => {
    const max = parseInt(DOM.journal.getAttribute('maxlength'), 10) || 1000;
    const remaining = max - DOM.journal.value.length;
    DOM.journalCount.textContent = `${remaining} remaining`;
    if (remaining < 50) {
      DOM.journalCount.style.color = 'var(--clr-danger)';
    } else {
      DOM.journalCount.style.color = '';
    }
  });
}

/* ============================================================
   9. FORM VALIDATION
   ============================================================ */

/**
 * Validate the wellness form before submission
 * @returns {boolean} True if valid
 */
function validateForm() {
  let valid = true;

  // Mood is required
  if (!getSelectedMood()) {
    DOM.moodError.removeAttribute('hidden');
    DOM.moodError.textContent = '⚠️ Please select a mood to continue.';
    DOM.moodError.focus();
    valid = false;
  } else {
    DOM.moodError.setAttribute('hidden', '');
  }

  return valid;
}

/* ============================================================
   10. API CALL – GEMINI VIA BACKEND PROXY
   ============================================================ */

/**
 * Send check-in data to backend and get Gemini AI analysis.
 * Server returns { success: true, data: analysisData } — we unwrap data here.
 * @param {Object} payload - Check-in data
 * @returns {Promise<Object>} Unwrapped AI analysis object
 */
async function fetchAIAnalysis(payload) {
  const response = await fetch(`${API_BASE}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const json = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(json.error || `Server error ${response.status}`);
  }

  // Unwrap envelope: server sends { success: true, data: {...} }
  return json.data || json;
}

/* ============================================================
   11. WELLNESS SCORE CALCULATOR
   ============================================================ */

/**
 * Calculate a basic wellness score (0–100) from inputs
 * @param {string} mood
 * @param {number} studyHours
 * @param {number} sleepHours
 * @returns {number} Score 0–100
 */
function calcWellnessScore(mood, studyHours, sleepHours) {
  const moodScores = { happy: 100, calm: 85, anxious: 50, stressed: 35, 'burnt-out': 15 };
  const moodScore   = moodScores[mood] ?? 50;

  // Sleep: ideal 7-9 hrs scores 100, drops off outside
  const sleepScore = sleepHours >= 7 && sleepHours <= 9
    ? 100
    : sleepHours >= 5
    ? 60
    : 30;

  // Study: ideal 6-10 hrs
  const studyScore = studyHours >= 6 && studyHours <= 10
    ? 100
    : studyHours >= 3
    ? 70
    : studyHours === 0
    ? 40
    : 55;

  return Math.round((moodScore * 0.5) + (sleepScore * 0.3) + (studyScore * 0.2));
}

/* ============================================================
   12. RENDER RESULTS
   ============================================================ */

/**
 * Render the AI analysis and metrics into the results section
 * @param {Object} data - AI response from backend
 * @param {Object} inputs - Raw form inputs
 */
function renderResults(data, inputs) {
  const score = calcWellnessScore(inputs.mood, inputs.studyHours, inputs.sleepHours);

  // Basic metrics
  DOM.resultMood.textContent  = `${MOOD_MAP[inputs.mood] || ''} ${inputs.mood}`;
  DOM.resultStudy.textContent = `${inputs.studyHours} hrs`;
  DOM.resultSleep.textContent = `${inputs.sleepHours} hrs`;
  DOM.resultScore.textContent = `${score}/100`;

  // Progress bar
  DOM.wellnessProgress.style.width = `${score}%`;
  DOM.wellnessProgress.setAttribute('aria-valuenow', score);
  DOM.progressPct.textContent = score;

  // Clear previous AI content
  const existingAI = DOM.resultsSection.querySelector('.ai-response-box');
  if (existingAI) existingAI.remove();
  const existingEmergency = DOM.resultsSection.querySelector('.emergency-alert');
  if (existingEmergency) existingEmergency.remove();

  // Build AI response block
  const aiBox = document.createElement('div');
  aiBox.className = 'ai-response-box';
  aiBox.setAttribute('aria-label', 'AI wellness analysis');

  // Burnout badge
  const burnout = (data.burnoutRisk || 'low').toLowerCase();
  const burnoutColors = { low: 'burnout-low', medium: 'burnout-medium', high: 'burnout-high' };
  const burnoutEmoji  = { low: '🟢', medium: '🟡', high: '🔴' };

  // Gemini returns stressTriggers as array, empathyMessage, motivationalQuote as string
  const triggers = Array.isArray(data.stressTriggers)
    ? data.stressTriggers
    : (data.stressTriggers ? [data.stressTriggers] : []);

  aiBox.innerHTML = `
    <h3>🤖 AI Wellness Analysis</h3>
    <p><strong>Burnout Risk:</strong>
      <span class="burnout-badge ${burnoutColors[burnout] || 'burnout-low'}">
        ${burnoutEmoji[burnout] || '🟢'} ${sanitize(data.burnoutRisk || 'Low')}
      </span>
    </p>
    ${data.empathyMessage ? `
      <p>💬 ${sanitize(data.empathyMessage)}</p>
    ` : ''}
    ${triggers.length ? `
      <p><strong>Hidden Stress Triggers:</strong></p>
      <ul>${triggers.map(t => `<li>${sanitize(t)}</li>`).join('')}</ul>
    ` : ''}
    ${data.emotionalPattern ? `
      <p><strong>Emotional Pattern:</strong> ${sanitize(data.emotionalPattern)}</p>
    ` : ''}
    ${data.copingStrategies && data.copingStrategies.length ? `
      <p><strong>Coping Strategies:</strong></p>
      <ul>${data.copingStrategies.map(s => `<li>${sanitize(s)}</li>`).join('')}</ul>
    ` : ''}
    ${data.breathingExercise ? `
      <div class="mindfulness-tip">🫁 <strong>Breathing Exercise:</strong> ${sanitize(data.breathingExercise)}</div>
    ` : ''}
    ${data.mindfulnessTip ? `
      <div class="mindfulness-tip">🧘 <strong>Mindfulness Tip:</strong> ${sanitize(data.mindfulnessTip)}</div>
    ` : ''}
    ${data.motivationalQuote ? `
      <div class="quote-box">
        <p class="quote-text">"${sanitize(data.motivationalQuote)}"</p>
      </div>
    ` : ''}
  `;

  DOM.resultsSection.appendChild(aiBox);

  // Emergency section if burnout HIGH
  if (burnout === 'high') {
    const emergency = document.createElement('div');
    emergency.className = 'emergency-alert visible';
    emergency.setAttribute('role', 'alert');
    emergency.setAttribute('aria-live', 'assertive');
    emergency.innerHTML = `
      <h3>🆘 You're not alone</h3>
      <p>Your responses suggest you may be experiencing high burnout. Please reach out to someone you trust,
         or contact a helpline below. Taking a break is not giving up — it's strategy.</p>
      <a href="#helpline-heading" class="btn btn-danger" aria-label="Jump to helpline numbers">
        View Helplines ↓
      </a>
    `;
    DOM.resultsSection.appendChild(emergency);
  }

  // Show results section
  DOM.resultsSection.removeAttribute('hidden');
  scrollTo(DOM.resultsSection);
}

/* ============================================================
   13. FORM SUBMISSION
   ============================================================ */

/**
 * Handle wellness form submission
 * @param {Event} e - Submit event
 */
async function handleSubmit(e) {
  e.preventDefault();

  if (!validateForm()) return;

  const mood       = getSelectedMood();
  const studyHours = parseFloat(DOM.studySlider.value);
  const sleepHours = parseFloat(DOM.sleepSlider.value);
  const journal    = DOM.journal.value.trim();
  const examType   = DOM.examType.value || 'other';

  const payload = {
    mood,
    studyHours,
    sleepHours,
    journal: journal.slice(0, 1000), // hard cap
    examType,
  };

  setSpinner(true);
  DOM.submitBtn.disabled = true;

  try {
    const data = await fetchAIAnalysis(payload);

    // Update streak
    const newStreak = updateStreak();
    DOM.streakCount.textContent = newStreak;
    DOM.streakCount.setAttribute('aria-label', `${newStreak} days streak`);

    renderResults(data, payload);
    showToast(`✅ Check-in saved! Streak: ${newStreak} day${newStreak !== 1 ? 's' : ''} 🔥`);

    state.lastSubmission = { payload, data };

  } catch (err) {
    console.error('Submission error:', err);
    renderError(err.message || 'Something went wrong. Please try again.');
  } finally {
    setSpinner(false);
    DOM.submitBtn.disabled = false;
  }
}

/**
 * Render error state with retry option in results section
 * @param {string} message - Error message
 */
function renderError(message) {
  // Remove existing AI box
  const existing = DOM.resultsSection.querySelector('.ai-response-box, .retry-box');
  if (existing) existing.remove();

  const retryBox = document.createElement('div');
  retryBox.className = 'retry-box';
  retryBox.setAttribute('role', 'alert');
  retryBox.innerHTML = `
    <p>⚠️ ${sanitize(message)}</p>
    <button class="btn btn-primary" id="retry-btn" aria-label="Retry submitting your check-in">
      🔄 Retry
    </button>
  `;
  DOM.resultsSection.appendChild(retryBox);
  DOM.resultsSection.removeAttribute('hidden');
  scrollTo(DOM.resultsSection);

  document.getElementById('retry-btn').addEventListener('click', () => {
    retryBox.remove();
    DOM.form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
  });
}

/* ============================================================
   14. BREATHING EXERCISE TIMER
   ============================================================ */

/**
 * Run one breathing phase
 * @param {number} phaseIdx - Index into PHASE_ORDER
 */
function runBreathingPhase(phaseIdx) {
  if (!state.breathingActive) return;

  const key   = PHASE_ORDER[phaseIdx % PHASE_ORDER.length];
  const phase = BREATHING_PHASES[key];

  // Update UI
  DOM.breathingInstr.textContent = phase.label;
  DOM.breathCircle.className     = `breath-circle ${phase.class}`;

  let seconds = phase.seconds;
  DOM.breathingTimer.textContent = seconds;
  DOM.breathingTimer.setAttribute('aria-valuenow', seconds);

  // Countdown tick
  clearInterval(state.breathingInterval);
  state.breathingInterval = setInterval(() => {
    seconds--;
    DOM.breathingTimer.textContent = seconds;
    if (seconds <= 0) {
      clearInterval(state.breathingInterval);
    }
  }, 1000);

  // Move to next phase after duration
  state.currentPhaseTimeout = setTimeout(() => {
    if (state.breathingActive) {
      state.breathingPhaseIdx = (phaseIdx + 1) % PHASE_ORDER.length;
      runBreathingPhase(state.breathingPhaseIdx);
    }
  }, phase.seconds * 1000);
}

/**
 * Start breathing exercise
 */
function startBreathing() {
  state.breathingActive   = true;
  state.breathingPhaseIdx = 0;

  DOM.breathingStart.disabled = true;
  DOM.breathingStop.disabled  = false;
  DOM.breathingReset.disabled = false;
  DOM.breathingStart.setAttribute('aria-pressed', 'true');

  runBreathingPhase(0);
}

/**
 * Stop breathing exercise
 */
function stopBreathing() {
  state.breathingActive = false;
  clearInterval(state.breathingInterval);
  clearTimeout(state.currentPhaseTimeout);

  DOM.breathingStart.disabled = false;
  DOM.breathingStop.disabled  = true;
  DOM.breathingStart.setAttribute('aria-pressed', 'false');

  DOM.breathingInstr.textContent = 'Paused – press Start to resume';
  DOM.breathingTimer.textContent  = '—';
  DOM.breathCircle.className      = 'breath-circle';
}

/**
 * Reset breathing exercise to initial state
 */
function resetBreathing() {
  stopBreathing();
  DOM.breathingReset.disabled     = true;
  DOM.breathingInstr.textContent  = 'Press Start to begin';
  DOM.breathingTimer.textContent  = '—';
  DOM.breathCircle.className      = 'breath-circle';
}

/**
 * Initialise breathing exercise button listeners
 */
function initBreathing() {
  DOM.breathingStart.addEventListener('click', startBreathing);
  DOM.breathingStop.addEventListener('click',  stopBreathing);
  DOM.breathingReset.addEventListener('click', resetBreathing);
}

/* ============================================================
   15. KEYBOARD NAVIGATION
   ============================================================ */

/**
 * Enable keyboard navigation for mood buttons
 * Arrow keys move between mood options
 */
function initMoodKeyboard() {
  const moodLabels = document.querySelectorAll('.mood-btn');

  moodLabels.forEach((label, idx) => {
    label.setAttribute('tabindex', '0');
    label.addEventListener('keydown', (e) => {
      let target = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        target = moodLabels[(idx + 1) % moodLabels.length];
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        target = moodLabels[(idx - 1 + moodLabels.length) % moodLabels.length];
      } else if (e.key === 'Enter' || e.key === ' ') {
        label.querySelector('input[type="radio"]').checked = true;
        label.querySelector('input[type="radio"]').dispatchEvent(new Event('change'));
        e.preventDefault();
      }
      if (target) {
        target.focus();
        target.querySelector('input[type="radio"]').checked = true;
        e.preventDefault();
      }
    });
  });
}

/* ============================================================
   16. FORM RESET
   ============================================================ */

/**
 * Handle form reset — clear results and restore defaults
 */
function handleReset() {
  DOM.resultsSection.setAttribute('hidden', '');
  DOM.moodError.setAttribute('hidden', '');
  DOM.studyValue.textContent = '6 hrs';
  DOM.sleepValue.textContent = '7 hrs';
  DOM.studySlider.value = 6;
  DOM.sleepSlider.value = 7;
  DOM.journalCount.textContent = '1000 remaining';
  DOM.journalCount.style.color = '';
  showToast('Form cleared');

  // Remove dynamic AI content
  const aiBox = DOM.resultsSection.querySelector('.ai-response-box');
  if (aiBox) aiBox.remove();
  const emergency = DOM.resultsSection.querySelector('.emergency-alert');
  if (emergency) emergency.remove();
  const retry = DOM.resultsSection.querySelector('.retry-box');
  if (retry) retry.remove();
}

/* ============================================================
   17. INIT
   ============================================================ */

/**
 * Bootstrap the application
 */
function init() {
  // Theme
  initTheme();
  DOM.darkToggle.addEventListener('click', toggleTheme);

  // Sliders
  initSliders();

  // Journal counter
  initJournalCounter();

  // Mood keyboard nav
  initMoodKeyboard();

  // Breathing
  initBreathing();

  // Streak display
  renderStreak();

  // Form submit & reset
  DOM.form.addEventListener('submit', handleSubmit);
  DOM.resetBtn.addEventListener('click', handleReset);

  // Clear mood error on selection
  DOM.moodInputs().forEach(input => {
    input.addEventListener('change', () => {
      DOM.moodError.setAttribute('hidden', '');
    });
  });

  // System theme change listener
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (!localStorage.getItem(THEME_KEY)) {
      applyTheme(e.matches ? 'dark' : 'light');
    }
  });

  console.info('🧠 MindPrep initialised successfully');
}

// Run on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}