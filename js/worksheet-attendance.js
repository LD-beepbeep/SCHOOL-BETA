
(() => {
/* ================================================================
   StudentOS — worksheet-attendance.js
   FIXES & IMPROVEMENTS:
   1.  Task DnD          — clean pointer-events impl for mouse + touch
   2.  Ambient glow      — simplified single soft glow
   3.  Attendance        — monthly calendar grid view per course
   4.  Habit widget      — 4-week contribution grid, FA icons
   5.  Sidebar tab       — "Sidebar" page in p10 settings panel
   6.  Routine done      — always-visible done-circle on today blocks
   7.  Worksheet PDF     — Export as PDF via browser print
   8.  Formula modal     — auto-detect vars, hide name field
   ================================================================ */

'use strict';

/* ── helpers ─────────────────────────────────────────────────── */
const _p21lsG = (k, d) => { try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; } catch { return d; } };
const _p21lsS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const _p21dbG = (k, d) => { try { return window.DB?.get ? window.DB.get(k, d) : _p21lsG(k, d); } catch { return d; } };
const _p21dbS = (k, v) => { try { if (window.DB?.set) window.DB.set(k, v); else _p21lsS(k, v); } catch {} };
const _p21esc = s => { const d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML; };
const _p21id  = () => Math.random().toString(36).slice(2, 10);
const _p21toast = msg => { const t = document.getElementById('sos-toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3000); };
const _p21date = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
function _p21safeColor(c) { return typeof c === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(c) ? c : '#3b82f6'; }

/* ================================================================
   1.  TASK DRAG-AND-DROP
       Full pointer-events implementation supporting mouse, touch
       and pen. Disables conflicting HTML5 dragstart events.
       Persists order to localStorage (p18_task_order) and DB.
   ================================================================ */
function _p21_taskDnD() {
    let _src  = null;
    let _moved = false;
    let _sx = 0, _sy = 0;

    function _list() { return document.getElementById('full-task-list'); }

    function _saveOrder() {
        const l = _list(); if (!l) return;
        const ids = [...l.querySelectorAll('.task-row')]
            .map(r => r.id?.replace('task-row-', '')).filter(Boolean);
        _p21lsS('p18_task_order', ids);
        /* Persist to DB so order survives across sessions */
        _p21dbS('os_task_order', ids);
    }

    function _attachPointer(row) {
        const handle = row.querySelector('.task-drag-handle');
        if (!handle || handle.dataset.p21) return;
        handle.dataset.p21 = '1';

        handle.addEventListener('pointerdown', e => {
            e.preventDefault();
            try { handle.setPointerCapture(e.pointerId); } catch {}
            _src   = row;
            _moved = false;
            _sx    = e.clientX;
            _sy    = e.clientY;
        });

        handle.addEventListener('pointermove', e => {
            if (!_src || _src !== row) return;
            if (!_moved) {
                if (Math.hypot(e.clientX - _sx, e.clientY - _sy) < 5) return;
                _moved = true;
                _src.dataset.dragstate = 'src';
            }
            const l = _list(); if (!l) return;
            const under  = document.elementFromPoint(e.clientX, e.clientY);
            const target = under?.closest('.task-row');
            l.querySelectorAll('.task-row').forEach(r => {
                r.dataset.dragstate = r === _src ? 'src' : '';
            });
            if (target && target !== _src && l.contains(target)) {
                target.dataset.dragstate = 'over';
            }
        });

        handle.addEventListener('pointerup', e => {
            const l = _list();
            if (_moved && _src && l) {
                const under  = document.elementFromPoint(e.clientX, e.clientY);
                const target = under?.closest('.task-row');
                if (target && target !== _src && l.contains(target)) {
                    const siblings = [...l.querySelectorAll('.task-row')];
                    if (siblings.indexOf(_src) < siblings.indexOf(target))
                        l.insertBefore(_src, target.nextSibling);
                    else
                        l.insertBefore(_src, target);
                    _saveOrder();
                }
                if (l) l.querySelectorAll('.task-row').forEach(r => { r.dataset.dragstate = ''; });
            }
            _src?.dataset && (_src.dataset.dragstate = '');
            _src   = null;
            _moved = false;
        });

        handle.addEventListener('pointercancel', () => {
            _list()?.querySelectorAll('.task-row').forEach(r => { r.dataset.dragstate = ''; });
            _src   = null;
            _moved = false;
        });
    }

    function _attachAll() {
        const l = _list(); if (!l) return;
        l.querySelectorAll('.task-row').forEach(row => _attachPointer(row));
    }

    /* Block HTML5 dragstart so it doesn't conflict */
    function _blockHTML5(l) {
        if (l.dataset.p21noDrag) return;
        l.dataset.p21noDrag = '1';
        l.addEventListener('dragstart', e => e.preventDefault(), true);
    }

    function _watch() {
        const l = _list();
        if (!l) { setTimeout(_watch, 600); return; }
        _blockHTML5(l);
        _attachAll();
        new MutationObserver(_attachAll).observe(l, { childList: true });
    }
    _watch();
}

/* ================================================================
   2.  AMBIENT GLOW — simplified single soft radial
       Replaces the 3-gradient version from patches19.
       A single elliptical glow at the top using the user's colour.
   ================================================================ */
function _p21_fixAmbientGlow() {
    function _patch() {
        if (typeof window.setBg !== 'function' || window._p21setBgDone) {
            if (!window._p21setBgDone) setTimeout(_patch, 400);
            return;
        }
        window._p21setBgDone = true;

        window.setBg = function(c) {
            const safe = _p21safeColor(c);
            /* Single soft glow at top-centre, no complex multi-layer */
            const glow = `radial-gradient(ellipse at 50% -5%, ${safe}55 0%, transparent 62%)`;

            document.documentElement.style.setProperty('--custom-bg', glow);
            const el = document.getElementById('ambient-bg');
            if (el) el.style.setProperty('background', glow, 'important');

            /* Persist */
            _p21dbS('os_bg_color', c);
        };

        /* Re-apply saved colour immediately */
        const saved = _p21dbG('os_bg_color', '');
        if (saved) window.setBg(saved);

        /* Sync colour pickers */
        setTimeout(() => {
            ['p9-bg-color', 'p10-bg-color'].forEach(id => {
                const el = document.getElementById(id);
                if (el && saved) el.value = saved;
            });
        }, 800);
    }
    _patch();
}

/* ================================================================
   3.  ATTENDANCE — monthly calendar grid
       Overrides p16_renderAttendance to show a 4-week calendar
       grid (green = attended, red = missed, empty = not logged)
       per course, instead of the old horizontal dot strip.
   ================================================================ */
function _p21_attendanceCalendar() {
    const DAY_KEYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

    /* Build array of last N calendar days ending today */
    function _calDays(n) {
        const days = [];
        const today = new Date();
        for (let i = n - 1; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(today.getDate() - i);
            days.push({
                str:    _p21date(d),
                dow:    d.getDay(),
                label:  DAY_KEYS[d.getDay()].slice(0, 2),
                isToday: i === 0,
                isFuture: i < 0,
            });
        }
        return days;
    }

    function _renderCourseCard(course, log) {
        const today    = _p21date();
        const cLog     = log.filter(l => l.courseId === course.id);
        const attended = cLog.filter(l => l.status === 'attended').length;
        const total    = cLog.length;
        const pct      = total > 0 ? Math.round(attended / total * 100) : 0;
        const goal     = Math.max(1, Math.min(100, parseInt(course.goal, 10) || 80));
        const pctColor = pct >= goal ? '#22c55e' : pct >= goal - 15 ? '#f59e0b' : '#ef4444';
        const cColor   = _p21safeColor(course.color);
        const todaySt  = cLog.find(l => l.date === today)?.status;

        /* Build log map for O(1) lookup */
        const logMap = {};
        cLog.forEach(l => { logMap[l.date] = l.status; });

        /* 28-day calendar */
        const days = _calDays(28);

        const card = document.createElement('div');
        card.className = 'p21-att-course-card';

        /* ── Header ── */
        const hdr = document.createElement('div');
        hdr.className = 'p21-att-course-hdr';

        const dot = document.createElement('div');
        dot.className = 'p21-att-cdot';
        dot.style.background = cColor;

        const name = document.createElement('div');
        name.className = 'p21-att-cname';
        name.textContent = course.name;

        if (course.schedule) {
            const sched = document.createElement('span');
            sched.className = 'p21-att-sched';
            sched.innerHTML = '<i class="fa-solid fa-clock" style="margin-right:3px;"></i>' + _p21esc(course.schedule);
            hdr.appendChild(dot);
            hdr.appendChild(name);
            hdr.appendChild(sched);
        } else {
            hdr.appendChild(dot);
            hdr.appendChild(name);
        }

        const editBtn = document.createElement('button');
        editBtn.className = 'p21-att-edit-btn';
        editBtn.innerHTML = '<i class="fa-solid fa-pencil"></i>';
        editBtn.title = 'Edit course';
        editBtn.addEventListener('click', () => {
            if (typeof window.p16_openCourseEdit === 'function') window.p16_openCourseEdit(course.id);
        });
        hdr.appendChild(editBtn);
        card.appendChild(hdr);

        /* ── Stats row ── */
        const statsRow = document.createElement('div');
        statsRow.className = 'p21-att-stats-row';

        const pctBig = document.createElement('div');
        pctBig.className = 'p21-att-pct-big';
        pctBig.style.color = pctColor;
        pctBig.textContent = pct + '%';

        const barWrap = document.createElement('div');
        barWrap.className = 'p21-att-bar-wrap';

        const barBg = document.createElement('div');
        barBg.className = 'p21-att-bar-bg';
        const barFill = document.createElement('div');
        barFill.className = 'p21-att-bar-fill';
        barFill.style.cssText = `width:${pct}%;background:${pctColor};`;
        barBg.appendChild(barFill);

        const statTxt = document.createElement('div');
        statTxt.className = 'p21-att-stat-text';
        statTxt.textContent = attended + ' of ' + total + ' sessions attended';
        barWrap.appendChild(barBg);
        barWrap.appendChild(statTxt);

        const goalBadge = document.createElement('div');
        goalBadge.className = 'p21-att-goal-badge ' + (pct >= goal ? 'ok' : 'low');
        goalBadge.textContent = 'Goal ' + goal + '%';

        statsRow.appendChild(pctBig);
        statsRow.appendChild(barWrap);
        statsRow.appendChild(goalBadge);
        card.appendChild(statsRow);

        /* ── Calendar grid ── */
        const calWrap = document.createElement('div');
        calWrap.className = 'p21-att-cal-wrap';

        const calHdr = document.createElement('div');
        calHdr.className = 'p21-att-cal-hdr';
        calHdr.textContent = 'Last 4 weeks';
        calWrap.appendChild(calHdr);

        const grid = document.createElement('div');
        grid.className = 'p21-att-cal-grid';

        /* Build per-column (day of week) */
        const cols = Array.from({length: 7}, () => {
            const col = document.createElement('div');
            col.className = 'p21-att-day-col';
            return col;
        });

        /* Day-of-week labels */
        ['Su','Mo','Tu','We','Th','Fr','Sa'].forEach((lbl, i) => {
            const lblEl = document.createElement('div');
            lblEl.className = 'p21-att-day-lbl';
            lblEl.textContent = lbl;
            cols[i].appendChild(lblEl);
        });

        /* Fill cells */
        days.forEach(day => {
            const cell = document.createElement('div');
            const status = logMap[day.str];
            cell.className = 'p21-att-cal-cell' +
                (status === 'attended' ? ' attended' : status === 'missed' ? ' missed' : '') +
                (day.isToday ? ' today' : '');
            cell.title = day.str + (status ? ': ' + status : ': not logged');
            cols[day.dow].appendChild(cell);
        });

        cols.forEach(col => grid.appendChild(col));
        calWrap.appendChild(grid);
        card.appendChild(calWrap);

        /* ── Action buttons ── */
        const actions = document.createElement('div');
        actions.className = 'p21-att-actions';

        const attBtn = document.createElement('button');
        attBtn.className = 'p21-att-btn attend' + (todaySt === 'attended' ? ' active' : '');
        attBtn.innerHTML = '<i class="fa-solid fa-circle-check"></i>' + (todaySt === 'attended' ? 'Attended Today' : 'Mark Attended');
        attBtn.addEventListener('click', () => {
            if (typeof window.p16_logAttend === 'function') {
                window.p16_logAttend(course.id, todaySt === 'attended' ? 'remove' : 'attended');
            }
        });

        const missBtn = document.createElement('button');
        missBtn.className = 'p21-att-btn miss' + (todaySt === 'missed' ? ' active' : '');
        missBtn.innerHTML = '<i class="fa-solid fa-circle-xmark"></i>' + (todaySt === 'missed' ? 'Marked Missed' : 'Mark Missed');
        missBtn.addEventListener('click', () => {
            if (typeof window.p16_logAttend === 'function') {
                window.p16_logAttend(course.id, todaySt === 'missed' ? 'remove' : 'missed');
            }
        });

        actions.appendChild(attBtn);
        actions.appendChild(missBtn);
        card.appendChild(actions);

        return card;
    }

    function _render() {
        const courses = _p21dbG('os_attend_courses', []);
        const log     = _p21dbG('os_attend_log',     []);
        const el = document.getElementById('p16-att-courses');
        if (!el) return;

        if (!courses.length) {
            el.innerHTML = `<div style="text-align:center;padding:48px 20px;color:var(--text-muted);">
                <i class="fa-solid fa-user-check" style="font-size:2rem;display:block;margin-bottom:12px;opacity:.3;"></i>
                <div style="font-size:.88rem;">No courses yet. Add a course to start tracking attendance.</div>
            </div>`;
            return;
        }

        el.innerHTML = '';
        courses.forEach(course => {
            el.appendChild(_renderCourseCard(course, log));
        });
    }

    /* Override the render function once it exists */
    function _override() {
        if (typeof window.p16_renderAttendance !== 'function') {
            setTimeout(_override, 600);
            return;
        }
        window.p16_renderAttendance = _render;
    }
    _override();
}

/* ================================================================
   4.  HABIT WIDGET — 4-week contribution grid + FA icons
       Replaces patches15's _renderHabits with an improved version.
   ================================================================ */
function _p21_habitWidget() {
    function _localDate(d = new Date()) {
        return d.getFullYear() + '-'
            + String(d.getMonth()+1).padStart(2,'0') + '-'
            + String(d.getDate()).padStart(2,'0');
    }

    function _getHabits() {
        return _p21dbG('os_habit_log', null) || _p21lsG('p9_habits', []);
    }

    function _streak(data) {
        if (!data.length) return 0;
        let s = 0;
        const now = new Date();
        let check = _localDate(now);
        for (const d of [...data].sort().reverse()) {
            if (d === check) {
                s++;
                const dt = new Date(check + 'T12:00:00');
                dt.setDate(dt.getDate() - 1);
                check = _localDate(dt);
            } else if (d < check) break;
        }
        return s;
    }

    function _bestStreak(data) {
        if (!data.length) return 0;
        let best = 0, cur = 0;
        const sorted = [...data].sort();
        for (let i = 0; i < sorted.length; i++) {
            if (i === 0) { cur = 1; }
            else {
                const prev = new Date(sorted[i-1] + 'T12:00:00');
                const curr = new Date(sorted[i]   + 'T12:00:00');
                const diff = Math.round((curr - prev) / 86400000);
                cur = diff === 1 ? cur + 1 : 1;
            }
            if (cur > best) best = cur;
        }
        return best;
    }

    function _renderHabits(el) {
        if (!el) return;
        const data  = _getHabits();
        const today = _localDate();
        const done  = data.includes(today);
        const s     = _streak(data);
        const best  = _bestStreak(data);

        /* Build last 28 days (4 weeks, Mon-start) */
        const now = new Date();
        /* Roll back to last Monday */
        const dow = now.getDay(); // 0=Sun
        const daysBack = (dow + 6) % 7; // days since last Monday
        const startDate = new Date(now);
        startDate.setDate(now.getDate() - daysBack - 21); // 4 weeks back from this Monday

        const cells = [];
        for (let i = 0; i < 28; i++) {
            const d = new Date(startDate);
            d.setDate(startDate.getDate() + i);
            const ds = _localDate(d);
            cells.push({
                ds,
                isDone:   data.includes(ds),
                isToday:  ds === today,
                isFuture: d > now,
            });
        }

        /* Render */
        el.innerHTML = '';
        const wrap = document.createElement('div');
        wrap.className = 'p21-habit-wrap';

        /* Stats */
        const stats = document.createElement('div');
        stats.className = 'p21-habit-stats';
        [
            [s,    'Streak'],
            [best, 'Best'],
            [data.length, 'Total'],
        ].forEach(([val, lbl]) => {
            const st = document.createElement('div');
            st.className = 'p21-habit-stat';
            st.innerHTML = `<div class="p21-habit-stat-val">${val}</div><div class="p21-habit-stat-lbl">${lbl}</div>`;
            stats.appendChild(st);
        });
        wrap.appendChild(stats);

        /* Grid */
        const gridWrap = document.createElement('div');
        gridWrap.className = 'p21-habit-grid-wrap';

        const dayLabels = document.createElement('div');
        dayLabels.className = 'p21-habit-day-labels';
        ['Mo','Tu','We','Th','Fr','Sa','Su'].forEach(lbl => {
            const l = document.createElement('div');
            l.className = 'p21-habit-day-lbl';
            l.textContent = lbl;
            dayLabels.appendChild(l);
        });

        const grid = document.createElement('div');
        grid.className = 'p21-habit-grid';
        cells.forEach(cell => {
            const c = document.createElement('div');
            c.className = 'p21-habit-cell' +
                (cell.isDone   ? ' done'   : '') +
                (cell.isToday  ? ' today'  : '') +
                (cell.isFuture ? ' future' : '');
            c.title = cell.ds + (cell.isDone ? ' — studied' : '');
            grid.appendChild(c);
        });

        gridWrap.appendChild(dayLabels);
        gridWrap.appendChild(grid);
        wrap.appendChild(gridWrap);

        /* Check button */
        const btn = document.createElement('button');
        btn.className = 'p21-habit-check-btn' + (done ? ' done' : '');
        btn.innerHTML = done
            ? '<i class="fa-solid fa-circle-check"></i> Studied today'
            : '<i class="fa-solid fa-circle-plus"></i> Log today as studied';
        if (!done) {
            btn.addEventListener('click', () => {
                const d2 = _getHabits();
                if (d2.includes(today)) return;
                d2.push(today);
                _p21lsS('p9_habits', d2);
                _p21dbS('os_habit_log', d2);
                _renderHabits(el);
                _p21toast('Day ' + _streak(d2) + ' streak — keep it up!');
            });
        }
        wrap.appendChild(btn);

        el.appendChild(wrap);
    }

    /* Override the global _renderHabits */
    window._renderHabits    = _renderHabits;
    /* Also override old p9HabitCheck since we rebuilt the button */
    window._p14hcheck = function(btn) {
        const today = _localDate(), data = _getHabits();
        if (data.includes(today)) return;
        data.push(today);
        _p21lsS('p9_habits', data);
        _p21dbS('os_habit_log', data);
        const inner = document.querySelector('#widget-habits .habit-inner');
        if (inner) _renderHabits(inner);
        _p21toast('Day ' + _streak(data) + ' streak — keep it up!');
    };
    window._p9HabitCheck = window._p14hcheck;

    /* Re-render on switch to dashboard */
    function _patchSwitch() {
        if (typeof window.switchTab !== 'function' || window._p21_stDone) {
            setTimeout(_patchSwitch, 400);
            return;
        }
        window._p21_stDone = true;
        const orig = window.switchTab;
        window.switchTab = function(name) {
            orig(name);
            if (name === 'dashboard') {
                setTimeout(() => {
                    const inner = document.querySelector('#widget-habits .habit-inner');
                    if (inner) _renderHabits(inner);
                }, 80);
            }
        };
    }
    _patchSwitch();

    /* Initial render — retry with increasing intervals up to 30 attempts */
    let _habitRetries = 0;
    function _tryInit() {
        const inner = document.querySelector('#widget-habits .habit-inner');
        if (!inner) {
            if (++_habitRetries < 30) {
                setTimeout(_tryInit, _habitRetries < 5 ? 300 : 800);
            }
            return;
        }
        _renderHabits(inner);
        /* Re-render after DB may have loaded data */
        setTimeout(() => {
            const inner2 = document.querySelector('#widget-habits .habit-inner');
            if (inner2) _renderHabits(inner2);
        }, 2000);
    }
    _tryInit();

    /* Sync old localStorage habits to Firebase once */
    setTimeout(() => {
        if (window.DB?.get && !window.DB.get('os_habit_log', null)) {
            const d = _p21lsG('p9_habits', []);
            if (d.length) window.DB.set('os_habit_log', d);
        }
        /* Re-render after sync in case data changed */
        const inner = document.querySelector('#widget-habits .habit-inner');
        if (inner) _renderHabits(inner);
    }, 3000);
}

/* ================================================================
   5.  SIDEBAR SETTINGS TAB
       Adds a "Sidebar" page to the p10 settings panel so users
       can show/hide nav items from within the new settings UI.
       Reads/writes the same p16_nav_hidden key as patches16.
   ================================================================ */
function _p21_sidebarSettingsTab() {
    /* Nav items mirrored from patches16 */
    const NAV_ITEMS = [
        { id:'tasks',      label:'Tasks',        icon:'fa-list-check'     },
        { id:'calendar',   label:'Calendar',     icon:'fa-calendar-days'  },
        { id:'notes',      label:'Notes',        icon:'fa-note-sticky'    },
        { id:'whiteboard', label:'Whiteboard',   icon:'fa-pen-ruler'      },
        { id:'cards',      label:'Flashcards',   icon:'fa-clone'          },
        { id:'grades',     label:'Grades',       icon:'fa-chart-bar'      },
        { id:'calc',       label:'Calculator',   icon:'fa-calculator'     },
        { id:'focus',      label:'Focus Timer',  icon:'fa-hourglass-half' },
        { id:'music',      label:'Music',        icon:'fa-music'          },
        { id:'formulas',   label:'Custom Formula', icon:'fa-square-root-variable' },
        { id:'forum',      label:'Forum',        icon:'fa-comments'       },
        { id:'routine',    label:'Routine',      icon:'fa-calendar-week'  },
        { id:'attendance', label:'Attendance',   icon:'fa-user-check'     },
        { id:'worksheet',  label:'Worksheet',    icon:'fa-layer-group'    },
    ];

    function _getHidden() { return _p21lsG('p16_nav_hidden', []); }
    function _setHidden(h) { _p21lsS('p16_nav_hidden', h); }

    function _applyHide(hidden) {
        NAV_ITEMS.forEach(item => {
            const btn = document.getElementById('btn-' + item.id);
            if (btn) btn.style.display = hidden.includes(item.id) ? 'none' : '';
        });
    }

    function _renderPage(page) {
        page.innerHTML = '';

        const title = document.createElement('div');
        title.className = 'p10-page-title';
        title.innerHTML = 'Sidebar <span>Items</span>';
        page.appendChild(title);

        const sub = document.createElement('p');
        sub.style.cssText = 'font-size:.8rem;color:var(--text-muted);margin-bottom:16px;line-height:1.5;';
        sub.textContent = 'Choose which tabs appear in the sidebar. Dashboard is always visible.';
        page.appendChild(sub);

        const list = document.createElement('div');
        list.style.cssText = 'display:flex;flex-direction:column;gap:8px;';

        const hidden = _getHidden();
        NAV_ITEMS.forEach(item => {
            const vis = !hidden.includes(item.id);
            const row = document.createElement('div');
            row.className = 'p21-sidebar-nav-row';

            const info = document.createElement('div');
            info.className = 'p21-sidebar-nav-info';

            const iconWrap = document.createElement('div');
            iconWrap.className = 'p21-sidebar-nav-icon';
            iconWrap.innerHTML = `<i class="fa-solid ${item.icon}"></i>`;

            const lbl = document.createElement('span');
            lbl.className = 'p21-sidebar-nav-label';
            lbl.textContent = item.label;

            info.appendChild(iconWrap);
            info.appendChild(lbl);

            /* Toggle */
            const tog = document.createElement('button');
            tog.id = 'p21-ntog-' + item.id;
            tog.style.cssText = `width:44px;height:24px;border-radius:99px;position:relative;border:1px solid;cursor:pointer;transition:all .2s;flex-shrink:0;background:${vis ? 'var(--accent)' : 'var(--glass-hover)'};border-color:${vis ? 'transparent' : 'var(--glass-border)'};`;
            tog.innerHTML = `<div style="width:16px;height:16px;background:#fff;border-radius:50%;position:absolute;top:3px;transition:left .2s;left:${vis ? 'calc(100% - 19px)' : '3px'};"></div>`;
            tog.addEventListener('click', () => {
                const h = _getHidden();
                const idx = h.indexOf(item.id);
                if (idx >= 0) h.splice(idx, 1); else h.push(item.id);
                _setHidden(h);
                _applyHide(h);
                /* Also update patches16 toggle if active */
                if (typeof window.p16_toggleNav === 'function') {
                    /* Re-sync visual state without calling p16_toggleNav to avoid double toggle */
                    const p16Btn = document.getElementById('p16-ntog-' + item.id);
                    const nowVis = !h.includes(item.id);
                    if (p16Btn) {
                        p16Btn.style.background   = nowVis ? 'var(--accent)' : 'var(--glass-hover)';
                        p16Btn.style.borderColor  = nowVis ? 'transparent'   : 'var(--glass-border)';
                        const dot = p16Btn.querySelector('div');
                        if (dot) dot.style.left = nowVis ? 'calc(100% - 18px)' : '2px';
                    }
                    tog.style.background   = nowVis ? 'var(--accent)' : 'var(--glass-hover)';
                    tog.style.borderColor  = nowVis ? 'transparent'   : 'var(--glass-border)';
                    const td = tog.querySelector('div');
                    if (td) td.style.left = nowVis ? 'calc(100% - 19px)' : '3px';
                }
            });

            row.appendChild(info);
            row.appendChild(tog);
            list.appendChild(row);
        });
        page.appendChild(list);
    }

    function _inject() {
        const sidebar = document.getElementById('p10-stab-sidebar');
        const content = document.getElementById('p10-stab-content');
        if (!sidebar || !content || document.getElementById('p10-page-sidebar')) {
            if (!sidebar || !content) setTimeout(_inject, 800);
            return;
        }

        /* Add nav button — insert before sign-out button */
        const signOutWrap = sidebar.querySelector('[style*="border-top"]') || sidebar.lastElementChild;
        const navBtn = document.createElement('button');
        navBtn.className = 'p10-stab-nav-btn';
        navBtn.dataset.page = 'sidebar';
        navBtn.setAttribute('onclick', "_p10switchSettingsPage('sidebar')");
        navBtn.innerHTML = '<i class="fa-solid fa-bars"></i> Sidebar';
        if (signOutWrap) sidebar.insertBefore(navBtn, signOutWrap);
        else sidebar.appendChild(navBtn);

        /* Add "Tools" section label just before the new button if it's not there */
        /* (The existing section labels are plain divs) */

        /* Create the page */
        const page = document.createElement('div');
        page.className = 'p10-s-page';
        page.id = 'p10-page-sidebar';
        _renderPage(page);
        content.appendChild(page);

        /* Apply saved hide state on load */
        _applyHide(_getHidden());
    }
    _inject();
}

/* ================================================================
   6.  ROUTINE DONE BUTTONS
       Makes the done-circle always visible (not just on hover),
       showing a faint open circle when undone.
   ================================================================ */
function _p21_routineDoneVisible() {
    /* Patch _p20_toggleDone to also update the ::before pseudo-element
       trick we use for the empty state. The CSS in features-forum.css
       handles the visual, we just ensure the icon is correct. */
    function _patchToggle() {
        if (typeof window._p20_toggleDone !== 'function' || window._p21_tdDone) {
            setTimeout(_patchToggle, 600);
            return;
        }
        window._p21_tdDone = true;
        const orig = window._p20_toggleDone;
        window._p20_toggleDone = function(itemId, rowEl, btnEl) {
            orig(itemId, rowEl, btnEl);
            /* Ensure the icon is always present for CSS ::before to not show */
            if (!rowEl.classList.contains('done')) {
                btnEl.innerHTML = ''; /* empty — CSS ::before shows open circle */
            }
        };
    }
    _patchToggle();
}

/* ================================================================
   7.  WORKSHEET PDF EXPORT
       Adds an "Export PDF" button to the p19 worksheet toolbar.
       Uses window.print() with print CSS in features-forum.css.
   ================================================================ */
function _p21_worksheetPDF() {
    function _inject() {
        const toolbar = document.getElementById('p19-ws-toolbar');
        if (!toolbar) { setTimeout(_inject, 1200); return; }
        if (document.getElementById('p21-ws-print-btn')) return;

        const btn = document.createElement('button');
        btn.id = 'p21-ws-print-btn';
        btn.innerHTML = '<i class="fa-solid fa-file-pdf"></i> Export PDF';
        btn.title = 'Export worksheet as PDF';
        btn.addEventListener('click', () => {
            /* Ensure the worksheet is visible before printing */
            const view = document.getElementById('view-worksheet');
            if (view && view.classList.contains('hidden')) return;
            window.print();
        });

        /* Insert at start of toolbar */
        toolbar.insertBefore(btn, toolbar.firstChild);
    }

    function _watchWorksheet() {
        const view = document.getElementById('view-worksheet');
        if (!view) { setTimeout(_watchWorksheet, 1200); return; }
        _inject();
        /* Re-inject if toolbar is recreated */
        new MutationObserver(() => {
            if (!document.getElementById('p21-ws-print-btn')) _inject();
        }).observe(view, { childList: true, subtree: true });
    }
    _watchWorksheet();
}

/* ================================================================
   8.  FORMULA MODAL — auto-detect variables, simpler UI
       When user types in the formula text field, automatically
       detect single-letter variable symbols and refresh the
       variable rows (sym only, no name required).
       Also adds a hint label above the variables section.
   ================================================================ */
function _p21_formulaModalClean() {
    /* Extract variable symbols from a formula string.
       Considers single letters not preceded/followed by letters
       and not part of standard math function names. */
    const MATH_FNAMES = new Set(['sin','cos','tan','log','exp','abs','sqrt','pi','ln','asin','acos','atan','ceil','floor','round','max','min','pow']);

    function _extractVars(formula) {
        if (!formula) return [];
        const tokens = formula.match(/[a-zA-Z_][a-zA-Z0-9_]*/g) || [];
        const seen = new Set();
        return tokens.filter(t => {
            if (MATH_FNAMES.has(t.toLowerCase())) return false;
            if (t.length > 3) return false; /* skip long tokens — likely function names */
            if (seen.has(t)) return false;
            seen.add(t);
            return true;
        });
    }

    /* Rebuild the variable rows given a list of symbols */
    function _syncVarRows(modal, syms) {
        const rowsEl = modal.querySelector('#p16-fv-rows');
        if (!rowsEl) return;

        /* Keep existing rows that still have matching symbols */
        const existing = {};
        rowsEl.querySelectorAll('.p16-fv-row').forEach(row => {
            const sym = row.dataset.sym || row.querySelector('.p16-fv-si')?.value?.trim();
            if (sym) existing[sym] = row;
        });

        rowsEl.innerHTML = '';
        syms.forEach(sym => {
            if (existing[sym]) {
                rowsEl.appendChild(existing[sym]);
            } else {
                /* Build a new minimal row: sym-input + delete */
                const row = document.createElement('div');
                row.className = 'p16-fv-row';
                row.dataset.sym = sym;
                row.innerHTML = `
                    <input type="text" class="p16-fv-si bare-input text-sm" value="${_p21esc(sym)}"
                        placeholder="Sym" maxlength="8" style="font-family:'JetBrains Mono',monospace;font-weight:700;color:var(--accent);">
                    <button class="p16-fv-del" onclick="this.closest('.p16-fv-row').remove()" title="Remove">
                        <i class="fa-solid fa-xmark"></i>
                    </button>`;
                rowsEl.appendChild(row);
            }
        });
    }

    function _addHint(modal) {
        const rowsEl = modal.querySelector('#p16-fv-rows'); if (!rowsEl) return;
        if (modal.querySelector('#p21-formula-vars-hint')) return;
        const hint = document.createElement('div');
        hint.id = 'p21-formula-vars-hint';
        hint.innerHTML = '<i class="fa-solid fa-circle-info" style="font-size:.6rem;"></i> Variables are detected automatically from your formula.';
        rowsEl.parentElement?.insertBefore(hint, rowsEl);
    }

    function _patchModal(modal) {
        if (modal.dataset.p21clean) return;
        modal.dataset.p21clean = '1';

        const formulaInput = modal.querySelector('#formula-modal-formula');
        if (!formulaInput) return;

        _addHint(modal);

        /* Auto-sync vars whenever formula changes */
        let _debounce;
        formulaInput.addEventListener('input', () => {
            clearTimeout(_debounce);
            _debounce = setTimeout(() => {
                _syncVarRows(modal, _extractVars(formulaInput.value));
            }, 350);
        });

        /* Also hide the "Add Variable" button — keep clean */
        const addVarBtn = modal.querySelector('[onclick*="p16_addVar"], [onclick*="addVar"]');
        if (addVarBtn) addVarBtn.style.setProperty('display', 'none', 'important');
    }

    function _tryObserve() {
        const modal = document.getElementById('modal-formula');
        if (!modal) { setTimeout(_tryObserve, 1000); return; }

        /* Observe modal open/mutations */
        new MutationObserver(() => {
            if (!modal.classList.contains('hidden')) _patchModal(modal);
        }).observe(modal, { attributes: true, attributeFilter: ['class'], childList: true });

        /* Also patch formulaOpenModal to auto-fill variables */
        function _patchOpen() {
            if (typeof window.formulaOpenModal !== 'function' || window._p21_foPatched) {
                setTimeout(_patchOpen, 400);
                return;
            }
            window._p21_foPatched = true;
            const orig = window.formulaOpenModal;
            window.formulaOpenModal = function(id) {
                orig(id);
                setTimeout(() => {
                    const fi = modal.querySelector('#formula-modal-formula');
                    if (fi && fi.value) {
                        _patchModal(modal);
                        _syncVarRows(modal, _extractVars(fi.value));
                    }
                }, 100);
            };
        }
        _patchOpen();
    }
    _tryObserve();
}

/* ================================================================
   INIT — run all improvements
   ================================================================ */
(function _p21_init() {
    _p21_taskDnD();
    _p21_fixAmbientGlow();
    _p21_attendanceCalendar();
    _p21_habitWidget();
    _p21_sidebarSettingsTab();
    _p21_routineDoneVisible();
    _p21_worksheetPDF();
    _p21_formulaModalClean();

    console.log('[patches21] loaded — task DnD fix, ambient glow, attendance calendar, habit grid, sidebar tab, routine done, worksheet PDF, formula cleanup');
})();
})();

(() => {
/* ================================================================
   StudentOS — worksheet-attendance.js
   FIXES & IMPROVEMENTS:
   1.  Task DnD          — bounding-rect row detection (fixes pointer
                           capture conflicting with elementFromPoint)
   2.  Profile avatar    — robust large preview in settings
   3.  Attendance        — compact cells + past-date toggle
   4.  Worksheet         — checklist block type; PDF button to right
   5.  Formula modal     — hard-hide unit/cat selects + add-var btn
   ================================================================ */

'use strict';

/* ── helpers ─────────────────────────────────────────────────── */
const _p22lsG = (k, d) => { try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; } catch { return d; } };
const _p22lsS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const _p22dbG = (k, d) => { try { return window.DB?.get ? window.DB.get(k, d) : _p22lsG(k, d); } catch { return d; } };
const _p22dbS = (k, v) => { try { if (window.DB?.set) window.DB.set(k, v); else _p22lsS(k, v); } catch {} };
const _p22esc = s => { const d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML; };
const _p22id  = () => Math.random().toString(36).slice(2, 10);
const _p22toast = msg => { const t = document.getElementById('sos-toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3000); };
const _p22date = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
function _p22safeColor(c) { return typeof c === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(c) ? c : '#3b82f6'; }

/* ================================================================
   1.  TASK DRAG-AND-DROP — bounding-rect fix
       Previous patches used setPointerCapture + elementFromPoint.
       When pointer capture is active the browser routes all pointer
       events to the capturing element, so elementFromPoint always
       returns that element, not the row underneath.
       Fix: compare e.clientY to each row's bounding rect instead.
   ================================================================ */
function _p22_taskDnD() {
    let _src   = null;
    let _moved = false;
    let _sx = 0, _sy = 0;

    function _list() { return document.getElementById('full-task-list'); }

    /* Find the task-row whose bounding rect contains point (x, y) */
    function _rowAt(x, y, list) {
        const rows = list.querySelectorAll('.task-row');
        for (const row of rows) {
            const r = row.getBoundingClientRect();
            if (y >= r.top && y <= r.bottom) return row;
        }
        return null;
    }

    function _saveOrder() {
        const l = _list(); if (!l) return;
        const ids = [...l.querySelectorAll('.task-row')]
            .map(r => r.id?.replace('task-row-', '')).filter(Boolean);
        _p22lsS('p18_task_order', ids);
        _p22dbS('os_task_order', ids);
    }

    function _clearStates(l) {
        l?.querySelectorAll('.task-row').forEach(r => { r.dataset.dragstate = ''; });
    }

    function _attachPointer(row) {
        const handle = row.querySelector('.task-drag-handle');
        if (!handle || handle.dataset.p22) return;
        handle.dataset.p22 = '1';

        /* Block conflicting HTML5 dragstart from the handle */
        row.addEventListener('dragstart', e => e.preventDefault(), true);

        handle.addEventListener('pointerdown', e => {
            e.preventDefault();
            /* Capture so we keep receiving pointermove outside the element */
            try { handle.setPointerCapture(e.pointerId); } catch {}
            _src   = row;
            _moved = false;
            _sx    = e.clientX;
            _sy    = e.clientY;
        });

        handle.addEventListener('pointermove', e => {
            if (!_src || _src !== row) return;
            if (!_moved) {
                if (Math.hypot(e.clientX - _sx, e.clientY - _sy) < 6) return;
                _moved = true;
                _src.dataset.dragstate = 'src';
            }
            const l = _list(); if (!l) return;

            /* Use bounding rect — does NOT rely on elementFromPoint */
            const target = _rowAt(e.clientX, e.clientY, l);
            _clearStates(l);
            _src.dataset.dragstate = 'src';
            if (target && target !== _src) target.dataset.dragstate = 'over';
        });

        handle.addEventListener('pointerup', e => {
            const l = _list();
            if (_moved && _src && l) {
                const target = _rowAt(e.clientX, e.clientY, l);
                if (target && target !== _src && l.contains(target)) {
                    const siblings = [...l.querySelectorAll('.task-row')];
                    if (siblings.indexOf(_src) < siblings.indexOf(target))
                        l.insertBefore(_src, target.nextSibling);
                    else
                        l.insertBefore(_src, target);
                    _saveOrder();
                }
                _clearStates(l);
            }
            if (_src) _src.dataset.dragstate = '';
            _src   = null;
            _moved = false;
        });

        handle.addEventListener('pointercancel', () => {
            _clearStates(_list());
            _src   = null;
            _moved = false;
        });
    }

    function _attachAll() {
        const l = _list(); if (!l) return;
        l.querySelectorAll('.task-row').forEach(row => _attachPointer(row));
    }

    function _watch() {
        const l = _list();
        if (!l) { setTimeout(_watch, 600); return; }
        _attachAll();
        new MutationObserver(_attachAll).observe(l, { childList: true });
    }
    _watch();
}

/* ================================================================
   2.  PROFILE AVATAR — robust large preview
       Copies the sidebar avatar (emoji / image) to the settings
       preview and ensures inner img fills the container at 100%.
   ================================================================ */
function _p22_avatarPreview() {
    function _sync() {
        const src  = document.getElementById('avatar-preview');
        const dest = document.getElementById('p10-avatar-preview-tab');
        if (!src || !dest) return;

        dest.innerHTML = src.innerHTML;
        dest.style.background = src.style.background || '';

        /* Make any img inside fill the larger preview container */
        dest.querySelectorAll('img').forEach(img => {
            img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:inherit;';
        });

        /* Ensure emoji text scales up to fill the larger box */
        if (!dest.querySelector('img')) {
            dest.style.display     = 'flex';
            dest.style.alignItems  = 'center';
            dest.style.justifyContent = 'center';
            dest.style.fontSize    = '2.6rem';
            dest.style.lineHeight  = '1';
        }
    }

    /* Patch renderProfileDisplay to re-sync after any profile change */
    function _patchRPD() {
        if (typeof window.renderProfileDisplay !== 'function' || window._p22rpdDone) {
            if (!window._p22rpdDone) setTimeout(_patchRPD, 500);
            return;
        }
        window._p22rpdDone = true;
        const _orig = window.renderProfileDisplay;
        window.renderProfileDisplay = function() { _orig(); setTimeout(_sync, 80); };
    }

    /* Also sync whenever the settings modal opens */
    function _watchSettings() {
        const modal = document.getElementById('modal-settings');
        if (!modal) { setTimeout(_watchSettings, 900); return; }
        new MutationObserver(() => {
            if (!modal.classList.contains('hidden')) setTimeout(_sync, 100);
        }).observe(modal, { attributes: true, attributeFilter: ['class'] });
    }

    /* Override the p10 _p10syncAvatar with our improved version */
    function _patchP10() {
        if (window._p22syncDone) return;
        if (!window._p10syncAvatar) { setTimeout(_patchP10, 400); return; }
        window._p22syncDone = true;
        window._p10syncAvatar = function() { _sync(); };
    }

    _patchRPD();
    _watchSettings();
    _patchP10();
    setTimeout(_sync, 1200);
}

/* ================================================================
   3.  ATTENDANCE — compact cells + past-date toggle
       Adds click handlers on every non-future calendar cell so
       users can correct or add attendance for past dates.
       Re-uses the canonical os_attend_log data store.
   ================================================================ */
function _p22_attendancePastDates() {

    /* Dismiss any open day popup */
    function _dismissPopup() {
        document.querySelectorAll('.p22-att-day-popup').forEach(p => p.remove());
    }

    /* Build and position a small popup anchored to the cell */
    function _showPopup(cell, courseId, dateStr, currentStatus) {
        _dismissPopup();

        const popup = document.createElement('div');
        popup.className = 'p22-att-day-popup';

        const dateLabel = document.createElement('div');
        dateLabel.className = 'p22-att-day-popup-date';
        dateLabel.innerHTML = '<i class="fa-solid fa-calendar-day" style="margin-right:5px;font-size:.6rem;"></i>' + _p22esc(dateStr);
        popup.appendChild(dateLabel);

        /* Close button */
        const closeBtn = document.createElement('button');
        closeBtn.className = 'p22-att-day-popup-close';
        closeBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
        closeBtn.addEventListener('click', e => { e.stopPropagation(); _dismissPopup(); });
        popup.appendChild(closeBtn);

        function _action(status) {
            const log  = _p22dbG('os_attend_log', []);
            const kept = log.filter(l => !(l.courseId === courseId && l.date === dateStr));
            if (status !== 'remove') kept.push({ courseId, date: dateStr, status });
            _p22dbS('os_attend_log', kept);
            _dismissPopup();
            /* Re-render attendance */
            if (typeof window.p16_renderAttendance === 'function') window.p16_renderAttendance();
        }

        if (currentStatus !== 'attended') {
            const attBtn = document.createElement('button');
            attBtn.className = 'p22-att-day-popup-btn attend' + (currentStatus === 'attended' ? ' active' : '');
            attBtn.innerHTML = '<i class="fa-solid fa-circle-check"></i> Attended';
            attBtn.addEventListener('click', e => { e.stopPropagation(); _action('attended'); });
            popup.appendChild(attBtn);
        }
        if (currentStatus !== 'missed') {
            const missBtn = document.createElement('button');
            missBtn.className = 'p22-att-day-popup-btn miss' + (currentStatus === 'missed' ? ' active' : '');
            missBtn.innerHTML = '<i class="fa-solid fa-circle-xmark"></i> Missed';
            missBtn.addEventListener('click', e => { e.stopPropagation(); _action('missed'); });
            popup.appendChild(missBtn);
        }
        if (currentStatus) {
            const remBtn = document.createElement('button');
            remBtn.className = 'p22-att-day-popup-btn remove';
            remBtn.innerHTML = '<i class="fa-solid fa-eraser"></i> Clear';
            remBtn.addEventListener('click', e => { e.stopPropagation(); _action('remove'); });
            popup.appendChild(remBtn);
        }

        /* Position near the cell */
        document.body.appendChild(popup);
        const cr = cell.getBoundingClientRect();
        const pr = popup.getBoundingClientRect();
        let top  = cr.bottom + window.scrollY + 4;
        let left = cr.left   + window.scrollX - pr.width / 2 + cr.width / 2;
        left = Math.max(8, Math.min(left, window.innerWidth - pr.width - 8));
        popup.style.top  = top  + 'px';
        popup.style.left = left + 'px';

        /* Auto-dismiss on outside click */
        setTimeout(() => {
            document.addEventListener('click', function _outside(ev) {
                if (!popup.contains(ev.target)) {
                    _dismissPopup();
                    document.removeEventListener('click', _outside);
                }
            });
        }, 50);
    }

    /* Augment each calendar cell with a click handler when the
       attendance view is rendered or re-rendered.                */
    function _attachCells() {
        document.querySelectorAll('.p21-att-cal-cell:not(.future):not(.today)').forEach(cell => {
            if (cell.dataset.p22) return;
            cell.dataset.p22 = '1';
            cell.classList.add('past-date');

            cell.addEventListener('click', e => {
                e.stopPropagation();
                const dateStr  = cell.title?.split(':')[0]?.trim();
                const courseId = cell.dataset.courseId;
                if (!dateStr || !courseId) return;
                const log    = _p22dbG('os_attend_log', []);
                const entry  = log.find(l => l.courseId === courseId && l.date === dateStr);
                _showPopup(cell, courseId, dateStr, entry?.status || null);
            });
        });

        /* Also attach today cells */
        document.querySelectorAll('.p21-att-cal-cell.today:not([data-p22])').forEach(cell => {
            if (cell.dataset.p22) return;
            cell.dataset.p22 = '1';
            cell.classList.add('past-date');
            cell.addEventListener('click', e => {
                e.stopPropagation();
                const dateStr  = cell.title?.split(':')[0]?.trim();
                const courseId = cell.dataset.courseId;
                if (!dateStr || !courseId) return;
                const log    = _p22dbG('os_attend_log', []);
                const entry  = log.find(l => l.courseId === courseId && l.date === dateStr);
                _showPopup(cell, courseId, dateStr, entry?.status || null);
            });
        });
    }

    /* Patch p21's _renderCourseCard to embed courseId on each cell */
    function _patchP21Render() {
        const orig21 = window.p16_renderAttendance;
        if (!orig21 || window._p22attPatchDone) {
            if (!window._p22attPatchDone) setTimeout(_patchP21Render, 500);
            return;
        }
        window._p22attPatchDone = true;

        const _origRender = window.p16_renderAttendance;
        window.p16_renderAttendance = function() {
            _origRender();
            setTimeout(() => {
                /* After render, stamp courseId on each cell by reading the
                   nearest course card's data-courseid attribute.           */
                document.querySelectorAll('.p21-att-course-card').forEach(card => {
                    const courseId = card.dataset.courseId;
                    if (!courseId) return;
                    card.querySelectorAll('.p21-att-cal-cell').forEach(cell => {
                        cell.dataset.courseId = courseId;
                    });
                });
                _attachCells();
            }, 80);
        };
    }

    /* Also patch p21's _renderCourseCard to set data-courseId on the card */
    function _patchCourseCard() {
        if (window._p22ccDone) return;
        /* p21 builds cards via _renderCourseCard which appends to #p16-att-courses.
           We observe the container and stamp courseId from course data.             */
        function _observe() {
            const el = document.getElementById('p16-att-courses');
            if (!el) { setTimeout(_observe, 800); return; }

            function _stamp() {
                const courses = _p22dbG('os_attend_courses', []);
                el.querySelectorAll('.p21-att-course-card').forEach((card, i) => {
                    if (!card.dataset.courseId && courses[i]) {
                        card.dataset.courseId = courses[i].id;
                    }
                });
                /* Stamp cells */
                el.querySelectorAll('.p21-att-course-card').forEach(card => {
                    const cid = card.dataset.courseId;
                    if (!cid) return;
                    card.querySelectorAll('.p21-att-cal-cell').forEach(cell => {
                        cell.dataset.courseId = cid;
                    });
                });
                _attachCells();
            }

            _stamp();
            new MutationObserver(_stamp).observe(el, { childList: true, subtree: true });
            window._p22ccDone = true;
        }
        _observe();
    }

    _patchP21Render();
    _patchCourseCard();

    /* Dismiss popup on scroll */
    document.addEventListener('scroll', _dismissPopup, true);
}

/* ================================================================
   4.  WORKSHEET IMPROVEMENTS
       4a. Move PDF export button to right end of toolbar
       4b. Add "Checklist" block type
   ================================================================ */
function _p22_worksheetImprovements() {

    /* 4a — Ensure the PDF button sits at the far right of the toolbar */
    function _fixPdfBtnPosition() {
        function _try() {
            const btn = document.getElementById('p21-ws-print-btn');
            const toolbar = document.getElementById('p19-ws-toolbar');
            if (!btn || !toolbar) { setTimeout(_try, 800); return; }

            /* Move it to be the last child of the toolbar so margin-left:auto
               (set in CSS) pushes it to the right.                              */
            toolbar.appendChild(btn);
        }
        _try();

        /* Re-check whenever toolbar changes (worksheet re-render) */
        function _watchToolbar() {
            const view = document.getElementById('view-worksheet');
            if (!view) { setTimeout(_watchToolbar, 1000); return; }
            new MutationObserver(() => {
                const btn = document.getElementById('p21-ws-print-btn');
                const toolbar = document.getElementById('p19-ws-toolbar');
                if (btn && toolbar && toolbar.lastChild !== btn) toolbar.appendChild(btn);
            }).observe(view, { childList: true, subtree: true });
        }
        _watchToolbar();
    }

    /* 4b — Checklist block type */
    function _injectChecklist() {

        /* Store helpers (share os_worksheet with p19) */
        function _getData()   { return _p22dbG('os_worksheet', { blocks: [], savedValues: {} }); }
        function _saveData(d) { _p22dbS('os_worksheet', d); }

        function _migrate(ws) {
            if (Array.isArray(ws.blocks)) return ws;
            return { blocks: (ws.steps || []).map(s => ({ id: s.id || _p22id(), type: 'text', content: s.content || '' })),
                     savedValues: ws.savedValues || {} };
        }

        /* Build DOM for a single checklist block */
        function _buildChecklistBlock(block) {
            const el = document.createElement('div');
            el.className = 'p19-ws-block checklist-block';
            el.dataset.bid = block.id;

            /* Reuse p19 action buttons */
            const actions = document.createElement('div');
            actions.className = 'p19-ws-block-actions';
            const handle = document.createElement('button');
            handle.className = 'p19-ws-block-btn handle';
            handle.dataset.bid = block.id;
            handle.title = 'Drag to reorder';
            handle.innerHTML = '<i class="fa-solid fa-grip-lines"></i>';
            const del = document.createElement('button');
            del.className = 'p19-ws-block-btn del';
            del.dataset.p19action = 'del-block';
            del.dataset.bid = block.id;
            del.title = 'Delete block';
            del.innerHTML = '<i class="fa-solid fa-xmark"></i>';
            actions.appendChild(handle);
            actions.appendChild(del);
            el.appendChild(actions);

            const titleBar = document.createElement('div');
            titleBar.className = 'p22-ws-checklist-title';
            titleBar.innerHTML = '<i class="fa-solid fa-list-check" style="margin-right:5px;"></i>Checklist';
            el.appendChild(titleBar);

            const itemsEl = document.createElement('div');
            itemsEl.className = 'p22-ws-cl-items';
            itemsEl.dataset.bid = block.id;

            const items = block.items || [];
            items.forEach((item, idx) => _appendItem(itemsEl, block, item, idx));

            el.appendChild(itemsEl);

            /* Add-item button */
            const addBtn = document.createElement('button');
            addBtn.className = 'p22-ws-cl-add-btn';
            addBtn.innerHTML = '<i class="fa-solid fa-plus"></i> Add item';
            addBtn.addEventListener('click', () => {
                const ws = _migrate(_getData());
                const b  = (ws.blocks || []).find(x => x.id === block.id);
                if (!b) return;
                b.items = b.items || [];
                b.items.push({ id: _p22id(), text: '', checked: false });
                _saveData(ws);
                if (typeof window.p19_wbRender === 'function') window.p19_wbRender();
            });
            el.appendChild(addBtn);
            return el;
        }

        function _appendItem(container, block, item, idx) {
            const row = document.createElement('div');
            row.className = 'p22-ws-cl-row';

            const check = document.createElement('button');
            check.className = 'p22-ws-cl-check' + (item.checked ? ' checked' : '');
            check.innerHTML = item.checked ? '<i class="fa-solid fa-check"></i>' : '';
            check.addEventListener('click', () => {
                const ws = _migrate(_getData());
                const b  = (ws.blocks || []).find(x => x.id === block.id);
                if (!b || !b.items) return;
                const it = b.items.find(i => i.id === item.id);
                if (it) it.checked = !it.checked;
                _saveData(ws);
                if (typeof window.p19_wbRender === 'function') window.p19_wbRender();
            });

            const inp = document.createElement('input');
            inp.className = 'p22-ws-cl-input' + (item.checked ? ' checked' : '');
            inp.placeholder = 'Item\u2026';
            inp.value = item.text || '';
            inp.addEventListener('input', () => {
                const ws = _migrate(_getData());
                const b  = (ws.blocks || []).find(x => x.id === block.id);
                if (!b || !b.items) return;
                const it = b.items.find(i => i.id === item.id);
                if (it) it.text = inp.value;
                _saveData(ws);
            });
            inp.addEventListener('keydown', e => {
                /* Enter — add new item below */
                if (e.key === 'Enter') {
                    e.preventDefault();
                    const ws = _migrate(_getData());
                    const b  = (ws.blocks || []).find(x => x.id === block.id);
                    if (!b) return;
                    b.items = b.items || [];
                    const pos = b.items.findIndex(i => i.id === item.id);
                    b.items.splice(pos + 1, 0, { id: _p22id(), text: '', checked: false });
                    _saveData(ws);
                    if (typeof window.p19_wbRender === 'function') window.p19_wbRender();
                }
                /* Backspace on empty item — delete it */
                if (e.key === 'Backspace' && inp.value === '') {
                    e.preventDefault();
                    const ws = _migrate(_getData());
                    const b  = (ws.blocks || []).find(x => x.id === block.id);
                    if (!b || !b.items) return;
                    b.items = b.items.filter(i => i.id !== item.id);
                    _saveData(ws);
                    if (typeof window.p19_wbRender === 'function') window.p19_wbRender();
                }
            });

            const delBtn = document.createElement('button');
            delBtn.className = 'p22-ws-cl-del';
            delBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
            delBtn.title = 'Remove item';
            delBtn.addEventListener('click', () => {
                const ws = _migrate(_getData());
                const b  = (ws.blocks || []).find(x => x.id === block.id);
                if (!b || !b.items) return;
                b.items = b.items.filter(i => i.id !== item.id);
                _saveData(ws);
                if (typeof window.p19_wbRender === 'function') window.p19_wbRender();
            });

            row.appendChild(check);
            row.appendChild(inp);
            row.appendChild(delBtn);
            container.appendChild(row);
        }

        /* Patch p19_wbRender to also handle our checklist type */
        function _patchRender() {
            if (typeof window.p19_wbRender !== 'function' || window._p22wbRenderDone) {
                if (!window._p22wbRenderDone) setTimeout(_patchRender, 400);
                return;
            }
            window._p22wbRenderDone = true;

            /* Hook into the existing _p19_buildBlock by storing our builder globally */
            const origRender = window.p19_wbRender;
            window.p19_wbRender = function() {
                origRender();
                /* After p19 renders, find any checklist blocks that weren't rendered
                   (p19 returns null for unknown types) and inject them in-place.     */
                const board = document.getElementById('p19-ws-board'); if (!board) return;
                const ws    = _migrate(_p22dbG('os_worksheet', { blocks: [], savedValues: {} }));
                (ws.blocks || []).forEach(block => {
                    if (block.type !== 'checklist') return;
                    /* If board already has this block rendered, skip */
                    if (board.querySelector(`[data-bid="${CSS.escape(block.id)}"]`)) return;
                    /* Find where it should be inserted based on order */
                    const idx   = ws.blocks.indexOf(block);
                    const allEls = [...board.querySelectorAll('[data-bid]')];
                    const el    = _buildChecklistBlock(block);
                    if (idx === 0 || allEls.length === 0) {
                        board.insertBefore(el, board.firstChild);
                    } else {
                        /* Insert after the block that comes before this one */
                        const prevBlock = ws.blocks[idx - 1];
                        const prevEl    = board.querySelector(`[data-bid="${CSS.escape(prevBlock.id)}"]`);
                        if (prevEl) prevEl.after(el);
                        else board.insertBefore(el, board.querySelector('#p19-ws-add-btn-fixed') || null);
                    }
                });
            };

            /* Expose a global builder for the picker */
            window._p22buildChecklistBlock = _buildChecklistBlock;
        }

        /* Add "Checklist" option to the block picker */
        function _patchPicker() {
            if (typeof window.p19_wbOpenPicker !== 'function' || window._p22pickerDone) {
                if (!window._p22pickerDone) setTimeout(_patchPicker, 400);
                return;
            }
            window._p22pickerDone = true;

            const origOpen = window.p19_wbOpenPicker;
            window.p19_wbOpenPicker = function() {
                origOpen();
                /* Inject checklist button after the picker opens */
                setTimeout(() => {
                    const types = document.querySelector('.p19-picker-block-types');
                    if (!types || types.querySelector('[data-p22cl]')) return;
                    const btn = document.createElement('button');
                    btn.className = 'p19-picker-type-btn';
                    btn.dataset.p22cl = '1';
                    btn.innerHTML = '<i class="fa-solid fa-list-check"></i>Checklist';
                    btn.addEventListener('click', () => {
                        if (typeof window.p19_wbClosePicker === 'function') window.p19_wbClosePicker();
                        /* Add block directly */
                        const ws = _migrate(_getData());
                        ws.blocks = ws.blocks || [];
                        ws.blocks.push({ id: _p22id(), type: 'checklist', items: [{ id: _p22id(), text: '', checked: false }] });
                        _saveData(ws);
                        if (typeof window.p19_wbRender === 'function') window.p19_wbRender();
                    });
                    types.appendChild(btn);
                }, 60);
            };
        }

        _patchRender();
        _patchPicker();
    }

    _fixPdfBtnPosition();
    _injectChecklist();
}

/* ================================================================
   5.  FORMULA MODAL — hard-hide unit/category/description
       Watches the modal for any DOM changes and hides the selects
       every time they appear (patches16 recreates them on open).
   ================================================================ */
function _p22_formulaModalClean() {
    const HIDE_SELS = [
        '.p16-fv-ci',
        '.p16-fv-ui',
        'select[id*="unit"]',
        'select[id*="cat"]',
        '[id*="formula-modal-unit"]',
        '[id*="formula-modal-cat"]',
        '.formula-cat-wrap',
        '.formula-unit-wrap',
        'label[for*="formula-modal-unit"]',
        'label[for*="formula-modal-cat"]',
        '[id*="formula-modal-desc"]',
        '.formula-desc-wrap',
        'label[for*="formula-modal-desc"]',
        '[onclick*="p16_addVar"], [onclick*="addVar"]',
    ];

    function _clean(modal) {
        HIDE_SELS.forEach(sel => {
            try {
                modal.querySelectorAll(sel).forEach(el => el.style.setProperty('display', 'none', 'important'));
            } catch {}
        });
        /* Compact variable row grid: sym + delete */
        modal.querySelectorAll('#p16-fv-rows .p16-fv-row').forEach(row => {
            row.style.gridTemplateColumns = '60px 26px';
            row.style.gap = '6px';
        });
    }

    function _watch() {
        const modal = document.getElementById('modal-formula');
        if (!modal) { setTimeout(_watch, 1000); return; }

        new MutationObserver(() => {
            if (!modal.classList.contains('hidden')) _clean(modal);
        }).observe(modal, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true });

        _clean(modal);
    }
    _watch();
}

/* ================================================================
   INIT
   ================================================================ */
(function _p22_init() {
    _p22_taskDnD();
    _p22_avatarPreview();
    _p22_attendancePastDates();
    _p22_worksheetImprovements();
    _p22_formulaModalClean();

    console.log('[patches22] loaded — task DnD bounding-rect fix, avatar preview, attendance past dates, worksheet checklist, PDF btn right, formula modal clean');
})();
})();

(() => {
/* ================================================================
   StudentOS — worksheet-attendance.js
   FIXES & IMPROVEMENTS:
   1.  Tab bleed fix     — patch switchTab to hide dynamic views
   2.  Whiteboard        — sticky notes, keyboard shortcuts, pan
   3.  Worksheet         — image block, code block, autosave chip
   4.  QoL               — misc improvements
   ================================================================ */

'use strict';

/* ── helpers ─────────────────────────────────────────────────── */
const _p23lsG = (k, d) => { try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; } catch { return d; } };
const _p23lsS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const _p23dbG = (k, d) => { try { return window.DB?.get ? window.DB.get(k, d) : _p23lsG(k, d); } catch { return d; } };
const _p23dbS = (k, v) => { try { if (window.DB?.set) window.DB.set(k, v); else _p23lsS(k, v); } catch {} };
const _p23esc = s => { const d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML; };
const _p23id  = () => Math.random().toString(36).slice(2, 10);
const _p23toast = msg => { const t = document.getElementById('sos-toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3000); };

/* ================================================================
   1.  TAB BLEED FIX
       patches16 dynamically creates view-worksheet, view-attendance
       and view-routine but never registers them in the global `tabs`
       array.  As a result, switchTab('tasks') for example will never
       add `class="hidden"` back to those views, so their content
       remains visible when the user scrolls on any other tab.
       Fix: wrap switchTab to also toggle these extra views.
   ================================================================ */
function _p23_tabBleedFix() {
    /* Extra view ids not in the original tabs array */
    const EXTRA = ['worksheet', 'attendance', 'routine'];

    function _patch() {
        if (typeof window.switchTab !== 'function' || window._p23tabPatchDone) {
            if (!window._p23tabPatchDone) setTimeout(_patch, 200);
            return;
        }
        window._p23tabPatchDone = true;

        const _orig = window.switchTab;
        window.switchTab = function(name) {
            _orig(name);
            EXTRA.forEach(id => {
                const el = document.getElementById('view-' + id);
                if (el) el.classList.toggle('hidden', id !== name);
            });
        };

        /* Ensure any currently un-hidden extra views are hidden now
           (covers the case where the page loaded with one visible) */
        const active = document.querySelector('[id^="view-"]:not(.hidden)');
        const activeName = active ? active.id.replace('view-', '') : null;
        EXTRA.forEach(id => {
            const el = document.getElementById('view-' + id);
            if (el && id !== activeName) el.classList.add('hidden');
        });
    }

    /* Also observe the DOM for when patches16 injects the views */
    function _observeDOM() {
        const main = document.getElementById('main-scroll');
        if (!main) { setTimeout(_observeDOM, 500); return; }

        const _hideNewExtras = () => {
            /* Newly injected extra views should start hidden.
               They'll be shown when switchTab(id) is called for them. */
            EXTRA.forEach(id => {
                const el = document.getElementById('view-' + id);
                if (!el) return;
                /* Only hide if no button for this view is currently active */
                const btnActive = document.getElementById('btn-' + id);
                if (!btnActive || !btnActive.classList.contains('active')) {
                    el.classList.add('hidden');
                }
            });
        };

        new MutationObserver(_hideNewExtras).observe(main, { childList: true });
    }

    _patch();
    _observeDOM();
}

/* ================================================================
   2.  WHITEBOARD IMPROVEMENTS
       2a.  Keyboard shortcuts — P/E/S/H/L/R/C/T for tools,
                                 Ctrl+Z/Y for undo/redo
       2b.  Sticky notes       — draggable coloured overlay notes
       2c.  Pan                — Space+drag to pan the canvas view
       2d.  Keyboard hint bar  — collapsible hint row under toolbar
   ================================================================ */
function _p23_whiteboardEnhancements() {

    /* ── 2a. Keyboard shortcuts ─────────────────────────────── */
    function _kbdShortcuts() {
        const MAP = { p:'pen', e:'eraser', s:'select', h:'highlighter',
                      l:'line', r:'rect',  c:'circle', t:'text' };

        window.addEventListener('keydown', ev => {
            /* Only fire when the whiteboard is the active view */
            const wbView = document.getElementById('view-whiteboard');
            if (!wbView || wbView.classList.contains('hidden')) return;

            /* Don't fire inside text inputs / content-editable */
            const tag = ev.target.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || ev.target.isContentEditable) return;

            const key = ev.key.toLowerCase();

            if (!ev.ctrlKey && !ev.metaKey && MAP[key]) {
                ev.preventDefault();
                if (typeof window.wbSetTool === 'function') window.wbSetTool(MAP[key]);
                return;
            }
            if ((ev.ctrlKey || ev.metaKey) && key === 'z' && !ev.shiftKey) {
                ev.preventDefault();
                if (typeof window.wbUndo === 'function') window.wbUndo();
                return;
            }
            if ((ev.ctrlKey || ev.metaKey) && (key === 'y' || (key === 'z' && ev.shiftKey))) {
                ev.preventDefault();
                if (typeof window.wbRedo === 'function') window.wbRedo();
                return;
            }
            /* Delete selected area */
            if ((key === 'delete' || key === 'backspace') && !ev.target.value && !ev.target.textContent) {
                if (typeof window.wbDeleteSelection === 'function') window.wbDeleteSelection();
            }
        });
    }

    /* ── 2b. Sticky notes ───────────────────────────────────── */
    function _stickyNotes() {
        const COLORS = ['yellow','pink','blue','green','orange','purple'];
        const DOT_BG = { yellow:'#fef08a', pink:'#fbcfe8', blue:'#bfdbfe',
                         green:'#bbf7d0', orange:'#fed7aa', purple:'#e9d5ff' };

        let _activeStickyColor = 'yellow';

        function _load() { return _p23dbG('os_wb_stickies_' + _activeBoardId(), []); }
        function _save(arr) { _p23dbS('os_wb_stickies_' + _activeBoardId(), arr); }
        function _activeBoardId() { return window.wbActiveBoardId ?? 1; }

        /* Build/update the sticky layer inside #wb-container */
        function _ensureLayer() {
            const container = document.getElementById('wb-container');
            if (!container) return null;
            let layer = document.getElementById('wb-sticky-layer');
            if (!layer) {
                layer = document.createElement('div');
                layer.id = 'wb-sticky-layer';
                container.appendChild(layer);
            }
            return layer;
        }

        function _renderAll() {
            const layer = _ensureLayer(); if (!layer) return;
            layer.innerHTML = '';
            _load().forEach(note => _renderNote(layer, note));
        }

        function _renderNote(layer, note) {
            const el = document.createElement('div');
            el.className = 'wb-sticky';
            el.dataset.id = note.id;
            el.dataset.color = note.color || 'yellow';
            el.style.left = (note.x ?? 40) + 'px';
            el.style.top  = (note.y ?? 40) + 'px';
            el.style.width = (note.w ?? 160) + 'px';

            const hdr = document.createElement('div');
            hdr.className = 'wb-sticky-header';

            const del = document.createElement('button');
            del.className = 'wb-sticky-delete';
            del.innerHTML = '<i class="fa-solid fa-xmark"></i>';
            del.title = 'Delete note';
            del.addEventListener('click', e => {
                e.stopPropagation();
                const arr = _load().filter(n => n.id !== note.id);
                _save(arr);
                el.remove();
            });

            hdr.appendChild(del);
            el.appendChild(hdr);

            const body = document.createElement('textarea');
            body.className = 'wb-sticky-body';
            body.placeholder = 'Type your note\u2026';
            body.value = note.text || '';
            body.rows = 3;
            body.spellcheck = false;
            body.addEventListener('input', () => {
                const arr = _load();
                const n = arr.find(x => x.id === note.id);
                if (n) n.text = body.value;
                _save(arr);
            });
            /* Prevent canvas pointer events while editing note */
            body.addEventListener('pointerdown', e => e.stopPropagation());

            el.appendChild(body);

            /* Drag the note by header */
            let _dx = 0, _dy = 0, _dragging = false;
            hdr.addEventListener('pointerdown', e => {
                if (e.target === del || del.contains(e.target)) return;
                e.preventDefault();
                e.stopPropagation();
                _dragging = true;
                const rect = el.getBoundingClientRect();
                _dx = e.clientX - rect.left;
                _dy = e.clientY - rect.top;
                hdr.setPointerCapture(e.pointerId);
                el.style.zIndex = '20';
            });
            hdr.addEventListener('pointermove', e => {
                if (!_dragging) return;
                e.stopPropagation();
                const container = document.getElementById('wb-container');
                const cr = container.getBoundingClientRect();
                const newX = Math.max(0, Math.min(e.clientX - cr.left - _dx, cr.width  - el.offsetWidth));
                const newY = Math.max(0, Math.min(e.clientY - cr.top  - _dy, cr.height - el.offsetHeight));
                el.style.left = newX + 'px';
                el.style.top  = newY + 'px';
            });
            hdr.addEventListener('pointerup', e => {
                if (!_dragging) return;
                _dragging = false;
                el.style.zIndex = '';
                /* Persist position */
                const arr = _load();
                const n = arr.find(x => x.id === note.id);
                if (n) {
                    n.x = parseInt(el.style.left, 10);
                    n.y = parseInt(el.style.top,  10);
                }
                _save(arr);
            });

            layer.appendChild(el);
        }

        /* Inject the sticky note button into the whiteboard toolbar */
        function _injectButton() {
            const toolbar = document.querySelector('.wb-toolbar-row');
            if (!toolbar || toolbar.querySelector('#wb-sticky-btn-wrap')) return;

            /* Find the last divider and insert after it */
            const lastDivider = [...toolbar.querySelectorAll('.wb-divider')].pop();

            const wrap = document.createElement('div');
            wrap.id = 'wb-sticky-btn-wrap';

            const btn = document.createElement('button');
            btn.id = 'wb-tool-sticky';
            btn.className = 'wb-tool';
            btn.title = 'Add sticky note (N)';
            btn.innerHTML = '<i class="fa-solid fa-note-sticky"></i>';

            /* Color picker popover */
            const picker = document.createElement('div');
            picker.id = 'wb-sticky-color-picker';
            COLORS.forEach(col => {
                const dot = document.createElement('button');
                dot.className = 'wb-stk-color-dot' + (col === _activeStickyColor ? ' active' : '');
                dot.style.background = DOT_BG[col];
                dot.title = col;
                dot.addEventListener('click', e => {
                    e.stopPropagation();
                    _activeStickyColor = col;
                    picker.querySelectorAll('.wb-stk-color-dot').forEach(d => d.classList.remove('active'));
                    dot.classList.add('active');
                });
                picker.appendChild(dot);
            });

            btn.addEventListener('click', e => {
                e.stopPropagation();
                picker.classList.toggle('open');
            });

            /* Place new note on click-dismiss */
            document.addEventListener('click', e => {
                if (!wrap.contains(e.target)) picker.classList.remove('open');
            });

            /* Keyboard shortcut N */
            window.addEventListener('keydown', ev => {
                const wbView = document.getElementById('view-whiteboard');
                if (!wbView || wbView.classList.contains('hidden')) return;
                const tag = ev.target.tagName;
                if (tag === 'INPUT' || tag === 'TEXTAREA' || ev.target.isContentEditable) return;
                if (ev.key.toLowerCase() === 'n' && !ev.ctrlKey && !ev.metaKey) {
                    ev.preventDefault();
                    _addNote();
                }
            });

            wrap.appendChild(btn);
            wrap.appendChild(picker);

            if (lastDivider) lastDivider.after(wrap);
            else toolbar.appendChild(wrap);
        }

        function _addNote() {
            const layer = _ensureLayer(); if (!layer) return;
            const container = document.getElementById('wb-container');
            const cr = container ? container.getBoundingClientRect() : { width: 600, height: 400 };
            const note = {
                id: _p23id(),
                color: _activeStickyColor,
                text: '',
                x: Math.round(cr.width  / 2 - 80 + (Math.random() - .5) * 80),
                y: Math.round(cr.height / 2 - 40 + (Math.random() - .5) * 60),
                w: 160,
            };
            const arr = _load();
            arr.push(note);
            _save(arr);
            _renderNote(layer, note);
            /* Focus the body of the new note */
            setTimeout(() => {
                const el = layer.querySelector(`[data-id="${note.id}"] .wb-sticky-body`);
                if (el) el.focus();
            }, 50);
        }

        /* Expose globally so toolbar button can call it */
        window._p23addStickyNote = _addNote;

        /* Watch for board switches and re-render stickies */
        function _watchBoard() {
            let _lastBoard = _activeBoardId();
            setInterval(() => {
                const cur = _activeBoardId();
                if (cur !== _lastBoard) {
                    _lastBoard = cur;
                    _renderAll();
                }
            }, 500);
        }

        function _init() {
            const container = document.getElementById('wb-container');
            if (!container) { setTimeout(_init, 800); return; }
            _ensureLayer();
            _renderAll();
            _injectButton();
            _watchBoard();
            _injectKbdHint();
        }

        _init();

        /* Patch wbSwitchBoard to re-render stickies on board change */
        function _patchSwitch() {
            if (typeof window.wbSwitchBoard !== 'function' || window._p23sbDone) {
                if (!window._p23sbDone) setTimeout(_patchSwitch, 600);
                return;
            }
            window._p23sbDone = true;
            const _orig = window.wbSwitchBoard;
            window.wbSwitchBoard = function(id) {
                _orig(id);
                setTimeout(_renderAll, 80);
            };
        }
        _patchSwitch();
    }

    /* ── 2c. Space+drag to pan (scroll) the canvas viewport ── */
    function _panSupport() {
        let _spaceDown = false;
        let _panning   = false;
        let _panStartX = 0, _panStartY = 0;
        let _scrollStartX = 0, _scrollStartY = 0;

        function _container() {
            return document.getElementById('wb-container');
        }

        window.addEventListener('keydown', e => {
            if (e.code !== 'Space') return;
            const wbView = document.getElementById('view-whiteboard');
            if (!wbView || wbView.classList.contains('hidden')) return;
            const tag = e.target.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable) return;
            e.preventDefault();
            _spaceDown = true;
            document.body.classList.add('wb-pan-cursor');
        }, { passive: false });

        window.addEventListener('keyup', e => {
            if (e.code !== 'Space') return;
            _spaceDown = false;
            _panning   = false;
            document.body.classList.remove('wb-pan-cursor', 'wb-panning');
        });

        /* Use pointer events on the canvas element */
        function _attachPan() {
            const canvas = document.getElementById('wb-canvas');
            if (!canvas || canvas.dataset.p23pan) return;
            canvas.dataset.p23pan = '1';

            canvas.addEventListener('pointerdown', e => {
                if (!_spaceDown) return;
                e.stopImmediatePropagation(); /* prevent drawing */
                e.preventDefault();
                _panning = true;
                _panStartX    = e.clientX;
                _panStartY    = e.clientY;
                const c = _container();
                _scrollStartX = c ? c.scrollLeft : 0;
                _scrollStartY = c ? c.scrollTop  : 0;
                document.body.classList.add('wb-panning');
                canvas.setPointerCapture(e.pointerId);
            }, true /* capture phase — runs before the script.js handler */);

            canvas.addEventListener('pointermove', e => {
                if (!_panning) return;
                e.stopImmediatePropagation();
                const c = _container(); if (!c) return;
                c.scrollLeft = _scrollStartX - (e.clientX - _panStartX);
                c.scrollTop  = _scrollStartY - (e.clientY - _panStartY);
            }, true);

            canvas.addEventListener('pointerup', e => {
                if (!_panning) return;
                e.stopImmediatePropagation();
                _panning = false;
                document.body.classList.remove('wb-panning');
            }, true);
        }

        function _waitCanvas() {
            const c = document.getElementById('wb-canvas');
            if (!c) { setTimeout(_waitCanvas, 700); return; }
            _attachPan();
        }
        _waitCanvas();
    }

    /* ── 2d. Keyboard hint bar ──────────────────────────────── */
    function _injectKbdHint() {
        const wbView = document.getElementById('view-whiteboard');
        if (!wbView || wbView.querySelector('#wb-kbd-hint')) return;

        const hint = document.createElement('div');
        hint.id = 'wb-kbd-hint';
        hint.innerHTML = `
            <span class="wb-kbd-key"><kbd>P</kbd> Pen</span>
            <span class="wb-kbd-key"><kbd>E</kbd> Eraser</span>
            <span class="wb-kbd-key"><kbd>S</kbd> Select</span>
            <span class="wb-kbd-key"><kbd>H</kbd> Highlight</span>
            <span class="wb-kbd-key"><kbd>L</kbd> Line</span>
            <span class="wb-kbd-key"><kbd>R</kbd> Rect</span>
            <span class="wb-kbd-key"><kbd>C</kbd> Circle</span>
            <span class="wb-kbd-key"><kbd>T</kbd> Text</span>
            <span class="wb-kbd-key"><kbd>N</kbd> Sticky</span>
            <span class="wb-kbd-key"><kbd>Space</kbd>+<kbd>drag</kbd> Pan</span>
            <span class="wb-kbd-key"><kbd>Ctrl</kbd><kbd>Z</kbd> Undo</span>
            <span class="wb-kbd-key"><kbd>Ctrl</kbd><kbd>Y</kbd> Redo</span>`;

        /* Insert before the mind-map status bar */
        const mmStatus = document.getElementById('mm-status');
        if (mmStatus) wbView.insertBefore(hint, mmStatus);
        else {
            const container = document.getElementById('wb-container');
            if (container) wbView.insertBefore(hint, container);
            else wbView.appendChild(hint);
        }

        /* Toggle hint visibility with a small button in the toolbar */
        const toolbar = document.querySelector('.wb-toolbar-row');
        if (toolbar && !toolbar.querySelector('#wb-kbd-hint-toggle')) {
            const btn = document.createElement('button');
            btn.id = 'wb-kbd-hint-toggle';
            btn.className = 'wb-tool';
            btn.title = 'Keyboard shortcuts';
            btn.innerHTML = '<i class="fa-solid fa-keyboard"></i>';
            btn.addEventListener('click', () => hint.classList.toggle('visible'));
            toolbar.appendChild(btn);
        }
    }

    /* ── Initialise whiteboard enhancements ─────────────────── */
    function _waitWb() {
        const wbView = document.getElementById('view-whiteboard');
        if (!wbView) { setTimeout(_waitWb, 700); return; }
        _kbdShortcuts();
        _stickyNotes();
        _panSupport();

        /* Inject hint bar once the toolbar is present */
        function _waitToolbar() {
            if (!document.querySelector('.wb-toolbar-row')) { setTimeout(_waitToolbar, 400); return; }
            _injectKbdHint();
        }
        _waitToolbar();
    }
    _waitWb();
}

/* ================================================================
   3.  WORKSHEET IMPROVEMENTS
       3a. Image block type
       3b. Code block type
       3c. Autosave status chip in toolbar
   ================================================================ */
function _p23_worksheetImprovements() {

    function _getData()   { return _p23dbG('os_worksheet', { blocks: [], savedValues: {} }); }
    function _saveData(d) { _p23dbS('os_worksheet', d); }
    function _migrate(ws) {
        if (Array.isArray(ws.blocks)) return ws;
        return { blocks: (ws.steps || []).map(s => ({ id: s.id || _p23id(), type: 'text', content: s.content || '' })),
                 savedValues: ws.savedValues || {} };
    }

    /* ── 3a. Image block ─────────────────────────────────────── */
    function _buildImageBlock(block) {
        const el = document.createElement('div');
        el.className = 'p19-ws-block image-block';
        el.dataset.bid = block.id;

        const actions = document.createElement('div');
        actions.className = 'p19-ws-block-actions';

        const del = document.createElement('button');
        del.className = 'p19-ws-block-btn del';
        del.dataset.p19action = 'del-block';
        del.dataset.bid = block.id;
        del.title = 'Delete block';
        del.innerHTML = '<i class="fa-solid fa-xmark"></i>';
        actions.appendChild(del);
        el.appendChild(actions);

        if (block.dataUrl) {
            const img = document.createElement('img');
            img.className = 'p23-ws-img-display';
            img.src = block.dataUrl;
            img.alt = block.caption || 'Image';
            el.appendChild(img);

            const cap = document.createElement('input');
            cap.className = 'p23-ws-img-caption';
            cap.placeholder = 'Caption\u2026';
            cap.value = block.caption || '';
            cap.addEventListener('input', () => {
                const ws = _migrate(_getData());
                const b  = (ws.blocks || []).find(x => x.id === block.id);
                if (b) b.caption = cap.value;
                _saveData(ws);
            });
            el.appendChild(cap);
        } else {
            const area = document.createElement('div');
            area.className = 'p23-ws-img-upload-area';
            area.innerHTML = '<i class="fa-solid fa-image"></i><span>Click to upload image</span>';
            area.addEventListener('click', () => {
                const fileInput = document.createElement('input');
                fileInput.type = 'file';
                fileInput.accept = 'image/*';
                fileInput.style.display = 'none';
                fileInput.addEventListener('change', () => {
                    const file = fileInput.files[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = ev => {
                        /* Compress image via canvas before storing */
                        const img = new Image();
                        img.onload = () => {
                            const MAX = 1200;
                            let w = img.width, h = img.height;
                            if (w > MAX || h > MAX) {
                                const ratio = Math.min(MAX / w, MAX / h);
                                w = Math.round(w * ratio);
                                h = Math.round(h * ratio);
                            }
                            const cvs = document.createElement('canvas');
                            cvs.width = w; cvs.height = h;
                            const cx = cvs.getContext('2d');
                            cx.drawImage(img, 0, 0, w, h);
                            const dataUrl = cvs.toDataURL('image/jpeg', 0.82);
                            const ws = _migrate(_getData());
                            const b  = (ws.blocks || []).find(x => x.id === block.id);
                            if (b) b.dataUrl = dataUrl;
                            _saveData(ws);
                            if (typeof window.p19_wbRender === 'function') window.p19_wbRender();
                        };
                        img.src = ev.target.result;
                    };
                    reader.readAsDataURL(file);
                });
                document.body.appendChild(fileInput);
                fileInput.click();
                fileInput.addEventListener('change', () => document.body.removeChild(fileInput), { once: true });
            });
            el.appendChild(area);
        }

        return el;
    }

    /* ── 3b. Code block ─────────────────────────────────────── */
    function _buildCodeBlock(block) {
        const el = document.createElement('div');
        el.className = 'p19-ws-block code-block';
        el.dataset.bid = block.id;

        const actions = document.createElement('div');
        actions.className = 'p19-ws-block-actions';
        const del = document.createElement('button');
        del.className = 'p19-ws-block-btn del';
        del.dataset.p19action = 'del-block';
        del.dataset.bid = block.id;
        del.title = 'Delete block';
        del.innerHTML = '<i class="fa-solid fa-xmark"></i>';
        actions.appendChild(del);
        el.appendChild(actions);

        const hdr = document.createElement('div');
        hdr.className = 'p23-ws-code-header';

        const langInput = document.createElement('input');
        langInput.className = 'p23-ws-code-lang';
        langInput.placeholder = 'language (e.g. python)';
        langInput.value = block.lang || '';
        langInput.addEventListener('input', () => {
            const ws = _migrate(_getData());
            const b  = (ws.blocks || []).find(x => x.id === block.id);
            if (b) b.lang = langInput.value;
            _saveData(ws);
        });

        hdr.appendChild(langInput);
        el.appendChild(hdr);

        const body = document.createElement('textarea');
        body.className = 'p23-ws-code-body';
        body.placeholder = '// paste or type your code here\u2026';
        body.value = block.code || '';
        body.spellcheck = false;
        body.addEventListener('input', () => {
            const ws = _migrate(_getData());
            const b  = (ws.blocks || []).find(x => x.id === block.id);
            if (b) b.code = body.value;
            _saveData(ws);
        });
        /* Tab key inserts spaces instead of shifting focus */
        body.addEventListener('keydown', e => {
            if (e.key === 'Tab') {
                e.preventDefault();
                const start = body.selectionStart;
                const end   = body.selectionEnd;
                body.value = body.value.substring(0, start) + '    ' + body.value.substring(end);
                body.selectionStart = body.selectionEnd = start + 4;
            }
        });
        el.appendChild(body);

        return el;
    }

    /* ── Patch p19_wbRender to handle new block types ────────── */
    function _patchRender() {
        if (typeof window.p19_wbRender !== 'function' || window._p23wbRenderDone) {
            if (!window._p23wbRenderDone) setTimeout(_patchRender, 400);
            return;
        }
        window._p23wbRenderDone = true;

        const origRender = window.p19_wbRender;
        window.p19_wbRender = function() {
            origRender();
            const board = document.getElementById('p19-ws-board'); if (!board) return;
            const ws    = _migrate(_p23dbG('os_worksheet', { blocks: [], savedValues: {} }));

            (ws.blocks || []).forEach(block => {
                if (block.type !== 'image' && block.type !== 'code') return;
                if (board.querySelector(`[data-bid="${CSS.escape(block.id)}"]`)) return;

                const idx    = ws.blocks.indexOf(block);
                const allEls = [...board.querySelectorAll('[data-bid]')];
                const el     = block.type === 'image' ? _buildImageBlock(block) : _buildCodeBlock(block);

                if (idx === 0 || allEls.length === 0) {
                    board.insertBefore(el, board.firstChild);
                } else {
                    const prevBlock = ws.blocks[idx - 1];
                    const prevEl    = board.querySelector(`[data-bid="${CSS.escape(prevBlock?.id)}"]`);
                    if (prevEl) prevEl.after(el);
                    else board.insertBefore(el, board.querySelector('#p19-ws-add-btn-fixed') || null);
                }
            });

            /* Update autosave chip */
            _flashSaved();
        };
    }

    /* ── Patch p19_wbOpenPicker to add new block types ────────── */
    function _patchPicker() {
        if (typeof window.p19_wbOpenPicker !== 'function' || window._p23pickerDone) {
            if (!window._p23pickerDone) setTimeout(_patchPicker, 400);
            return;
        }
        window._p23pickerDone = true;

        const origOpen = window.p19_wbOpenPicker;
        window.p19_wbOpenPicker = function() {
            origOpen();
            setTimeout(() => {
                const types = document.querySelector('.p19-picker-block-types');
                if (!types || types.querySelector('[data-p23img]')) return;

                /* Image block button */
                const imgBtn = document.createElement('button');
                imgBtn.className = 'p19-picker-type-btn';
                imgBtn.dataset.p23img = '1';
                imgBtn.innerHTML = '<i class="fa-solid fa-image"></i>Image';
                imgBtn.addEventListener('click', () => {
                    if (typeof window.p19_wbClosePicker === 'function') window.p19_wbClosePicker();
                    const ws = _migrate(_getData());
                    ws.blocks = ws.blocks || [];
                    ws.blocks.push({ id: _p23id(), type: 'image', dataUrl: null, caption: '' });
                    _saveData(ws);
                    if (typeof window.p19_wbRender === 'function') window.p19_wbRender();
                });

                /* Code block button */
                const codeBtn = document.createElement('button');
                codeBtn.className = 'p19-picker-type-btn';
                codeBtn.dataset.p23code = '1';
                codeBtn.innerHTML = '<i class="fa-solid fa-code"></i>Code';
                codeBtn.addEventListener('click', () => {
                    if (typeof window.p19_wbClosePicker === 'function') window.p19_wbClosePicker();
                    const ws = _migrate(_getData());
                    ws.blocks = ws.blocks || [];
                    ws.blocks.push({ id: _p23id(), type: 'code', code: '', lang: '' });
                    _saveData(ws);
                    if (typeof window.p19_wbRender === 'function') window.p19_wbRender();
                });

                types.appendChild(imgBtn);
                types.appendChild(codeBtn);
            }, 60);
        };
    }

    /* ── 3c. Autosave status chip ────────────────────────────── */
    let _saveTimer = null;
    function _flashSaved() {
        const chip = document.getElementById('p23-ws-autosave');
        if (!chip) return;
        chip.className = 'saved';
        chip.innerHTML = '<i class="fa-solid fa-circle-check"></i> Saved';
        clearTimeout(_saveTimer);
        _saveTimer = setTimeout(() => {
            chip.className = '';
            chip.innerHTML = '<i class="fa-regular fa-clock"></i> Auto-save';
        }, 2200);
    }

    function _injectAutosaveChip() {
        function _try() {
            const toolbar = document.getElementById('p19-ws-toolbar');
            if (!toolbar) { setTimeout(_try, 800); return; }
            if (document.getElementById('p23-ws-autosave')) return;

            const chip = document.createElement('span');
            chip.id = 'p23-ws-autosave';
            chip.innerHTML = '<i class="fa-regular fa-clock"></i> Auto-save';

            /* Ctrl+S also triggers manual save flash */
            window.addEventListener('keydown', e => {
                const wsView = document.getElementById('view-worksheet');
                if (!wsView || wsView.classList.contains('hidden')) return;
                if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                    e.preventDefault();
                    _flashSaved();
                    _p23toast('Worksheet saved');
                }
            });

            toolbar.appendChild(chip);
        }
        _try();

        /* Re-inject after toolbar re-renders */
        function _watchToolbar() {
            const view = document.getElementById('view-worksheet');
            if (!view) { setTimeout(_watchToolbar, 1000); return; }
            new MutationObserver(() => {
                if (!document.getElementById('p23-ws-autosave')) _try();
            }).observe(view, { childList: true, subtree: true });
        }
        _watchToolbar();
    }

    _patchRender();
    _patchPicker();
    _injectAutosaveChip();
}

/* ================================================================
   4.  QoL IMPROVEMENTS
       4a. Smooth main-scroll reset when switching tabs so content
           from one view does not bleed through another
       4b. Ensure task drag-and-drop handles are visible
   ================================================================ */
function _p23_qol() {

    /* 4a — Scroll top on tab switch so worksheet blocks don't peek */
    function _scrollReset() {
        function _patch() {
            if (typeof window.switchTab !== 'function' || window._p23scrollPatchDone) {
                if (!window._p23scrollPatchDone) setTimeout(_patch, 300);
                return;
            }
            window._p23scrollPatchDone = true;
            const _orig = window.switchTab;
            window.switchTab = function(name) {
                _orig(name);
                const main = document.getElementById('main-scroll');
                if (main) main.scrollTop = 0;
            };
        }
        _patch();
    }

    /* 4b — Make sure drag handles have the right role / aria */
    function _a11yHandles() {
        function _stamp() {
            document.querySelectorAll('.task-drag-handle:not([aria-label])').forEach(h => {
                h.setAttribute('aria-label', 'Drag to reorder task');
                h.setAttribute('role', 'button');
                h.setAttribute('tabindex', '-1');
            });
        }
        const tl = document.getElementById('full-task-list');
        if (tl) {
            _stamp();
            new MutationObserver(_stamp).observe(tl, { childList: true, subtree: true });
        }
    }

    _scrollReset();
    setTimeout(_a11yHandles, 1500);
}

/* ================================================================
   INIT
   ================================================================ */
(function _p23_init() {
    _p23_tabBleedFix();
    _p23_whiteboardEnhancements();
    _p23_worksheetImprovements();
    _p23_qol();

    console.log('[patches23] loaded — tab-bleed fix, whiteboard stickies + kbd shortcuts + pan, worksheet image/code blocks + autosave, QoL');
})();
})();

(() => {
/* ================================================================
   StudentOS — worksheet-attendance.js
   FIXES & IMPROVEMENTS:
   1.  Task DnD          — document-level capture delegation; single
                           authoritative implementation that stops all
                           competing handlers from patches14–22
   2.  Formula modal     — remove variable/unit metadata section
                           entirely; keep only Title/Subject/Formula/Notes
   3.  Worksheet draw    — canvas drawing ("whiteboard") block type
   4.  Worksheet picker  — live formula search bar
   5.  Worksheet PDF     — popup-window print (reliable cross-browser)
   6.  Attendance        — summary header, responsive 2-col grid,
                           consistent rendering
   ================================================================ */

'use strict';

/* ── helpers ─────────────────────────────────────────────────── */
const _p24lsG = (k, d) => { try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; } catch { return d; } };
const _p24lsS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const _p24dbG = (k, d) => { try { return window.DB?.get ? window.DB.get(k, d) : _p24lsG(k, d); } catch { return d; } };
const _p24dbS = (k, v) => { try { if (window.DB?.set) window.DB.set(k, v); else _p24lsS(k, v); } catch {} };
const _p24esc = s => { const d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML; };
const _p24id  = () => Math.random().toString(36).slice(2, 10);
const _p24toast = msg => { const t = document.getElementById('sos-toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3000); };

/* ================================================================
   1.  TASK DRAG-AND-DROP — definitive fix
       Uses document-level capture-phase listeners so this
       implementation runs before any element-level listeners added
       by patches14–22.  stopPropagation() during capture prevents
       the event from ever reaching those handlers.
       Also patches renderTasks() to include the drag handle in the
       generated HTML so timing issues are eliminated.
   ================================================================ */
function _p24_taskDnD() {
    let _src   = null;   // the .task-row being dragged
    let _moved = false;
    let _ox    = 0, _oy = 0;

    /* ── Patch renderTasks to embed the handle in each row ──── */
    function _patchRenderTasks() {
        if (typeof window.renderTasks !== 'function' || window._p24rtDone) {
            if (!window._p24rtDone) { setTimeout(_patchRenderTasks, 200); return; }
            return;
        }
        window._p24rtDone = true;

        const _orig = window.renderTasks;
        window.renderTasks = function() {
            _orig.apply(this, arguments);
            /* After the original builds the DOM, stamp a handle on
               every row that doesn't already have one.               */
            const list = document.getElementById('full-task-list');
            if (!list) return;
            list.querySelectorAll('.task-row').forEach(row => {
                /* Remove patches14 HTML5 draggable to prevent conflicts */
                row.removeAttribute('draggable');

                if (row.querySelector('.task-drag-handle')) return;
                /* Find the flex row that contains the checkbox */
                const inner = row.querySelector('.flex.items-center.gap-3');
                if (!inner) return;
                const h = document.createElement('span');
                h.className = 'task-drag-handle';
                h.setAttribute('title', 'Drag to reorder');
                h.innerHTML = '<i class="fa-solid fa-grip-vertical"></i>';
                inner.insertBefore(h, inner.firstChild);
            });
        };
        /* Also run immediately so any already-rendered rows get handles */
        window.renderTasks();
    }

    /* ── Helpers ─────────────────────────────────────────────── */
    function _list() { return document.getElementById('full-task-list'); }

    function _rowAt(y) {
        const list = _list(); if (!list) return null;
        for (const row of list.querySelectorAll('.task-row')) {
            const r = row.getBoundingClientRect();
            if (y >= r.top && y <= r.bottom) return row;
        }
        return null;
    }

    function _clearStates() {
        _list()?.querySelectorAll('.task-row').forEach(r => { r.dataset.dragstate = ''; });
    }

    function _saveOrder() {
        const list = _list(); if (!list) return;
        const ids = [...list.querySelectorAll('.task-row')]
            .map(r => r.id?.replace('task-row-', '')).filter(Boolean);
        _p24lsS('p18_task_order', ids);
        _p24dbS('os_task_order', ids);
    }

    /* ── Document-level CAPTURE listeners ───────────────────── *
     * During the capture phase the event travels window→document→…
     * →target.  Calling e.stopPropagation() here prevents the event
     * from reaching the target element, so patches14–22 listeners
     * that are attached to the handle/row element (bubble phase) are
     * never invoked.                                               */

    document.addEventListener('pointerdown', function(e) {
        const handle = e.target.closest?.('.task-drag-handle');
        if (!handle) return;
        const list = _list();
        if (!list || !list.contains(handle)) return;

        e.stopPropagation();   // block all competing DnD handlers
        e.preventDefault();

        _src   = handle.closest('.task-row');
        _moved = false;
        _ox    = e.clientX;
        _oy    = e.clientY;
    }, { capture: true });

    document.addEventListener('pointermove', function(e) {
        if (!_src) return;
        e.stopPropagation();

        if (!_moved && Math.hypot(e.clientX - _ox, e.clientY - _oy) < 5) return;
        _moved = true;

        _clearStates();
        _src.dataset.dragstate = 'src';
        const target = _rowAt(e.clientY);
        if (target && target !== _src) target.dataset.dragstate = 'over';
    }, { capture: true });

    document.addEventListener('pointerup', function(e) {
        if (!_src) return;
        e.stopPropagation();

        const list = _list();
        if (_moved && list) {
            const target = _rowAt(e.clientY);
            if (target && target !== _src && list.contains(target)) {
                const siblings = [...list.querySelectorAll('.task-row')];
                if (siblings.indexOf(_src) < siblings.indexOf(target))
                    list.insertBefore(_src, target.nextSibling);
                else
                    list.insertBefore(_src, target);
                _saveOrder();
            }
            _clearStates();
        }
        if (_src) _src.dataset.dragstate = '';
        _src   = null;
        _moved = false;
    }, { capture: true });

    document.addEventListener('pointercancel', function() {
        if (!_src) return;
        _clearStates();
        _src   = null;
        _moved = false;
    }, { capture: true });

    /* Block HTML5 dragstart on task rows to prevent conflict with pointer DnD */
    document.addEventListener('dragstart', function(e) {
        const list = _list();
        if (!list) return;
        const row = e.target.closest?.('.task-row');
        if (row && list.contains(row)) {
            e.preventDefault();
            e.stopPropagation();
        }
    }, { capture: true });

    _patchRenderTasks();
}

/* ================================================================
   2.  FORMULA MODAL — CLEAN
       Remove all variable/unit/category metadata from the modal.
       Run on every open because patches16 re-injects on each open.
   ================================================================ */
function _p24_formulaModalClean() {
    /* Selectors of elements to completely remove */
    const REMOVE = [
        '.p16-formula-vars',
        '.p16-fv-hint',
        '.p16-fv-add-btn',
        '[id="p16-fv-rows"]',
        '.p21-formula-vars-hint',
        '[id="p21-formula-vars-hint"]',
        '#modal-formula [onclick*="p16_addVar"]',
    ];
    /* Selectors of elements to hard-hide */
    const HIDE = [
        '.p16-fv-ci', '.p16-fv-ui', '.p16-fv-ni',
        'select[id*="unit"]', 'select[id*="cat"]',
        '[id*="formula-modal-unit"]', '[id*="formula-modal-cat"]',
        '.formula-cat-wrap', '.formula-unit-wrap',
        '[id*="formula-modal-desc"]', '.formula-desc-wrap',
        'label[for*="formula-modal-unit"]', 'label[for*="formula-modal-cat"]',
        'label[for*="formula-modal-desc"]',
    ];

    function _clean(modal) {
        REMOVE.forEach(sel => {
            try { modal.querySelectorAll(sel).forEach(el => el.remove()); } catch {}
        });
        HIDE.forEach(sel => {
            try { modal.querySelectorAll(sel).forEach(el => el.style.setProperty('display', 'none', 'important')); } catch {}
        });
    }

    function _watch() {
        const modal = document.getElementById('modal-formula');
        if (!modal) { setTimeout(_watch, 800); return; }

        /* Run on every class change (hidden → visible) and on DOM changes */
        new MutationObserver(() => {
            if (!modal.classList.contains('hidden')) setTimeout(() => _clean(modal), 30);
        }).observe(modal, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true });

        _clean(modal);
    }
    _watch();
}

/* ================================================================
   3.  WORKSHEET DRAW BLOCK
       A canvas-based whiteboard block.  Data is persisted as a
       base64 PNG dataUrl in the block's `dataUrl` property.
   ================================================================ */
function _p24_worksheetDraw() {
    function _getData()   { return _p24dbG('os_worksheet', { blocks: [], savedValues: {} }); }
    function _saveData(d) { _p24dbS('os_worksheet', d); }
    function _migrate(ws) {
        if (Array.isArray(ws.blocks)) return ws;
        return { blocks: (ws.steps || []).map(s => ({ id: s.id || _p24id(), type: 'text', content: s.content || '' })),
                 savedValues: ws.savedValues || {} };
    }

    /* Build the canvas drawing block DOM */
    function _buildDrawBlock(block) {
        const el = document.createElement('div');
        el.className = 'p19-ws-block p24-draw-block';
        el.dataset.bid = block.id;

        /* ── Toolbar ── */
        const tb = document.createElement('div');
        tb.className = 'p24-draw-toolbar';

        /* Tool state */
        let _tool = 'pen';   // 'pen' | 'eraser'
        let _color = '#3b82f6';
        let _size  = 3;

        /* Pen button */
        const penBtn = document.createElement('button');
        penBtn.className = 'p24-draw-tool-btn active';
        penBtn.title = 'Pen';
        penBtn.innerHTML = '<i class="fa-solid fa-pen"></i>';
        penBtn.addEventListener('click', () => {
            _tool = 'pen';
            penBtn.classList.add('active');
            eraserBtn.classList.remove('active');
            canvas.classList.remove('p24-eraser-mode');
        });

        /* Eraser button */
        const eraserBtn = document.createElement('button');
        eraserBtn.className = 'p24-draw-tool-btn';
        eraserBtn.title = 'Eraser';
        eraserBtn.innerHTML = '<i class="fa-solid fa-eraser"></i>';
        eraserBtn.addEventListener('click', () => {
            _tool = 'eraser';
            eraserBtn.classList.add('active');
            penBtn.classList.remove('active');
            canvas.classList.add('p24-eraser-mode');
        });

        /* Color picker */
        const colorPick = document.createElement('input');
        colorPick.type = 'color';
        colorPick.value = _color;
        colorPick.title = 'Stroke color';
        colorPick.addEventListener('input', () => { _color = colorPick.value; });

        /* Stroke size */
        const sizeSlider = document.createElement('input');
        sizeSlider.type = 'range';
        sizeSlider.min  = '1';
        sizeSlider.max  = '20';
        sizeSlider.value = String(_size);
        sizeSlider.className = 'p24-draw-size-slider';
        sizeSlider.title = 'Stroke size';
        sizeSlider.addEventListener('input', () => { _size = Number(sizeSlider.value); });

        /* Clear button */
        const clearBtn = document.createElement('button');
        clearBtn.className = 'p24-draw-tool-btn';
        clearBtn.title = 'Clear canvas';
        clearBtn.innerHTML = '<i class="fa-solid fa-trash"></i> Clear';
        clearBtn.addEventListener('click', () => {
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            _persistCanvas();
        });

        /* Delete block */
        const delBtn = document.createElement('button');
        delBtn.className = 'p24-draw-tool-btn';
        delBtn.title = 'Delete block';
        delBtn.style.cssText = 'margin-left:auto;color:#f87171;border-color:rgba(248,113,113,.25);';
        delBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
        delBtn.addEventListener('click', () => {
            if (typeof window.p19_wbDeleteBlock === 'function') {
                window.p19_wbDeleteBlock(block.id);
            } else {
                const ws = _migrate(_getData());
                ws.blocks = (ws.blocks || []).filter(b => b.id !== block.id);
                _saveData(ws);
                window.p19_wbRender?.();
            }
        });

        tb.appendChild(penBtn);
        tb.appendChild(eraserBtn);
        tb.appendChild(colorPick);
        tb.appendChild(sizeSlider);
        tb.appendChild(clearBtn);
        tb.appendChild(delBtn);
        el.appendChild(tb);

        /* ── Canvas ── */
        const canvas = document.createElement('canvas');
        canvas.className = 'p24-draw-canvas';
        canvas.height = 280;
        el.appendChild(canvas);

        /* Set canvas width to match container after append */
        requestAnimationFrame(() => {
            const w = el.offsetWidth || 700;
            canvas.width = w;
            /* Restore saved drawing */
            if (block.dataUrl) {
                const img = new Image();
                img.onload = () => canvas.getContext('2d').drawImage(img, 0, 0);
                img.src = block.dataUrl;
            }
        });

        /* ── Drawing logic ── */
        let _drawing = false;
        let _lx = 0, _ly = 0;
        let _saveTimer = null;

        function _getPos(e) {
            const r = canvas.getBoundingClientRect();
            const scaleX = canvas.width  / r.width;
            const scaleY = canvas.height / r.height;
            const src = e.touches ? e.touches[0] : e;
            return {
                x: (src.clientX - r.left) * scaleX,
                y: (src.clientY - r.top)  * scaleY,
            };
        }

        function _persistCanvas() {
            clearTimeout(_saveTimer);
            _saveTimer = setTimeout(() => {
                const ws  = _migrate(_getData());
                const blk = (ws.blocks || []).find(b => b.id === block.id);
                if (blk) blk.dataUrl = canvas.toDataURL('image/png');
                _saveData(ws);
            }, 400);
        }

        function _startDraw(e) {
            e.preventDefault();
            _drawing = true;
            const { x, y } = _getPos(e);
            _lx = x; _ly = y;
            const ctx = canvas.getContext('2d');
            /* Single dot on tap */
            ctx.beginPath();
            ctx.arc(x, y, (_tool === 'eraser' ? _size * 3 : _size) / 2, 0, Math.PI * 2);
            ctx.fillStyle = _tool === 'eraser' ? 'rgba(0,0,0,0)' : _color;
            if (_tool === 'eraser') {
                ctx.save();
                ctx.globalCompositeOperation = 'destination-out';
                ctx.fill();
                ctx.restore();
            } else {
                ctx.fill();
            }
        }

        function _doDraw(e) {
            if (!_drawing) return;
            e.preventDefault();
            const { x, y } = _getPos(e);
            const ctx = canvas.getContext('2d');
            ctx.beginPath();
            ctx.lineWidth   = _tool === 'eraser' ? _size * 4 : _size;
            ctx.lineCap     = 'round';
            ctx.lineJoin    = 'round';
            ctx.strokeStyle = _tool === 'eraser' ? 'rgba(0,0,0,0)' : _color;
            if (_tool === 'eraser') {
                ctx.save();
                ctx.globalCompositeOperation = 'destination-out';
                ctx.moveTo(_lx, _ly); ctx.lineTo(x, y);
                ctx.stroke();
                ctx.restore();
            } else {
                ctx.moveTo(_lx, _ly); ctx.lineTo(x, y);
                ctx.stroke();
            }
            _lx = x; _ly = y;
            _persistCanvas();
        }

        function _stopDraw() {
            if (!_drawing) return;
            _drawing = false;
            _persistCanvas();
        }

        /* Mouse events */
        canvas.addEventListener('mousedown',  _startDraw);
        canvas.addEventListener('mousemove',  _doDraw);
        canvas.addEventListener('mouseup',    _stopDraw);
        canvas.addEventListener('mouseleave', _stopDraw);

        /* Touch events */
        canvas.addEventListener('touchstart',  _startDraw, { passive: false });
        canvas.addEventListener('touchmove',   _doDraw,    { passive: false });
        canvas.addEventListener('touchend',    _stopDraw);
        canvas.addEventListener('touchcancel', _stopDraw);

        return el;
    }

    /* Expose add-draw for the picker button */
    window.p24_wbAddDraw = function() {
        const ws = _migrate(_getData());
        ws.blocks = ws.blocks || [];
        ws.blocks.push({ id: _p24id(), type: 'draw', dataUrl: null });
        _saveData(ws);
        window.p19_wbRender?.();
    };

    /* Patch p19_wbRender to handle draw blocks */
    function _patchRender() {
        if (typeof window.p19_wbRender !== 'function' || window._p24wbRenderDone) {
            if (!window._p24wbRenderDone) { setTimeout(_patchRender, 400); return; }
            return;
        }
        window._p24wbRenderDone = true;

        const origRender = window.p19_wbRender;
        window.p19_wbRender = function() {
            origRender();
            const board = document.getElementById('p19-ws-board'); if (!board) return;
            const ws    = _migrate(_getData());

            (ws.blocks || []).forEach(block => {
                if (block.type !== 'draw') return;
                if (board.querySelector(`[data-bid="${CSS.escape(block.id)}"]`)) return;

                const idx    = (ws.blocks || []).indexOf(block);
                const el     = _buildDrawBlock(block);

                if (idx === 0) {
                    board.insertBefore(el, board.firstChild);
                } else {
                    const prevBlock = ws.blocks[idx - 1];
                    const prevEl    = board.querySelector(`[data-bid="${CSS.escape(prevBlock?.id ?? '')}"]`);
                    if (prevEl) prevEl.after(el);
                    else board.insertBefore(el, board.querySelector('#p19-ws-add-btn-fixed') || null);
                }
            });
        };
    }

    /* Patch the picker to add a "Whiteboard" block button */
    function _patchPicker() {
        if (typeof window.p19_wbOpenPicker !== 'function' || window._p24pickerDone) {
            if (!window._p24pickerDone) { setTimeout(_patchPicker, 400); return; }
            return;
        }
        window._p24pickerDone = true;

        const origOpen = window.p19_wbOpenPicker;
        window.p19_wbOpenPicker = function() {
            origOpen();
            setTimeout(() => {
                const types = document.querySelector('.p19-picker-block-types');
                if (types && !types.querySelector('[data-p24draw]')) {
                    const btn = document.createElement('button');
                    btn.className      = 'p19-picker-type-btn';
                    btn.dataset.p24draw = '1';
                    btn.innerHTML      = '<i class="fa-solid fa-pen-nib"></i>Whiteboard';
                    btn.addEventListener('click', () => {
                        window.p19_wbClosePicker?.();
                        window.p24_wbAddDraw?.();
                    });
                    types.appendChild(btn);
                }

                /* ── Formula search bar ── */
                const sec = document.getElementById('p19-picker-formulas-sec');
                if (sec && !sec.querySelector('.p24-formula-search')) {
                    const wrap = document.createElement('div');
                    wrap.className = 'p24-formula-search';
                    wrap.innerHTML  = `<div class="p24-search-wrap">
                        <i class="fa-solid fa-magnifying-glass p24-search-icon"></i>
                        <input type="text" id="p24-formula-search-inp" placeholder="Search formulas\u2026" autocomplete="off">
                    </div>`;
                    const hdr = sec.querySelector('.p19-picker-section-hdr');
                    if (hdr) hdr.after(wrap);
                    else sec.insertBefore(wrap, sec.firstChild);

                    wrap.querySelector('#p24-formula-search-inp')
                        ?.addEventListener('input', function() {
                            const q = this.value.toLowerCase();
                            document.querySelectorAll('#p19-picker-formula-grid .p19-picker-formula-card')
                                .forEach(card => {
                                    const t = (card.querySelector('.p19-picker-formula-title')?.textContent || '').toLowerCase();
                                    const x = (card.querySelector('.p19-picker-formula-expr')?.textContent  || '').toLowerCase();
                                    card.style.display = (!q || t.includes(q) || x.includes(q)) ? '' : 'none';
                                });
                        });
                }
            }, 50);
        };
    }

    _patchRender();
    _patchPicker();
}

/* ================================================================
   4.  WORKSHEET PDF — popup-window print
       Opens a new window with rendered worksheet content and
       triggers window.print() from there.  More reliable than
       the @media print approach because we control the entire page.
   ================================================================ */
function _p24_worksheetPDF() {
    function _buildPrintCSS() {
        return `
            *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
            body {
                font-family: 'Inter', system-ui, -apple-system, sans-serif;
                background: #fff;
                color: #111;
                padding: 32px 48px;
                line-height: 1.5;
            }
            h1 { font-size: 1.5rem; font-weight: 300; margin-bottom: 20px; color: #222; }
            .p19-ws-block {
                background: #f9fafb;
                border: 1px solid #e5e7eb;
                border-radius: 10px;
                padding: 16px 18px;
                margin-bottom: 12px;
                page-break-inside: avoid;
            }
            .p19-ws-block-actions, .p19-ws-block-btn,
            #p19-ws-add-btn-fixed, .p24-draw-toolbar button { display: none !important; }
            .p19-ws-heading-input {
                font-size: 1.15rem; font-weight: 700; color: #111;
                background: transparent; border: none; width: 100%;
            }
            .p19-ws-note-textarea, .p23-ws-code-body {
                background: transparent; border: none; width: 100%;
                color: #222; resize: none; white-space: pre-wrap; word-break: break-word;
            }
            .p19-ws-formula-header { margin-bottom: 8px; }
            .p19-ws-formula-title  { font-weight: 700; font-size: .9rem; color: #111; }
            .p19-ws-formula-expr   {
                font-family: 'Courier New', monospace;
                background: #eff6ff; color: #1d4ed8;
                border: 1px solid #bfdbfe;
                border-radius: 6px;
                padding: 5px 10px;
                font-size: .85rem;
                display: inline-block;
            }
            .p19-ws-result {
                background: #f0fdf4; border: 1px solid #86efac;
                border-radius: 8px; padding: 8px 14px; margin-top: 8px;
                display: flex; align-items: center; gap: 8px;
            }
            .p19-ws-result-val { font-size: 1.1rem; font-weight: 800; color: #166534; font-family: 'Courier New', monospace; }
            .p19-ws-var-row { margin-top: 4px; font-size: .78rem; color: #555; }
            .p19-ws-var-row input { border: none; background: transparent; color: #555; font-size: .78rem; }
            .p24-draw-canvas { border: 1px solid #e5e7eb; border-radius: 6px; max-width: 100%; height: auto; display: block; }
            .p19-ws-sv-chip { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 99px; font-size: .7rem; background: #eff6ff; border: 1px solid #bfdbfe; color: #1d4ed8; margin: 2px; }
            .p19-ws-sv-chip button { display: none; }
            .checklist-block .p22-checklist-item { display: flex; align-items: center; gap: 8px; font-size: .85rem; padding: 3px 0; }
            .p23-ws-code-body { font-family: 'Courier New', monospace; font-size: .8rem; background: #1e1e2e; color: #cdd6f4; padding: 12px; border-radius: 6px; }
            @media print {
                body { padding: 0; }
                .p19-ws-block { page-break-inside: avoid; }
            }
        `;
    }

    function _exportPDF() {
        const board = document.getElementById('p19-ws-board');
        if (!board) { _p24toast('Open the Worksheet first'); return; }

        /* Clone the board to avoid mutating live DOM */
        const clone = board.cloneNode(true);

        /* Remove interactive-only elements */
        clone.querySelectorAll(
            '.p19-ws-block-actions, #p19-ws-add-btn-fixed, ' +
            '.p23-ws-autosave, .p19-picker-*, #p19-ws-picker, ' +
            '#p24-ws-print-btn, #p21-ws-print-btn, ' +
            '.p24-draw-toolbar button'
        ).forEach(el => el.remove());

        /* Convert draw canvases: replace live canvas with <img> */
        const liveCanvases = board.querySelectorAll('.p24-draw-canvas');
        const cloneCanvases = clone.querySelectorAll('.p24-draw-canvas');
        liveCanvases.forEach((cvs, i) => {
            const img = document.createElement('img');
            img.src = cvs.toDataURL('image/png');
            img.className = 'p24-draw-canvas';
            img.style.cssText = 'max-width:100%;height:auto;';
            cloneCanvases[i]?.replaceWith(img);
        });

        const win = window.open('', '_blank', 'width=860,height=700,scrollbars=yes');
        if (!win) {
            _p24toast('Allow pop-ups to export PDF');
            return;
        }

        const title = 'Worksheet — ' + (document.title || 'StudentOS');
        const html = `<!DOCTYPE html>
<html lang="en"><head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width">
    <title>${_p24esc(title)}</title>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700&display=swap" rel="stylesheet">
    <style>${_buildPrintCSS()}</style>
</head><body>
    <h1>Worksheet</h1>
    ${clone.outerHTML}
    <script>
        window.addEventListener('load', function() {
            setTimeout(function() { window.print(); }, 400);
        });
    <\/script>
</body></html>`;

        win.document.open();
        win.document.write(html);
        win.document.close();
    }

    /* Inject an Export PDF button into the worksheet toolbar */
    function _injectBtn() {
        function _try() {
            const toolbar = document.getElementById('p19-ws-toolbar');
            if (!toolbar) { setTimeout(_try, 1200); return; }
            if (document.getElementById('p24-ws-print-btn')) return;

            /* Hide the older p21 print button if it exists */
            const old = document.getElementById('p21-ws-print-btn');
            if (old) old.style.display = 'none';

            const btn = document.createElement('button');
            btn.id        = 'p24-ws-print-btn';
            btn.title     = 'Export worksheet as PDF';
            btn.innerHTML = '<i class="fa-solid fa-file-pdf"></i> Export PDF';
            btn.addEventListener('click', _exportPDF);

            /* Push to end of toolbar (margin-left:auto takes effect) */
            toolbar.appendChild(btn);
        }
        _try();

        /* Re-inject after worksheet re-renders */
        const view = document.getElementById('view-worksheet');
        if (view) {
            new MutationObserver(() => {
                if (!document.getElementById('p24-ws-print-btn')) _try();
                /* Keep older button hidden */
                const old = document.getElementById('p21-ws-print-btn');
                if (old) old.style.display = 'none';
            }).observe(view, { childList: true, subtree: true });
        } else {
            /* Worksheet view may not exist yet; watch main-scroll */
            const main = document.getElementById('main-scroll');
            if (main) {
                new MutationObserver(() => {
                    const v2 = document.getElementById('view-worksheet');
                    if (!v2 || v2._p24btnWatcher) return;
                    v2._p24btnWatcher = true;
                    new MutationObserver(() => {
                        if (!document.getElementById('p24-ws-print-btn')) _try();
                        const old = document.getElementById('p21-ws-print-btn');
                        if (old) old.style.display = 'none';
                    }).observe(v2, { childList: true, subtree: true });
                    _try();
                }).observe(main, { childList: true });
            }
        }
    }

    _injectBtn();
}

/* ================================================================
   5.  ATTENDANCE — SUMMARY HEADER + RESPONSIVE GRID
       Patches the existing p16_renderAttendance / p21's _render
       to wrap the output in a responsive 2-column grid and prepend
       a summary stats row.
   ================================================================ */
function _p24_attendanceUI() {

    function _buildSummary(courses, log) {
        const total    = courses.length;
        if (!total) return null;

        let allAtt = 0, allSess = 0;
        courses.forEach(c => {
            const cLog = log.filter(l => l.courseId === c.id);
            allSess += cLog.length;
            allAtt  += cLog.filter(l => l.status === 'attended').length;
        });
        const overallPct = allSess > 0 ? Math.round(allAtt / allSess * 100) : 0;
        const pctColor   = overallPct >= 80 ? '#22c55e' : overallPct >= 65 ? '#f59e0b' : '#ef4444';

        const bar = document.createElement('div');
        bar.className = 'p24-att-summary';

        bar.innerHTML = `
            <div class="p24-att-summary-item">
                <div class="p24-att-summary-val">${total}</div>
                <div class="p24-att-summary-lbl">Courses</div>
            </div>
            <div class="p24-att-summary-div"></div>
            <div class="p24-att-summary-item">
                <div class="p24-att-summary-val">${allSess}</div>
                <div class="p24-att-summary-lbl">Sessions</div>
            </div>
            <div class="p24-att-summary-div"></div>
            <div class="p24-att-summary-item">
                <div class="p24-att-summary-val" style="color:${pctColor};">${overallPct}%</div>
                <div class="p24-att-summary-lbl">Overall</div>
            </div>`;
        return bar;
    }

    function _patchRender() {
        /* Wait for p16 (and p21's override) to be set */
        if (typeof window.p16_renderAttendance !== 'function' || window._p24attDone) {
            if (!window._p24attDone) { setTimeout(_patchRender, 300); return; }
            return;
        }
        window._p24attDone = true;

        const _orig = window.p16_renderAttendance;
        window.p16_renderAttendance = function() {
            _orig();

            /* Add summary bar above the courses grid */
            const container = document.getElementById('view-attendance');
            if (!container) return;
            if (document.getElementById('p24-att-summary')) document.getElementById('p24-att-summary').remove();

            const courses = _p24dbG('os_attend_courses', []);
            const log     = _p24dbG('os_attend_log', []);
            if (!courses.length) return;

            const bar = _buildSummary(courses, log);
            if (!bar) return;
            bar.id = 'p24-att-summary';

            const coursesList = document.getElementById('p16-att-courses');
            if (coursesList) {
                /* Insert summary bar directly before the courses list, inside
                   its parent wrapper (the overflow-y-auto div).              */
                const wrapper = coursesList.parentElement || container;
                wrapper.insertBefore(bar, coursesList);
            }

            /* Stamp each course card with its colour for the left-border accent */
            document.querySelectorAll('.p21-att-course-card').forEach((card, i) => {
                const course = courses[i];
                if (course?.color) {
                    card.style.setProperty('--c', course.color);
                    card.style.borderLeftColor = course.color;
                }
            });
        };

        /* Run once immediately if the view is already rendered */
        setTimeout(() => {
            if (!document.getElementById('p16-att-courses')?.children.length) return;
            window.p16_renderAttendance();
        }, 200);
    }

    _patchRender();
}

/* ================================================================
   INIT
   ================================================================ */
(function _p24_init() {
    const _go = () => {
        _p24_taskDnD();
        _p24_formulaModalClean();
        _p24_worksheetDraw();
        _p24_worksheetPDF();
        _p24_attendanceUI();
        console.log('[patches24] loaded — task DnD capture-phase fix, formula modal clean, worksheet draw block + search + PDF, attendance summary');
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(_go, 200));
    } else {
        setTimeout(_go, 200);
    }
})();
})();

(() => {
/* ================================================================
   StudentOS — worksheet-attendance.js
   FIXES & IMPROVEMENTS:
   1.  Worksheet resize  — draggable bottom handle on every block,
                           height saved in os_worksheet per block id
   2.  Custom formula    — add any formula expression to the
                           worksheet without needing a saved library
                           entry; all library formulas still listed
   3.  PDF export        — blob-URL approach (no popup-blocker risk),
                           font-load wait, HTML download fallback
   4.  Attendance UI     — definitive consolidated renderer:
                           2-col responsive grid, 4-week calendar
                           with click-to-log any past date, summary
                           bar above the scroll area, correct course-
                           id binding, day-log popup
   ================================================================ */

'use strict';

/* ── helpers ──────────────────────────────────────────────────── */
const _p25lsG  = (k, d) => { try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; } catch { return d; } };
const _p25lsS  = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const _p25dbG  = (k, d) => { try { return window.DB?.get ? window.DB.get(k, d) : _p25lsG(k, d); } catch { return d; } };
const _p25dbS  = (k, v) => { try { if (window.DB?.set) window.DB.set(k, v); else _p25lsS(k, v); } catch {} };
const _p25esc  = s => { const d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML; };
const _p25id   = () => Math.random().toString(36).slice(2, 10);
const _p25toast = msg => { const t = document.getElementById('sos-toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3200); };
const _p25date = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
const _p25safeColor = c => /^#[0-9a-fA-F]{3,8}$/.test(c || '') ? c : 'var(--accent)';

/* ================================================================
   1.  WORKSHEET BLOCK RESIZE
       Patches p19_wbRender (and all overlay renderers) to attach a
       drag handle at the bottom of every .p19-ws-block.  Heights are
       saved in the os_worksheet blob under block.height.
   ================================================================ */
function _p25_resizableBlocks() {

    function _getWs()    { return _p25dbG('os_worksheet', { blocks: [], savedValues: {} }); }
    function _saveWs(ws) { _p25dbS('os_worksheet', ws); }

    /* Attach resize handle to a single block element.
       Safe to call multiple times; only attaches once per element. */
    function _attachHandle(el) {
        if (!el || el.dataset.p25resize) return;
        el.dataset.p25resize = '1';

        /* Restore saved height */
        const bid = el.dataset.bid;
        if (bid) {
            const ws = _getWs();
            const blk = (ws.blocks || []).find(b => b.id === bid);
            if (blk?.height) el.style.minHeight = blk.height + 'px';
        }

        const handle = document.createElement('div');
        handle.className = 'p25-block-resize';
        handle.title     = 'Drag to resize block';
        handle.innerHTML = '<div class="p25-block-resize-grip"></div>';

        let _startY = 0;
        let _startH = 0;

        handle.addEventListener('pointerdown', e => {
            e.preventDefault();
            e.stopPropagation();
            _startY = e.clientY;
            _startH = el.offsetHeight;
            handle.classList.add('active');
            handle.setPointerCapture(e.pointerId);
        });

        handle.addEventListener('pointermove', e => {
            if (!handle.hasPointerCapture(e.pointerId)) return;
            const newH = Math.max(52, _startH + (e.clientY - _startY));
            el.style.minHeight = newH + 'px';
        });

        handle.addEventListener('pointerup', e => {
            if (!handle.hasPointerCapture(e.pointerId)) return;
            handle.classList.remove('active');
            if (!bid) return;
            const ws  = _getWs();
            const blk = (ws.blocks || []).find(b => b.id === bid);
            if (blk) blk.height = el.offsetHeight;
            _saveWs(ws);
        });

        handle.addEventListener('pointercancel', () => handle.classList.remove('active'));

        el.appendChild(handle);
    }

    /* Observe #p19-ws-board and attach handles to any new blocks */
    function _observe() {
        const board = document.getElementById('p19-ws-board');
        if (!board) { setTimeout(_observe, 600); return; }

        /* Attach to already-rendered blocks */
        board.querySelectorAll('.p19-ws-block[data-bid]').forEach(_attachHandle);

        new MutationObserver(() => {
            board.querySelectorAll('.p19-ws-block[data-bid]').forEach(_attachHandle);
        }).observe(board, { childList: true, subtree: false });
    }

    /* Also re-run when worksheet view is first injected */
    function _waitView() {
        const main = document.getElementById('main-scroll');
        if (!main) { setTimeout(_waitView, 800); return; }
        new MutationObserver(() => {
            if (document.getElementById('p19-ws-board')) _observe();
        }).observe(main, { childList: true });
        if (document.getElementById('p19-ws-board')) _observe();
    }

    _waitView();
}

/* ================================================================
   2.  CUSTOM FORMULA BLOCK IN PICKER
       Patches p19_wbOpenPicker to inject a "Custom formula" section
       where the user can type any expression and instantly add a
       formula block — no library entry required.
       Also includes a small "vars" auto-detector so the block gets
       proper variable input fields.
   ================================================================ */
function _p25_customFormulaPicker() {

    /* Detect variable symbols from expression string */
    function _extractVars(expr) {
        const SKIP = new Set(['sin','cos','tan','asin','acos','atan','atan2','sinh','cosh','tanh',
                              'sqrt','cbrt','abs','log','log2','log10','exp','pow','ceil','floor',
                              'round','sign','min','max','hypot','pi','e','inf','infinity','nan',
                              'true','false','if','else','and','or','not']);
        const tokens = (expr || '').match(/[a-zA-Z_][a-zA-Z0-9_]*/g) || [];
        const seen = new Set();
        return tokens.filter(t => {
            const lo = t.toLowerCase();
            if (SKIP.has(lo)) return false;
            if (seen.has(t)) return false;
            seen.add(t);
            return true;
        });
    }

    /* Add a custom-expression formula block to the worksheet */
    function _addCustomFormula(title, expr) {
        if (!expr.trim()) { _p25toast('Enter a formula expression first'); return; }
        const syms = _extractVars(expr);
        let vars;
        if (typeof window.p16_detectVars === 'function') {
            vars = window.p16_detectVars(expr).map(sym => ({ sym, name: sym, value: '' }));
        } else {
            vars = syms.map(sym => ({ sym, name: sym, value: '' }));
        }

        const ws = _p25dbG('os_worksheet', { blocks: [], savedValues: {} });
        ws.blocks = ws.blocks || [];
        ws.blocks.push({
            id:        _p25id(),
            type:      'formula',
            formulaId: null,
            title:     title.trim() || expr.trim(),
            formula:   expr.trim(),
            vars,
            solveFor:  vars[0]?.sym || '',
            result:    null,
            savedAs:   '',
        });
        _p25dbS('os_worksheet', ws);
        if (typeof window.p19_wbRender === 'function') window.p19_wbRender();
        if (typeof window.p19_wbClosePicker === 'function') window.p19_wbClosePicker();
    }

    function _patchPicker() {
        if (typeof window.p19_wbOpenPicker !== 'function' || window._p25pickerDone) {
            if (!window._p25pickerDone) { setTimeout(_patchPicker, 400); return; }
            return;
        }
        window._p25pickerDone = true;

        const _origOpen = window.p19_wbOpenPicker;

        window.p19_wbOpenPicker = function() {
            _origOpen();

            setTimeout(() => {
                /* ── Inject custom-formula section once per picker open ── */
                const sheet = document.getElementById('p19-ws-picker-sheet');
                if (!sheet) return;

                /* Remove any stale instance from a previous open */
                sheet.querySelector('#p25-picker-custom-sec')?.remove();

                const sec = document.createElement('div');
                sec.className = 'p19-picker-section';
                sec.id        = 'p25-picker-custom-sec';

                const hdr = document.createElement('div');
                hdr.className   = 'p19-picker-section-hdr';
                hdr.textContent = 'Custom formula';
                sec.appendChild(hdr);

                const grid = document.createElement('div');
                grid.className = 'p25-custom-formula-grid';

                const nameInp = document.createElement('input');
                nameInp.type        = 'text';
                nameInp.id          = 'p25-cf-name';
                nameInp.className   = 'p25-cf-input';
                nameInp.placeholder = 'Name (e.g. Kinetic Energy)';
                nameInp.autocomplete = 'off';

                const exprInp = document.createElement('input');
                exprInp.type        = 'text';
                exprInp.id          = 'p25-cf-expr';
                exprInp.className   = 'p25-cf-input mono p25-cf-full';
                exprInp.placeholder = 'Expression (e.g. 0.5 * m * v^2)';
                exprInp.autocomplete = 'off';
                exprInp.addEventListener('keydown', e => {
                    if (e.key === 'Enter') addBtn.click();
                });

                const addBtn = document.createElement('button');
                addBtn.className = 'p25-cf-add-btn p25-cf-full';
                addBtn.type      = 'button';
                addBtn.innerHTML = '<i class="fa-solid fa-plus"></i> Add to worksheet';
                addBtn.addEventListener('click', () => {
                    _addCustomFormula(nameInp.value, exprInp.value);
                });

                grid.appendChild(nameInp);
                grid.appendChild(exprInp);
                grid.appendChild(addBtn);
                sec.appendChild(grid);
                sheet.appendChild(sec);

                /* Focus the name input */
                setTimeout(() => nameInp.focus(), 80);
            }, 60);
        };
    }

    _patchPicker();
}

/* ================================================================
   3.  WORKSHEET PDF — BLOB-URL APPROACH
       Creates a self-contained HTML page in a Blob, opens it in a
       new tab, and calls window.print() after fonts load.  Falls
       back to an HTML download if the tab could not be opened.
       Supersedes patches21 + patches24 PDF buttons.
   ================================================================ */
function _p25_worksheetPDF() {

    function _printCSS() {
        return `
            *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
            body {
                font-family: 'Inter', system-ui, -apple-system, sans-serif;
                background: #fff; color: #111;
                padding: 32px 48px; line-height: 1.6;
            }
            h1 { font-size: 1.4rem; font-weight: 300; margin-bottom: 20px; color: #222; letter-spacing: -.01em; }
            .p19-ws-block {
                background: #f9fafb; border: 1px solid #e5e7eb;
                border-radius: 10px; padding: 16px 18px;
                margin-bottom: 12px; page-break-inside: avoid;
            }
            /* hide interactive chrome */
            .p19-ws-block-actions, .p19-ws-block-btn,
            #p19-ws-add-btn-fixed, .p25-block-resize,
            .p24-draw-toolbar button, .p23-ws-code-header button,
            .p19-ws-formula-actions button, .p19-ws-saveas-row,
            #p25-ws-pdf-btn, #p24-ws-print-btn, #p21-ws-print-btn,
            .p23-ws-autosave { display: none !important; }
            /* inputs & textareas read as plain text */
            input, textarea {
                border: none !important; background: transparent !important;
                outline: none; width: 100%; color: inherit; font-family: inherit;
                font-size: inherit; resize: none; padding: 0;
            }
            .p19-ws-heading-input { font-size: 1.2rem; font-weight: 700; }
            .p19-ws-formula-expr  {
                font-family: 'Courier New', monospace;
                background: #eff6ff; color: #1d4ed8;
                border: 1px solid #bfdbfe !important;
                border-radius: 6px; padding: 4px 10px; display: inline-block;
                font-size: .82rem;
            }
            .p19-ws-result {
                background: #f0fdf4; border: 1px solid #86efac !important;
                border-radius: 8px; padding: 8px 14px; margin-top: 8px;
                display: flex; align-items: center; gap: 8px;
            }
            .p19-ws-result-val { font-size: 1.1rem; font-weight: 800; color: #166534; font-family: 'Courier New', monospace; }
            .p24-draw-canvas { border: 1px solid #e5e7eb; border-radius: 6px; max-width: 100%; display: block; }
            .p23-ws-code-body {
                font-family: 'Courier New', monospace; font-size: .78rem;
                background: #1e1e2e; color: #cdd6f4;
                padding: 12px; border-radius: 6px; white-space: pre-wrap;
            }
            .p19-ws-var-row {
                display: flex; align-items: center; gap: 6px;
                padding: 5px 8px; border: 1px solid #e5e7eb;
                border-radius: 8px; margin: 4px 0;
            }
            .checklist-block .p22-checklist-item { display: flex; align-items: center; gap: 8px; padding: 3px 0; font-size: .85rem; }
            .p23-ws-img-display { max-width: 100%; border-radius: 8px; }
            @media print {
                body { padding: 0; }
                .p19-ws-block { page-break-inside: avoid; }
            }
        `;
    }

    function _exportPDF() {
        const board = document.getElementById('p19-ws-board');
        if (!board) { _p25toast('Open the Worksheet first'); return; }

        /* Clone and sanitise */
        const clone = board.cloneNode(true);

        /* Convert live draw canvases to static images */
        board.querySelectorAll('.p24-draw-canvas').forEach((cvs, i) => {
            const cloneCvs = clone.querySelectorAll('.p24-draw-canvas')[i];
            if (!cloneCvs) return;
            try {
                const img = document.createElement('img');
                img.src        = cvs.toDataURL('image/png');
                img.className  = 'p24-draw-canvas';
                img.style.cssText = 'max-width:100%;height:auto;';
                cloneCvs.replaceWith(img);
            } catch {}
        });

        /* Remove interactive controls */
        clone.querySelectorAll([
            '.p19-ws-block-actions', '#p19-ws-add-btn-fixed',
            '.p23-ws-autosave', '.p25-block-resize',
            '#p25-ws-pdf-btn', '#p24-ws-print-btn', '#p21-ws-print-btn',
            '#p19-ws-picker',
        ].join(',')).forEach(el => el.remove());

        const html = `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width">
<title>Worksheet — StudentOS</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700&display=swap" rel="stylesheet">
<style>${_printCSS()}</style>
</head><body>
<h1>Worksheet</h1>
${clone.outerHTML}
<script>
(function() {
    function _go() { window.print(); }
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function() { setTimeout(_go, 250); });
    } else {
        window.addEventListener('load', function() { setTimeout(_go, 400); });
    }
})();
<\/script>
</body></html>`;

        /* ── Blob URL approach — no popup-blocker risk ── */
        let blobUrl = null;
        try {
            const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
            blobUrl = URL.createObjectURL(blob);
        } catch (err) {
            _p25toast('Could not prepare PDF: ' + err.message);
            return;
        }

        const win = window.open(blobUrl, '_blank');

        if (win) {
            /* Revoke blob URL once the window has loaded its content */
            setTimeout(() => { try { URL.revokeObjectURL(blobUrl); } catch {} }, 20000);
        } else {
            /* Popup blocked — download HTML file instead */
            try {
                const a       = document.createElement('a');
                a.href        = blobUrl;
                a.download    = 'worksheet.html';
                a.style.display = 'none';
                document.body.appendChild(a);
                a.click();
                setTimeout(() => { a.remove(); URL.revokeObjectURL(blobUrl); }, 5000);
                _p25toast('Saved worksheet.html — open it and print to PDF');
            } catch {
                _p25toast('Allow pop-ups to export PDF');
            }
        }
    }

    /* Inject button into worksheet toolbar — replaces / hides older buttons */
    function _injectBtn() {
        function _try() {
            const toolbar = document.getElementById('p19-ws-toolbar');
            if (!toolbar) { setTimeout(_try, 1200); return; }
            if (document.getElementById('p25-ws-pdf-btn')) return;

            /* Hide older export buttons */
            ['p21-ws-print-btn','p24-ws-print-btn'].forEach(id => {
                const old = document.getElementById(id);
                if (old) old.style.display = 'none';
            });

            const btn = document.createElement('button');
            btn.id        = 'p25-ws-pdf-btn';
            btn.type      = 'button';
            btn.title     = 'Export worksheet as PDF';
            btn.innerHTML = '<i class="fa-solid fa-file-pdf"></i> Export PDF';
            btn.addEventListener('click', _exportPDF);
            toolbar.appendChild(btn);
        }
        _try();

        /* Re-inject after any worksheet re-render */
        function _watchMain() {
            const main = document.getElementById('main-scroll');
            if (!main) { setTimeout(_watchMain, 800); return; }
            new MutationObserver(() => {
                const toolbar = document.getElementById('p19-ws-toolbar');
                if (!toolbar) return;
                if (!document.getElementById('p25-ws-pdf-btn')) _try();
                ['p21-ws-print-btn','p24-ws-print-btn'].forEach(id => {
                    const old = document.getElementById(id);
                    if (old) old.style.display = 'none';
                });
            }).observe(main, { childList: true, subtree: true });
        }
        _watchMain();
    }

    _injectBtn();
}

/* ================================================================
   4.  ATTENDANCE UI — DEFINITIVE RENDERER
       Completely overrides p16_renderAttendance with a clean,
       correct implementation that:
       • Uses p25-att-card design with proper data-course-id
       • Shows a summary bar ABOVE the scroll container
       • Renders a 4-week date grid with click-to-log any past day
       • Opens a tiny popup to choose attended / missed / remove
       • Handles the p16_logAttend Firebase/localStorage bridge
   ================================================================ */
function _p25_attendanceFix() {

    /* ── Date helpers ─────────────────────────────────────────── */
    function _calDays(n) {
        const days = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        for (let i = n - 1; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(today.getDate() - i);
            days.push({
                str:     _p25date(d),
                dow:     d.getDay(),
                day:     d.getDate(),
                month:   d.getMonth(),
                isToday: i === 0,
                /* All days in this loop are past or today; never future */
            });
        }
        return days;
    }

    /* ── Day-log popup ─────────────────────────────────────────── */
    let _popup = null;

    function _getPopup() {
        if (_popup) return _popup;
        _popup = document.createElement('div');
        _popup.className = 'p25-att-day-popup';
        _popup.id        = 'p25-att-day-popup';
        document.body.appendChild(_popup);

        /* Dismiss on outside click */
        document.addEventListener('pointerdown', e => {
            if (_popup && !_popup.contains(e.target)) _dismissPopup();
        }, true);
        return _popup;
    }

    function _dismissPopup() {
        if (_popup) _popup.classList.remove('show');
    }

    function _showDayPopup(courseId, dateStr, currentStatus, anchorEl) {
        const popup = _getPopup();
        popup.innerHTML = '';

        const dateLabel = document.createElement('div');
        dateLabel.className   = 'p25-att-popup-date';
        dateLabel.textContent = dateStr;
        popup.appendChild(dateLabel);

        const btns = document.createElement('div');
        btns.className = 'p25-att-popup-btns';

        const actions = [
            { label: 'Attended',  cls: 'att',  status: 'attended' },
            { label: 'Missed',    cls: 'miss', status: 'missed'   },
            { label: 'Remove log',cls: 'rem',  status: 'remove'   },
        ];

        actions.forEach(a => {
            if (a.status !== 'remove' && a.status === currentStatus) return; // skip active-state re-set
            const b = document.createElement('button');
            b.className = 'p25-att-popup-btn ' + a.cls;
            b.type      = 'button';
            b.innerHTML = '<i class="fa-solid fa-' +
                (a.status === 'attended' ? 'circle-check' : a.status === 'missed' ? 'circle-xmark' : 'trash') +
                '"></i> ' + a.label;
            b.addEventListener('click', () => {
                _dismissPopup();
                _logDate(courseId, dateStr, a.status);
            });
            btns.appendChild(b);
        });
        popup.appendChild(btns);

        /* Position near anchor */
        const rect  = anchorEl.getBoundingClientRect();
        const scrollY = window.scrollY || 0;
        const scrollX = window.scrollX || 0;
        popup.classList.add('show');
        const pw = popup.offsetWidth  || 160;
        const ph = popup.offsetHeight || 100;
        let left = rect.left + scrollX;
        let top  = rect.bottom + scrollY + 6;
        if (left + pw > window.innerWidth - 12)  left = window.innerWidth - pw - 12;
        if (top  + ph > window.innerHeight + scrollY - 12) top = rect.top + scrollY - ph - 6;
        popup.style.left = left + 'px';
        popup.style.top  = top  + 'px';
    }

    /* ── Log a single day ─────────────────────────────────────── */
    function _logDate(courseId, dateStr, status) {
        let log = _p25dbG('os_attend_log', [])
                    .filter(l => !(l.courseId === courseId && l.date === dateStr));
        if (status !== 'remove') log.push({ courseId, date: dateStr, status });
        _p25dbS('os_attend_log', log);
        /* Keep Firebase in sync via p16 bridge if available */
        if (typeof window.p16_logAttend === 'function' && dateStr === _p25date()) {
            window.p16_logAttend(courseId, status); // p16 only stores today
        } else {
            window.p16_renderAttendance();
        }
    }

    /* ── Build one course card ─────────────────────────────────── */
    function _buildCard(course, log) {
        const today    = _p25date();
        const cLog     = log.filter(l => l.courseId === course.id);
        const attended = cLog.filter(l => l.status === 'attended').length;
        const total    = cLog.length;
        const pct      = total > 0 ? Math.round(attended / total * 100) : 0;
        const goal     = Math.max(1, Math.min(100, parseInt(course.goal, 10) || 80));
        const pctColor = pct >= goal ? '#22c55e' : pct >= goal - 15 ? '#f59e0b' : '#ef4444';
        const cColor   = _p25safeColor(course.color);
        const todaySt  = cLog.find(l => l.date === today)?.status;
        const logMap   = {};
        cLog.forEach(l => { logMap[l.date] = l.status; });

        const card = document.createElement('div');
        card.className         = 'p25-att-card';
        card.dataset.courseId  = course.id;
        card.style.setProperty('--p25c', cColor);

        /* ── Header ── */
        const hdr  = document.createElement('div');
        hdr.className = 'p25-att-hdr';

        const dot = document.createElement('div');
        dot.className        = 'p25-att-dot';
        dot.style.background = cColor;

        const name = document.createElement('div');
        name.className   = 'p25-att-name';
        name.textContent = course.name;
        name.title       = course.name;

        hdr.appendChild(dot);
        hdr.appendChild(name);

        if (course.schedule) {
            const sched = document.createElement('div');
            sched.className = 'p25-att-sched';
            sched.innerHTML = '<i class="fa-solid fa-clock"></i>' + _p25esc(course.schedule);
            hdr.appendChild(sched);
        }

        const editBtn = document.createElement('button');
        editBtn.className = 'p25-att-edit-btn';
        editBtn.title     = 'Edit course';
        editBtn.innerHTML = '<i class="fa-solid fa-pencil"></i>';
        editBtn.addEventListener('click', () => {
            if (typeof window.p16_openCourseEdit === 'function') window.p16_openCourseEdit(course.id);
        });
        hdr.appendChild(editBtn);
        card.appendChild(hdr);

        /* ── Stats ── */
        const stats = document.createElement('div');
        stats.className = 'p25-att-stats';

        const pctEl = document.createElement('div');
        pctEl.className  = 'p25-att-pct';
        pctEl.style.color = pctColor;
        pctEl.textContent = pct + '%';

        const barCol = document.createElement('div');
        barCol.className = 'p25-att-bar-col';

        const barBg   = document.createElement('div');
        barBg.className = 'p25-att-bar-bg';
        const barFill = document.createElement('div');
        barFill.className = 'p25-att-bar-fill';
        barFill.style.cssText = 'width:' + pct + '%;background:' + pctColor + ';';
        barBg.appendChild(barFill);

        const statTxt = document.createElement('div');
        statTxt.className   = 'p25-att-stat-txt';
        statTxt.textContent = attended + ' of ' + total + ' sessions attended';

        barCol.appendChild(barBg);
        barCol.appendChild(statTxt);

        const goalBadge = document.createElement('div');
        goalBadge.className   = 'p25-att-goal-badge ' + (pct >= goal ? 'ok' : 'low');
        goalBadge.textContent = 'Goal ' + goal + '%';

        stats.appendChild(pctEl);
        stats.appendChild(barCol);
        stats.appendChild(goalBadge);
        card.appendChild(stats);

        /* ── 4-week calendar ─────────────────────────────────── */
        const days  = _calDays(28);
        const weeks = [];
        /* Split 28 days into 4 rows of 7 (Mon–Sun via offset) */
        for (let w = 0; w < 4; w++) weeks.push(days.slice(w * 7, w * 7 + 7));

        const cal = document.createElement('div');
        cal.className = 'p25-att-cal';

        /* Day-of-week header labels */
        const hdrRow = document.createElement('div');
        hdrRow.className = 'p25-att-cal-hdr-row';
        /* week label spacer */
        const spacer = document.createElement('div');
        spacer.style.cssText = 'width:18px;flex-shrink:0;';
        hdrRow.appendChild(spacer);
        ['Su','Mo','Tu','We','Th','Fr','Sa'].forEach(lbl => {
            const l = document.createElement('div');
            l.className   = 'p25-att-cal-dlbl';
            l.textContent = lbl;
            hdrRow.appendChild(l);
        });
        cal.appendChild(hdrRow);

        const weeksWrap = document.createElement('div');
        weeksWrap.className = 'p25-att-cal-weeks';

        weeks.forEach((weekDays, wi) => {
            const row = document.createElement('div');
            row.className = 'p25-att-cal-week';

            /* Week offset label (e.g. -3w, -2w, -1w, now) */
            const wlbl = document.createElement('div');
            wlbl.className   = 'p25-att-week-lbl';
            wlbl.textContent = wi === 3 ? 'now' : '-' + (3 - wi) + 'w';
            row.appendChild(wlbl);

            /* Pad the first week so Sunday aligns to column 0 */
            if (wi === 0 && weekDays.length > 0) {
                const firstDow = weekDays[0].dow; /* 0=Sun … 6=Sat */
                for (let p = 0; p < firstDow; p++) {
                    const pad = document.createElement('div');
                    pad.className = 'p25-att-cell future';
                    row.appendChild(pad);
                }
            }

            weekDays.forEach(day => {
                const cell = document.createElement('div');
                const st   = logMap[day.str];
                cell.className = 'p25-att-cell' + (day.isToday ? ' today' : '');
                if (st) cell.dataset.status = st;
                cell.title = day.str + (st ? ' — ' + st : '');

                cell.addEventListener('click', e => {
                    e.stopPropagation();
                    _showDayPopup(course.id, day.str, st, cell);
                });
                row.appendChild(cell);
            });
            weeksWrap.appendChild(row);
        });

        cal.appendChild(weeksWrap);
        card.appendChild(cal);

        /* ── Today action buttons ── */
        const actions = document.createElement('div');
        actions.className = 'p25-att-actions';

        const attBtn = document.createElement('button');
        attBtn.type      = 'button';
        attBtn.className = 'p25-att-btn att' + (todaySt === 'attended' ? ' active' : '');
        attBtn.innerHTML = '<i class="fa-solid fa-circle-check"></i>' +
                           (todaySt === 'attended' ? 'Attended Today' : 'Mark Attended');
        attBtn.addEventListener('click', () => _logDate(course.id, today, todaySt === 'attended' ? 'remove' : 'attended'));

        const missBtn = document.createElement('button');
        missBtn.type      = 'button';
        missBtn.className = 'p25-att-btn miss' + (todaySt === 'missed' ? ' active' : '');
        missBtn.innerHTML = '<i class="fa-solid fa-circle-xmark"></i>' +
                            (todaySt === 'missed' ? 'Marked Missed' : 'Mark Missed');
        missBtn.addEventListener('click', () => _logDate(course.id, today, todaySt === 'missed' ? 'remove' : 'missed'));

        actions.appendChild(attBtn);
        actions.appendChild(missBtn);
        card.appendChild(actions);

        return card;
    }

    /* ── Summary bar ──────────────────────────────────────────── */
    function _buildSummary(courses, log) {
        let allAtt = 0, allSess = 0;
        courses.forEach(c => {
            const cLog = log.filter(l => l.courseId === c.id);
            allSess += cLog.length;
            allAtt  += cLog.filter(l => l.status === 'attended').length;
        });
        const pct      = allSess > 0 ? Math.round(allAtt / allSess * 100) : 0;
        const pctColor = pct >= 80 ? '#22c55e' : pct >= 65 ? '#f59e0b' : '#ef4444';

        const bar = document.createElement('div');
        bar.id        = 'p25-att-summary-bar';
        bar.className = 'p25-att-summary-bar';  /* p25 provides CSS class */
        bar.id        = 'p25-att-summary-bar';

        const items = [
            { val: courses.length, lbl: 'Courses' },
            null,
            { val: allSess,        lbl: 'Sessions' },
            null,
            { val: pct + '%',      lbl: 'Overall', color: pctColor },
        ];
        items.forEach(item => {
            if (!item) {
                const div = document.createElement('div');
                div.className = 'p25-att-sum-div';
                bar.appendChild(div);
                return;
            }
            const wrap = document.createElement('div');
            wrap.className = 'p25-att-sum-item';
            const valEl = document.createElement('div');
            valEl.className   = 'p25-att-sum-val';
            valEl.textContent = String(item.val);
            if (item.color) valEl.style.color = item.color;
            const lblEl = document.createElement('div');
            lblEl.className   = 'p25-att-sum-lbl';
            lblEl.textContent = item.lbl;
            wrap.appendChild(valEl);
            wrap.appendChild(lblEl);
            bar.appendChild(wrap);
        });
        return bar;
    }

    /* ── Main render function ─────────────────────────────────── */
    function _render() {
        const courses = _p25dbG('os_attend_courses', []);
        const log     = _p25dbG('os_attend_log',     []);
        const el      = document.getElementById('p16-att-courses');
        if (!el) return;

        /* Clear old p24 summary bar (appended inside scroll) */
        document.getElementById('p24-att-summary')?.remove();

        /* Refresh / inject summary bar ABOVE the scroll container */
        const view    = document.getElementById('view-attendance');
        const scrollDiv = el.closest('.overflow-y-auto, [style*="overflow"]') || el.parentElement;

        document.getElementById('p25-att-summary-bar')?.remove();
        if (courses.length && view) {
            const bar = _buildSummary(courses, log);
            /* Insert before the scroll container (or before the courses el) */
            const target = scrollDiv && scrollDiv !== view ? scrollDiv : el;
            target.parentElement?.insertBefore(bar, target);
        }

        el.innerHTML = '';

        if (!courses.length) {
            const empty = document.createElement('div');
            empty.className = 'p25-att-empty';
            empty.innerHTML = `<i class="fa-solid fa-user-check" style="font-size:2rem;display:block;margin-bottom:12px;opacity:.3;"></i>
                <div style="font-size:.88rem;">No courses yet. Add a course to start tracking attendance.</div>`;
            empty.style.cssText = 'text-align:center;padding:48px 20px;color:var(--text-muted);';
            el.appendChild(empty);
            return;
        }

        courses.forEach(course => el.appendChild(_buildCard(course, log)));
    }

    /* ── Wait for p16's functions to exist, then override ──────── */
    function _init() {
        if (typeof window.p16_renderAttendance !== 'function' || window._p25attDone) {
            if (!window._p25attDone) { setTimeout(_init, 300); return; }
            return;
        }
        window._p25attDone = true;
        window.p16_renderAttendance = _render;

        /* Run once if attendance view is already visible */
        setTimeout(() => {
            if (document.getElementById('p16-att-courses')) _render();
        }, 200);
    }

    _init();
}

/* ================================================================
   INIT
   ================================================================ */
(function _p25_init() {
    const _go = () => {
        _p25_resizableBlocks();
        /* _p25_customFormulaPicker() — removed: custom formula is now
           integrated into the formula block via the picker (patches27) */
        /* _p25_worksheetPDF() — removed: PDF export replaced by
           window.print() (patches35) */
        _p25_attendanceFix();
        console.log('[patches25] loaded — block resize, attendance UI overhaul');
    };
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(_go, 200));
    } else {
        setTimeout(_go, 200);
    }
})();
})();

(() => {
/* ================================================================
   StudentOS — worksheet-attendance.js
   1.  Attendance — full month calendar with prev/next navigation,
       replacing the 4-week rolling grid.  Each course card shows
       one calendar month; back-navigation goes as far as you like.
   2.  Worksheet picker — built-in formula library (70+ formulas,
       8 subjects) with live search and subject filter.  Formulas
       are added to the worksheet as custom blocks immediately —
       no saved library entry required.
   ================================================================ */

'use strict';

/* ── helpers ──────────────────────────────────────────────────── */
const _p26lsG   = (k, d) => { try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; } catch { return d; } };
const _p26lsS   = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const _p26dbG   = (k, d) => { try { return window.DB?.get ? window.DB.get(k, d) : _p26lsG(k, d); } catch { return d; } };
const _p26dbS   = (k, v) => { try { if (window.DB?.set) window.DB.set(k, v); else _p26lsS(k, v); } catch {} };
const _p26esc   = s => { const d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML; };
const _p26id    = () => Math.random().toString(36).slice(2, 10);
const _p26toast = msg => { const t = document.getElementById('sos-toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3200); };
const _p26date  = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const _p26safeColor = c => /^#[0-9a-fA-F]{3,8}$/.test(c || '') ? c : 'var(--accent)';

/* ================================================================
   1.  ATTENDANCE — MONTH CALENDAR
   ================================================================ */
function _p26_attendanceMonthCal() {

    /* Per-course month state: courseId -> { year, month } */
    const _monthState = {};

    function _getState(courseId) {
        if (!_monthState[courseId]) {
            const now = new Date();
            _monthState[courseId] = { year: now.getFullYear(), month: now.getMonth() };
        }
        return _monthState[courseId];
    }

    /* ── Day-log popup (reuse patches25 if present, else create own) ─── */
    let _popup = null;

    function _getPopup() {
        if (_popup) return _popup;
        /* Prefer patches25 popup DOM if it already exists */
        const existing = document.getElementById('p25-att-day-popup');
        if (existing) { _popup = existing; return _popup; }
        _popup = document.createElement('div');
        _popup.id        = 'p26-att-day-popup';
        _popup.className = 'p25-att-day-popup';      /* reuse p25 styles */
        document.body.appendChild(_popup);
        document.addEventListener('pointerdown', e => {
            if (_popup && !_popup.contains(e.target)) _popup.classList.remove('show');
        }, true);
        return _popup;
    }

    function _showDayPopup(courseId, dateStr, currentStatus, anchorEl) {
        const popup = _getPopup();
        popup.innerHTML = '';

        const dateLabel = document.createElement('div');
        dateLabel.className   = 'p25-att-popup-date';
        dateLabel.textContent = dateStr;
        popup.appendChild(dateLabel);

        const btns = document.createElement('div');
        btns.className = 'p25-att-popup-btns';

        const actions = [
            { label: 'Attended',   cls: 'att',  status: 'attended' },
            { label: 'Missed',     cls: 'miss', status: 'missed'   },
            { label: 'Remove log', cls: 'rem',  status: 'remove'   },
        ];
        actions.forEach(a => {
            if (a.status !== 'remove' && a.status === currentStatus) return;
            const b = document.createElement('button');
            b.className = 'p25-att-popup-btn ' + a.cls;
            b.type      = 'button';
            const icon  = a.status === 'attended' ? 'circle-check' : a.status === 'missed' ? 'circle-xmark' : 'trash';
            b.innerHTML = `<i class="fa-solid fa-${icon}"></i> ${a.label}`;
            b.addEventListener('click', () => {
                popup.classList.remove('show');
                _logDate(courseId, dateStr, a.status);
            });
            btns.appendChild(b);
        });
        popup.appendChild(btns);

        popup.classList.add('show');
        const rect  = anchorEl.getBoundingClientRect();
        const pw    = popup.offsetWidth  || 160;
        const ph    = popup.offsetHeight || 100;
        let left    = rect.left + window.scrollX;
        let top     = rect.bottom + window.scrollY + 6;
        if (left + pw > window.innerWidth  - 12) left = window.innerWidth  - pw - 12;
        if (top  + ph > window.innerHeight + window.scrollY - 12) top = rect.top + window.scrollY - ph - 6;
        popup.style.left = left + 'px';
        popup.style.top  = top  + 'px';
    }

    /* ── Log a date ──────────────────────────────────────────── */
    function _logDate(courseId, dateStr, status) {
        let log = _p26dbG('os_attend_log', [])
                    .filter(l => !(l.courseId === courseId && l.date === dateStr));
        if (status !== 'remove') log.push({ courseId, date: dateStr, status });
        _p26dbS('os_attend_log', log);
        /* Keep today-only p16 bridge in sync */
        if (typeof window.p16_logAttend === 'function' && dateStr === _p26date()) {
            window.p16_logAttend(courseId, status);
        } else if (typeof window.p16_renderAttendance === 'function') {
            window.p16_renderAttendance();
        }
    }

    /* ── Build the month calendar widget ─────────────────────── */
    function _buildMonthCal(course, logMap, state) {
        const { year, month } = state;
        const today     = new Date();
        today.setHours(0, 0, 0, 0);
        const todayStr  = _p26date(today);
        const firstDay  = new Date(year, month, 1);
        const daysIn    = new Date(year, month + 1, 0).getDate();
        /* Mon-first offset: JS getDay() 0=Sun…6=Sat → we want 0=Mon…6=Sun */
        const firstDow  = (firstDay.getDay() + 6) % 7;
        const isCurrentMonth = year === today.getFullYear() && month === today.getMonth();

        const wrap = document.createElement('div');
        wrap.className = 'p26-att-month-cal';

        /* Navigation bar */
        const nav = document.createElement('div');
        nav.className = 'p26-att-month-nav';

        const prevBtn = document.createElement('button');
        prevBtn.type      = 'button';
        prevBtn.className = 'p26-att-month-nav-btn';
        prevBtn.title     = 'Previous month';
        prevBtn.innerHTML = '<i class="fa-solid fa-chevron-left"></i>';
        prevBtn.addEventListener('click', e => {
            e.stopPropagation();
            let m = month - 1, y = year;
            if (m < 0) { m = 11; y--; }
            _monthState[course.id] = { year: y, month: m };
            _render();
        });

        const label = document.createElement('div');
        label.className   = 'p26-att-month-label';
        label.textContent = firstDay.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

        const nextBtn = document.createElement('button');
        nextBtn.type      = 'button';
        nextBtn.className = 'p26-att-month-nav-btn';
        nextBtn.title     = 'Next month';
        nextBtn.innerHTML = '<i class="fa-solid fa-chevron-right"></i>';
        nextBtn.disabled  = isCurrentMonth;
        nextBtn.addEventListener('click', e => {
            e.stopPropagation();
            let m = month + 1, y = year;
            if (m > 11) { m = 0; y++; }
            _monthState[course.id] = { year: y, month: m };
            _render();
        });

        nav.appendChild(prevBtn);
        nav.appendChild(label);
        nav.appendChild(nextBtn);
        wrap.appendChild(nav);

        /* Day-of-week header */
        const dowRow = document.createElement('div');
        dowRow.className = 'p26-att-dow-row';
        ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].forEach(d => {
            const lbl = document.createElement('div');
            lbl.className   = 'p26-att-dow-lbl';
            lbl.textContent = d;
            dowRow.appendChild(lbl);
        });
        wrap.appendChild(dowRow);

        /* Calendar grid */
        const grid = document.createElement('div');
        grid.className = 'p26-att-month-grid';

        /* Leading empty cells */
        for (let i = 0; i < firstDow; i++) {
            const empty = document.createElement('div');
            empty.className = 'p26-att-day-cell empty';
            grid.appendChild(empty);
        }

        /* Day cells */
        for (let d = 1; d <= daysIn; d++) {
            const dateStr  = year + '-' + String(month + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
            const cellDate = new Date(year, month, d);
            cellDate.setHours(0, 0, 0, 0);
            const isFuture = cellDate > today;
            const isToday  = dateStr === todayStr;
            const status   = logMap[dateStr];

            const cell = document.createElement('div');
            cell.className = 'p26-att-day-cell' +
                (isToday  ? ' today'  : '') +
                (isFuture ? ' future' : '') +
                (status   ? ' ' + status : '');
            cell.title = dateStr + (status ? ' — ' + status : '');

            const num = document.createElement('span');
            num.textContent = String(d);
            cell.appendChild(num);

            if (!isFuture) {
                cell.addEventListener('click', ev => {
                    ev.stopPropagation();
                    _showDayPopup(course.id, dateStr, status, cell);
                });
            }
            grid.appendChild(cell);
        }

        wrap.appendChild(grid);
        return wrap;
    }

    /* ── Build one course card ────────────────────────────────── */
    function _buildCard(course, log) {
        const today    = _p26date();
        const cLog     = log.filter(l => l.courseId === course.id);
        const attended = cLog.filter(l => l.status === 'attended').length;
        const total    = cLog.length;
        const pct      = total > 0 ? Math.round(attended / total * 100) : 0;
        const goal     = Math.max(1, Math.min(100, parseInt(course.goal, 10) || 80));
        const pctColor = pct >= goal ? '#22c55e' : pct >= goal - 15 ? '#f59e0b' : '#ef4444';
        const cColor   = _p26safeColor(course.color);
        const todaySt  = cLog.find(l => l.date === today)?.status;

        /* Build a dateStr → status map for the calendar */
        const logMap = {};
        cLog.forEach(l => { logMap[l.date] = l.status; });

        /* Card shell (reuses p25 card styles) */
        const card = document.createElement('div');
        card.className        = 'p25-att-card';
        card.dataset.courseId = course.id;
        card.style.setProperty('--p25c', cColor);

        /* Header */
        const hdr  = document.createElement('div');
        hdr.className = 'p25-att-hdr';

        const dot = document.createElement('div');
        dot.className        = 'p25-att-dot';
        dot.style.background = cColor;

        const name = document.createElement('div');
        name.className   = 'p25-att-name';
        name.textContent = course.name;
        name.title       = course.name;

        hdr.appendChild(dot);
        hdr.appendChild(name);

        if (course.schedule) {
            const sched = document.createElement('div');
            sched.className = 'p25-att-sched';
            sched.innerHTML = '<i class="fa-solid fa-clock"></i>' + _p26esc(course.schedule);
            hdr.appendChild(sched);
        }

        const editBtn = document.createElement('button');
        editBtn.className = 'p25-att-edit-btn';
        editBtn.title     = 'Edit course';
        editBtn.innerHTML = '<i class="fa-solid fa-pencil"></i>';
        editBtn.addEventListener('click', () => {
            if (typeof window.p16_openCourseEdit === 'function') window.p16_openCourseEdit(course.id);
        });
        hdr.appendChild(editBtn);
        card.appendChild(hdr);

        /* Stats row */
        const stats = document.createElement('div');
        stats.className = 'p25-att-stats';

        const pctEl = document.createElement('div');
        pctEl.className   = 'p25-att-pct';
        pctEl.style.color = pctColor;
        pctEl.textContent = pct + '%';

        const barCol  = document.createElement('div');
        barCol.className = 'p25-att-bar-col';
        const barBg   = document.createElement('div');
        barBg.className  = 'p25-att-bar-bg';
        const barFill = document.createElement('div');
        barFill.className    = 'p25-att-bar-fill';
        barFill.style.cssText = 'width:' + pct + '%;background:' + pctColor + ';';
        barBg.appendChild(barFill);
        const statTxt = document.createElement('div');
        statTxt.className   = 'p25-att-stat-txt';
        statTxt.textContent = attended + ' of ' + total + ' sessions attended';
        barCol.appendChild(barBg);
        barCol.appendChild(statTxt);

        const goalBadge = document.createElement('div');
        goalBadge.className   = 'p25-att-goal-badge ' + (pct >= goal ? 'ok' : 'low');
        goalBadge.textContent = 'Goal ' + goal + '%';

        stats.appendChild(pctEl);
        stats.appendChild(barCol);
        stats.appendChild(goalBadge);
        card.appendChild(stats);

        /* Month calendar */
        const state    = _getState(course.id);
        const monthCal = _buildMonthCal(course, logMap, state);
        card.appendChild(monthCal);

        /* Today quick-action buttons */
        const actions = document.createElement('div');
        actions.className = 'p25-att-actions';

        const attBtn = document.createElement('button');
        attBtn.type      = 'button';
        attBtn.className = 'p25-att-btn att' + (todaySt === 'attended' ? ' active' : '');
        attBtn.innerHTML = '<i class="fa-solid fa-circle-check"></i>' +
                           (todaySt === 'attended' ? 'Attended Today' : 'Mark Attended');
        attBtn.addEventListener('click', () =>
            _logDate(course.id, today, todaySt === 'attended' ? 'remove' : 'attended'));

        const missBtn = document.createElement('button');
        missBtn.type      = 'button';
        missBtn.className = 'p25-att-btn miss' + (todaySt === 'missed' ? ' active' : '');
        missBtn.innerHTML = '<i class="fa-solid fa-circle-xmark"></i>' +
                            (todaySt === 'missed' ? 'Marked Missed' : 'Mark Missed');
        missBtn.addEventListener('click', () =>
            _logDate(course.id, today, todaySt === 'missed' ? 'remove' : 'missed'));

        actions.appendChild(attBtn);
        actions.appendChild(missBtn);
        card.appendChild(actions);

        return card;
    }

    /* ── Summary bar ──────────────────────────────────────────── */
    function _buildSummary(courses, log) {
        let allAtt = 0, allSess = 0;
        courses.forEach(c => {
            const cLog = log.filter(l => l.courseId === c.id);
            allSess += cLog.length;
            allAtt  += cLog.filter(l => l.status === 'attended').length;
        });
        const pct      = allSess > 0 ? Math.round(allAtt / allSess * 100) : 0;
        const pctColor = pct >= 80 ? '#22c55e' : pct >= 65 ? '#f59e0b' : '#ef4444';

        const bar = document.createElement('div');
        bar.id        = 'p26-att-summary-bar';
        /* reuse p25 summary bar styles */
        bar.style.cssText = [
            'display:flex', 'align-items:center', 'gap:16px', 'padding:12px 18px',
            'margin-bottom:14px', 'background:var(--glass-panel)',
            'border:1px solid var(--glass-border)', 'border-radius:14px',
            'flex-wrap:wrap', 'flex-shrink:0',
        ].join(';');

        [
            { val: courses.length, lbl: 'Courses' },
            null,
            { val: allSess,        lbl: 'Sessions' },
            null,
            { val: pct + '%',      lbl: 'Overall', color: pctColor },
        ].forEach(item => {
            if (!item) {
                const div = document.createElement('div');
                div.className = 'p25-att-sum-div';
                bar.appendChild(div);
                return;
            }
            const wrap  = document.createElement('div');
            wrap.className = 'p25-att-sum-item';
            const valEl = document.createElement('div');
            valEl.className   = 'p25-att-sum-val';
            valEl.textContent = String(item.val);
            if (item.color) valEl.style.color = item.color;
            const lblEl = document.createElement('div');
            lblEl.className   = 'p25-att-sum-lbl';
            lblEl.textContent = item.lbl;
            wrap.appendChild(valEl);
            wrap.appendChild(lblEl);
            bar.appendChild(wrap);
        });
        return bar;
    }

    /* ── Main render ──────────────────────────────────────────── */
    function _render() {
        const courses = _p26dbG('os_attend_courses', []);
        const log     = _p26dbG('os_attend_log',     []);
        const el      = document.getElementById('p16-att-courses');
        if (!el) return;

        /* Remove any old summary bars */
        document.getElementById('p24-att-summary')?.remove();
        document.getElementById('p25-att-summary-bar')?.remove();
        document.getElementById('p26-att-summary-bar')?.remove();

        /* Insert summary bar above the scroll area */
        const view      = document.getElementById('view-attendance');
        const scrollDiv = el.closest('.overflow-y-auto, [style*="overflow"]') || el.parentElement;
        if (courses.length && view) {
            const bar    = _buildSummary(courses, log);
            const target = scrollDiv && scrollDiv !== view ? scrollDiv : el;
            target.parentElement?.insertBefore(bar, target);
        }

        el.innerHTML = '';

        if (!courses.length) {
            const empty = document.createElement('div');
            empty.style.cssText = 'text-align:center;padding:48px 20px;color:var(--text-muted);';
            empty.innerHTML = `<i class="fa-solid fa-user-check" style="font-size:2rem;display:block;margin-bottom:12px;opacity:.3;"></i>
                <div style="font-size:.88rem;">No courses yet. Add a course to start tracking attendance.</div>`;
            el.appendChild(empty);
            return;
        }

        courses.forEach(course => el.appendChild(_buildCard(course, log)));
    }

    /* ── Wait for p16's render function, then override ─────────── */
    function _init() {
        if (typeof window.p16_renderAttendance !== 'function') {
            setTimeout(_init, 300);
            return;
        }
        window.p16_renderAttendance = _render;
        /* Mark done so patches25 doesn't re-override on a late load */
        window._p26attDone = true;

        setTimeout(() => {
            if (document.getElementById('p16-att-courses')) _render();
        }, 100);
    }

    _init();
}

/* ================================================================
   2.  WORKSHEET PICKER — BUILT-IN FORMULA LIBRARY
   ================================================================ */
function _p26_formulaLibrary() {

    /* ── Built-in formula catalog ──────────────────────────────── */
    const LIBRARY = [
        /* ── Algebra ── */
        { title: 'Quadratic Formula',       formula: 'x = (-b + sqrt(b^2 - 4*a*c)) / (2*a)', subject: 'Algebra' },
        { title: 'Slope-Intercept',         formula: 'y = m*x + b',                           subject: 'Algebra' },
        { title: 'Point-Slope Form',        formula: 'y - y1 = m * (x - x1)',                 subject: 'Algebra' },
        { title: 'Slope',                   formula: 'm = (y2 - y1) / (x2 - x1)',             subject: 'Algebra' },
        { title: 'Distance (2D)',           formula: 'd = sqrt((x2-x1)^2 + (y2-y1)^2)',       subject: 'Algebra' },
        { title: 'Midpoint X',              formula: 'xm = (x1 + x2) / 2',                    subject: 'Algebra' },
        { title: 'Arithmetic Sequence',     formula: 'an = a1 + (n - 1) * d',                 subject: 'Algebra' },
        { title: 'Geometric Sequence',      formula: 'an = a1 * r^(n - 1)',                   subject: 'Algebra' },
        { title: 'Sum Arithmetic Series',   formula: 'S = n * (a1 + an) / 2',                 subject: 'Algebra' },
        { title: 'Sum Geometric Series',    formula: 'S = a1 * (1 - r^n) / (1 - r)',          subject: 'Algebra' },
        { title: 'Exponent Product Rule',   formula: 'result = a^m * a^n',                    subject: 'Algebra' },
        { title: 'Logarithm Change Base',   formula: 'logb_x = log(x) / log(b)',              subject: 'Algebra' },

        /* ── Geometry ── */
        { title: 'Circle Area',             formula: 'A = pi * r^2',                          subject: 'Geometry' },
        { title: 'Circle Circumference',    formula: 'C = 2 * pi * r',                        subject: 'Geometry' },
        { title: 'Pythagorean Theorem',     formula: 'c = sqrt(a^2 + b^2)',                   subject: 'Geometry' },
        { title: 'Rectangle Area',          formula: 'A = l * w',                             subject: 'Geometry' },
        { title: 'Rectangle Perimeter',     formula: 'P = 2 * (l + w)',                       subject: 'Geometry' },
        { title: 'Triangle Area',           formula: 'A = 0.5 * b * h',                       subject: 'Geometry' },
        { title: 'Trapezoid Area',          formula: 'A = 0.5 * (a + b) * h',                 subject: 'Geometry' },
        { title: 'Sphere Volume',           formula: 'V = (4/3) * pi * r^3',                  subject: 'Geometry' },
        { title: 'Sphere Surface Area',     formula: 'SA = 4 * pi * r^2',                     subject: 'Geometry' },
        { title: 'Cylinder Volume',         formula: 'V = pi * r^2 * h',                      subject: 'Geometry' },
        { title: 'Cone Volume',             formula: 'V = (1/3) * pi * r^2 * h',              subject: 'Geometry' },
        { title: 'Rectangular Prism Vol',   formula: 'V = l * w * h',                         subject: 'Geometry' },

        /* ── Trigonometry ── */
        { title: 'Sine (SOH)',              formula: 'sin_theta = opposite / hypotenuse',      subject: 'Trigonometry' },
        { title: 'Cosine (CAH)',            formula: 'cos_theta = adjacent / hypotenuse',      subject: 'Trigonometry' },
        { title: 'Tangent (TOA)',           formula: 'tan_theta = opposite / adjacent',        subject: 'Trigonometry' },
        { title: 'Law of Sines',            formula: 'a / sin(A) = b / sin(B)',                subject: 'Trigonometry' },
        { title: 'Law of Cosines',          formula: 'c^2 = a^2 + b^2 - 2*a*b*cos(C)',        subject: 'Trigonometry' },
        { title: 'Pythagorean Identity',    formula: 'sin(x)^2 + cos(x)^2 = 1',               subject: 'Trigonometry' },
        { title: 'Arc Length',              formula: 's = r * theta',                          subject: 'Trigonometry' },

        /* ── Statistics ── */
        { title: 'Mean',                    formula: 'mean = total / n',                       subject: 'Statistics' },
        { title: 'Z-Score',                 formula: 'z = (x - mu) / sigma',                  subject: 'Statistics' },
        { title: 'Combinations nCr',        formula: 'C = n! / (r! * (n - r)!)',               subject: 'Statistics' },
        { title: 'Probability',             formula: 'p = favorable / total',                  subject: 'Statistics' },
        { title: 'Expected Value',          formula: 'E = p * value',                          subject: 'Statistics' },
        { title: 'Margin of Error',         formula: 'me = z * sigma / sqrt(n)',               subject: 'Statistics' },
        { title: 'Coefficient of Var.',     formula: 'cv = sigma / mean * 100',                subject: 'Statistics' },

        /* ── Mechanics ── */
        { title: 'Kinetic Energy',          formula: 'KE = 0.5 * m * v^2',                    subject: 'Mechanics' },
        { title: 'Gravitational PE',        formula: 'PE = m * g * h',                        subject: 'Mechanics' },
        { title: "Newton's 2nd Law",        formula: 'F = m * a',                             subject: 'Mechanics' },
        { title: 'Work',                    formula: 'W = F * d',                             subject: 'Mechanics' },
        { title: 'Power',                   formula: 'P = W / t',                             subject: 'Mechanics' },
        { title: 'Momentum',                formula: 'p = m * v',                             subject: 'Mechanics' },
        { title: 'Velocity',                formula: 'v = d / t',                             subject: 'Mechanics' },
        { title: 'Acceleration',            formula: 'a = (v - u) / t',                       subject: 'Mechanics' },
        { title: 'Kinematic: s',            formula: 's = u*t + 0.5*a*t^2',                   subject: 'Mechanics' },
        { title: 'Kinematic: v²',           formula: 'v^2 = u^2 + 2*a*s',                    subject: 'Mechanics' },
        { title: 'Centripetal Force',       formula: 'Fc = m * v^2 / r',                      subject: 'Mechanics' },
        { title: 'Gravitational Force',     formula: 'Fg = G * m1 * m2 / r^2',               subject: 'Mechanics' },
        { title: 'Pressure',                formula: 'P = F / A',                             subject: 'Mechanics' },
        { title: 'Density',                 formula: 'rho = m / V',                           subject: 'Mechanics' },
        { title: 'Friction Force',          formula: 'Ff = mu * N',                           subject: 'Mechanics' },
        { title: 'Torque',                  formula: 'T = F * r',                             subject: 'Mechanics' },
        { title: 'Angular Velocity',        formula: 'omega = theta / t',                     subject: 'Mechanics' },

        /* ── Waves & Optics ── */
        { title: 'Wave Speed',              formula: 'v = f * lambda',                        subject: 'Waves' },
        { title: 'Period',                  formula: 'T = 1 / f',                             subject: 'Waves' },
        { title: 'Doppler Effect',          formula: 'f_obs = f * (v + vo) / (v - vs)',       subject: 'Waves' },
        { title: "Snell's Law",             formula: 'n1 * sin(theta1) = n2 * sin(theta2)',   subject: 'Waves' },

        /* ── Thermodynamics ── */
        { title: 'Heat Transfer',           formula: 'Q = m * c * deltaT',                    subject: 'Thermodynamics' },
        { title: 'Ideal Gas Law',           formula: 'P * V = n * R * T',                     subject: 'Thermodynamics' },
        { title: "Boyle's Law",             formula: 'P1 * V1 = P2 * V2',                     subject: 'Thermodynamics' },
        { title: "Charles's Law",           formula: 'V1 / T1 = V2 / T2',                     subject: 'Thermodynamics' },

        /* ── Electricity ── */
        { title: "Ohm's Law",               formula: 'V = I * R',                             subject: 'Electricity' },
        { title: 'Electric Power',          formula: 'P = I * V',                             subject: 'Electricity' },
        { title: "Coulomb's Law",           formula: 'F = k * q1 * q2 / r^2',                subject: 'Electricity' },
        { title: 'Capacitance',             formula: 'C = Q / V',                             subject: 'Electricity' },
        { title: 'Series Resistance',       formula: 'Rt = R1 + R2 + R3',                     subject: 'Electricity' },
        { title: 'Parallel Resistance',     formula: 'Rt = 1 / (1/R1 + 1/R2 + 1/R3)',        subject: 'Electricity' },
        { title: 'Electric Field',          formula: 'E = F / q',                             subject: 'Electricity' },

        /* ── Chemistry ── */
        { title: 'Moles from Mass',         formula: 'n = m / M',                             subject: 'Chemistry' },
        { title: 'Concentration',           formula: 'c = n / V',                             subject: 'Chemistry' },
        { title: 'pH',                      formula: 'pH = -log(H)',                           subject: 'Chemistry' },
        { title: 'Dilution',                formula: 'C1 * V1 = C2 * V2',                     subject: 'Chemistry' },
        { title: 'Percent Yield',           formula: 'yield = (actual / theoretical) * 100',  subject: 'Chemistry' },
        { title: 'Combined Gas Law',        formula: 'P1 * V1 / T1 = P2 * V2 / T2',          subject: 'Chemistry' },

        /* ── Finance ── */
        { title: 'Compound Interest',       formula: 'A = P * (1 + r/n)^(n*t)',               subject: 'Finance' },
        { title: 'Simple Interest',         formula: 'I = P * r * t',                         subject: 'Finance' },
        { title: 'Present Value',           formula: 'PV = FV / (1 + r)^n',                   subject: 'Finance' },
        { title: 'Future Value',            formula: 'FV = PV * (1 + r)^n',                   subject: 'Finance' },
        { title: 'ROI',                     formula: 'ROI = (gain - cost) / cost * 100',       subject: 'Finance' },
        { title: 'Break-Even Units',        formula: 'units = fixed / (price - variable)',     subject: 'Finance' },
    ];

    const SUBJECTS = [...new Set(LIBRARY.map(f => f.subject))];

    /* ── Helper: extract variable symbols ───────────────────── */
    const SKIP_WORDS = new Set([
        'sin','cos','tan','asin','acos','atan','atan2','sinh','cosh','tanh',
        'sqrt','cbrt','abs','log','log2','log10','exp','pow','ceil','floor',
        'round','sign','min','max','hypot','pi','e','inf','infinity','nan',
        'true','false','if','else','and','or','not',
    ]);

    function _extractVars(expr) {
        const tokens = (expr || '').match(/[a-zA-Z_][a-zA-Z0-9_]*/g) || [];
        const seen   = new Set();
        return tokens.filter(t => {
            if (SKIP_WORDS.has(t.toLowerCase())) return false;
            if (seen.has(t)) return false;
            seen.add(t);
            return true;
        });
    }

    /* ── Add a library formula to the worksheet ─────────────── */
    function _addLibraryFormula(item) {
        const syms = _extractVars(item.formula);
        const vars = syms.map(sym => ({ sym, name: sym, value: '' }));
        const ws   = _p26dbG('os_worksheet', { blocks: [], savedValues: {} });
        ws.blocks  = ws.blocks || [];
        ws.blocks.push({
            id:        _p26id(),
            type:      'formula',
            formulaId: null,
            title:     item.title,
            formula:   item.formula,
            vars,
            solveFor:  vars[0]?.sym || '',
            result:    null,
            savedAs:   '',
        });
        _p26dbS('os_worksheet', ws);
        if (typeof window.p19_wbRender === 'function') window.p19_wbRender();
        if (typeof window.p19_wbClosePicker === 'function') window.p19_wbClosePicker();
        _p26toast('Added: ' + item.title);
    }

    /* ── Inject library section into the open picker sheet ───── */
    function _injectLibSection() {
        const sheet = document.getElementById('p19-ws-picker-sheet');
        if (!sheet) return;

        sheet.querySelector('#p26-picker-lib-sec')?.remove();

        const sec = document.createElement('div');
        sec.className = 'p19-picker-section';
        sec.id        = 'p26-picker-lib-sec';

        const hdr = document.createElement('div');
        hdr.className   = 'p19-picker-section-hdr';
        hdr.textContent = 'Browse formula library';
        sec.appendChild(hdr);

        /* Controls row */
        const controls = document.createElement('div');
        controls.className = 'p26-lib-controls';

        const search = document.createElement('input');
        search.type        = 'text';
        search.className   = 'p26-lib-search';
        search.placeholder = 'Search formulas…';
        search.autocomplete = 'off';

        const subjectSel = document.createElement('select');
        subjectSel.className = 'p26-lib-subject-select';
        const allOpt = document.createElement('option');
        allOpt.value       = '';
        allOpt.textContent = 'All subjects';
        subjectSel.appendChild(allOpt);
        SUBJECTS.forEach(s => {
            const opt = document.createElement('option');
            opt.value       = s;
            opt.textContent = s;
            subjectSel.appendChild(opt);
        });

        controls.appendChild(search);
        controls.appendChild(subjectSel);
        sec.appendChild(controls);

        /* Formula grid */
        const grid = document.createElement('div');
        grid.className = 'p26-lib-grid';
        sec.appendChild(grid);

        /* Render filtered results */
        function _redraw() {
            const query = search.value.trim().toLowerCase();
            const subj  = subjectSel.value;
            grid.innerHTML = '';
            const filtered = LIBRARY.filter(f => {
                if (subj && f.subject !== subj) return false;
                if (query && !f.title.toLowerCase().includes(query) &&
                             !f.formula.toLowerCase().includes(query) &&
                             !f.subject.toLowerCase().includes(query)) return false;
                return true;
            });
            if (!filtered.length) {
                const empty = document.createElement('div');
                empty.className   = 'p26-lib-empty';
                empty.textContent = 'No formulas match your search.';
                grid.appendChild(empty);
                return;
            }
            filtered.forEach(item => {
                const card = document.createElement('div');
                card.className = 'p26-lib-card';

                const titleEl = document.createElement('div');
                titleEl.className   = 'p26-lib-card-title';
                titleEl.textContent = item.title;

                const subjEl = document.createElement('div');
                subjEl.className   = 'p26-lib-card-subj';
                subjEl.textContent = item.subject;

                const exprEl = document.createElement('div');
                exprEl.className   = 'p26-lib-card-expr';
                exprEl.textContent = item.formula;

                card.appendChild(titleEl);
                card.appendChild(subjEl);
                card.appendChild(exprEl);
                card.addEventListener('click', () => _addLibraryFormula(item));
                grid.appendChild(card);
            });
        }

        search.addEventListener('input', _redraw);
        subjectSel.addEventListener('change', _redraw);
        _redraw();

        sheet.appendChild(sec);
        setTimeout(() => search.focus(), 80);
    }

    /* ── Patch p19_wbOpenPicker to inject library section ─────── */
    function _patchPicker() {
        if (typeof window.p19_wbOpenPicker !== 'function') {
            setTimeout(_patchPicker, 400);
            return;
        }
        if (window._p26pickerDone) return;
        window._p26pickerDone = true;

        const _origOpen = window.p19_wbOpenPicker;
        window.p19_wbOpenPicker = function() {
            _origOpen.apply(this, arguments);
            /* Inject after the picker sheet has been populated */
            setTimeout(_injectLibSection, 80);
        };
    }

    _patchPicker();
}

/* ================================================================
   INIT
   ================================================================ */
(function _p26_init() {
    const _go = () => {
        _p26_attendanceMonthCal();
        _p26_formulaLibrary();
        console.log('[patches26] loaded — attendance month calendar, formula library picker');
    };
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(_go, 300));
    } else {
        setTimeout(_go, 300);
    }
})();
})();
