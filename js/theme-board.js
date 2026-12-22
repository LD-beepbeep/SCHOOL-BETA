/* ================================================================
   StudentOS: theme-board.js
   A dedicated community board for Theme Profiles, separate from the
   general forum and from the Feedback Board.

   Data: forum_posts documents with { board:'themes', kind:'theme',
   title, body (description), theme (JSON string of a studentos-theme
   export), themeBase, uid, displayName, upvotes[], upvoteCount,
   createdAt }. Older theme posts (kind:'theme' with a [[sos-theme:..]]
   marker in the body) are listed too.
   Every theme is validated by window.SOS.themes.parse() before it is
   shown or imported, because it is user-supplied.
   ================================================================ */
import { getApps }  from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth }  from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore, collection, doc, addDoc, getDoc, getDocs, updateDoc, deleteDoc, onSnapshot, query, where, limit,
         serverTimestamp, arrayUnion, arrayRemove, increment }
    from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

(function () {
    'use strict';

    var db = null, auth = null, isMod = false, banned = [];
    var st = { posts: {}, src: { board: {}, kind: {} }, base: 'all', sort: 'top', q: '', unsubs: [], mounted: false, loaded: false, error: '', preview: null };

    function $(s, r) { return (r || document).querySelector(s); }
    function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function toast(msg, err) {
        var t = document.createElement('div'); t.className = 'sh-toast' + (err ? ' err' : '');
        t.innerHTML = '<i class="fa-solid ' + (err ? 'fa-circle-exclamation' : 'fa-circle-check') + '"></i> ' + esc(msg);
        document.body.appendChild(t); requestAnimationFrame(function () { t.classList.add('show'); });
        setTimeout(function () { t.classList.remove('show'); setTimeout(function () { t.remove(); }, 300); }, 3000);
    }
    function ago(ts) {
        if (!ts) return 'just now'; var d = ts.toDate ? ts.toDate() : new Date(ts), s = Math.floor((Date.now() - d) / 1000);
        if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago';
        if (s < 2592000) return Math.floor(s / 86400) + ' d ago'; return d.toLocaleDateString();
    }
    function uid() { return auth && auth.currentUser ? auth.currentUser.uid : null; }
    function myName() {
        var n = ''; try { n = window.DB && window.DB.get('os_name', ''); } catch (e) {}
        var u = auth && auth.currentUser; return (n || (u && (u.displayName || (u.email || '').split('@')[0])) || 'Student').slice(0, 40);
    }
    function bannedHit(text) {
        var t = ' ' + String(text || '').toLowerCase().replace(/[^a-z0-9\u00c0-\u024f]+/g, ' ') + ' ';
        for (var i = 0; i < banned.length; i++) if (banned[i] && t.indexOf(' ' + banned[i] + ' ') >= 0) return banned[i];
        return '';
    }
    function permMsg(e) { return e && e.code === 'permission-denied' ? 'Not allowed. This needs the right Firestore rules or moderator access.' : 'Something went wrong. Please try again.'; }
    function init() {
        if (db) return true;
        var apps = getApps(); if (!apps.length) return false;
        db = getFirestore(apps[0]); auth = getAuth(apps[0]);
        getDoc(doc(db, 'config', 'moderation')).then(function (snap) {
            if (!snap.exists()) return; var d = snap.data() || {};
            banned = (d.bannedWords || []).map(function (w) { return String(w).toLowerCase().trim(); }).filter(Boolean);
            isMod = !!(uid() && (d.moderators || []).indexOf(uid()) >= 0); if (st.mounted) render();
        }).catch(function () {});
        return true;
    }

    /* parse a post into { name, tokens } or null (never throws) */
    function themeOf(p) {
        if (p._t !== undefined) return p._t;
        var out = null;
        try {
            if (p.theme) out = window.SOS.themes.parse(typeof p.theme === 'string' ? p.theme : JSON.stringify(p.theme));
            else { var m = String(p.body || '').match(/\[\[sos-theme:([A-Za-z0-9+\/=]+)\]\]/); if (m) out = window.SOS.themes.fromMarker(m[1]); }
        } catch (e) { out = null; }
        p._t = out; return out;
    }
    function descOf(p) { return String(p.body || '').replace(/\[\[sos-theme:[^\]]*\]\]/g, '').trim(); }

    function mount() {
        if (st.mounted) return;
        var view = document.getElementById('view-themes');
        if (!view) { var f = document.getElementById('view-feedback') || document.getElementById('view-forum'); if (!f) return;
            view = document.createElement('div'); view.id = 'view-themes'; view.className = 'hidden fade-in h-full'; f.parentNode.insertBefore(view, f.nextSibling); }
        view.innerHTML = '<div class="fb-wrap"><div class="fb-head"><div class="fb-head-txt"><h1>Theme <span>Board</span></h1><p>Colour themes made by students. Try one, import it, or share your own from Settings.</p></div>' +
            '<button type="button" class="p10-btn p10-btn-primary" id="tb-share"><i class="fa-solid fa-share-nodes"></i> Share a theme</button></div>' +
            '<div class="fb-toolbar"><div class="fb-search"><i class="fa-solid fa-magnifying-glass"></i><input id="tb-search" type="search" placeholder="Search themes" aria-label="Search themes" autocomplete="off"></div>' +
            '<div class="fb-chips" id="tb-bases"></div><select id="tb-sort" class="p10-select" aria-label="Sort"><option value="top">Most voted</option><option value="new">Newest</option></select></div>' +
            '<div id="tb-list" class="tb-grid"></div></div>';
        view.addEventListener('click', onClick);
        $('#tb-share', view).addEventListener('click', function () { window.sosShareTheme(); });
        $('#tb-search', view).addEventListener('input', function () { st.q = this.value.trim().toLowerCase(); render(); });
        $('#tb-sort', view).addEventListener('change', function () { st.sort = this.value; render(); });
        st.mounted = true; render();
    }
    function recompute() { st.posts = Object.assign({}, st.src.kind, st.src.board); st.loaded = true; st.error = ''; render(); }
    function start() {
        if (!init()) { setTimeout(start, 400); return; }
        mount(); if (st.unsubs.length) return; st.error = ''; render();
        var fail = function (err) { st.loaded = true; st.error = err && err.code === 'permission-denied' ? 'The board could not be loaded (permission denied). Check your Firestore rules.' : 'The board could not be loaded.'; render(); };
        /* two listeners: the current format (board:'themes') and older theme posts (kind:'theme') */
        ['board:themes', 'kind:theme'].forEach(function (pair) {
            var f = pair.split(':')[0], v = pair.split(':')[1];
            try { st.unsubs.push(onSnapshot(query(collection(db, 'forum_posts'), where(f, '==', v), limit(300)), function (snap) {
                st.src[f] = {}; snap.docs.forEach(function (d) { var o = d.data(); o.id = d.id; st.src[f][d.id] = o; }); recompute();
            }, fail)); } catch (e) { fail(e); }
        });
    }
    function stop() { st.unsubs.forEach(function (u) { try { u(); } catch (e) {} }); st.unsubs = []; }

    function list() {
        var t = function (p) { return p.createdAt && p.createdAt.toMillis ? p.createdAt.toMillis() : 0; };
        var a = Object.keys(st.posts).map(function (k) { return st.posts[k]; }).filter(function (p) {
            var th = themeOf(p); if (!th) return false;
            if (st.base !== 'all' && th.tokens.base !== st.base) return false;
            if (st.q && (String(p.title) + ' ' + descOf(p) + ' ' + th.name).toLowerCase().indexOf(st.q) < 0) return false;
            return true;
        });
        a.sort(function (x, y) { return st.sort === 'new' ? t(y) - t(x) : ((y.upvoteCount || 0) - (x.upvoteCount || 0)) || (t(y) - t(x)); });
        return a;
    }
    function cardHtml(p) {
        var th = themeOf(p), t = th.tokens, base = t.base || 'dark', bg = t.bg || (base === 'light' ? '#e6e9ef' : '#09090b'), tx = t.text || (base === 'light' ? '#1f2430' : '#ffffff'), ac = t.accent || '#3b82f6', sf = t.surface || '#ffffff';
        var voted = Array.isArray(p.upvotes) && p.upvotes.indexOf(uid()) >= 0, own = p.uid && p.uid === uid(), d = descOf(p);
        return '<div class="tb-card" data-id="' + esc(p.id) + '"><div class="sh-theme-prev big tb-prev" style="--tb:' + bg + ';--tt:' + tx + ';--ta:' + ac + ';--ts:' + sf + '"><i class="sh-tp-bar"></i><i class="sh-tp-card"></i><i class="sh-tp-line"></i><i class="sh-tp-line s"></i></div>' +
            '<div class="tb-info"><div class="tb-title">' + esc(th.name) + '</div><div class="tb-meta">by ' + esc(p.displayName || 'Student') + ' &middot; ' + ago(p.createdAt) + ' &middot; ' + (base === 'light' ? 'Light' : 'Dark') + '</div>' +
            (d ? '<p class="tb-desc">' + esc(d.slice(0, 140)) + '</p>' : '') + '<div class="tb-swatches"><i style="background:' + ac + '"></i><i style="background:' + bg + '"></i><i style="background:' + tx + '"></i></div></div>' +
            '<div class="tb-acts"><button type="button" class="fpc-vote tb-vote ' + (voted ? 'voted' : '') + '" data-vote="' + esc(p.id) + '" title="Upvote"><i class="fa-solid fa-arrow-up"></i><span>' + (p.upvoteCount || 0) + '</span></button>' +
            '<button type="button" class="p10-btn p10-btn-ghost" data-try="' + esc(p.id) + '"><i class="fa-solid fa-eye"></i> Try</button>' +
            '<button type="button" class="p10-btn p10-btn-primary" data-use="' + esc(p.id) + '"><i class="fa-solid fa-download"></i> Import</button>' +
            ((own || isMod) ? '<button type="button" class="p10-btn p10-btn-ghost danger" data-del="' + esc(p.id) + '" title="Delete"><i class="fa-solid fa-trash"></i></button>' : '') + '</div></div>';
    }
    function render() {
        if (!st.mounted) return;
        $('#tb-bases').innerHTML = [['all', 'All'], ['dark', 'Dark'], ['light', 'Light']].map(function (b) { return '<button type="button" class="fb-chip' + (st.base === b[0] ? ' active' : '') + '" data-base="' + b[0] + '">' + b[1] + '</button>'; }).join('');
        var box = $('#tb-list');
        if (st.error) { box.innerHTML = '<div class="fb-empty"><i class="fa-solid fa-triangle-exclamation"></i><b>' + esc(st.error) + '</b></div>'; return; }
        if (!st.loaded) { box.innerHTML = '<div class="fb-empty"><i class="fa-solid fa-spinner fa-spin"></i><b>Loading themes</b></div>'; return; }
        var a = list();
        box.innerHTML = a.length ? a.map(cardHtml).join('') : '<div class="fb-empty"><i class="fa-solid fa-swatchbook"></i><b>' + (Object.keys(st.posts).length ? 'No themes match' : 'No themes shared yet') + '</b><span>' + (Object.keys(st.posts).length ? 'Try another filter.' : 'Be the first: make a theme in Settings, then share it here.') + '</span></div>';
    }
    function themeFor(id) { var p = st.posts[id]; return p ? themeOf(p) : null; }
    function onClick(e) {
        var t = e.target, b;
        if ((b = t.closest('[data-base]'))) { st.base = b.getAttribute('data-base'); render(); return; }
        if ((b = t.closest('[data-vote]'))) { vote(b.getAttribute('data-vote')); return; }
        if ((b = t.closest('[data-try]'))) { tryTheme(b.getAttribute('data-try')); return; }
        if ((b = t.closest('[data-use]'))) { useTheme(b.getAttribute('data-use')); return; }
        if ((b = t.closest('[data-del]'))) { remove(b.getAttribute('data-del')); return; }
    }
    function vote(id) {
        if (!uid()) { toast('Sign in to vote', true); return; }
        var p = st.posts[id]; if (!p) return; var voted = Array.isArray(p.upvotes) && p.upvotes.indexOf(uid()) >= 0;
        updateDoc(doc(db, 'forum_posts', id), voted ? { upvotes: arrayRemove(uid()), upvoteCount: increment(-1) } : { upvotes: arrayUnion(uid()), upvoteCount: increment(1) }).catch(function (er) { toast(permMsg(er), true); });
    }
    function useTheme(id) {
        var th = themeFor(id); if (!th) return;
        try { var rec = window.SOS.themes.save(th.name, th.tokens); window.SOS.themes.apply(rec.id); endPreview(true); toast('Imported and applied "' + rec.name + '"'); }
        catch (e) { toast(e.message || 'Could not import that theme', true); }
    }
    function tryTheme(id) {
        var th = themeFor(id); if (!th) return;
        if (!st.preview) st.preview = { prev: window.SOS.themes.active() };
        window.SOS.themes.preview(th.tokens);
        var bar = $('#tb-preview-bar');
        if (!bar) { bar = document.createElement('div'); bar.id = 'tb-preview-bar'; bar.className = 'sos-remind show perm'; document.body.appendChild(bar);
            bar.addEventListener('click', function (e) { var b = e.target.closest('[data-pv]'); if (!b) return; if (b.getAttribute('data-pv') === 'keep') useTheme(bar.getAttribute('data-id')); else endPreview(false); }); }
        bar.setAttribute('data-id', id);
        bar.innerHTML = '<div class="sos-remind-ico"><i class="fa-solid fa-eye"></i></div><div class="sos-remind-txt"><b>Previewing "' + esc(th.name) + '"</b><span>Nothing is saved until you keep it.</span></div><div class="sos-remind-btns"><button type="button" data-pv="revert">Revert</button><button type="button" class="pri" data-pv="keep">Keep it</button></div>';
    }
    function endPreview(kept) {
        var bar = $('#tb-preview-bar'); if (bar) bar.remove();
        if (st.preview && !kept) { var pid = String(st.preview.prev.id).replace('preview:', ''); window.SOS.themes.apply(window.SOS.themes.find(pid) ? pid : 'preset:dark'); }
        st.preview = null;
    }
    function remove(id) {
        var go = function () { deleteDoc(doc(db, 'forum_posts', id)).then(function () { delete st.posts[id]; render(); toast('Deleted'); }, function (er) { toast(permMsg(er), true); }); };
        if (typeof window.p67_confirm === 'function') window.p67_confirm('Delete this shared theme?', 'Delete', true).then(function (ok) { if (ok) go(); }); else go();
    }

    /* ---- share dialog ---- */
    function modal(html, onMount) {
        var ov = document.createElement('div'); ov.className = 'fb-modal-ov'; ov.innerHTML = '<div class="fb-modal" role="dialog" aria-modal="true">' + html + '</div>'; document.body.appendChild(ov);
        function close() { ov.classList.add('out'); setTimeout(function () { ov.remove(); }, 200); document.removeEventListener('keydown', onKey, true); }
        function onKey(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } }
        document.addEventListener('keydown', onKey, true);
        ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); });
        ov.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) close(); });
        requestAnimationFrame(function () { ov.classList.add('in'); }); if (onMount) onMount(ov, close);
    }
    window.sosShareTheme = function (id) {
        if (!init()) { toast('Still connecting. Try again in a moment.', true); return; }
        if (!uid()) { toast('Sign in to share a theme.', true); return; }
        var T = window.SOS && window.SOS.themes; if (!T) return;
        var profs = T.presets.concat(T.user()).filter(function (p) { return !p.reset; });
        var cur = String(T.active().id).replace('preview:', '');
        var pick = id && profs.some(function (p) { return p.id === id; }) ? id : (profs.some(function (p) { return p.id === cur; }) ? cur : (profs[0] || {}).id);
        modal('<h3><i class="fa-solid fa-palette"></i> Share a theme</h3><p class="fb-modal-sub">It appears on the Theme Board for everyone. Only colours and style are shared, never your data.</p>' +
            '<label class="fb-lbl" for="tb-pick">Theme</label><select id="tb-pick" class="p10-select fb-full">' + profs.map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === pick ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select>' +
            '<label class="fb-lbl" for="tb-desc">Description (optional)</label><textarea id="tb-desc" class="p10-textarea fb-full" rows="3" maxlength="400" placeholder="What is it good for?"></textarea>' +
            '<div class="fb-err" id="tb-err" aria-live="polite"></div><div class="fb-modal-acts"><button type="button" class="p10-btn p10-btn-ghost" data-close>Cancel</button><button type="button" class="p10-btn p10-btn-primary" id="tb-send"><i class="fa-solid fa-share-nodes"></i> Post to the board</button></div>',
            function (ov, close) {
                $('#tb-send', ov).addEventListener('click', function () {
                    var err = $('#tb-err', ov), btn = this, desc = $('#tb-desc', ov).value.trim(), pid = $('#tb-pick', ov).value, prof = T.find(pid);
                    var hit = bannedHit(desc + ' ' + (prof ? prof.name : '')); if (hit) { err.textContent = 'This contains a banned word ("' + hit + '").'; return; }
                    var obj; try { obj = T.exportObject(pid); } catch (e) { err.textContent = 'That theme could not be shared.'; return; }
                    btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Posting';
                    addDoc(collection(db, 'forum_posts'), { uid: uid(), displayName: myName(), title: obj.name, body: desc, theme: JSON.stringify(obj), themeBase: obj.tokens.base, board: 'themes', kind: 'theme', subject: 'other',
                        upvotes: [], upvoteCount: 0, replyCount: 0, solved: false, createdAt: serverTimestamp() })
                        .then(function () { toast('Shared on the Theme Board'); close(); if (document.getElementById('view-themes') && !document.getElementById('view-themes').classList.contains('hidden')) { /* live listener updates the grid */ } },
                              function (er) { err.textContent = permMsg(er); btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-share-nodes"></i> Post to the board'; });
                });
            });
    };

    function hookSwitch() {
        if (typeof window.switchTab !== 'function' || window.switchTab._tb) return false;
        var orig = window.switchTab;
        window.switchTab = function (name) {
            if (name === 'themes') mount();
            var r = orig.apply(this, arguments);
            if (name === 'themes') start(); else { stop(); if (st.preview) endPreview(false); }
            return r;
        };
        window.switchTab._tb = true; return true;
    }

    /* load/release whenever the view becomes visible or hidden, however the tab was switched */
    function watchView() {
        var v = document.getElementById('view-themes'); if (!v || v._w) return; v._w = true;
        var sync = function () { if (!v.classList.contains('hidden')) { mount(); start(); } else stop(); };
        new MutationObserver(sync).observe(v, { attributes: true, attributeFilter: ['class'] });
        sync();
    }
    (function wv(n) { if (document.getElementById('view-themes')) watchView(); else if (n < 80) setTimeout(function () { wv(n + 1); }, 150); })(0);
    (function boot(n) { if (hookSwitch()) { init(); return; } if (n < 120) setTimeout(function () { boot(n + 1); }, 150); })(0);
    window.SOSThemeBoard = { open: function () { window.switchTab('themes'); } };
})();
