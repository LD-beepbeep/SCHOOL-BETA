/* ================================================================
   StudentOS: workspace-tools.js
   Brain Dump inbox widget, task-list controls, task reminders,
   Archive, Blur Mode and the offline / guest status badge.
   Works on top of window.sosData (bridge in script.js) and DB.
   ================================================================ */
(function () {
    'use strict';

    function $(s, r) { return (r || document).querySelector(s); }
    function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function dbGet(k, d) { try { if (window.DB) { var v = window.DB.get(k, undefined); if (v !== undefined && v !== null) return v; } } catch (e) {} return d; }
    function dbSet(k, v) { try { if (window.DB) window.DB.set(k, v); } catch (e) {} }
    function lsGet(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
    function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
    function toast(msg, err) {
        var t = document.createElement('div'); t.className = 'sh-toast' + (err ? ' err' : '');
        t.innerHTML = '<i class="fa-solid ' + (err ? 'fa-circle-exclamation' : 'fa-circle-check') + '"></i> ' + esc(msg);
        document.body.appendChild(t); requestAnimationFrame(function () { t.classList.add('show'); });
        setTimeout(function () { t.classList.remove('show'); setTimeout(function () { t.remove(); }, 300); }, 2800);
    }
    function ask(msg, def) { return typeof window.p67_prompt === 'function' ? window.p67_prompt(msg, '', def || '') : Promise.resolve(null); }
    function sure(msg, label) { return typeof window.p67_confirm === 'function' ? window.p67_confirm(msg, label || 'Confirm', true) : Promise.resolve(false); }
    function ago(ts) {
        var s = Math.floor((Date.now() - ts) / 1000);
        if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago';
        if (s < 2592000) return Math.floor(s / 86400) + ' d ago'; return new Date(ts).toLocaleDateString();
    }
    function data() { return window.sosData; }

    /* small modal (shares the .fb-modal styles from settings-hub.css) */
    function modal(html, onMount, wide) {
        var ov = document.createElement('div'); ov.className = 'fb-modal-ov';
        ov.innerHTML = '<div class="fb-modal' + (wide ? ' wide' : '') + '" role="dialog" aria-modal="true">' + html + '</div>';
        document.body.appendChild(ov);
        function close() { ov.classList.add('out'); setTimeout(function () { ov.remove(); }, 200); document.removeEventListener('keydown', onKey, true); }
        function onKey(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } }
        document.addEventListener('keydown', onKey, true);
        ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); });
        ov.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) close(); });
        requestAnimationFrame(function () { ov.classList.add('in'); });
        if (onMount) onMount(ov, close);
        return { el: ov, close: close };
    }

    /* ================================================================
       ARCHIVE  (os_archive = { notes:[], tasks:[], lists:[] })
       ================================================================ */
    function arch() { var a = dbGet('os_archive', null); if (!a || typeof a !== 'object') a = {}; ['notes', 'tasks', 'lists'].forEach(function (k) { if (!Array.isArray(a[k])) a[k] = []; }); return a; }
    function saveArch(a) { dbSet('os_archive', a); updateArchiveBadges(); }
    function archiveCounts() { var a = arch(); return { notes: a.notes.length, tasks: a.tasks.length, lists: a.lists.length, total: a.notes.length + a.tasks.length + a.lists.length }; }

    function archiveNote(id) {
        var d = data(); if (!d) return false;
        var n = d.notes().filter(function (x) { return x.id === id; })[0]; if (!n) return false;
        var a = arch(); a.notes.unshift({ note: JSON.parse(JSON.stringify(n)), archivedAt: Date.now() }); saveArch(a);
        d.removeNote(id); toast('Note archived'); return true;
    }
    function archiveTask(id) {
        var d = data(); if (!d) return false;
        var t = d.tasks().filter(function (x) { return x.id === id; })[0]; if (!t) return false;
        var a = arch(); a.tasks.unshift({ task: JSON.parse(JSON.stringify(t)), list: d.listOf(t), archivedAt: Date.now() }); saveArch(a);
        d.removeTasks(function (x) { return x.id === id; }); cancelReminder(id); return true;
    }
    function archiveCompleted() {
        var d = data(); if (!d) return 0;
        var list = d.activeList(), done = d.tasks().filter(function (t) { return t.done && d.listOf(t) === list; });
        if (!done.length) { toast('No completed tasks in "' + list + '"', true); return 0; }
        var a = arch(); done.forEach(function (t) { a.tasks.unshift({ task: JSON.parse(JSON.stringify(t)), list: list, archivedAt: Date.now() }); }); saveArch(a);
        d.removeTasks(function (t) { return t.done && d.listOf(t) === list; });
        toast(done.length + ' completed task' + (done.length > 1 ? 's' : '') + ' archived'); return done.length;
    }
    function archiveList(name) {
        var d = data(); if (!d) return false;
        var tasks = d.tasks().filter(function (t) { return d.listOf(t) === name; });
        var a = arch(); a.lists.unshift({ name: name, tasks: JSON.parse(JSON.stringify(tasks)), archivedAt: Date.now() }); saveArch(a);
        if (d.lists().length > 1) window.removeTaskList(name, false);
        else { d.removeTasks(function (t) { return d.listOf(t) === name; }); }
        toast('List "' + name + '" archived'); return true;
    }
    function restore(kind, idx) {
        var d = data(), a = arch(); if (!d || !a[kind] || !a[kind][idx]) return;
        var it = a[kind][idx];
        if (kind === 'notes') { d.addNoteObj(it.note); }
        else if (kind === 'tasks') { var list = d.ensureList(it.list || d.lists()[0]); it.task.listId = list; d.addTaskObj(it.task); }
        else { var nm = d.ensureList(it.name); (it.tasks || []).forEach(function (t) { t.listId = nm; d.tasks().push(t); }); d.saveTasks(); window.setActiveTaskList(nm); }
        a[kind].splice(idx, 1); saveArch(a); toast('Restored'); renderArchive();
    }
    function purge(kind, idx) { var a = arch(); if (!a[kind] || !a[kind][idx]) return; a[kind].splice(idx, 1); saveArch(a); renderArchive(); }
    function updateArchiveBadges() { var c = archiveCounts(); $$('.sos-archive-count').forEach(function (b) { b.textContent = c.total; b.hidden = !c.total; }); }

    var archTab = 'notes', archOv = null;
    function renderArchive() {
        if (!archOv || !archOv.el.isConnected) return;
        var a = arch(), box = $('#sos-arch-body', archOv.el), c = archiveCounts();
        $$('[data-arch-tab]', archOv.el).forEach(function (b) { var k = b.getAttribute('data-arch-tab'); b.classList.toggle('active', k === archTab); $('span', b).textContent = c[k]; });
        var items = a[archTab];
        if (!items.length) { box.innerHTML = '<div class="fb-empty"><i class="fa-solid fa-box-open"></i><b>Nothing archived here</b><span>' + ({ notes: 'Archive a note from the note toolbar.', tasks: 'Completed tasks can be archived from the Tasks page.', lists: 'Archive a whole list from the list menu on the Tasks page.' })[archTab] + '</span></div>'; return; }
        box.innerHTML = items.map(function (it, i) {
            var title, sub;
            if (archTab === 'notes') { title = it.note.title || 'Untitled note'; sub = String(it.note.body || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 110); }
            else if (archTab === 'tasks') { title = it.task.text; sub = 'From "' + (it.list || 'a list') + '"' + (it.task.done ? ' (completed)' : ''); }
            else { title = it.name; sub = (it.tasks || []).length + ' task' + ((it.tasks || []).length === 1 ? '' : 's'); }
            return '<div class="sos-arch-row"><div class="sos-arch-txt"><b>' + esc(title) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '<em>Archived ' + ago(it.archivedAt) + '</em></div>' +
                '<div class="sos-arch-btns"><button type="button" class="p10-btn p10-btn-ghost" data-restore="' + i + '"><i class="fa-solid fa-rotate-left"></i> Restore</button><button type="button" class="p10-btn p10-btn-ghost danger" data-purge="' + i + '" title="Delete forever"><i class="fa-solid fa-trash"></i></button></div></div>';
        }).join('');
    }
    function openArchive(tab) {
        if (tab) archTab = tab;
        archOv = modal('<h3><i class="fa-solid fa-box-archive"></i> Archive</h3><p class="fb-modal-sub">Archived items are kept out of your way but not deleted. Restore them any time.</p>' +
            '<div class="fb-chips sos-arch-tabs">' + ['notes', 'tasks', 'lists'].map(function (k) { return '<button type="button" class="fb-chip" data-arch-tab="' + k + '">' + ({ notes: 'Notes', tasks: 'Tasks', lists: 'Task lists' })[k] + ' <span>0</span></button>'; }).join('') + '</div>' +
            '<div id="sos-arch-body" class="sos-arch-body"></div><div class="fb-modal-acts"><button type="button" class="p10-btn p10-btn-ghost" data-close>Close</button></div>',
            function (ov) {
                ov.addEventListener('click', function (e) {
                    var t = e.target.closest('[data-arch-tab]'); if (t) { archTab = t.getAttribute('data-arch-tab'); renderArchive(); return; }
                    var r = e.target.closest('[data-restore]'); if (r) { restore(archTab, +r.getAttribute('data-restore')); return; }
                    var p = e.target.closest('[data-purge]'); if (p) { var i = +p.getAttribute('data-purge'); sure('Delete this item forever? This cannot be undone.', 'Delete').then(function (ok) { if (ok) purge(archTab, i); }); }
                });
            }, true);
        renderArchive();
    }
    window.sosArchiveCurrentNote = function () { var d = data(); if (d) archiveNote(d.activeNoteId()); };
    window.sosArchiveTask = archiveTask;
    window.sosOpenArchive = openArchive;
    window.SOSArchive = { counts: archiveCounts, note: archiveNote, task: archiveTask, completed: archiveCompleted, list: archiveList, open: openArchive, data: arch };

    /* ================================================================
       TASK LISTS UI
       ================================================================ */
    function initTaskUi() {
        var bar = $('#task-list-bar');
        if (bar && !bar._sos) {
            bar._sos = true;
            bar.addEventListener('click', function (e) {
                var chip = e.target.closest('[data-list]'); if (chip) { window.setActiveTaskList(chip.getAttribute('data-list')); return; }
                var act = e.target.closest('[data-list-act]'); if (!act) return;
                if (act.getAttribute('data-list-act') === 'new') {
                    ask('Name your new list (for example Hobbies)', '').then(function (n) {
                        if (n == null) return; if (!n.trim()) return;
                        if (!window.addTaskList(n)) toast('That name is empty or already used', true);
                    });
                } else listMenu();
            });
        }
        var head = $('#view-tasks .flex.gap-2.items-center');
        if (head && !$('#sos-task-archive-btn')) {
            var b = document.createElement('button'); b.type = 'button'; b.id = 'sos-task-archive-btn'; b.className = 'sos-head-btn';
            b.innerHTML = '<i class="fa-solid fa-box-archive"></i> Archive <span class="sos-archive-count" hidden>0</span>'; b.addEventListener('click', function () { openArchive('tasks'); });
            var b2 = document.createElement('button'); b2.type = 'button'; b2.id = 'sos-task-archive-done'; b2.className = 'sos-head-btn'; b2.title = 'Move completed tasks in this list to the archive';
            b2.innerHTML = '<i class="fa-solid fa-check-double"></i> Archive done'; b2.addEventListener('click', archiveCompleted);
            head.insertBefore(b2, head.firstChild); head.insertBefore(b, head.firstChild);
        }
        var nh = $('#note-archive-btn'); if (nh && !$('#sos-notes-archive-open')) {
            var nb = document.createElement('button'); nb.type = 'button'; nb.id = 'sos-notes-archive-open'; nb.className = 'nt-btn'; nb.title = 'Open the archive';
            nb.innerHTML = '<i class="fa-solid fa-boxes-stacked text-xs"></i>'; nb.addEventListener('click', function () { openArchive('notes'); }); nh.parentNode.insertBefore(nb, nh.nextSibling);
        }
        updateArchiveBadges();
    }
    function listMenu() {
        var d = data(), name = d.activeList(), n = d.tasks().filter(function (t) { return d.listOf(t) === name; }).length, only = d.lists().length < 2;
        modal('<h3><i class="fa-solid fa-list-check"></i> ' + esc(name) + '</h3><p class="fb-modal-sub">' + n + ' task' + (n === 1 ? '' : 's') + ' in this list.</p>' +
            '<div class="sos-menu"><button type="button" data-m="rename"><i class="fa-solid fa-pen"></i> Rename list</button><button type="button" data-m="archive"><i class="fa-solid fa-box-archive"></i> Archive list' + (only ? ' (keeps an empty list)' : '') + '</button>' +
            '<button type="button" data-m="delete" class="danger"' + (only ? ' disabled title="You need at least one list"' : '') + '><i class="fa-solid fa-trash"></i> Delete list and its tasks</button></div>' +
            '<div class="fb-modal-acts"><button type="button" class="p10-btn p10-btn-ghost" data-close>Close</button></div>',
            function (ov, close) {
                ov.addEventListener('click', function (e) {
                    var b = e.target.closest('[data-m]'); if (!b || b.disabled) return; var m = b.getAttribute('data-m'); close();
                    if (m === 'rename') ask('Rename list', name).then(function (v) { if (v && !window.renameTaskList(name, v)) toast('That name is empty or already used', true); });
                    else if (m === 'archive') archiveList(name);
                    else sure('Delete "' + name + '" and its ' + n + ' task' + (n === 1 ? '' : 's') + '? This cannot be undone. (Archive it instead to keep them.)', 'Delete').then(function (ok) { if (ok) window.removeTaskList(name, false); });
                });
            });
    }

    /* ================================================================
       TASK REMINDERS
       ================================================================ */
    var remindTimer = null, fired = {};
    function swPost(msg) { try { if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage(msg); } catch (e) {} }
    function cancelReminder(id) { swPost({ type: 'CANCEL', id: 'task-' + id }); }
    function notifySystem(title, body, tag) {
        try {
            if (!('Notification' in window) || Notification.permission !== 'granted') return;
            var opts = { body: body, tag: tag, icon: './icon.png', badge: './icon.png', data: { url: './?tab=tasks' } };
            if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
                navigator.serviceWorker.getRegistration().then(function (reg) { if (reg && reg.showNotification) reg.showNotification(title, opts); else new Notification(title, opts); });
            } else new Notification(title, opts);
        } catch (e) {}
    }
    function showReminderCard(t, missed) {
        var el = document.createElement('div'); el.className = 'sos-remind';
        el.innerHTML = '<div class="sos-remind-ico"><i class="fa-solid fa-bell"></i></div><div class="sos-remind-txt"><b>' + (missed ? 'Missed reminder' : 'Reminder') + '</b><span>' + esc(t.text) + '</span></div>' +
            '<div class="sos-remind-btns"><button type="button" data-r="snooze">Snooze 10 min</button><button type="button" data-r="done" class="pri">Done</button><button type="button" data-r="x" aria-label="Dismiss"><i class="fa-solid fa-xmark"></i></button></div>';
        document.body.appendChild(el); requestAnimationFrame(function () { el.classList.add('show'); });
        var gone = function () { el.classList.remove('show'); setTimeout(function () { el.remove(); }, 250); };
        el.addEventListener('click', function (e) {
            var b = e.target.closest('[data-r]'); if (!b) return; var r = b.getAttribute('data-r'), d = data();
            if (r === 'snooze') { t.remindAt = Date.now() + 10 * 60000; t.reminded = false; d.saveTasks(); toast('Snoozed for 10 minutes'); }
            else if (r === 'done') { t.done = true; d.saveTasks(); }
            gone();
        });
        setTimeout(gone, 45000);
    }
    function scanReminders() {
        var d = data(); if (!d) return; var now = Date.now(), changed = false;
        d.tasks().forEach(function (t) {
            if (!t.remindAt || t.reminded || t.done) return;
            if (t.remindAt <= now && !fired[t.id + ':' + t.remindAt]) {
                fired[t.id + ':' + t.remindAt] = 1; t.reminded = true; changed = true;
                var missed = now - t.remindAt > 5 * 60000;
                showReminderCard(t, missed); notifySystem(missed ? 'Missed reminder' : 'Task reminder', t.text, 'task-' + t.id);
            } else if (t.remindAt - now < 24 * 3600000) swPost({ type: 'SCHEDULE', id: 'task-' + t.id, title: 'Task reminder', body: t.text, fireAt: t.remindAt, url: './?tab=tasks' });
        });
        if (changed) d.saveTasks();
        maybeAskPermission();
    }
    var asked = false;
    function maybeAskPermission() {
        if (asked || !('Notification' in window) || Notification.permission !== 'default') return;
        var d = data(); if (!d || !d.tasks().some(function (t) { return t.remindAt && !t.reminded && !t.done; })) return;
        asked = true;
        var el = document.createElement('div'); el.className = 'sos-remind show perm';
        el.innerHTML = '<div class="sos-remind-ico"><i class="fa-solid fa-bell"></i></div><div class="sos-remind-txt"><b>Allow notifications?</b><span>So reminders reach you even when this tab is in the background.</span></div><div class="sos-remind-btns"><button type="button" data-r="no">Not now</button><button type="button" data-r="yes" class="pri">Allow</button></div>';
        document.body.appendChild(el);
        el.addEventListener('click', function (e) {
            var b = e.target.closest('[data-r]'); if (!b) return;
            if (b.getAttribute('data-r') === 'yes') Notification.requestPermission().then(function (p) { dbSet('os_notif_tasks', p === 'granted'); });
            el.classList.remove('show'); setTimeout(function () { el.remove(); }, 250);
        });
    }
    window.SOSReminders = { scan: scanReminders, cancel: cancelReminder };

    /* ================================================================
       BRAIN DUMP (standard widget) + INBOX
       ================================================================ */
    function inbox() { var a = dbGet('os_inbox', []); return Array.isArray(a) ? a : []; }
    function saveInbox(a) { dbSet('os_inbox', a); updateInboxCount(); }
    function updateInboxCount() { var c = $('#bd-inbox-count'); if (c) c.textContent = inbox().length; }
    function initBrainDump() {
        var ta = $('#bd-text'); if (!ta || ta._sos) return; ta._sos = true;
        var old = lsGet('sos_bd_draft', null);
        if (old === null) { try { old = localStorage.getItem('p68_bd_draft') || localStorage.getItem('p67_bd_draft') || ''; } catch (e) { old = ''; } }
        ta.value = dbGet('os_bd_draft', old || '');
        var words = function () { var n = (ta.value.trim().match(/\S+/g) || []).length; $('#bd-words').textContent = n + ' word' + (n === 1 ? '' : 's'); };
        var t = null;
        ta.addEventListener('input', function () { words(); clearTimeout(t); t = setTimeout(function () { lsSet('sos_bd_draft', ta.value); dbSet('os_bd_draft', ta.value); }, 400); });
        words(); updateInboxCount();
        $('#bd-sort-later').addEventListener('click', function () {
            var v = ta.value.trim();
            if (!v) { ta.classList.add('shake'); setTimeout(function () { ta.classList.remove('shake'); }, 400); ta.focus(); return; }
            var a = inbox(); a.unshift({ id: Date.now(), text: v, at: Date.now() }); saveInbox(a);
            ta.value = ''; lsSet('sos_bd_draft', ''); dbSet('os_bd_draft', ''); words(); toast('Saved to your inbox. Sort it later.');
        });
        $('#bd-inbox-btn').addEventListener('click', openInbox);
    }
    function openInbox() {
        var ov = modal('<h3><i class="fa-solid fa-inbox"></i> Brain Dump inbox</h3><p class="fb-modal-sub">Everything you captured. Turn each item into a task or a note when you are ready.</p><div id="sos-inbox-body" class="sos-arch-body"></div><div class="fb-modal-acts"><button type="button" class="p10-btn p10-btn-ghost" data-close>Close</button></div>', function (o) {
            o.addEventListener('click', function (e) {
                var b = e.target.closest('[data-ib]'); if (!b) return; var id = +b.getAttribute('data-id'), act = b.getAttribute('data-ib'), a = inbox(), it = a.filter(function (x) { return x.id === id; })[0]; if (!it) return;
                var d = data();
                if (act === 'task') {
                    var line = it.text.split('\n')[0].slice(0, 140); d.addTaskObj({ id: Date.now(), text: line, priority: 'low', date: '', done: false, listId: d.activeList() }); toast('Added to "' + d.activeList() + '"');
                } else if (act === 'note') {
                    var lines = it.text.split('\n'); d.addNoteObj({ id: Date.now(), title: lines[0].slice(0, 60), body: esc(it.text).replace(/\n/g, '<br>') }); toast('Saved as a note');
                }
                saveInbox(a.filter(function (x) { return x.id !== id; })); render();
            });
        });
        function render() {
            var box = $('#sos-inbox-body', ov.el), a = inbox();
            if (!a.length) { box.innerHTML = '<div class="fb-empty"><i class="fa-solid fa-inbox"></i><b>Your inbox is empty</b><span>Type in the Brain Dump widget and press Sort Later.</span></div>'; return; }
            box.innerHTML = a.map(function (it) {
                return '<div class="sos-arch-row"><div class="sos-arch-txt"><b class="sos-pre">' + esc(it.text.slice(0, 240)) + (it.text.length > 240 ? '...' : '') + '</b><em>' + ago(it.at) + '</em></div>' +
                    '<div class="sos-arch-btns"><button type="button" class="p10-btn p10-btn-ghost" data-ib="task" data-id="' + it.id + '"><i class="fa-solid fa-list-check"></i> Task</button><button type="button" class="p10-btn p10-btn-ghost" data-ib="note" data-id="' + it.id + '"><i class="fa-solid fa-note-sticky"></i> Note</button><button type="button" class="p10-btn p10-btn-ghost danger" data-ib="del" data-id="' + it.id + '" title="Delete"><i class="fa-solid fa-trash"></i></button></div></div>';
            }).join('');
        }
        render();
    }
    /* the old Brain Dump was injected by script; remove those leftovers so only the real widget remains */
    function removeLegacyBrainDump() {
        ['widget-brain-dump', 'p67-brain-dump', 'p69-bd-settings-row'].forEach(function (id) { var e = document.getElementById(id); if (e) e.remove(); });
    }

    /* ================================================================
       BLUR MODE
       ================================================================ */
    var BLUR_AREAS = { grades: 'Grades', exams: 'Exams and countdowns', notes: 'Notes marked as sensitive', quicknote: 'Quick Note and Brain Dump', calendar: 'Calendar events', profile: 'My name and avatar' };
    var blur = { on: false, areas: { grades: true, exams: true, notes: true, quicknote: true, calendar: false, profile: false }, strength: 9, reveal: true };
    function loadBlur() {
        var saved = dbGet('os_blur_cfg', null) || lsGet('sos_blur_cfg', null);
        if (saved && typeof saved === 'object') { blur.on = !!saved.on; blur.strength = +saved.strength || 9; blur.reveal = saved.reveal !== false; blur.areas = Object.assign({}, blur.areas, saved.areas || {}); }
    }
    function saveBlur() { lsSet('sos_blur_cfg', blur); dbSet('os_blur_cfg', blur); }
    function applyBlur() {
        var h = document.documentElement;
        h.classList.toggle('sos-blur', blur.on);
        Object.keys(BLUR_AREAS).forEach(function (k) { h.classList.toggle('sos-bl-' + k, !!blur.areas[k]); });
        h.style.setProperty('--sos-blur-px', blur.strength + 'px');
        var b = $('#btn-blur'); if (b) { b.classList.toggle('active', blur.on); b.setAttribute('aria-pressed', blur.on ? 'true' : 'false'); b.setAttribute('data-tooltip', blur.on ? 'Blur Mode is ON (click to turn off)' : 'Blur Mode'); }
        if (!blur.on) $$('.sos-revealed').forEach(function (e) { e.classList.remove('sos-revealed'); });
        markNotes(); updateNoteButton();
    }
    function setBlur(p, quiet) {
        if ('on' in p) blur.on = !!p.on; if ('strength' in p) blur.strength = Math.max(3, Math.min(20, +p.strength || 9)); if ('reveal' in p) blur.reveal = !!p.reveal;
        if (p.areas) blur.areas = Object.assign({}, blur.areas, p.areas);
        saveBlur(); applyBlur(); document.dispatchEvent(new CustomEvent('sos:blur-changed', { detail: { blur: blur } }));
        if (!quiet && 'on' in p) toast(blur.on ? 'Blur Mode on. Sensitive areas are hidden.' : 'Blur Mode off');
    }
    window.sosToggleBlurMode = function () { setBlur({ on: !blur.on }); };
    function noteIdFromEl(el) { var m = (el.getAttribute('onclick') || '').match(/loadNote\((\d+)\)/); return m ? +m[1] : null; }
    function markNotes() {
        var d = data(); if (!d) return; var sens = {}; d.notes().forEach(function (n) { if (n.sensitive) sens[n.id] = 1; });
        $$('#notes-sidebar [onclick*="loadNote("]').forEach(function (el) { var id = noteIdFromEl(el); el.classList.toggle('sos-sensitive', !!(id && sens[id])); });
        var an = d.notes().filter(function (n) { return n.id === d.activeNoteId(); })[0], wrap = $('#note-editor') && $('#note-editor').parentElement;
        $$('#note-editor, #note-title').forEach(function (e) { e.classList.toggle('sos-sensitive', !!(an && an.sensitive)); });
        void wrap;
    }
    function updateNoteButton() {
        var b = $('#note-sensitive-btn'), d = data(); if (!b || !d) return;
        var an = d.notes().filter(function (n) { return n.id === d.activeNoteId(); })[0], on = !!(an && an.sensitive);
        b.classList.toggle('active', on); b.title = on ? 'This note is hidden in Blur Mode (click to show it)' : 'Hide this note in Blur Mode';
    }
    window.sosToggleNoteSensitive = function () {
        var d = data(); if (!d) return; var an = d.notes().filter(function (n) { return n.id === d.activeNoteId(); })[0]; if (!an) return;
        an.sensitive = !an.sensitive; dbSet('os_notes', d.notes()); markNotes(); updateNoteButton();
        toast(an.sensitive ? 'This note will be blurred in Blur Mode' : 'This note is no longer blurred');
    };
    /* click a blurred area to peek; it blurs again after a few seconds */
    document.addEventListener('click', function (e) {
        if (!blur.on || !blur.reveal) return;
        var el = e.target.closest && e.target.closest('.sos-sensitive, #view-grades, #widget-grades, #widget-exams, #widget-quicknote, #widget-braindump, #view-calendar, #profile-display, #greeting-name');
        if (!el) return;
        var h = document.documentElement, area = null;
        if (el.matches('#view-grades,#widget-grades') && h.classList.contains('sos-bl-grades')) area = el;
        else if (el.matches('#widget-exams') && h.classList.contains('sos-bl-exams')) area = el;
        else if (el.matches('#widget-quicknote,#widget-braindump') && h.classList.contains('sos-bl-quicknote')) area = el;
        else if (el.matches('#view-calendar') && h.classList.contains('sos-bl-calendar')) area = el;
        else if (el.matches('.sos-sensitive') && h.classList.contains('sos-bl-notes')) area = el;
        else if (el.matches('#profile-display,#greeting-name') && h.classList.contains('sos-bl-profile')) area = el;
        if (!area || area.classList.contains('sos-revealed')) return;
        e.preventDefault(); e.stopPropagation();
        area.classList.add('sos-revealed'); setTimeout(function () { area.classList.remove('sos-revealed'); }, 8000);
    }, true);
    document.addEventListener('keydown', function (e) { if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'b' || e.key === 'B') && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '') && !(e.target || {}).isContentEditable) { e.preventDefault(); window.sosToggleBlurMode(); } });
    window.SOSBlur = { get: function () { return JSON.parse(JSON.stringify(blur)); }, set: setBlur, areas: BLUR_AREAS };

    /* ================================================================
       OFFLINE / GUEST STATUS BADGE
       ================================================================ */
    var netBack = null;
    function netState() {
        var signedIn = typeof window.sosIsSignedIn === 'function' ? window.sosIsSignedIn() : true;
        if (navigator.onLine === false) return 'offline';
        if (!signedIn) { var lo = $('#login-overlay'); if (lo && !lo.classList.contains('hidden')) return 'none'; return 'guest'; }
        return netBack ? 'back' : 'none';
    }
    function renderNet() {
        var b = $('#sos-net-badge');
        if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'sos-net-badge'; b.className = 'sos-net'; document.body.appendChild(b);
            b.addEventListener('click', function () { var s = b.getAttribute('data-state'); toast(({ offline: 'You are offline. Everything is saved on this device and will sync when you reconnect.', guest: 'Guest mode: your data is saved only in this browser. Sign in from Settings to sync it.', back: 'Back online. Your changes are syncing.' })[s] || '', false); }); }
        var s = netState(); b.setAttribute('data-state', s); b.hidden = s === 'none';
        b.innerHTML = ({ offline: '<i class="fa-solid fa-wifi-slash"></i><span>Offline</span><small>saved on this device</small>', guest: '<i class="fa-solid fa-cloud-slash"></i><span>Guest mode</span><small>not synced</small>', back: '<i class="fa-solid fa-cloud-arrow-up"></i><span>Back online</span><small>syncing</small>' })[s] || '';
        b.setAttribute('aria-label', ({ offline: 'You are offline. Changes are saved on this device only.', guest: 'Guest mode. Data is not synced to the cloud.', back: 'Back online, syncing.' })[s] || '');
        document.documentElement.classList.toggle('sos-offline', s === 'offline');
    }
    window.addEventListener('offline', function () { netBack = null; renderNet(); });
    window.addEventListener('online', function () { netBack = true; renderNet(); setTimeout(function () { netBack = null; renderNet(); }, 4000); });

    /* ================================================================
       boot
       ================================================================ */
    var startAt = Date.now(), userActed = false, startupDone = false;
    ['pointerdown', 'keydown'].forEach(function (ev) { window.addEventListener(ev, function () { userActed = true; }, { capture: true, once: true }); });
    function applyStartupTab() {
        if (startupDone || userActed || Date.now() - startAt > 10000) return;
        if (typeof window.sosIsSignedIn === 'function' && !window.sosIsSignedIn() && !document.getElementById('login-overlay').classList.contains('hidden')) return;
        var tab = dbGet('os_startup_tab', 'dashboard'); startupDone = true;
        var dash = document.getElementById('view-dashboard'); if (!tab || tab === 'dashboard' || !dash || dash.classList.contains('hidden')) return;
        if (document.getElementById('sos-onboarding')) { startupDone = false; return; }
        if (typeof window.switchTab === 'function') window.switchTab(tab);
    }
    /* ================================================================
       CALCULATOR: tag the view with its mode so CSS can size each mode properly
       ================================================================ */
    function syncCalcMode() {
        var v = $('#view-calc'); if (!v) return;
        var vis = function (id) { var e = document.getElementById(id); return !!e && getComputedStyle(e).display !== 'none' && e.offsetParent !== null; };
        var mode = vis('p69-ggb-pane') ? 'graph' : (vis('p69-grid-sci') ? 'sci' : 'basic');
        var ex = document.getElementById('p69-expr'), blk = ex && ex.closest('.p69-calc-wrap > *'); if (blk) blk.classList.add('sos-calc-display');
        if (v.getAttribute('data-calc-mode') !== mode) v.setAttribute('data-calc-mode', mode);
    }
    function watchCalc() {
        var v = $('#view-calc'); if (!v || v._sosCalc) return; v._sosCalc = true;
        new MutationObserver(function () { clearTimeout(watchCalc._t); watchCalc._t = setTimeout(syncCalcMode, 30); }).observe(v, { attributes: true, subtree: true, attributeFilter: ['style', 'class'] });
        syncCalcMode();
    }
    function refreshBrainDump() {   /* cloud data may arrive after the first boot: re-read the inbox count and an empty draft */
        updateInboxCount(); var ta = $('#bd-text');
        if (ta && !ta.value && document.activeElement !== ta) { var d = dbGet('os_bd_draft', ''); if (d) { ta.value = d; ta.dispatchEvent(new Event('input')); } }
    }
    function boot() {
        watchCalc();
        applyStartupTab();
        loadBlur(); applyBlur(); initTaskUi(); initBrainDump(); refreshBrainDump(); removeLegacyBrainDump(); renderNet(); updateArchiveBadges(); scanReminders();
    }
    function watch() {
        var mo = new MutationObserver(function () {
            clearTimeout(mo._t); mo._t = setTimeout(function () { watchCalc(); initTaskUi(); initBrainDump(); removeLegacyBrainDump(); markNotes(); updateNoteButton(); renderNet(); }, 120);
        });
        mo.observe(document.body, { childList: true, subtree: true });
    }
    (function wait(n) {
        if (window.sosData && document.getElementById('widget-braindump')) {
            boot(); watch();
            setInterval(scanReminders, 15000); setInterval(renderNet, 5000);
            document.addEventListener('visibilitychange', function () { if (!document.hidden) scanReminders(); });
            var orig = window.initApp; if (typeof orig === 'function' && !orig._sosWT) { window.initApp = function () { var r = orig.apply(this, arguments); try { boot(); } catch (e) {} return r; }; window.initApp._sosWT = true; }
            setTimeout(boot, 2500); setTimeout(boot, 6000);
            return;
        }
        if (n < 200) setTimeout(function () { wait(n + 1); }, 100);
    })(0);
})();
