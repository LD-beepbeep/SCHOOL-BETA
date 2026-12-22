/* ================================================================
   StudentOS: settings-hub.js
   Reorganizes Settings into logical sections, adds live search, and
   hosts the new Theme Profiles / Typography / Accessibility pages.

   How it works: the original settings sections (built by earlier
   scripts) are MOVED, not copied, into new pages, so every existing
   control keeps its id, handlers and stored data. The engine for the
   new pages is in typography-themes.js (window.SOS).
   ================================================================ */
(function () {
    'use strict';

    var REPO = 'https://github.com/LD-beepbeep/SCHOOL';
    var LICENSE_URL = REPO + '/blob/main/LICENSE';

    function $(s, r) { return (r || document).querySelector(s); }
    function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function norm(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
    function toast(msg, isErr) {
        var t = document.createElement('div');
        t.className = 'sh-toast' + (isErr ? ' err' : '');
        t.innerHTML = '<i class="fa-solid ' + (isErr ? 'fa-circle-exclamation' : 'fa-circle-check') + '"></i> ' + esc(msg);
        document.body.appendChild(t);
        requestAnimationFrame(function () { t.classList.add('show'); });
        setTimeout(function () { t.classList.remove('show'); setTimeout(function () { t.remove(); }, 300); }, 2600);
    }
    function ask(msg, def) { return typeof window.p67_prompt === 'function' ? window.p67_prompt(msg, '', def || '') : Promise.resolve(null); }
    function confirmDlg(msg, label) { return typeof window.p67_confirm === 'function' ? window.p67_confirm(msg, label || 'Confirm', true) : Promise.resolve(false); }

    /* ---------------------------------------------------------------
       Page + navigation definition
       --------------------------------------------------------------- */
    var GROUPS = [
        { label: 'Account', pages: [
            { id: 'profile', title: 'Profile', accent: '', icon: 'fa-user', kw: 'name avatar picture language account identity' } ] },
        { label: 'Appearance', pages: [
            { id: 'theme',         title: 'Theme', accent: '& Colours', icon: 'fa-palette', kw: 'dark light mode colour color accent profile preset import export json community' },
            { id: 'typography',    title: 'Typography', accent: '', icon: 'fa-font', kw: 'font text size scale spacing line height google dyslexia opendyslexic upload ttf woff2 reading' },
            { id: 'layout',        title: 'Layout', accent: '& Effects', icon: 'fa-table-columns', kw: 'radius corners gap blur shadow border background image density sidebar position compact' },
            { id: 'accessibility', title: 'Accessibility', accent: '', icon: 'fa-universal-access', kw: 'contrast motion transparency underline focus targets dyslexia screen reader' } ] },
        { label: 'Dashboard', pages: [
            { id: 'dashboard', title: 'Dashboard', accent: '& Clock', icon: 'fa-house', kw: 'greeting clock time startup home status streak' },
            { id: 'widgets',   title: 'Widgets', accent: '', icon: 'fa-grip', kw: 'cards show hide dashboard weather quote' },
            { id: 'sidebar',   title: 'Sidebar', accent: '', icon: 'fa-bars', kw: 'navigation tabs menu hide show' } ] },
        { label: 'Study', pages: [
            { id: 'timer',      title: 'Focus', accent: '& Timer', icon: 'fa-stopwatch', kw: 'pomodoro break session goal sound' },
            { id: 'tasks',      title: 'Tasks', accent: '', icon: 'fa-list-check', kw: 'todo completed overdue sort confetti list' },
            { id: 'notes',      title: 'Notes', accent: '', icon: 'fa-note-sticky', kw: 'editor autosave line height sort' },
            { id: 'whiteboard', title: 'Whiteboard', accent: '', icon: 'fa-pen-ruler', kw: 'canvas pen grid draw background' },
            { id: 'academics',  title: 'Grades', accent: '& Calendar', icon: 'fa-graduation-cap', kw: 'grade scale week start school' } ] },
        { label: 'Assistant & alerts', pages: [
            { id: 'ai',            title: 'AI', accent: 'Assistant', icon: 'fa-wand-magic-sparkles', kw: 'groq gemini api key chat model' },
            { id: 'notifications', title: 'Notifications', accent: '', icon: 'fa-bell', kw: 'reminders alerts due exam warning browser' } ] },
        { label: 'System', pages: [
            { id: 'privacy',   title: 'Privacy', accent: '& Blur Mode', icon: 'fa-user-shield', kw: 'blur hide grades sensitive redact study around others archive hidden' },
            { id: 'data',      title: 'Data', accent: '& Backup', icon: 'fa-database', kw: 'export import backup reset delete download' },
            { id: 'shortcuts', title: 'Keyboard', accent: 'Shortcuts', icon: 'fa-keyboard', kw: 'keys hotkeys' },
            { id: 'advanced',  title: 'Advanced', accent: '', icon: 'fa-code', kw: 'custom css developer' },
            { id: 'feedback',  title: 'Feedback', accent: '', icon: 'fa-comment-dots', kw: 'bug idea suggestion report board' },
            { id: 'about',     title: 'About', accent: 'Student OS', icon: 'fa-circle-info', kw: 'version licence license github privacy changelog cite citation' } ] }
    ];
    var PAGE = {};
    GROUPS.forEach(function (g) { g.pages.forEach(function (p) { PAGE[p.id] = p; }); });

    /* old page ids (used by other scripts) -> new page ids */
    var OLD_TO_NEW = { profile: 'profile', appearance: 'theme', timer: 'timer', notifications: 'notifications', data: 'data', widgets: 'widgets',
                       shortcuts: 'shortcuts', sidebar: 'sidebar', feedback: 'feedback', about: 'about', personalise: 'dashboard', visual: 'layout' };

    /* whole original sections -> [page, new title]  (key = section id, or "origPage:Title") */
    var SECTION_DEST = {
        'profile:Avatar': ['profile'], 'profile:Identity': ['profile'],
        'appearance:Theme': ['theme', 'Light or dark'], 'appearance:Accent Color': ['theme', 'Accent & colours'],
        'p62-wb-appearance': ['whiteboard', 'Defaults'], 'p36-startup-section': ['dashboard', 'Startup'],
        'timer:Pomodoro Durations': ['timer'], 'timer:Behaviour': ['timer'],
        'notifications:Browser Notifications': ['notifications'], 'notifications:Preferences': ['notifications'],
        'data:Backup': ['data'], 'data:Academic': ['academics', 'Academic'], 'data:Notes AI (Optional)': ['ai', 'Notes assistant (optional)'],
        'data:Danger Zone': ['data'], 'p63-tasks-section': ['tasks', 'Task list'], 'p63-notes-section': ['notes', 'Notes list'],
        'widgets:Visible Widgets': ['widgets'], 'widgets:Dashboard Extras': ['widgets'],
        'shortcuts:All Shortcuts': ['shortcuts'], 'personalise:Dashboard': ['dashboard', 'Greeting & clock'], 'personalise:Style': ['layout', 'Style'],
        'personalise:Custom CSS': ['advanced']
    };
    /* sections whose rows are split up individually (see ROW_DEST) */
    var SPLIT_SECTIONS = { 'appearance:Typography & Layout': 1, 'p63-general-section': 1, 'personalise:Behaviour': 1, 'visual:Typography': 1, 'visual:Dashboard': 1, 'visual:Effects': 1 };
    var HIDE_SECTIONS = { 'p36-wb-section': 'duplicate of the Whiteboard defaults', 'p36-startup-section': 'replaced by the Startup tab selector in Dashboard' };

    /* row label -> [page, section title]. null page = hide (duplicate / replaced). */
    var ROW_DEST = {
        'font scale': ['typography', 'Size & spacing'],
        'app font': null,
        'notes line height': ['notes', 'Editor'],
        'show seconds on clock': ['dashboard', 'Greeting & clock'],
        'compact widget mode': ['layout', 'Density & motion'],
        'reduced motion': ['accessibility', 'Motion & display'],
        'focus mode': ['dashboard', 'Focus'],
        'background image': ['layout', 'Background'], 'bg image opacity': ['layout', 'Background'],
        'widget border style': ['layout', 'Cards & effects'], 'blur intensity': ['layout', 'Cards & effects'], 'card shadow': ['layout', 'Cards & effects'],
        'task list style': ['tasks', 'Appearance'],
        'confetti style': ['tasks', 'Celebration'], 'confetti on task complete': ['tasks', 'Celebration'],
        'confirm before deleting task': ['tasks', 'Behaviour'], 'show completed tasks': ['tasks', 'Behaviour'],
        'auto-save notes': ['notes', 'Editor']
    };
    /* rows that need a clearer label now that they sit on their own pages */
    var RELABEL = [ ['#p63-task-sort', 'Default Task Sort Order'], ['#p63-notes-sort', 'Default Notes Sort Order'] ];

    var SYNONYMS = {
        'light mode': 'dark theme night day bright', 'follow system theme': 'automatic os device', 'font scale': 'text size zoom bigger smaller',
        'reduced motion': 'animations vestibular', 'hide clock': 'time', 'groq api key': 'ai token chatbot', 'gemini api key': 'ai token google',
        'export all data': 'backup download save', 'import data': 'restore upload backup', 'reset all data': 'delete wipe clear erase',
        'startup tab': 'default page home open', 'blur intensity': 'glass frosted', 'card border radius': 'rounded corners', 'widget gap': 'spacing padding',
        'calendar reminders': 'notifications push', 'daily study goal': 'minutes target', 'grade scale': 'marks points percentage', 'week starts on': 'monday sunday',
        'background image': 'wallpaper picture', 'custom css': 'style code developer'
    };

    /* ---------------------------------------------------------------
       DOM helpers
       --------------------------------------------------------------- */
    var rootEl = null, contentEl = null, sidebarEl = null, resultsEl = null, searchEl = null;
    var built = false;

    function pageEl(id) { return document.getElementById('sh-page-' + id); }
    function origPageId(sec) { var p = sec.closest('.p10-s-page'); return p ? p.id.replace('p10-page-', '') : ''; }
    function secTitle(sec) { var t = sec.querySelector(':scope > .p10-section-title'); return t ? t.textContent.trim() : ''; }
    function rowLabel(row) { var l = row.querySelector('.p10-row-lbl'); return l ? norm(l.textContent) : ''; }

    function getSection(pageId, title, extraClass) {
        var page = pageEl(pageId); if (!page) return null;
        var found = $$(':scope > .p10-section', page).filter(function (s) { return s.getAttribute('data-sh-sec') === title; })[0];
        if (found) return found;
        var sec = document.createElement('div');
        sec.className = 'p10-section' + (extraClass ? ' ' + extraClass : '');
        sec.setAttribute('data-sh-sec', title);
        sec.innerHTML = '<div class="p10-section-title">' + esc(title) + '</div>';
        page.appendChild(sec);
        return sec;
    }
    function moveRow(row, pageId, title) {
        var sec = getSection(pageId, title); if (!sec || row.parentNode === sec) return;
        var group = [row], n = row.nextElementSibling;       /* companions: non-row siblings that belong to this row */
        while (n && !n.classList.contains('p10-row') && !n.classList.contains('p10-section-title')) { group.push(n); n = n.nextElementSibling; }
        group.forEach(function (g) { sec.appendChild(g); });
    }

    /* ---------------------------------------------------------------
       Build shell
       --------------------------------------------------------------- */
    function buildShell() {
        var view = document.getElementById('view-settings');
        var oldSide = document.getElementById('p10-stab-sidebar'), oldContent = document.getElementById('p10-stab-content');
        if (!view || !oldSide || !oldContent) return false;

        var signOut = $$('button', oldSide).filter(function (b) { return /Sign Out/i.test(b.textContent); })[0];
        sidebarEl = document.createElement('div');
        sidebarEl.id = 'sh-sidebar';
        var nav = '<div class="sh-search"><i class="fa-solid fa-magnifying-glass"></i>' +
            '<input id="sh-search" type="search" autocomplete="off" spellcheck="false" placeholder="Search settings" aria-label="Search settings">' +
            '<button type="button" id="sh-search-clear" class="sh-search-clear" aria-label="Clear search" hidden><i class="fa-solid fa-xmark"></i></button></div>' +
            '<nav class="sh-nav" aria-label="Settings sections">';
        GROUPS.forEach(function (g) {
            nav += '<div class="p10-stab-section-lbl">' + esc(g.label) + '</div>';
            g.pages.forEach(function (p) {
                nav += '<button type="button" class="p10-stab-nav-btn sh-nav-btn" data-sh-page="' + p.id + '"><i class="fa-solid ' + p.icon + '"></i><span>' + esc(p.title + (p.accent && p.id !== 'ai' ? ' ' + p.accent : (p.accent ? ' ' + p.accent : ''))) + '</span></button>';
            });
        });
        nav += '<div class="sh-nav-sep"></div><div id="sh-signout-slot"></div></nav>';
        sidebarEl.innerHTML = nav;
        if (signOut) $('#sh-signout-slot', sidebarEl).appendChild(signOut.cloneNode(true));

        contentEl = document.createElement('div');
        contentEl.id = 'sh-content';
        contentEl.innerHTML = '<div id="sh-results" class="sh-results" hidden></div>';
        GROUPS.forEach(function (g) {
            g.pages.forEach(function (p) {
                var d = document.createElement('div');
                d.className = 'sh-page'; d.id = 'sh-page-' + p.id;
                d.innerHTML = '<div class="p10-page-title">' + esc(p.title) + (p.accent ? ' <span>' + esc(p.accent) + '</span>' : '') + '</div>';
                contentEl.appendChild(d);
            });
        });

        oldSide.classList.add('sh-hide-orig'); oldContent.classList.add('sh-hide-orig');
        oldSide.parentNode.insertBefore(sidebarEl, oldSide);
        oldSide.parentNode.insertBefore(contentEl, oldSide);
        resultsEl = $('#sh-results', contentEl); searchEl = $('#sh-search', sidebarEl); rootEl = view;

        sidebarEl.addEventListener('click', function (e) {
            var b = e.target.closest('.sh-nav-btn'); if (b) { clearSearch(); go(b.getAttribute('data-sh-page')); }
        });
        searchEl.addEventListener('input', function () { runSearch(searchEl.value); });
        searchEl.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') { clearSearch(); searchEl.blur(); }
            else if (e.key === 'ArrowDown') { var f = $('.sh-result', resultsEl); if (f) { e.preventDefault(); f.focus(); } }
            else if (e.key === 'Enter') { var f2 = $('.sh-result', resultsEl); if (f2) f2.click(); }
        });
        $('#sh-search-clear', sidebarEl).addEventListener('click', function () { clearSearch(); searchEl.focus(); });
        resultsEl.addEventListener('keydown', function (e) {
            var items = $$('.sh-result', resultsEl), i = items.indexOf(document.activeElement);
            if (e.key === 'ArrowDown' && i < items.length - 1) { e.preventDefault(); items[i + 1].focus(); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); if (i > 0) items[i - 1].focus(); else searchEl.focus(); }
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && $('#view-settings') && !$('#view-settings').classList.contains('hidden') &&
                $('#view-settings').offsetParent !== null && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '') && !(document.activeElement || {}).isContentEditable) {
                e.preventDefault(); searchEl.focus(); searchEl.select();
            }
        });
        return true;
    }

    /* ---------------------------------------------------------------
       Move the existing sections/rows into the new pages
       --------------------------------------------------------------- */
    function organize() {
        var sources = $$('#p10-stab-content > .p10-s-page');
        sources.forEach(function (pg) {
            var oid = pg.id.replace('p10-page-', '');
            /* pages that move as a whole */
            if (oid === 'sidebar' || oid === 'feedback' || oid === 'about') {
                if (oid === 'about') return;    /* About is rebuilt below */
                var dest = pageEl(oid);
                $$(':scope > *', pg).forEach(function (ch) { if (!ch.classList.contains('p10-page-title')) dest.appendChild(ch); });
                return;
            }
            $$(':scope > .p10-section', pg).forEach(function (sec) {
                if (sec.getAttribute('data-sh-done') || sec.getAttribute('data-sh-stub')) return;
                var key = sec.id || (oid + ':' + secTitle(sec));
                if (HIDE_SECTIONS[key]) { sec.setAttribute('data-sh-done', '1'); sec.classList.add('sh-hide-orig'); return; }
                if (SPLIT_SECTIONS[key] || SPLIT_SECTIONS[oid + ':' + secTitle(sec)]) { sec.setAttribute('data-sh-split', '1'); return; }
                var d = SECTION_DEST[key];
                if (!d) { d = ['advanced', secTitle(sec) || 'More settings']; }
                var target = pageEl(d[0]); if (!target) return;
                if (d[1]) { var t = sec.querySelector(':scope > .p10-section-title'); if (t) t.textContent = d[1]; sec.setAttribute('data-sh-sec', d[1]); }
                sec.setAttribute('data-sh-done', '1');
                /* some old scripts re-create a section if their page no longer contains its id: leave a hidden stub behind */
                if (sec.id && sec.parentNode) {
                    var stub = document.createElement('div'); stub.id = sec.id; stub.className = 'p10-section sh-hide-orig'; stub.setAttribute('data-sh-stub', '1');
                    sec.parentNode.insertBefore(stub, sec);
                }
                target.appendChild(sec);
            });
        });
        /* row-level moves (works for rows inside split sections and for the odd row in a moved section) */
        $$('#p10-stab-content .p10-row, #sh-content .p10-row').forEach(function (row) {
            var lbl = rowLabel(row); if (!lbl || !(lbl in ROW_DEST)) {
                /* duplicate Startup Tab inside the old "General" section */
                if (lbl === 'startup tab' && row.querySelector('#p63-startup-tab')) row.classList.add('sh-hide-orig');
                return;
            }
            var d = ROW_DEST[lbl];
            if (d === null) { row.classList.add('sh-hide-orig'); return; }
            moveRow(row, d[0], d[1]);
        });
        RELABEL.forEach(function (r) { var c = $(r[0]); var row = c && c.closest('.p10-row'); var l = row && $('.p10-row-lbl', row); if (l) l.textContent = r[1]; });
        /* tidy: hide originals that are now empty */
        $$('#p10-stab-content .p10-section[data-sh-split]').forEach(function (s) { if (!$('.p10-row', s)) s.classList.add('sh-hide-orig'); });
        $$('#sh-content .p10-section').forEach(function (s) { if (!s.children.length || (s.children.length === 1 && s.querySelector('.p10-section-title'))) s.classList.add('sh-hide-orig'); });
        decorateRows();
    }
    function decorateRows() {
        $$('#sh-content .p10-row').forEach(function (r) {
            var l = rowLabel(r); if (l && SYNONYMS[l] && !r.getAttribute('data-sh-kw')) r.setAttribute('data-sh-kw', SYNONYMS[l]);
        });
    }

    /* ---------------------------------------------------------------
       Navigation
       --------------------------------------------------------------- */
    var currentPage = 'profile';
    function go(id, target) {
        if (!contentEl || !resultsEl) return;
        if (!PAGE[id]) id = 'profile';
        currentPage = id;
        $$('.sh-page', contentEl).forEach(function (p) { p.classList.toggle('active', p.id === 'sh-page-' + id); });
        $$('.sh-nav-btn', sidebarEl).forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-sh-page') === id); });
        resultsEl.hidden = true;
        if (id === 'profile' && typeof window._p10syncAvatar === 'function') { try { window._p10syncAvatar(); } catch (e) {} }
        document.dispatchEvent(new CustomEvent('sos:settings-page', { detail: { id: id } }));
        if (target) {
            setTimeout(function () {
                target.scrollIntoView({ block: 'center', behavior: 'smooth' });
                target.classList.add('sh-flash'); setTimeout(function () { target.classList.remove('sh-flash'); }, 1900);
            }, 60);
        } else { contentEl.scrollTop = 0; }
    }
    function installSwitcher() { window._p10switchSettingsPage = function (page) { go(OLD_TO_NEW[page] || page); }; }

    /* ---------------------------------------------------------------
       Search
       --------------------------------------------------------------- */
    function clearSearch() { searchEl.value = ''; $('#sh-search-clear', sidebarEl).hidden = true; resultsEl.hidden = true; $$('.sh-page', contentEl).forEach(function (p) { p.classList.toggle('active', p.id === 'sh-page-' + currentPage); }); }
    function buildIndex() {
        var idx = [];
        GROUPS.forEach(function (g) {
            g.pages.forEach(function (p) {
                var pg = pageEl(p.id); if (!pg) return;
                idx.push({ kind: 'page', label: p.title + (p.accent ? ' ' + p.accent : ''), sub: 'Settings page', crumb: g.label, icon: p.icon, page: p.id, el: null, hay: norm(p.title + ' ' + p.accent + ' ' + p.kw + ' ' + g.label) });
                $$('.p10-section', pg).forEach(function (sec) {
                    if (sec.classList.contains('sh-hide-orig')) return;
                    var st = secTitle(sec);
                    if (st) idx.push({ kind: 'section', label: st, sub: 'Section', crumb: p.title, icon: p.icon, page: p.id, el: sec, hay: norm(st + ' ' + p.title) });
                    $$('.p10-row', sec).forEach(function (row) {
                        if (row.classList.contains('sh-hide-orig')) return;
                        var l = row.querySelector('.p10-row-lbl'); if (!l) return;
                        var sb = row.querySelector('.p10-row-sub');
                        idx.push({ kind: 'row', label: l.textContent.trim(), sub: sb ? sb.textContent.trim() : '', crumb: p.title + (st ? ' > ' + st : ''), icon: p.icon, page: p.id, el: row,
                                   hay: norm(l.textContent + ' ' + (sb ? sb.textContent : '') + ' ' + st + ' ' + p.title + ' ' + (row.getAttribute('data-sh-kw') || '')) });
                    });
                });
            });
        });
        return idx;
    }
    function runSearch(q) {
        q = norm(q);
        $('#sh-search-clear', sidebarEl).hidden = !q;
        if (!q) { clearSearch(); return; }
        var words = q.split(' ').filter(Boolean), idx = buildIndex(), res = [];
        idx.forEach(function (it) {
            for (var i = 0; i < words.length; i++) if (it.hay.indexOf(words[i]) < 0) return;
            var l = norm(it.label), score = 1;
            if (l === q) score += 40; else if (l.indexOf(q) === 0) score += 25; else if (l.indexOf(q) >= 0) score += 15;
            if (it.kind === 'row') score += 5; if (it.kind === 'page') score += 2;
            res.push({ it: it, score: score });
        });
        res.sort(function (a, b) { return b.score - a.score; });
        res = res.slice(0, 14);
        $$('.sh-page', contentEl).forEach(function (p) { p.classList.remove('active'); });
        $$('.sh-nav-btn', sidebarEl).forEach(function (b) { b.classList.remove('active'); });
        resultsEl.hidden = false;
        if (!res.length) {
            resultsEl.innerHTML = '<div class="sh-empty"><i class="fa-regular fa-face-frown"></i><b>No settings match "' + esc(q) + '"</b><span>Try a shorter word, like "font", "theme" or "backup".</span></div>';
            return;
        }
        resultsEl.innerHTML = '<div class="sh-results-head">' + res.length + ' result' + (res.length > 1 ? 's' : '') + '</div>' + res.map(function (r, i) {
            var it = r.it;
            return '<button type="button" class="sh-result" data-i="' + i + '"><span class="sh-result-ico"><i class="fa-solid ' + it.icon + '"></i></span><span class="sh-result-txt"><b>' + esc(it.label) + '</b>' +
                (it.sub && it.kind === 'row' ? '<small>' + esc(it.sub.slice(0, 90)) + '</small>' : '') + '<em>' + esc(it.crumb) + '</em></span><i class="fa-solid fa-chevron-right sh-result-go"></i></button>';
        }).join('');
        $$('.sh-result', resultsEl).forEach(function (b) {
            b.addEventListener('click', function () { var it = res[+b.getAttribute('data-i')].it; clearSearchKeepNav(); go(it.page, it.el); });
        });
    }
    function clearSearchKeepNav() { searchEl.value = ''; $('#sh-search-clear', sidebarEl).hidden = true; resultsEl.hidden = true; }

    /* ---------------------------------------------------------------
       Small UI builders
       --------------------------------------------------------------- */
    function rowHtml(label, sub, controlHtml, id) {
        return '<div class="p10-row"' + (id ? ' id="' + id + '"' : '') + '><div><div class="p10-row-lbl">' + label + '</div>' + (sub ? '<div class="p10-row-sub">' + sub + '</div>' : '') + '</div>' + (controlHtml || '') + '</div>';
    }
    function toggleHtml(id, on) { return '<div class="p10-toggle' + (on ? ' on' : '') + '" id="' + id + '" role="switch" tabindex="0" aria-checked="' + (on ? 'true' : 'false') + '"></div>'; }
    function bindToggle(id, fn) {
        var t = document.getElementById(id); if (!t) return;
        var act = function () { var on = !t.classList.contains('on'); fn(on); };
        t.addEventListener('click', act);
        t.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); act(); } });
    }
    function setToggle(id, on) { var t = document.getElementById(id); if (t) { t.classList.toggle('on', !!on); t.setAttribute('aria-checked', on ? 'true' : 'false'); } }
    function sectionHtml(title, inner, id) { return '<div class="p10-section"' + (id ? ' id="' + id + '"' : '') + ' data-sh-sec="' + esc(title) + '"><div class="p10-section-title">' + esc(title) + '</div>' + inner + '</div>'; }
    function prepend(pageId, html) { var pg = pageEl(pageId); var tmp = document.createElement('div'); tmp.innerHTML = html; var t = pg.querySelector('.p10-page-title'); var ref = t ? t.nextSibling : pg.firstChild; while (tmp.firstChild) pg.insertBefore(tmp.firstChild, ref); }

    /* ---------------------------------------------------------------
       TYPOGRAPHY page
       --------------------------------------------------------------- */
    var POPULAR_FONTS = ['Roboto', 'Open Sans', 'Lato', 'Poppins', 'Montserrat', 'Source Sans 3', 'Nunito', 'Merriweather', 'Playfair Display', 'Lora', 'Fira Sans', 'Work Sans', 'Atkinson Hyperlegible', 'Lexend', 'Comic Neue', 'IBM Plex Sans', 'DM Sans', 'Inconsolata'];
    function buildTypography() {
        var P = window.SOS.prefs.get(), meta = window.SOS.fonts.customMeta();
        var fontOpts = Object.keys(window.SOS.fonts.builtin).map(function (k) { return '<option value="' + k + '">' + esc(window.SOS.fonts.builtin[k].label) + '</option>'; }).join('') +
            '<option value="google">Google Font (type a name)</option><option value="custom">My uploaded font</option>';
        var ex = function (v, l) { return '<option value="' + v + '">' + l + '</option>'; };
        var html = sectionHtml('Font',
            rowHtml('Dyslexia-friendly mode', 'Uses OpenDyslexic with wider letter, word and line spacing.', toggleHtml('sh-dys-toggle', P.dyslexia), 'sh-dys-row') +
            rowHtml('Font family', 'Changes the font across the whole app.', '<select id="sh-font-select" class="p10-select">' + fontOpts + '</select>') +
            '<div class="sh-sub-block" id="sh-google-block" hidden>' + rowHtml('Google Font', 'Type any family name from fonts.google.com, for example "Lexend".',
                '<div class="sh-inline"><input id="sh-google-input" class="p10-input" list="sh-google-list" maxlength="48" placeholder="Font name" autocomplete="off"><button type="button" id="sh-google-apply" class="p10-btn p10-btn-primary">Apply</button></div>') +
                '<datalist id="sh-google-list">' + POPULAR_FONTS.map(function (f) { return '<option value="' + esc(f) + '">'; }).join('') + '</datalist>' +
                '<div class="sh-status" id="sh-google-status" aria-live="polite"></div></div>' +
            '<div class="sh-sub-block" id="sh-custom-block" hidden>' + rowHtml('Upload a font file', 'A .ttf or .woff2 file (up to 4 MB). It stays on this device and is not synced.',
                '<div class="sh-inline"><input id="sh-font-file" type="file" accept=".ttf,.woff2,.woff,.otf" hidden><button type="button" id="sh-font-pick" class="p10-btn p10-btn-ghost"><i class="fa-solid fa-upload"></i> Choose file</button><button type="button" id="sh-font-remove" class="p10-btn p10-btn-ghost" hidden>Remove</button></div>') +
                '<div class="sh-status" id="sh-custom-status" aria-live="polite"></div></div>' +
            '<div class="sh-preview" id="sh-font-preview"><div class="sh-preview-h">The quick brown fox jumps over the lazy dog</div><div class="sh-preview-p">Notes, tasks and flashcards use this font. 0123456789 Il1 O0 b d p q</div></div>', 'sh-font-section');
        html += sectionHtml('Size & spacing',
            rowHtml('Text line spacing', 'Space between lines of text across the app.', '<select id="sh-lh" class="p10-select">' + ex('0', 'App default') + ex('1.35', 'Tight') + ex('1.65', 'Comfortable') + ex('1.9', 'Spacious') + ex('2.2', 'Extra spacious') + '</select>') +
            rowHtml('Letter spacing', 'Extra room between letters can help with reading.', '<select id="sh-ls" class="p10-select">' + ex('0', 'App default') + ex('0.02', 'Slight') + ex('0.05', 'Wide') + ex('0.1', 'Extra wide') + '</select>') +
            rowHtml('Word spacing', 'Extra room between words.', '<select id="sh-ws" class="p10-select">' + ex('0', 'App default') + ex('0.08', 'Slight') + ex('0.16', 'Wide') + ex('0.3', 'Extra wide') + '</select>'), 'sh-spacing-section');
        prepend('typography', html);

        var sel = $('#sh-font-select');
        function refresh() {
            var p = window.SOS.prefs.get(), m = window.SOS.fonts.customMeta();
            sel.value = p.dyslexia ? 'dyslexic' : p.fontKey;
            setToggle('sh-dys-toggle', p.dyslexia);
            $('#sh-google-block').hidden = sel.value !== 'google';
            $('#sh-custom-block').hidden = sel.value !== 'custom';
            if (p.googleFont && document.activeElement !== $('#sh-google-input')) $('#sh-google-input').value = p.googleFont;
            $('#sh-lh').value = String(p.lineHeight || 0); $('#sh-ls').value = String(p.letterSpacing || 0); $('#sh-ws').value = String(p.wordSpacing || 0);
            $('#sh-font-remove').hidden = !m;
            $('#sh-custom-status').textContent = m ? 'Using "' + m.name + '" (' + Math.round(m.size / 1024) + ' KB)' : 'No font uploaded yet.';
            $('#sh-custom-status').className = 'sh-status' + (m ? ' ok' : '');
            $('#sh-font-preview').style.fontFamily = getComputedStyle(document.body).fontFamily;
        }
        sel.addEventListener('change', function () {
            var v = sel.value;
            if (v === 'google' || v === 'custom') { window.SOS.prefs.set({ dyslexia: false }); $('#sh-google-block').hidden = v !== 'google'; $('#sh-custom-block').hidden = v !== 'custom';
                if (v === 'custom' && window.SOS.fonts.customMeta()) window.SOS.prefs.set({ fontKey: 'custom' });
                if (v === 'google' && window.SOS.prefs.get().googleFont) window.SOS.prefs.set({ fontKey: 'google' });
                return; }
            window.SOS.prefs.set({ fontKey: v, dyslexia: false });
        });
        bindToggle('sh-dys-toggle', function (on) { window.SOS.prefs.set({ dyslexia: on }); });
        ['lh:lineHeight', 'ls:letterSpacing', 'ws:wordSpacing'].forEach(function (pair) {
            var id = pair.split(':')[0], key = pair.split(':')[1];
            $('#sh-' + id).addEventListener('change', function () { var o = {}; o[key] = parseFloat(this.value) || 0; window.SOS.prefs.set(o); });
        });
        function gApply() {
            var st = $('#sh-google-status'), name = $('#sh-google-input').value;
            st.className = 'sh-status'; st.textContent = 'Loading...';
            window.SOS.fonts.useGoogle(name).then(function (r) {
                if (r.ok) { st.className = 'sh-status ok'; st.innerHTML = '<i class="fa-solid fa-circle-check"></i> "' + esc(r.name) + '" loaded and applied.'; }
                else { st.className = 'sh-status err'; st.innerHTML = '<i class="fa-solid fa-circle-exclamation"></i> ' + esc(r.reason); }
            });
        }
        $('#sh-google-apply').addEventListener('click', gApply);
        $('#sh-google-input').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); gApply(); } });
        $('#sh-font-pick').addEventListener('click', function () { $('#sh-font-file').click(); });
        $('#sh-font-file').addEventListener('change', function () {
            var f = this.files && this.files[0], st = $('#sh-custom-status'); if (!f) return;
            st.className = 'sh-status'; st.textContent = 'Reading font...';
            window.SOS.fonts.upload(f).then(function (r) {
                refresh();   /* first, so the message below is not overwritten */
                if (r.ok) toast('Font "' + r.name + '" applied'); else { st.className = 'sh-status err'; st.innerHTML = '<i class="fa-solid fa-circle-exclamation"></i> ' + esc(r.reason); }
            });
            this.value = '';
        });
        $('#sh-font-remove').addEventListener('click', function () { window.SOS.fonts.removeCustom().then(function () { toast('Uploaded font removed'); refresh(); }); });
        document.addEventListener('sos:prefs-changed', refresh);
        document.addEventListener('sos:font-status', function (e) {
            var d = e.detail || {};
            if (d.name === 'custom' && d.state === 'missing' && window.SOS.fonts.customMeta()) { var s = $('#sh-custom-status'); if (s) { s.className = 'sh-status err'; s.textContent = 'This font was uploaded on another device. Upload it again here to use it.'; } }
        });
        refresh();
    }

    /* ---------------------------------------------------------------
       ACCESSIBILITY page
       --------------------------------------------------------------- */
    var A11Y = [
        ['highContrast', 'High contrast', 'Stronger text and borders for better legibility.', 'sh-a-hc'],
        ['reduceTransparency', 'Reduce transparency', 'Turns glass effects into solid surfaces.', 'sh-a-rt'],
        ['underlineLinks', 'Underline links', 'Always underline links so they are easy to spot.', 'sh-a-ul'],
        ['largeTargets', 'Larger click targets', 'Makes buttons and switches at least 44 px tall.', 'sh-a-lt'],
        ['focusRing', 'Strong focus outlines', 'A thick outline shows where the keyboard focus is.', 'sh-a-fr']
    ];
    function buildAccessibility() {
        var P = window.SOS.prefs.get();
        var html = sectionHtml('Reading & contrast', A11Y.slice(0, 2).map(function (a) { return rowHtml(a[1], a[2], toggleHtml(a[3], P[a[0]])); }).join('') +
            '<div class="p10-row-sub sh-pad">Looking for dyslexia support? The OpenDyslexic font and spacing options are in <a href="#" id="sh-a-dys-go">Typography</a>.</div>', 'sh-a11y-read');
        html += sectionHtml('Interaction', A11Y.slice(2).map(function (a) { return rowHtml(a[1], a[2], toggleHtml(a[3], P[a[0]])); }).join(''), 'sh-a11y-int');
        prepend('accessibility', html);
        $('#sh-a-dys-go').addEventListener('click', function (e) { e.preventDefault(); go('typography', $('#sh-dys-row')); });
        A11Y.forEach(function (a) { bindToggle(a[3], function (on) { var o = {}; o[a[0]] = on; window.SOS.prefs.set(o); }); });
        document.addEventListener('sos:prefs-changed', function () { var p = window.SOS.prefs.get(); A11Y.forEach(function (a) { setToggle(a[3], p[a[0]]); }); });
    }

    /* ---------------------------------------------------------------
       THEME PROFILES page
       --------------------------------------------------------------- */
    function defaultsFor(base) {
        return base === 'light'
            ? { base: 'light', accent: '#3b82f6', bg: '#e6e9ef', surface: '#ffffff', surfaceOpacity: 0.62, text: '#1f2430', border: '#141823', borderOpacity: 0.12 }
            : { base: 'dark',  accent: '#3b82f6', bg: '#09090b', surface: '#ffffff', surfaceOpacity: 0.05, text: '#ffffff', border: '#ffffff', borderOpacity: 0.12 };
    }
    var OPTIONAL_COLORS = ['clock', 'ambient', 'muted', 'nav', 'modal', 'input', 'hover', 'icon'];   /* only saved once the user picks them */
    var ed = { tokens: null, dirty: false, busy: false };
    function activeInfo() {
        var a = window.SOS.themes.active(), baseId = String(a.id).replace('preview:', ''), prof = window.SOS.themes.find(baseId);
        return { id: baseId, name: prof ? prof.name : 'Custom', tokens: a.tokens, isPreview: String(a.id).indexOf('preview:') === 0, isUser: baseId.indexOf('user:') === 0, prof: prof };
    }
    function cardHtml(p, act, userCard) {
        var t = p.tokens, base = t.base || 'dark', bg = t.bg || (base === 'light' ? '#e6e9ef' : '#09090b'), tx = t.text || (base === 'light' ? '#1f2430' : '#ffffff'), ac = t.accent || '#3b82f6';
        var sf = t.surface || '#ffffff';
        return '<div class="sh-theme-wrap"><button type="button" class="sh-theme-card' + (act === p.id ? ' active' : '') + '" data-act="apply" data-id="' + esc(p.id) + '" style="--tb:' + bg + ';--tt:' + tx + ';--ta:' + ac + ';--ts:' + sf + '" aria-pressed="' + (act === p.id) + '">' +
            '<span class="sh-theme-prev"><i class="sh-tp-bar"></i><i class="sh-tp-card"></i><i class="sh-tp-line"></i><i class="sh-tp-line s"></i></span><span class="sh-theme-name">' + esc(p.name) + '</span>' +
            (act === p.id ? '<span class="sh-theme-check"><i class="fa-solid fa-check"></i></span>' : '') + '</button>' +
            (userCard ? '<div class="sh-prof-actions">' +
                '<button type="button" data-act="rename" data-id="' + esc(p.id) + '" title="Rename"><i class="fa-solid fa-pen"></i></button>' +
                '<button type="button" data-act="dup" data-id="' + esc(p.id) + '" title="Duplicate"><i class="fa-regular fa-clone"></i></button>' +
                '<button type="button" data-act="export" data-id="' + esc(p.id) + '" title="Export JSON"><i class="fa-solid fa-file-export"></i></button>' +
                '<button type="button" data-act="share" data-id="' + esc(p.id) + '" title="Share on the Theme Board"><i class="fa-solid fa-share-nodes"></i></button>' +
                '<button type="button" data-act="delete" data-id="' + esc(p.id) + '" title="Delete" class="danger"><i class="fa-solid fa-trash"></i></button></div>' : '') + '</div>';
    }
    function renderThemeLists() {
        var a = activeInfo();
        var ban = $('#sh-theme-banner'); if (!ban) return;
        ban.innerHTML = '<div class="sh-banner-main"><span class="sh-banner-dot" style="background:' + (a.tokens.accent || '#3b82f6') + '"></span><div><div class="sh-banner-lbl">Active theme</div><div class="sh-banner-name">' + esc(a.name) +
            (a.isPreview || ed.dirty ? ' <span class="sh-pill">Unsaved changes</span>' : '') + '</div></div></div>' +
            '<div class="sh-banner-btns"><button type="button" class="p10-btn p10-btn-primary" data-act="saveas"><i class="fa-solid fa-floppy-disk"></i> Save as profile</button>' +
            (a.isUser && (a.isPreview || ed.dirty) ? '<button type="button" class="p10-btn p10-btn-ghost" data-act="update"><i class="fa-solid fa-rotate"></i> Update "' + esc(a.name.slice(0, 18)) + '"</button>' : '') + '</div>';
        $('#sh-presets').innerHTML = window.SOS.themes.presets.map(function (p) { return cardHtml(p, a.isPreview ? '' : a.id, false); }).join('');
        var mine = window.SOS.themes.user();
        $('#sh-mine').innerHTML = mine.length ? mine.map(function (p) { return cardHtml(p, a.isPreview ? '' : a.id, true); }).join('') :
            '<div class="sh-empty-mini"><i class="fa-regular fa-bookmark"></i> No saved profiles yet. Customise a theme below, then choose "Save as profile".</div>';
    }
    function fillEditor(tokens) {
        var d = Object.assign({}, defaultsFor(tokens.base), tokens);
        ed.busy = true;
        $$('#sh-editor [data-tok]').forEach(function (inp) {
            var k = inp.getAttribute('data-tok'), v = d[k];
            if (inp.type === 'range') { var scale = inp.getAttribute('data-scale') === '100' ? 100 : 1; inp.value = v != null ? v * scale : inp.value; var o = inp.parentNode.querySelector('output'); if (o) o.textContent = Math.round(+inp.value) + (scale === 100 ? '%' : 'px'); }
            else if (inp.type === 'color') { inp.value = v || colorDefault(k, d); inp.setAttribute('data-set', v ? '1' : ''); if (!v) inp.removeAttribute('data-touched'); }
            else if (inp.tagName === 'SELECT') inp.value = v || '';
        });
        $$('#sh-editor .sh-seg button').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-base') === d.base); });
        ed.busy = false;
    }
    function editorChanged() {
        if (ed.busy) return;
        var cur = window.SOS.themes.active().tokens, t = Object.assign({}, defaultsFor(cur.base), cur);
        $$('#sh-editor [data-tok]').forEach(function (inp) {
            var k = inp.getAttribute('data-tok');
            if (inp.type === 'range') t[k] = inp.getAttribute('data-scale') === '100' ? (+inp.value / 100) : +inp.value;
            else if (inp.type === 'color') { if (OPTIONAL_COLORS.indexOf(k) >= 0) { if (inp === document.activeElement || inp.getAttribute('data-touched')) t[k] = inp.value; } else t[k] = inp.value; }
            else if (inp.tagName === 'SELECT') { if (inp.value) t[k] = inp.value; else delete t[k]; }
        });
        ed.dirty = true; ed.busy = true;
        window.SOS.themes.preview(t);
        ed.busy = false;
        renderThemeLists();
        $$('#sh-editor input[type=range]').forEach(function (r) { var o = r.parentNode.querySelector('output'); if (o) o.textContent = Math.round(+r.value) + (r.getAttribute('data-scale') === '100' ? '%' : 'px'); });
    }
    function colorDefault(k, d) {
        var light = d.base === 'light';
        return ({ clock: light ? '#1f2430' : '#ffffff', ambient: '#3b82f6', muted: light ? '#5a6372' : '#9a9aa3', nav: d.bg || (light ? '#e6e9ef' : '#09090b'), modal: d.bg || (light ? '#e6e9ef' : '#09090b'),
                  input: light ? '#ffffff' : '#27272a', hover: d.text || (light ? '#1f2430' : '#ffffff'), icon: d.accent || '#3b82f6' })[k] || '#000000';
    }
    function edRow(label, ctl) { return '<div class="sh-ed-row"><label>' + label + '</label>' + ctl + '</div>'; }
    function colorCtl(k) { return '<input type="color" data-tok="' + k + '" aria-label="' + k + ' colour">'; }
    function rangeCtl(k, min, max, step, scale) { return '<span class="sh-range"><input type="range" data-tok="' + k + '"' + (scale ? ' data-scale="100"' : '') + ' min="' + min + '" max="' + max + '" step="' + step + '"><output></output></span>'; }

    function buildTheme() {
        var html = '';
        html += '<div class="sh-card sh-banner" id="sh-theme-banner"></div>';
        html += sectionHtml('Presets', '<div class="sh-theme-grid" id="sh-presets"></div>', 'sh-presets-sec');
        html += sectionHtml('My theme profiles', '<div class="sh-theme-grid" id="sh-mine"></div>', 'sh-mine-sec');
        html += sectionHtml('Customise',
            '<div id="sh-editor"><div class="sh-ed-group">Core colours</div><div class="sh-ed-grid">' +
            edRow('Base mode', '<span class="sh-seg"><button type="button" data-base="dark"><i class="fa-solid fa-moon"></i> Dark</button><button type="button" data-base="light"><i class="fa-solid fa-sun"></i> Light</button></span>') +
            edRow('Accent', colorCtl('accent')) + edRow('Page background', colorCtl('bg')) + edRow('Text', colorCtl('text')) + edRow('Muted text', colorCtl('muted')) +
            '</div><div class="sh-ed-group">Surfaces</div><div class="sh-ed-grid">' +
            edRow('Card colour', colorCtl('surface')) + edRow('Card opacity', rangeCtl('surfaceOpacity', 0, 100, 1, true)) + edRow('Sidebar', colorCtl('nav')) + edRow('Windows and pop-ups', colorCtl('modal')) +
            edRow('Input fields', colorCtl('input')) + edRow('Ambient glow', colorCtl('ambient')) +
            '</div><div class="sh-ed-group">Interaction and icons</div><div class="sh-ed-grid">' +
            edRow('Hover highlight', colorCtl('hover')) + edRow('Icon colour', colorCtl('icon')) + edRow('Border', colorCtl('border')) + edRow('Border opacity', rangeCtl('borderOpacity', 0, 100, 1, true)) + edRow('Clock colour', colorCtl('clock')) +
            '</div><div class="sh-ed-group">Shape and type</div><div class="sh-ed-grid">' +
            edRow('Corner radius', rangeCtl('radius', 0, 32, 1, false)) + edRow('Glass blur', rangeCtl('blur', 0, 40, 1, false)) +
            edRow('Shadow', '<select data-tok="shadow" class="p10-select"><option value="">Theme default</option><option value="none">None</option><option value="soft">Soft</option><option value="strong">Strong</option></select>') +
            edRow('Font', '<select data-tok="font" class="p10-select"><option value="">Keep my font</option>' + Object.keys(window.SOS.fonts.builtin).map(function (k) { return '<option value="' + k + '">' + esc(window.SOS.fonts.builtin[k].label) + '</option>'; }).join('') + '</select>') +
            '</div><p class="sh-ed-hint">Colours you do not touch keep following the base mode. Every colour is saved with the profile and included when you export or share it.</p><div class="sh-ed-foot"><button type="button" class="p10-btn p10-btn-ghost" data-act="reset"><i class="fa-solid fa-arrow-rotate-left"></i> Reset to default</button></div></div>', 'sh-editor-sec');
        html += sectionHtml('Share & backup',
            '<div class="sh-share">' +
            '<div class="sh-share-btns"><button type="button" class="p10-btn p10-btn-ghost" data-act="export-active"><i class="fa-solid fa-file-export"></i> Export JSON file</button>' +
            '<button type="button" class="p10-btn p10-btn-ghost" data-act="copy-active"><i class="fa-regular fa-copy"></i> Copy JSON</button>' +
            '<button type="button" class="p10-btn p10-btn-ghost" data-act="import-file"><i class="fa-solid fa-file-import"></i> Import file</button>' +
            '<button type="button" class="p10-btn p10-btn-primary" data-act="share-active"><i class="fa-solid fa-share-nodes"></i> Share on the Theme Board</button><button type="button" class="p10-btn p10-btn-ghost" data-act="open-board"><i class="fa-solid fa-swatchbook"></i> Browse community themes</button><input type="file" id="sh-import-file" accept=".json,application/json" hidden></div>' +
            '<textarea id="sh-import-text" class="p10-textarea sh-import-text" rows="4" spellcheck="false" placeholder="Or paste a theme JSON here"></textarea>' +
            '<div class="sh-share-foot"><button type="button" class="p10-btn p10-btn-ghost" data-act="import-text"><i class="fa-solid fa-download"></i> Import pasted theme</button><span id="sh-import-status" class="sh-status" aria-live="polite"></span></div></div>', 'sh-share-sec');
        prepend('theme', html);

        var pg = pageEl('theme');
        pg.addEventListener('click', function (e) {
            var b = e.target.closest('[data-act]'); if (!b || !pg.contains(b)) return;
            var act = b.getAttribute('data-act'), id = b.getAttribute('data-id'), T = window.SOS.themes;
            if (act === 'apply') { ed.dirty = false; T.apply(id); toast('Theme applied: ' + (T.find(id) || {}).name); }
            else if (act === 'saveas') {
                ask('Name this theme profile', activeInfo().isUser ? activeInfo().name + ' copy' : 'My theme').then(function (n) {
                    if (!n) return; var rec = T.save(n, T.active().tokens); ed.dirty = false; renderThemeLists(); toast('Saved "' + rec.name + '"');
                });
            }
            else if (act === 'update') { var a = activeInfo(); T.save(a.name, T.active().tokens, a.id); ed.dirty = false; renderThemeLists(); toast('Profile updated'); }
            else if (act === 'rename') { var p = T.find(id); ask('Rename theme', p.name).then(function (n) { if (n) { T.rename(id, n); renderThemeLists(); } }); }
            else if (act === 'dup') { var d = T.duplicate(id); if (d) { T.apply(d.id); toast('Duplicated'); } }
            else if (act === 'delete') { var pp = T.find(id); confirmDlg('Delete the theme "' + pp.name + '"?', 'Delete').then(function (ok) { if (ok) { T.remove(id); renderThemeLists(); toast('Theme deleted'); } }); }
            else if (act === 'export') download(id);
            else if (act === 'export-active') download(activeInfo().isPreview || !activeInfo().prof ? null : activeInfo().id);
            else if (act === 'copy-active') {
                var txt = T.exportJSON(activeInfo().isPreview ? null : activeInfo().id);
                if (activeInfo().isPreview) txt = JSON.stringify({ format: 'studentos-theme', version: 1, name: activeInfo().name + ' (edited)', tokens: T.clean(T.active().tokens, false) }, null, 2);
                (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { toast('Theme JSON copied'); }, function () { toast('Could not copy', true); });
            }
            else if (act === 'import-file') $('#sh-import-file').click();
            else if (act === 'import-text') doImport($('#sh-import-text').value);
            else if (act === 'share' || act === 'share-active') {
                var sid = act === 'share' ? id : activeInfo().id;
                if (activeInfo().isPreview && act === 'share-active') { toast('Save this theme as a profile first, then share it.', true); return; }
                if (typeof window.sosShareTheme === 'function') window.sosShareTheme(sid); else toast('The Theme Board is not ready yet. Try again in a moment.', true);
            }
            else if (act === 'open-board') { if (typeof window.switchTab === 'function') window.switchTab('themes'); }
            else if (act === 'reset') { ed.dirty = false; T.apply(T.active().tokens.base === 'light' ? 'preset:light' : 'preset:dark'); toast('Theme reset'); }
        });
        $('#sh-editor').addEventListener('input', function (e) { if (e.target.type === 'color') e.target.setAttribute('data-touched', '1'); editorChanged(); });
        $('#sh-editor').addEventListener('change', function (e) { if (e.target.tagName === 'SELECT') editorChanged(); });
        $$('#sh-editor .sh-seg button').forEach(function (b) {
            b.addEventListener('click', function () {
                var base = b.getAttribute('data-base'), cur = window.SOS.themes.active().tokens;
                var t = Object.assign({}, defaultsFor(base), { accent: cur.accent }); ed.dirty = true;
                $$('#sh-editor [data-tok][type=color]').forEach(function (i) { i.removeAttribute('data-touched'); });
                window.SOS.themes.preview(t); fillEditor(t); renderThemeLists();
            });
        });
        $('#sh-import-file').addEventListener('change', function () {
            var f = this.files && this.files[0]; if (!f) return; var self = this;
            if (f.size > 40000) { setImportStatus('That file is too large to be a theme.', true); return; }
            f.text().then(function (t) { doImport(t); self.value = ''; });
        });
        document.addEventListener('sos:theme-changed', function (e) { if (ed.busy) return; if (!(e.detail && e.detail.preview)) ed.dirty = false; renderThemeLists(); if (!(e.detail && e.detail.preview)) fillEditor(window.SOS.themes.active().tokens); });
        renderThemeLists(); fillEditor(window.SOS.themes.active().tokens);
    }
    function setImportStatus(msg, err) { var s = $('#sh-import-status'); if (!s) return; s.className = 'sh-status' + (err ? ' err' : ' ok'); s.innerHTML = '<i class="fa-solid ' + (err ? 'fa-circle-exclamation' : 'fa-circle-check') + '"></i> ' + esc(msg); }
    function doImport(text) {
        try { var rec = window.SOS.themes.importJSON(text, true); setImportStatus('Imported and applied "' + rec.name + '".'); $('#sh-import-text').value = ''; ed.dirty = false; renderThemeLists(); toast('Theme imported'); }
        catch (e) { setImportStatus(e.message || 'Could not import that theme.', true); }
    }
    function download(id) {
        var T = window.SOS.themes, a = activeInfo();
        var obj = id ? T.exportObject(id) : { format: 'studentos-theme', version: 1, name: a.name + ' (edited)', tokens: T.clean(T.active().tokens, false) };
        var blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
        var url = URL.createObjectURL(blob), link = document.createElement('a');
        link.href = url; link.download = 'studentos-theme-' + String(obj.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.json';
        document.body.appendChild(link); link.click(); link.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        toast('Theme file downloaded');
    }

    /* ---------------------------------------------------------------
       FEEDBACK page banner + ABOUT page
       --------------------------------------------------------------- */
    function buildFeedbackBanner() {
        prepend('feedback', '<div class="sh-card sh-fb-banner"><div class="sh-fb-ico"><i class="fa-solid fa-lightbulb"></i></div><div class="sh-fb-txt"><b>Feedback Board</b><span>Report bugs, suggest ideas and vote on what gets built next. Everyone can see the board.</span></div>' +
            '<button type="button" class="p10-btn p10-btn-primary" id="sh-open-board"><i class="fa-solid fa-arrow-right"></i> Open the board</button></div>');
        $('#sh-open-board').addEventListener('click', function () { if (typeof window.switchTab === 'function') window.switchTab('feedback'); });
        var t = $('#sh-page-feedback .p10-section-title'); if (t && /message/i.test(t.textContent)) t.textContent = 'Send a private message';
    }
    var APA = 'Dehairs, L. (2026). Student OS: A minimalist productivity dashboard! (Version 2.0) [Computer software]. ' + REPO;
    var BIB = '@software{Dehairs_Student_OS_2026,\n  author = {Dehairs, Lars},\n  title = {{Student OS: A minimalist productivity dashboard!}},\n  url = {' + REPO + '},\n  version = {2.0},\n  year = {2026}\n}';
    function linkBtn(href, icon, title, sub) {
        return '<a class="sos-about-btn" href="' + href + '" target="_blank" rel="noopener noreferrer"><i class="' + icon + '"></i><span><b>' + title + '</b><small>' + sub + '</small></span><i class="fa-solid fa-arrow-up-right-from-square sos-about-ext"></i></a>';
    }
    function buildAbout() {
        var pg = pageEl('about'); if (!pg) return;
        var html = '<div class="sh-about-hero"><div class="sh-about-logo"><i class="fa-solid fa-graduation-cap"></i></div><div class="sh-about-hero-txt"><h3>Student OS</h3><p>A minimalist, glassmorphism-inspired productivity dashboard for students. No bloat, no ads.</p>' +
            '<div class="sh-badges"><span class="sh-badge"><i class="fa-solid fa-tag"></i> Version 2.0</span><span class="sh-badge"><i class="fa-solid fa-scale-balanced"></i> AGPL-3.0</span><span class="sh-badge"><i class="fa-brands fa-github"></i> Open source</span><span class="sh-badge"><i class="fa-solid fa-user"></i> Lars Dehairs</span></div></div></div>';
        html += '<div class="sos-about-links">' +
            linkBtn(REPO, 'fa-brands fa-github', 'Main repository', 'Source code on GitHub') +
            linkBtn(REPO + '/issues', 'fa-solid fa-bug', 'Report an issue', 'Open a GitHub issue') +
            linkBtn('https://ld-beepbeep.github.io/SCHOOL/privacy', 'fa-solid fa-shield-halved', 'Privacy Policy', 'What is stored and where') +
            linkBtn('https://ld-beepbeep.github.io/SCHOOL/changelog', 'fa-solid fa-clock-rotate-left', 'Changelog', 'What is new in each version') +
            linkBtn(LICENSE_URL, 'fa-solid fa-file-contract', 'LICENSE file', 'AGPL-3.0 in the repository') +
            '<button type="button" class="sos-about-btn" id="sh-replay-ob"><i class="fa-solid fa-circle-play"></i><span><b>Replay onboarding</b><small>Walk through the intro again</small></span></button></div>';
        html += '<div class="sos-about-sec"><h4><i class="fa-solid fa-book-open"></i> About the project</h4><p>Built by a fellow tinkerer who wanted a study tool that actually looks good, to show that productivity software does not have to be overwhelming to be powerful.</p>' +
            '<ul><li><strong>Tasks and notes</strong> in a clean, distraction-free interface.</li><li><strong>Flashcards</strong> designed around active recall.</li><li><strong>Whiteboard</strong> for diagrams, mind maps and quick sketches.</li><li><strong>Cloud sync</strong> across devices with Google, GitHub or email sign-in.</li><li><strong>Focus timer, grades, calendar</strong> and a community forum.</li></ul>' +
            '<div class="sh-chips"><span>HTML5</span><span>Tailwind CSS</span><span>Vanilla JavaScript</span><span>Firebase Auth</span><span>Firestore</span></div>' +
            '<p class="sh-note">AI models helped write parts of the code, which is always reviewed by hand.</p></div>';
        html += '<div class="sos-about-sec"><h4><i class="fa-solid fa-quote-left"></i> Cite Student OS</h4><p>Using Student OS in research or a project? Please give credit.</p>' +
            '<div class="sos-about-cite" id="sos-cite-apa">' + esc(APA) + '</div><div class="sh-copy-row"><button type="button" class="sos-about-copy" data-cite="apa"><i class="fa-regular fa-copy"></i> Copy APA</button><button type="button" class="sos-about-copy" data-cite="bibtex"><i class="fa-regular fa-copy"></i> Copy BibTeX</button></div></div>';
        html += '<div class="sos-about-sec"><h4><i class="fa-solid fa-scale-balanced"></i> Licence and branding</h4><p>Student OS is open source under the <strong>GNU Affero General Public License v3.0</strong>. If you host a public version, link to the source of your version, including any changes, as the AGPL-3.0 requires. Read the <a href="' + LICENSE_URL + '" target="_blank" rel="noopener noreferrer">LICENSE file</a>.</p>' +
            '<p>The logo and the site\'s specific UI design are personal brand assets. Forks are welcome, but please remove the original branding or clearly state that yours is a fork.</p></div>';
        html += '<div class="sos-about-sec"><h4><i class="fa-solid fa-heart"></i> Credits</h4><p><strong>OpenDyslexic</strong> by Abbie Gonzalez (SIL Open Font License 1.1), <strong>Font Awesome</strong> icons, <strong>Inter</strong> typeface, and <strong>Firebase</strong> for sign-in and sync.</p></div>';
        var wrap = document.createElement('div'); wrap.id = 'sh-about-body'; wrap.innerHTML = html;
        $$(':scope > *', pg).forEach(function (c) { if (!c.classList.contains('p10-page-title')) c.remove(); });
        pg.appendChild(wrap);
        $('#sh-replay-ob').addEventListener('click', function () { if (window.sosStartOnboarding) window.sosStartOnboarding({ replay: true }); });
        $$('[data-cite]', wrap).forEach(function (b) {
            b.addEventListener('click', function () {
                var text = b.getAttribute('data-cite') === 'bibtex' ? BIB : APA, old = b.innerHTML;
                $('#sos-cite-apa').textContent = text;
                (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { b.innerHTML = '<i class="fa-solid fa-check"></i> Copied'; }, function () { b.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Copy failed'; });
                setTimeout(function () { b.innerHTML = old; }, 1600);
            });
        });
        window.sosCopyCitation = function (kind, btn) { var b = $('[data-cite="' + (kind === 'bibtex' ? 'bibtex' : 'apa') + '"]', wrap); if (b) b.click(); };
    }

    /* ---------------------------------------------------------------
       PRIVACY page (Blur Mode + Archive), STARTUP tab, Brain Dump widget row
       --------------------------------------------------------------- */
    function buildPrivacy() {
        if (!window.SOSBlur) { setTimeout(buildPrivacy, 400); return; }
        var B = window.SOSBlur.get(), areas = window.SOSBlur.areas;
        var ex = function (v, l) { return '<option value="' + v + '">' + l + '</option>'; };
        var html = sectionHtml('Blur Mode',
            rowHtml('Blur Mode', 'Blurs sensitive areas when you study around other people. Also on the eye button in the sidebar, or press Alt+B.', toggleHtml('sh-blur-on', B.on), 'sh-blur-row') +
            rowHtml('Blur strength', 'How strongly hidden areas are blurred.', '<select id="sh-blur-strength" class="p10-select">' + ex('5', 'Light') + ex('9', 'Medium') + ex('14', 'Strong') + ex('20', 'Maximum') + '</select>') +
            rowHtml('Click to peek', 'Click a blurred area to reveal it for 8 seconds.', toggleHtml('sh-blur-reveal', B.reveal)), 'sh-blur-sec');
        html += sectionHtml('What gets blurred', Object.keys(areas).map(function (k) { return rowHtml(areas[k], '', toggleHtml('sh-blur-area-' + k, B.areas[k])); }).join('') +
            '<div class="p10-row-sub sh-pad">To hide one note, open it and use the eye button in the note toolbar.</div>', 'sh-blur-areas');
        html += sectionHtml('Archive',
            rowHtml('Archived items', '<span id="sh-arch-summary"></span>', '<button type="button" class="p10-btn p10-btn-primary" id="sh-arch-open"><i class="fa-solid fa-box-archive"></i> Open archive</button>') +
            '<div class="p10-row-sub sh-pad">Archive notes, completed tasks and whole task lists instead of deleting them. Restore them any time.</div>', 'sh-archive-sec');
        prepend('privacy', html);
        bindToggle('sh-blur-on', function (on) { window.SOSBlur.set({ on: on }, true); });
        bindToggle('sh-blur-reveal', function (on) { window.SOSBlur.set({ reveal: on }, true); });
        $('#sh-blur-strength').value = String(B.strength); $('#sh-blur-strength').addEventListener('change', function () { window.SOSBlur.set({ strength: +this.value }, true); });
        Object.keys(areas).forEach(function (k) { bindToggle('sh-blur-area-' + k, function (on) { var o = {}; o[k] = on; window.SOSBlur.set({ areas: o }, true); }); });
        var sync = function () { var b = window.SOSBlur.get(); setToggle('sh-blur-on', b.on); setToggle('sh-blur-reveal', b.reveal); Object.keys(areas).forEach(function (k) { setToggle('sh-blur-area-' + k, b.areas[k]); });
            var c = window.SOSArchive ? window.SOSArchive.counts() : { notes: 0, tasks: 0, lists: 0 }; $('#sh-arch-summary').textContent = c.notes + ' notes, ' + c.tasks + ' tasks, ' + c.lists + ' lists'; };
        document.addEventListener('sos:blur-changed', sync); document.addEventListener('sos:settings-page', function (e) { if (e.detail && e.detail.id === 'privacy') sync(); });
        $('#sh-arch-open').addEventListener('click', function () { if (window.sosOpenArchive) window.sosOpenArchive(); }); sync();
    }
    function tabChoices() {
        var out = [], seen = {};
        $$('body > nav .nav-btn[id^="btn-"]').forEach(function (b) {
            var id = b.id.slice(4); if (id === 'blur' || seen[id]) return; seen[id] = 1;
            var lbl = b.getAttribute('data-tooltip') || id.charAt(0).toUpperCase() + id.slice(1); out.push([id, lbl]);
        });
        if (!seen.settings) out.push(['settings', 'Settings']);
        return out;
    }
    function buildStartup() {
        var sec = getSection('dashboard', 'Startup'); if (!sec || $('#sh-startup-select')) return;
        var cur = (window.DB && window.DB.get('os_startup_tab', 'dashboard')) || 'dashboard';
        var opts = tabChoices(); if (!opts.some(function (o) { return o[0] === cur; })) opts.push([cur, cur]);
        var row = document.createElement('div'); row.innerHTML = rowHtml('Startup tab', 'The tab Student OS opens on. Any tab in your sidebar can be chosen.', '<select id="sh-startup-select" class="p10-select">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '">' + esc(o[1]) + '</option>'; }).join('') + '</select>');
        sec.appendChild(row.firstChild); var sel = $('#sh-startup-select'); sel.value = cur;
        sel.addEventListener('change', function () { try { window.DB.set('os_startup_tab', sel.value); } catch (e) {} try { localStorage.setItem('os_startup_tab', JSON.stringify(sel.value)); } catch (e) {} toast('Opens on ' + sel.options[sel.selectedIndex].text + ' next time'); });
    }
    function buildWidgetRows() {
        var rows = $$('#sh-page-widgets .p10-row'), q = rows.filter(function (r) { return /Quick Links/.test(r.textContent); })[0];
        if (!q || $('#p10-wt-braindump')) return; var sec = q.parentElement;   /* same container as the other widget rows */
        var vis = true; try { var wc = window.DB.get('os_widgets', {}); vis = !(wc && wc.braindump && wc.braindump.visible === false); } catch (e) {}
        var row = document.createElement('div');
        row.innerHTML = '<div class="p10-row"><div><div class="p10-row-lbl">Brain Dump</div><div class="p10-row-sub">Quick capture box with an inbox</div></div><div id="p10-wt-braindump" class="p10-toggle' + (vis ? ' on' : '') + '" onclick="_p10toggleWidget(\'braindump\', this)"></div></div>';
        sec.appendChild(row.firstChild);
    }

    /* put a page's blocks in a chosen order (keys are a CSS selector or a section title) */
    function reorder(pageId, keys) {
        var pg = pageEl(pageId); if (!pg) return;
        keys.forEach(function (k) {
            var el = k.charAt(0) === '.' ? pg.querySelector(':scope > ' + k) : $$(':scope > .p10-section', pg).filter(function (x) { return x.getAttribute('data-sh-sec') === k; })[0];
            if (el) pg.appendChild(el);
        });
    }

    /* ---------------------------------------------------------------
       Boot
       --------------------------------------------------------------- */
    function ready() {
        return !!(window.SOS && document.getElementById('view-settings') && document.getElementById('p10-stab-sidebar') && document.getElementById('p10-stab-content') &&
                  document.getElementById('p10-page-personalise') && document.getElementById('p10-page-visual') && document.getElementById('p10-page-about') && document.getElementById('p10-page-feedback'));
    }
    function build() {
        if (built) return; built = true;
        if (!buildShell()) { built = false; return; }
        organize();
        buildTheme(); buildTypography(); buildAccessibility(); buildFeedbackBanner(); buildAbout();
        organize();
        buildPrivacy(); buildStartup(); buildWidgetRows();
        reorder('theme', ['.sh-banner', 'Light or dark', 'Presets', 'My theme profiles', 'Accent & colours', 'Customise', 'Share & backup']);
        reorder('dashboard', ['Greeting & clock', 'Startup', 'Focus']);
        installSwitcher();
        go('profile');
        /* late-arriving sections from other scripts: sweep for a while */
        var tries = 0, iv = setInterval(function () { organize(); if (++tries > 40) clearInterval(iv); }, 500);
        var mo = new MutationObserver(function () { clearTimeout(mo._t); mo._t = setTimeout(organize, 150); });
        mo.observe(document.getElementById('p10-stab-content'), { childList: true, subtree: false });
        window.SettingsHub = { go: go, search: function (q) { searchEl.value = q; runSearch(q); }, index: buildIndex, organize: organize };
        document.dispatchEvent(new CustomEvent('sos:settings-ready'));
    }
    (function wait(n) { if (ready()) { setTimeout(build, 400); return; } if (n < 300) setTimeout(function () { wait(n + 1); }, 150); })(0);
})();
