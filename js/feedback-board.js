/* ================================================================
   StudentOS: feedback-board.js
   (1) A dedicated, curated Feedback Board that reuses the forum's
       data model and look: posts live in the same Firestore
       collection (forum_posts) with { board:'feedback', kind, status,
       pinned }, replies in forum_posts/{id}/replies, votes via
       upvotes[]/upvoteCount, moderation via config/moderation.
   (2) Theme sharing in the forum: a "Share a theme" post type whose
       body carries a [[sos-theme:...]] marker rendered as a theme card.

   Firestore rules this needs (see ARCHITECTURE.md):
     forum_posts create/read/update-votes exactly as the forum already
     allows; moderators may update status/pinned and delete.
   ================================================================ */
import { getApps }  from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth }  from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore, collection, doc, addDoc, getDoc, getDocs, updateDoc, deleteDoc, onSnapshot, query, where, limit,
         serverTimestamp, arrayUnion, arrayRemove, increment }
    from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

(function () {
    'use strict';

    var db = null, auth = null, isMod = false, banned = [];
    var KINDS = {
        bug:   { label: 'Bug',        plural: 'Bugs',  icon: 'fa-bug',         color: '#f87171' },
        idea:  { label: 'Idea',       plural: 'Ideas', icon: 'fa-lightbulb',   color: '#fbbf24' },
        praise:{ label: 'Praise',     plural: 'Praise', icon: 'fa-heart',      color: '#f472b6' }
    };
    var STATUS = {
        open:     { label: 'Open',        icon: 'fa-circle-dot',   color: '#94a3b8' },
        planned:  { label: 'Planned',     icon: 'fa-calendar-check', color: '#60a5fa' },
        progress: { label: 'In progress', icon: 'fa-gears',        color: '#a78bfa' },
        done:     { label: 'Done',        icon: 'fa-circle-check', color: '#34d399' },
        declined: { label: 'Declined',    icon: 'fa-circle-xmark', color: '#fb7185' }
    };
    var st = { posts: [], kind: 'all', status: 'all', sort: 'top', q: '', active: null, unsub: null, unsubReplies: null, mounted: false, loaded: false, error: '' };

    function $(s, r) { return (r || document).querySelector(s); }
    function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function toast(msg, err) {
        var t = document.createElement('div'); t.className = 'sh-toast' + (err ? ' err' : '');
        t.innerHTML = '<i class="fa-solid ' + (err ? 'fa-circle-exclamation' : 'fa-circle-check') + '"></i> ' + esc(msg);
        document.body.appendChild(t); requestAnimationFrame(function () { t.classList.add('show'); });
        setTimeout(function () { t.classList.remove('show'); setTimeout(function () { t.remove(); }, 300); }, 3000);
    }
    function timeAgo(ts) {
        if (!ts) return 'just now';
        var d = ts.toDate ? ts.toDate() : new Date(ts), s = Math.floor((Date.now() - d) / 1000);
        if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago';
        if (s < 2592000) return Math.floor(s / 86400) + ' d ago'; return d.toLocaleDateString();
    }
    function uid() { return auth && auth.currentUser ? auth.currentUser.uid : null; }
    function myName() {
        var n = ''; try { n = window.DB && window.DB.get('os_name', ''); } catch (e) {}
        var u = auth && auth.currentUser;
        return (n || (u && (u.displayName || (u.email || '').split('@')[0])) || 'Student').slice(0, 40);
    }
    function bannedHit(text) {
        var t = ' ' + String(text || '').toLowerCase().replace(/[^a-z0-9\u00c0-\u024f]+/g, ' ') + ' ';
        for (var i = 0; i < banned.length; i++) { if (banned[i] && t.indexOf(' ' + banned[i] + ' ') >= 0) return banned[i]; }
        return '';
    }
    function permMsg(e) { return e && e.code === 'permission-denied' ? 'Not allowed. This needs the right Firestore rules or moderator access.' : 'Something went wrong. Please try again.'; }

    function init() {
        if (db) return true;
        var apps = getApps(); if (!apps.length) return false;
        db = getFirestore(apps[0]); auth = getAuth(apps[0]);
        getDoc(doc(db, 'config', 'moderation')).then(function (snap) {
            if (!snap.exists()) return;
            var d = snap.data() || {};
            banned = (d.bannedWords || []).map(function (w) { return String(w).toLowerCase().trim(); }).filter(Boolean);
            isMod = !!(uid() && (d.moderators || []).indexOf(uid()) >= 0);
            if (st.mounted) render();
        }).catch(function () {});
        return true;
    }

    /* ================================================================
       FEEDBACK BOARD
       ================================================================ */
    function mount() {
        if (st.mounted) return;
        var view = document.getElementById('view-feedback');
        if (!view) {
            var forum = document.getElementById('view-forum'); if (!forum) return;
            view = document.createElement('div'); view.id = 'view-feedback'; view.className = 'hidden fade-in h-full';
            forum.parentNode.insertBefore(view, forum.nextSibling);
        }
        view.innerHTML =
            '<div class="fb-wrap">' +
            '<div class="fb-head"><div class="fb-head-txt"><h1>Feedback <span>Board</span></h1><p>Report bugs, suggest ideas and vote on what gets built next. The team updates the status of every item.</p></div>' +
            '<button type="button" class="p10-btn p10-btn-primary fb-new" id="fb-new"><i class="fa-solid fa-plus"></i> New feedback</button></div>' +
            '<div class="fb-stats" id="fb-stats"></div>' +
            '<div class="fb-toolbar"><div class="fb-search"><i class="fa-solid fa-magnifying-glass"></i><input id="fb-search" type="search" placeholder="Search feedback" aria-label="Search feedback" autocomplete="off"></div>' +
            '<div class="fb-chips" id="fb-kinds" role="group" aria-label="Type"></div>' +
            '<div class="fb-chips" id="fb-statuses" role="group" aria-label="Status"></div>' +
            '<select id="fb-sort" class="p10-select" aria-label="Sort"><option value="top">Most voted</option><option value="new">Newest</option><option value="active">Recently discussed</option></select></div>' +
            '<div id="fb-list" class="fb-list"></div><div id="fb-thread" class="fb-thread" hidden></div></div>';
        view.addEventListener('click', onClick);
        $('#fb-new', view).addEventListener('click', openNew);
        $('#fb-search', view).addEventListener('input', function () { st.q = this.value.trim().toLowerCase(); render(); });
        $('#fb-sort', view).addEventListener('change', function () { st.sort = this.value; render(); });
        st.mounted = true; render();
    }

    function start() {
        if (!init()) { setTimeout(start, 400); return; }
        mount();
        if (st.unsub) return;
        st.error = ''; render();
        try {
            st.unsub = onSnapshot(query(collection(db, 'forum_posts'), where('board', '==', 'feedback'), limit(300)), function (snap) {
                st.posts = snap.docs.map(function (d) { var o = d.data(); o.id = d.id; return o; });
                st.loaded = true; st.error = '';
                render(); if (st.active) renderThread();
            }, function (err) { st.loaded = true; st.error = err && err.code === 'permission-denied' ? 'The board could not be loaded (permission denied). Check your Firestore rules.' : 'The board could not be loaded.'; render(); });
        } catch (e) { st.loaded = true; st.error = 'The board could not be loaded.'; render(); }
    }
    function stop() { if (st.unsub) { st.unsub(); st.unsub = null; } if (st.unsubReplies) { st.unsubReplies(); st.unsubReplies = null; } }

    function filtered() {
        var list = st.posts.filter(function (p) {
            if (st.kind !== 'all' && p.kind !== st.kind) return false;
            if (st.status !== 'all' && (p.status || 'open') !== st.status) return false;
            if (st.q && (String(p.title) + ' ' + String(p.body)).toLowerCase().indexOf(st.q) < 0) return false;
            return true;
        });
        var t = function (p) { return p.createdAt && p.createdAt.toMillis ? p.createdAt.toMillis() : (p.createdAt ? +new Date(p.createdAt) : Date.now()); };
        list.sort(function (a, b) {
            if (!!b.pinned !== !!a.pinned) return b.pinned ? 1 : -1;
            if (st.sort === 'new') return t(b) - t(a);
            if (st.sort === 'active') return ((b.replyCount || 0) - (a.replyCount || 0)) || (t(b) - t(a));
            return ((b.upvoteCount || 0) - (a.upvoteCount || 0)) || (t(b) - t(a));
        });
        return list;
    }
    function render() {
        if (!st.mounted) return;
        var counts = { all: st.posts.length }; Object.keys(STATUS).forEach(function (k) { counts[k] = 0; });
        st.posts.forEach(function (p) { counts[p.status || 'open'] = (counts[p.status || 'open'] || 0) + 1; });
        $('#fb-stats').innerHTML = ['open', 'planned', 'progress', 'done'].map(function (k) {
            var s = STATUS[k]; return '<div class="fb-stat"><i class="fa-solid ' + s.icon + '" style="color:' + s.color + '"></i><b>' + (counts[k] || 0) + '</b><span>' + s.label + '</span></div>';
        }).join('');
        $('#fb-kinds').innerHTML = '<button type="button" class="fb-chip' + (st.kind === 'all' ? ' active' : '') + '" data-kind="all">All</button>' + Object.keys(KINDS).map(function (k) {
            return '<button type="button" class="fb-chip' + (st.kind === k ? ' active' : '') + '" data-kind="' + k + '"><i class="fa-solid ' + KINDS[k].icon + '"></i> ' + KINDS[k].plural + '</button>'; }).join('');
        $('#fb-statuses').innerHTML = '<button type="button" class="fb-chip' + (st.status === 'all' ? ' active' : '') + '" data-status="all">Any status</button>' + Object.keys(STATUS).map(function (k) {
            return '<button type="button" class="fb-chip' + (st.status === k ? ' active' : '') + '" data-status="' + k + '">' + STATUS[k].label + '</button>'; }).join('');
        var list = $('#fb-list');
        if (st.error) { list.innerHTML = '<div class="fb-empty"><i class="fa-solid fa-triangle-exclamation"></i><b>' + esc(st.error) + '</b></div>'; return; }
        if (!st.loaded) { list.innerHTML = '<div class="fb-empty"><i class="fa-solid fa-spinner fa-spin"></i><b>Loading feedback</b></div>'; return; }
        var items = filtered();
        if (!items.length) {
            list.innerHTML = '<div class="fb-empty"><i class="fa-regular fa-lightbulb"></i><b>' + (st.posts.length ? 'Nothing matches those filters' : 'No feedback yet') + '</b><span>' +
                (st.posts.length ? 'Try a different type, status or search.' : 'Be the first to share a bug, an idea or some praise.') + '</span></div>'; return;
        }
        list.innerHTML = items.map(cardHtml).join('');
    }
    function badge(p) { var s = STATUS[p.status || 'open'] || STATUS.open; return '<span class="fb-status" style="--c:' + s.color + '"><i class="fa-solid ' + s.icon + '"></i> ' + s.label + '</span>'; }
    function kindTag(p) { var k = KINDS[p.kind] || KINDS.idea; return '<span class="fb-kind" style="--c:' + k.color + '"><i class="fa-solid ' + k.icon + '"></i> ' + k.label + '</span>'; }
    function cardHtml(p) {
        var voted = Array.isArray(p.upvotes) && p.upvotes.indexOf(uid()) >= 0, own = p.uid && p.uid === uid();
        return '<div class="forum-post-card fb-card' + (p.pinned ? ' pinned' : '') + '" data-open="' + esc(p.id) + '" tabindex="0" role="button">' +
            '<div class="fpc-left"><button type="button" class="fpc-vote ' + (voted ? 'voted' : '') + '" data-vote="' + esc(p.id) + '" title="' + (voted ? 'Remove vote' : 'Upvote') + '"><i class="fa-solid fa-arrow-up"></i><span>' + (p.upvoteCount || 0) + '</span></button>' +
            '<div class="fpc-replies-count" title="' + (p.replyCount || 0) + ' replies"><i class="fa-regular fa-comment"></i><span>' + (p.replyCount || 0) + '</span></div></div>' +
            '<div class="fpc-body"><div class="fpc-meta">' + (p.pinned ? '<span class="fb-pin"><i class="fa-solid fa-thumbtack"></i> Pinned</span>' : '') + kindTag(p) + badge(p) + '</div>' +
            '<h3 class="fpc-title">' + esc(p.title) + '</h3><p class="fb-excerpt">' + esc(String(p.body || '').slice(0, 170)) + (String(p.body || '').length > 170 ? '...' : '') + '</p>' +
            '<div class="fpc-footer"><span class="fpc-author">' + esc(p.displayName || 'Student') + '</span><span class="fpc-dot">&middot;</span><span class="fpc-time">' + timeAgo(p.createdAt) + '</span>' +
            ((own || isMod) ? '<button type="button" class="fpc-delete" data-del="' + esc(p.id) + '" title="Delete"><i class="fa-solid fa-trash"></i></button>' : '') + '</div></div></div>';
    }

    function onClick(e) {
        var t = e.target;
        var chip = t.closest('[data-kind]'); if (chip && chip.classList.contains('fb-chip')) { st.kind = chip.getAttribute('data-kind'); render(); return; }
        var sch = t.closest('[data-status]'); if (sch && sch.classList.contains('fb-chip')) { st.status = sch.getAttribute('data-status'); render(); return; }
        var v = t.closest('[data-vote]'); if (v) { e.stopPropagation(); vote(v.getAttribute('data-vote')); return; }
        var d = t.closest('[data-del]'); if (d) { e.stopPropagation(); removePost(d.getAttribute('data-del')); return; }
        var o = t.closest('[data-open]'); if (o) { openThread(o.getAttribute('data-open')); return; }
        if (t.closest('#fb-back')) { closeThread(); return; }
        if (t.closest('#fb-reply-send')) { sendReply(); return; }
        var ms = t.closest('[data-setstatus]'); if (ms) { setStatus(ms.getAttribute('data-setstatus')); return; }
        if (t.closest('#fb-pin')) { togglePin(); return; }
        var rd = t.closest('[data-delreply]'); if (rd) { delReply(rd.getAttribute('data-delreply')); return; }
    }
    document.addEventListener('keydown', function (e) {
        if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.classList && e.target.classList.contains('fb-card')) { e.preventDefault(); openThread(e.target.getAttribute('data-open')); }
    });

    function vote(id) {
        if (!uid()) { toast('Sign in to vote', true); return; }
        var p = st.posts.filter(function (x) { return x.id === id; })[0]; if (!p) return;
        var voted = Array.isArray(p.upvotes) && p.upvotes.indexOf(uid()) >= 0;
        updateDoc(doc(db, 'forum_posts', id), voted ? { upvotes: arrayRemove(uid()), upvoteCount: increment(-1) } : { upvotes: arrayUnion(uid()), upvoteCount: increment(1) })
            .catch(function (er) { toast(permMsg(er), true); });
    }
    function removePost(id) {
        var go = function () {
            getDocs(collection(db, 'forum_posts', id, 'replies')).then(function (rs) { return Promise.all(rs.docs.map(function (r) { return deleteDoc(r.ref); })); }).catch(function () {})
                .then(function () { return deleteDoc(doc(db, 'forum_posts', id)); }).then(function () { toast('Deleted'); if (st.active === id) closeThread(); }, function (er) { toast(permMsg(er), true); });
        };
        if (typeof window.p67_confirm === 'function') window.p67_confirm('Delete this feedback and all its replies?', 'Delete', true).then(function (ok) { if (ok) go(); }); else go();
    }

    /* ---- new feedback dialog ---- */
    function modal(html, onMount) {
        var ov = document.createElement('div'); ov.className = 'fb-modal-ov';
        ov.innerHTML = '<div class="fb-modal" role="dialog" aria-modal="true">' + html + '</div>';
        document.body.appendChild(ov);
        function close() { ov.classList.add('out'); setTimeout(function () { ov.remove(); }, 200); document.removeEventListener('keydown', esck, true); }
        function esck(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } }
        document.addEventListener('keydown', esck, true);
        ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); });
        $$('[data-close]', ov).forEach(function (b) { b.addEventListener('click', close); });
        requestAnimationFrame(function () { ov.classList.add('in'); });
        if (onMount) onMount(ov, close);
        return { el: ov, close: close };
    }
    function openNew() {
        if (!init()) { toast('Still connecting. Try again in a moment.', true); return; }
        if (!uid()) { toast('Sign in to post feedback. You can still read the board.', true); return; }
        var kindBtns = Object.keys(KINDS).map(function (k, i) { return '<button type="button" class="fb-kind-btn' + (i === 1 ? ' active' : '') + '" data-pick="' + k + '" style="--c:' + KINDS[k].color + '"><i class="fa-solid ' + KINDS[k].icon + '"></i>' + KINDS[k].label + '</button>'; }).join('');
        modal('<h3><i class="fa-solid fa-lightbulb"></i> New feedback</h3><div class="fb-kind-row">' + kindBtns + '</div>' +
            '<label class="fb-lbl" for="fb-n-title">Title</label><input id="fb-n-title" class="p10-input" maxlength="120" placeholder="Short and specific">' +
            '<label class="fb-lbl" for="fb-n-body">Details</label><textarea id="fb-n-body" class="p10-textarea" rows="5" maxlength="2000" placeholder="What happened, or what would you like to see?"></textarea>' +
            '<label class="fb-check"><input type="checkbox" id="fb-n-dev"> Include device info (browser and screen size) to help fix bugs</label>' +
            '<div class="fb-err" id="fb-n-err" aria-live="polite"></div><div class="fb-modal-acts"><button type="button" class="p10-btn p10-btn-ghost" data-close>Cancel</button><button type="button" class="p10-btn p10-btn-primary" id="fb-n-send"><i class="fa-solid fa-paper-plane"></i> Post</button></div>',
            function (ov, close) {
                var kind = 'idea';
                $$('[data-pick]', ov).forEach(function (b) { b.addEventListener('click', function () { kind = b.getAttribute('data-pick'); $$('[data-pick]', ov).forEach(function (x) { x.classList.toggle('active', x === b); }); }); });
                $('#fb-n-title', ov).focus();
                $('#fb-n-send', ov).addEventListener('click', function () {
                    var title = $('#fb-n-title', ov).value.trim(), body = $('#fb-n-body', ov).value.trim(), err = $('#fb-n-err', ov), btn = this;
                    if (title.length < 4) { err.textContent = 'Please add a title (at least 4 characters).'; return; }
                    if (body.length < 10) { err.textContent = 'Please describe it in a little more detail.'; return; }
                    var hit = bannedHit(title + ' ' + body); if (hit) { err.textContent = 'This contains a banned word ("' + hit + '"). Please reword it.'; return; }
                    if ($('#fb-n-dev', ov).checked) body += '\n\nDevice: ' + navigator.userAgent.slice(0, 120) + ' | ' + window.innerWidth + 'x' + window.innerHeight;
                    btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Posting';
                    addDoc(collection(db, 'forum_posts'), { uid: uid(), displayName: myName(), title: title, body: body, subject: 'other', board: 'feedback', kind: kind, status: 'open', pinned: false,
                        upvotes: [uid()], upvoteCount: 1, replyCount: 0, solved: false, createdAt: serverTimestamp() })
                        .then(function () { toast('Thanks! Your feedback was posted.'); close(); }, function (er) { err.textContent = permMsg(er); btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Post'; });
                });
            });
    }

    /* ---- thread ---- */
    function openThread(id) {
        st.active = id; $('#fb-list').hidden = true; $('.fb-toolbar').hidden = true; $('#fb-stats').hidden = true; $('.fb-head').hidden = true; $('#fb-thread').hidden = false;
        renderThread();
        if (st.unsubReplies) st.unsubReplies();
        st.replies = [];
        st.unsubReplies = onSnapshot(collection(db, 'forum_posts', id, 'replies'), function (snap) {
            st.replies = snap.docs.map(function (d) { var o = d.data(); o.id = d.id; return o; }).sort(function (a, b) {
                var t = function (x) { return x.createdAt && x.createdAt.toMillis ? x.createdAt.toMillis() : Date.now(); }; return t(a) - t(b); });
            renderThread();
        }, function () {});
        $('#view-feedback').scrollTop = 0;
    }
    function closeThread() {
        st.active = null; if (st.unsubReplies) { st.unsubReplies(); st.unsubReplies = null; }
        $('#fb-thread').hidden = true; $('#fb-list').hidden = false; $('.fb-toolbar').hidden = false; $('#fb-stats').hidden = false; $('.fb-head').hidden = false; render();
    }
    function renderThread() {
        var p = st.posts.filter(function (x) { return x.id === st.active; })[0], el = $('#fb-thread');
        if (!p) { el.innerHTML = '<button type="button" class="fb-back" id="fb-back"><i class="fa-solid fa-arrow-left"></i> Back to the board</button><div class="fb-empty"><i class="fa-regular fa-face-frown"></i><b>This item no longer exists</b></div>'; return; }
        var keep = $('#fb-reply-input') ? $('#fb-reply-input').value : '';
        var voted = Array.isArray(p.upvotes) && p.upvotes.indexOf(uid()) >= 0;
        var modBar = isMod ? '<div class="fb-modbar"><span><i class="fa-solid fa-shield-halved"></i> Moderator</span>' + Object.keys(STATUS).map(function (k) {
            return '<button type="button" class="fb-chip' + ((p.status || 'open') === k ? ' active' : '') + '" data-setstatus="' + k + '">' + STATUS[k].label + '</button>'; }).join('') +
            '<button type="button" class="fb-chip' + (p.pinned ? ' active' : '') + '" id="fb-pin"><i class="fa-solid fa-thumbtack"></i> ' + (p.pinned ? 'Unpin' : 'Pin') + '</button></div>' : '';
        el.innerHTML = '<button type="button" class="fb-back" id="fb-back"><i class="fa-solid fa-arrow-left"></i> Back to the board</button>' +
            '<div class="fb-post forum-post-card"><div class="fb-post-vote"><button type="button" class="fpc-vote ' + (voted ? 'voted' : '') + '" data-vote="' + esc(p.id) + '"><i class="fa-solid fa-arrow-up"></i><span>' + (p.upvoteCount || 0) + '</span></button></div>' +
            '<div class="fb-post-main"><div class="fpc-meta">' + kindTag(p) + badge(p) + '</div><h2>' + esc(p.title) + '</h2><div class="fb-post-body">' + esc(p.body).replace(/\n/g, '<br>') + '</div>' +
            '<div class="fpc-footer"><span class="fpc-author">' + esc(p.displayName || 'Student') + '</span><span class="fpc-dot">&middot;</span><span class="fpc-time">' + timeAgo(p.createdAt) + '</span></div></div></div>' + modBar +
            '<h3 class="fb-replies-h">' + ((st.replies || []).length) + ' repl' + ((st.replies || []).length === 1 ? 'y' : 'ies') + '</h3><div class="fb-replies">' +
            ((st.replies || []).map(function (r) {
                var mine = r.uid === uid();
                return '<div class="fb-reply' + (r.official ? ' official' : '') + '"><div class="fb-reply-h"><b>' + esc(r.displayName || 'Student') + '</b>' + (r.official ? '<span class="fb-team"><i class="fa-solid fa-shield-halved"></i> Team</span>' : '') +
                    '<span>' + timeAgo(r.createdAt) + '</span>' + ((mine || isMod) ? '<button type="button" data-delreply="' + esc(r.id) + '" title="Delete reply"><i class="fa-solid fa-trash"></i></button>' : '') + '</div><div>' + esc(r.body).replace(/\n/g, '<br>') + '</div></div>';
            }).join('') || '<div class="fb-empty-mini">No replies yet.</div>') + '</div>' +
            (uid() ? '<div class="fb-reply-form"><textarea id="fb-reply-input" class="p10-textarea" rows="3" maxlength="1500" placeholder="Add a reply"></textarea><div class="fb-reply-foot"><span class="fb-err" id="fb-reply-err" aria-live="polite"></span><button type="button" class="p10-btn p10-btn-primary" id="fb-reply-send"><i class="fa-solid fa-reply"></i> Reply</button></div></div>'
                : '<div class="fb-empty-mini">Sign in to reply.</div>');
        if (keep && $('#fb-reply-input')) $('#fb-reply-input').value = keep;
    }
    function sendReply() {
        var inp = $('#fb-reply-input'), err = $('#fb-reply-err'), body = inp.value.trim(), btn = $('#fb-reply-send');
        if (!body) { err.textContent = 'Write something first.'; return; }
        var hit = bannedHit(body); if (hit) { err.textContent = 'This contains a banned word ("' + hit + '").'; return; }
        btn.disabled = true;
        addDoc(collection(db, 'forum_posts', st.active, 'replies'), { uid: uid(), displayName: myName(), body: body, official: !!isMod, createdAt: serverTimestamp() })
            .then(function () { inp.value = ''; err.textContent = ''; updateDoc(doc(db, 'forum_posts', st.active), { replyCount: increment(1) }).catch(function () {}); },
                  function (er) { err.textContent = permMsg(er); }).then(function () { btn.disabled = false; });
    }
    function delReply(rid) {
        deleteDoc(doc(db, 'forum_posts', st.active, 'replies', rid)).then(function () { updateDoc(doc(db, 'forum_posts', st.active), { replyCount: increment(-1) }).catch(function () {}); }, function (er) { toast(permMsg(er), true); });
    }
    function setStatus(s) { updateDoc(doc(db, 'forum_posts', st.active), { status: s }).then(function () { toast('Status: ' + STATUS[s].label); }, function (er) { toast(permMsg(er), true); }); }
    function togglePin() { var p = st.posts.filter(function (x) { return x.id === st.active; })[0]; updateDoc(doc(db, 'forum_posts', st.active), { pinned: !(p && p.pinned) }).catch(function (er) { toast(permMsg(er), true); }); }

    /* ---- tab hook: load while open, release when left ---- */
    function hookSwitch() {
        if (typeof window.switchTab !== 'function' || window.switchTab._fb) return false;
        var orig = window.switchTab;
        window.switchTab = function (name) {
            if (name === 'feedback') mount();      /* the view must exist before the original toggles it */
            var r = orig.apply(this, arguments);
            if (name === 'feedback') { start(); } else { stop(); st.active = null; }
            if (name === 'forum') forumEnhance();
            return r;
        };
        window.switchTab._fb = true; return true;
    }

    /* ================================================================
       FORUM: keep feedback out of the community list + theme sharing
       ================================================================ */
    var hiddenIds = { feedback: {}, themes: {} }, idsAt = 0, forumMode = null, forumMO = null;
    function loadIdSets() {
        if (!init() || Date.now() - idsAt < 60000) return Promise.resolve();
        idsAt = Date.now();
        var one = function (field, val, bucket) {
            return getDocs(query(collection(db, 'forum_posts'), where(field, '==', val), limit(300))).then(function (s) { var o = {}; s.docs.forEach(function (d) { o[d.id] = 1; }); hiddenIds[bucket] = o; }).catch(function () {});
        };
        return Promise.all([one('board', 'feedback', 'feedback'), one('kind', 'theme', 'themes')]);
    }
    function applyForumFilter() {
        var list = document.getElementById('forum-post-list'); if (!list) return;
        $$('.forum-post-card', list).forEach(function (card) {
            var oc = card.getAttribute('onclick') || '', m = oc.match(/'([A-Za-z0-9]{10,40})'/), id = m && m[1], hide = false;
            if (id) { if (hiddenIds.feedback[id]) hide = true; if (forumMode === 'themes' && !hiddenIds.themes[id]) hide = true; }
            card.style.display = hide ? 'none' : '';
        });
        scrubMarkers(list); scrubMarkers(document.getElementById('forum-thread-content'));
    }
    var MARK = /\[\[sos-theme:([A-Za-z0-9+\/=]+)\]\]/;
    function scrubMarkers(root) {
        if (!root) return;
        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [], n;
        while ((n = walker.nextNode())) { if (n.nodeValue.indexOf('[[sos-theme:') >= 0) nodes.push(n); }
        nodes.forEach(function (node) {
            var m = node.nodeValue.match(MARK), host = node.parentElement;
            if (m && root.id === 'forum-thread-content' && host && !host.getAttribute('data-sos-themed')) {
                var parsed = null; try { parsed = window.SOS.themes.fromMarker(m[1]); } catch (e) { parsed = null; }
                node.nodeValue = node.nodeValue.replace(MARK, '');
                host.setAttribute('data-sos-themed', '1');
                host.insertAdjacentHTML('afterend', themeCardHtml(parsed, m[1]));
            } else { node.nodeValue = node.nodeValue.replace(/\[\[sos-theme:[^\]]*(\]\])?/g, ''); }
        });
    }
    function themeCardHtml(parsed, b64) {
        if (!parsed) return '<div class="sos-theme-card bad"><i class="fa-solid fa-triangle-exclamation"></i> This theme could not be read.</div>';
        var t = parsed.tokens, base = t.base || 'dark', bg = t.bg || (base === 'light' ? '#e6e9ef' : '#09090b'), tx = t.text || (base === 'light' ? '#1f2430' : '#ffffff'), ac = t.accent || '#3b82f6', sf = t.surface || '#ffffff';
        return '<div class="sos-theme-card" data-b64="' + esc(b64) + '"><div class="sh-theme-prev big" style="--tb:' + bg + ';--tt:' + tx + ';--ta:' + ac + ';--ts:' + sf + '"><i class="sh-tp-bar"></i><i class="sh-tp-card"></i><i class="sh-tp-line"></i><i class="sh-tp-line s"></i></div>' +
            '<div class="sos-theme-info"><b>' + esc(parsed.name) + '</b><span>' + (base === 'light' ? 'Light' : 'Dark') + ' theme &middot; accent ' + esc(ac) + '</span>' +
            '<div class="sos-theme-btns"><button type="button" class="p10-btn p10-btn-primary" data-theme-import="apply"><i class="fa-solid fa-wand-magic-sparkles"></i> Import and apply</button><button type="button" class="p10-btn p10-btn-ghost" data-theme-import="save"><i class="fa-regular fa-bookmark"></i> Save to my themes</button></div></div></div>';
    }
    document.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('[data-theme-import]'); if (!b) return;
        var card = b.closest('.sos-theme-card'), b64 = card && card.getAttribute('data-b64');
        try {
            var parsed = window.SOS.themes.fromMarker(b64), rec = window.SOS.themes.save(parsed.name, parsed.tokens);
            if (b.getAttribute('data-theme-import') === 'apply') window.SOS.themes.apply(rec.id);
            toast(b.getAttribute('data-theme-import') === 'apply' ? 'Theme "' + rec.name + '" applied' : 'Saved "' + rec.name + '" to your themes');
        } catch (er) { toast(er.message || 'Could not import that theme', true); }
    });

    function forumEnhance() {
        var bar = document.querySelector('#view-forum .forum-sort-row');
        if (bar && !document.getElementById('fb-forum-themes')) {
            var share = document.createElement('button'); share.type = 'button'; share.className = 'forum-sort-btn fb-forum-btn'; share.id = 'fb-forum-share';
            share.innerHTML = '<i class="fa-solid fa-palette"></i> Share a theme'; share.addEventListener('click', function () { window.sosShareTheme(); });
            var browse = document.createElement('button'); browse.type = 'button'; browse.className = 'forum-sort-btn fb-forum-btn'; browse.id = 'fb-forum-themes';
            browse.innerHTML = '<i class="fa-solid fa-swatchbook"></i> Themes'; browse.title = 'Show only shared themes';
            browse.addEventListener('click', function () { forumMode = forumMode === 'themes' ? null : 'themes'; browse.classList.toggle('active', forumMode === 'themes'); idsAt = 0; loadIdSets().then(applyForumFilter); });
            var fbl = document.createElement('button'); fbl.type = 'button'; fbl.className = 'forum-sort-btn fb-forum-btn'; fbl.innerHTML = '<i class="fa-solid fa-lightbulb"></i> Feedback board'; fbl.addEventListener('click', function () { window.switchTab('feedback'); });
            bar.appendChild(browse); bar.appendChild(share); bar.appendChild(fbl);
        }
        loadIdSets().then(applyForumFilter);
        if (!forumMO) {
            var target = document.getElementById('view-forum');
            if (target) { forumMO = new MutationObserver(function () { clearTimeout(forumMO._t); forumMO._t = setTimeout(applyForumFilter, 60); }); forumMO.observe(target, { childList: true, subtree: true }); }
        }
    }

    window.sosShareTheme = function (id) {
        if (!init()) { toast('Still connecting. Try again in a moment.', true); return; }
        if (!uid()) { toast('Sign in to share a theme in the forum.', true); return; }
        var T = window.SOS && window.SOS.themes; if (!T) return;
        var profs = T.presets.concat(T.user()).filter(function (p) { return !p.reset; });
        var cur = T.active(), curId = String(cur.id).replace('preview:', '');
        var pick = id && profs.some(function (p) { return p.id === id; }) ? id : (profs.some(function (p) { return p.id === curId; }) ? curId : (profs[0] || {}).id);
        modal('<h3><i class="fa-solid fa-palette"></i> Share a theme</h3><p class="fb-modal-sub">Other students can import it with one click. Only colours and style are shared, never your data.</p>' +
            '<label class="fb-lbl" for="fb-t-pick">Theme</label><select id="fb-t-pick" class="p10-select fb-full">' + profs.map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === pick ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select>' +
            '<label class="fb-lbl" for="fb-t-title">Post title</label><input id="fb-t-title" class="p10-input fb-full" maxlength="100">' +
            '<label class="fb-lbl" for="fb-t-desc">Description (optional)</label><textarea id="fb-t-desc" class="p10-textarea fb-full" rows="3" maxlength="600" placeholder="Tell people what it is good for"></textarea>' +
            '<div class="fb-err" id="fb-t-err" aria-live="polite"></div><div class="fb-modal-acts"><button type="button" class="p10-btn p10-btn-ghost" data-close>Cancel</button><button type="button" class="p10-btn p10-btn-primary" id="fb-t-send"><i class="fa-solid fa-share-nodes"></i> Post to forum</button></div>',
            function (ov, close) {
                var setTitle = function () { var p = T.find($('#fb-t-pick', ov).value); $('#fb-t-title', ov).value = 'Theme: ' + (p ? p.name : ''); };
                setTitle(); $('#fb-t-pick', ov).addEventListener('change', setTitle);
                $('#fb-t-send', ov).addEventListener('click', function () {
                    var title = $('#fb-t-title', ov).value.trim(), desc = $('#fb-t-desc', ov).value.trim(), err = $('#fb-t-err', ov), btn = this;
                    if (title.length < 4) { err.textContent = 'Please add a title.'; return; }
                    var hit = bannedHit(title + ' ' + desc); if (hit) { err.textContent = 'This contains a banned word ("' + hit + '").'; return; }
                    var marker; try { marker = T.toMarker($('#fb-t-pick', ov).value); } catch (e) { err.textContent = 'That theme could not be shared.'; return; }
                    btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Posting';
                    addDoc(collection(db, 'forum_posts'), { uid: uid(), displayName: myName(), title: title, body: (desc ? desc + '\n\n' : 'A theme for Student OS.\n\n') + '[[sos-theme:' + marker + ']]', subject: 'other', kind: 'theme',
                        upvotes: [], upvoteCount: 0, replyCount: 0, solved: false, createdAt: serverTimestamp() })
                        .then(function () { toast('Shared in the forum'); idsAt = 0; close(); }, function (er) { err.textContent = permMsg(er); btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-share-nodes"></i> Post to forum'; });
                });
            });
    };

    (function boot(n) { if (hookSwitch()) { init(); return; } if (n < 120) setTimeout(function () { boot(n + 1); }, 150); })(0);
    window.SOSFeedback = { open: function () { window.switchTab('feedback'); }, state: st };
})();
