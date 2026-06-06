// Focus Flow - Pomodoro Timer

(function () {
    'use strict';

    const DURATIONS = {
        work: 25 * 60,
        shortBreak: 5 * 60,
        longBreak: 15 * 60
    };

    const MODE_LABELS = {
        work: 'Focus Time',
        shortBreak: 'Short Break',
        longBreak: 'Long Break'
    };

    const SESSIONS_BEFORE_LONG_BREAK = 4;

    let currentMode = 'work';
    let timeRemaining = DURATIONS.work;
    let totalTime = DURATIONS.work;
    let isRunning = false;
    let timerInterval = null;
    let completedSessions = 0;
    let sessionGroup = 0;
    let totalFocusSeconds = 0;
    let totalBreakSeconds = 0;
    let sessionHistory = [];

    const timerTime = document.getElementById('timerTime');
    const timerLabel = document.getElementById('timerLabel');
    const startPauseBtn = document.getElementById('startPauseBtn');
    const resetBtn = document.getElementById('resetBtn');
    const skipBtn = document.getElementById('skipBtn');
    const sessionCount = document.getElementById('sessionCount');
    const completedSessionsEl = document.getElementById('completedSessions');
    const totalFocusTimeEl = document.getElementById('totalFocusTime');
    const totalBreakTimeEl = document.getElementById('totalBreakTime');
    const historyList = document.getElementById('historyList');
    const modeBtns = document.querySelectorAll('.mode-btn');
    const timerProgress = document.querySelector('.timer-progress');

    const CIRCUMFERENCE = 2 * Math.PI * 90;

    function init() {
        loadData();
        updateDisplay();
        updateStats();
        renderHistory();
        setupEventListeners();
    }

    function setupEventListeners() {
        startPauseBtn.addEventListener('click', toggleTimer);
        resetBtn.addEventListener('click', resetTimer);
        skipBtn.addEventListener('click', skipSession);

        modeBtns.forEach(function (btn) {
            btn.addEventListener('click', function () {
                if (isRunning) return;
                switchMode(this.dataset.mode);
            });
        });
    }

    function toggleTimer() {
        if (isRunning) {
            pauseTimer();
        } else {
            startTimer();
        }
    }

    function startTimer() {
        isRunning = true;
        updateStartPauseIcon();
        timerInterval = setInterval(tick, 1000);
    }

    function pauseTimer() {
        isRunning = false;
        updateStartPauseIcon();
        clearInterval(timerInterval);
    }

    function resetTimer() {
        pauseTimer();
        timeRemaining = DURATIONS[currentMode];
        totalTime = DURATIONS[currentMode];
        updateDisplay();
    }

    function skipSession() {
        pauseTimer();
        completeSession();
    }

    function tick() {
        timeRemaining--;

        if (timeRemaining <= 0) {
            completeSession();
            return;
        }

        updateDisplay();
    }

    function completeSession() {
        clearInterval(timerInterval);
        isRunning = false;

        var duration = totalTime - timeRemaining;

        if (currentMode === 'work') {
            completedSessions++;
            sessionGroup++;
            totalFocusSeconds += duration;
            addHistoryEntry('work', duration);

            if (sessionGroup >= SESSIONS_BEFORE_LONG_BREAK) {
                sessionGroup = 0;
                switchMode('longBreak');
            } else {
                switchMode('shortBreak');
            }
        } else {
            totalBreakSeconds += duration;
            addHistoryEntry('break', duration);
            switchMode('work');
        }

        updateStartPauseIcon();
        updateStats();
        renderHistory();
        saveData();
    }

    function switchMode(mode) {
        currentMode = mode;
        timeRemaining = DURATIONS[mode];
        totalTime = DURATIONS[mode];

        document.body.className = 'mode-' + mode;

        modeBtns.forEach(function (btn) {
            btn.classList.toggle('active', btn.dataset.mode === mode);
        });

        updateDisplay();
        updateSessionCount();
    }

    function updateDisplay() {
        var minutes = Math.floor(timeRemaining / 60);
        var seconds = timeRemaining % 60;
        timerTime.textContent = pad(minutes) + ':' + pad(seconds);
        timerLabel.textContent = MODE_LABELS[currentMode];

        var progress = timeRemaining / totalTime;
        var offset = CIRCUMFERENCE * (1 - progress);
        timerProgress.style.strokeDashoffset = offset;

        document.title = pad(minutes) + ':' + pad(seconds) + ' - Focus Flow';
    }

    function updateStartPauseIcon() {
        var playIcon = startPauseBtn.querySelector('.play-icon');
        var pauseIcon = startPauseBtn.querySelector('.pause-icon');

        if (isRunning) {
            playIcon.style.display = 'none';
            pauseIcon.style.display = 'block';
        } else {
            playIcon.style.display = 'block';
            pauseIcon.style.display = 'none';
        }
    }

    function updateSessionCount() {
        var current = (sessionGroup % SESSIONS_BEFORE_LONG_BREAK) + 1;
        sessionCount.textContent = 'Session ' + current + ' of ' + SESSIONS_BEFORE_LONG_BREAK;
    }

    function updateStats() {
        completedSessionsEl.textContent = completedSessions;
        totalFocusTimeEl.textContent = formatDuration(totalFocusSeconds);
        totalBreakTimeEl.textContent = formatDuration(totalBreakSeconds);
    }

    function addHistoryEntry(type, duration) {
        var now = new Date();
        sessionHistory.unshift({
            type: type,
            duration: duration,
            time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        });

        if (sessionHistory.length > 20) {
            sessionHistory = sessionHistory.slice(0, 20);
        }
    }

    function renderHistory() {
        if (sessionHistory.length === 0) {
            historyList.innerHTML = '<p class="no-history">No sessions completed yet. Start your first focus session!</p>';
            return;
        }

        var html = '';
        sessionHistory.forEach(function (entry) {
            var dotClass = entry.type === 'work' ? 'work' : 'break';
            var label = entry.type === 'work' ? 'Focus' : 'Break';
            html += '<div class="history-item">' +
                '<span class="history-dot ' + dotClass + '"></span>' +
                '<div class="history-info">' +
                '<div class="history-type">' + label + '</div>' +
                '<div class="history-duration">' + formatDuration(entry.duration) + '</div>' +
                '</div>' +
                '<span class="history-time">' + entry.time + '</span>' +
                '</div>';
        });

        historyList.innerHTML = html;
    }

    function formatDuration(seconds) {
        var h = Math.floor(seconds / 3600);
        var m = Math.floor((seconds % 3600) / 60);

        if (h > 0) {
            return h + 'h ' + m + 'm';
        }
        return m + 'm';
    }

    function pad(num) {
        return num < 10 ? '0' + num : num.toString();
    }

    function saveData() {
        var data = {
            completedSessions: completedSessions,
            sessionGroup: sessionGroup,
            totalFocusSeconds: totalFocusSeconds,
            totalBreakSeconds: totalBreakSeconds,
            sessionHistory: sessionHistory,
            date: new Date().toDateString()
        };

        try {
            localStorage.setItem('focusflow-data', JSON.stringify(data));
        } catch (e) {
            // localStorage not available
        }
    }

    function loadData() {
        try {
            var stored = localStorage.getItem('focusflow-data');
            if (!stored) return;

            var data = JSON.parse(stored);

            if (data.date !== new Date().toDateString()) {
                localStorage.removeItem('focusflow-data');
                return;
            }

            completedSessions = data.completedSessions || 0;
            sessionGroup = data.sessionGroup || 0;
            totalFocusSeconds = data.totalFocusSeconds || 0;
            totalBreakSeconds = data.totalBreakSeconds || 0;
            sessionHistory = data.sessionHistory || [];
        } catch (e) {
            // ignore parse errors
        }
    }

    init();
})();
