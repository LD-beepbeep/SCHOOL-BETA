/* ================================================================
   StudentOS: typography-themes.js
   Engine for (1) typography + accessibility preferences and
   (2) Theme Profiles (presets, saved profiles, JSON export/import).
   No UI here: the Settings pages live in settings-hub.js.

   Public API: window.SOS = { prefs, fonts, themes }
   Storage   : DB keys os_ui_prefs, os_theme_profiles, os_theme_active,
               os_custom_font (metadata). Custom font BYTES live in this
               device's IndexedDB ("sos-fonts"); they are too large to sync.
   Early apply: small localStorage mirrors so there is no flash on load.
   ================================================================ */
(function () {
    'use strict';

    var LS_PREFS = 'sos_ui_prefs_cache';
    var LS_THEME = 'sos_theme_cache';
    var root = document.documentElement;

    /* ---------- small helpers ---------- */
    function dbGet(k, d) {
        try { if (window.DB && typeof window.DB.get === 'function') { var v = window.DB.get(k, undefined); if (v !== undefined && v !== null) return v; } } catch (e) {}
        return d;
    }
    function dbSet(k, v) { try { if (window.DB && typeof window.DB.set === 'function') window.DB.set(k, v); } catch (e) {} }
    function lsGet(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
    function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
    function emit(name, detail) { try { document.dispatchEvent(new CustomEvent(name, { detail: detail || {} })); } catch (e) {} }
    function clamp(n, a, b) { n = +n; if (!isFinite(n)) return a; return Math.min(b, Math.max(a, n)); }
    function ensureStyle(id) {
        var el = document.getElementById(id);
        if (!el) { el = document.createElement('style'); el.id = id; document.head.appendChild(el); }
        return el;
    }

    /* ================================================================
       1. TYPOGRAPHY + ACCESSIBILITY PREFERENCES
       ================================================================ */
    var BUILTIN_FONTS = {
        inter:    { label: 'Inter (default)',               stack: "'Inter', sans-serif" },
        system:   { label: 'System UI',                     stack: "system-ui, -apple-system, 'Segoe UI', sans-serif" },
        rounded:  { label: 'Rounded',                       stack: "'Nunito', 'Varela Round', 'Segoe UI', sans-serif" },
        serif:    { label: 'Serif',                         stack: "Georgia, 'Times New Roman', serif" },
        mono:     { label: 'Monospace',                     stack: "'JetBrains Mono', 'Courier New', monospace" },
        dyslexic: { label: 'OpenDyslexic (dyslexia-friendly)', stack: "'OpenDyslexic', 'Comic Sans MS', 'Segoe UI', sans-serif" }
    };
    var FONT_KEYS = Object.keys(BUILTIN_FONTS).concat(['google', 'custom']);

    var DEFAULT_PREFS = {
        fontKey: 'inter', googleFont: '',
        lineHeight: 0,        /* 0 = app default */
        letterSpacing: 0,     /* em */
        wordSpacing: 0,       /* em */
        dyslexia: false,
        highContrast: false, reduceTransparency: false, underlineLinks: false,
        largeTargets: false, focusRing: false
    };
    var prefs = Object.assign({}, DEFAULT_PREFS);

    function cleanFontName(n) {
        n = String(n == null ? '' : n).replace(/\s+/g, ' ').trim();
        return /^[A-Za-z0-9][A-Za-z0-9 \-]{0,48}$/.test(n) ? n : '';
    }
    function sanitizePrefs(p) {
        var o = {};
        if ('fontKey' in p) o.fontKey = FONT_KEYS.indexOf(p.fontKey) >= 0 ? p.fontKey : 'inter';
        if ('googleFont' in p) o.googleFont = cleanFontName(p.googleFont);
        if ('lineHeight' in p) o.lineHeight = p.lineHeight ? clamp(p.lineHeight, 1.1, 2.4) : 0;
        if ('letterSpacing' in p) o.letterSpacing = clamp(p.letterSpacing, 0, 0.25);
        if ('wordSpacing' in p) o.wordSpacing = clamp(p.wordSpacing, 0, 0.6);
        ['dyslexia', 'highContrast', 'reduceTransparency', 'underlineLinks', 'largeTargets', 'focusRing']
            .forEach(function (k) { if (k in p) o[k] = !!p[k]; });
        return o;
    }
    function effectivePrefs() {
        var e = Object.assign({}, prefs);
        if (e.dyslexia) {
            e.fontKey = 'dyslexic';
            e.letterSpacing = Math.max(e.letterSpacing, 0.05);
            e.wordSpacing = Math.max(e.wordSpacing, 0.16);
            e.lineHeight = Math.max(e.lineHeight || 0, 1.8);
        }
        return e;
    }
    function fontStack(e) {
        if (e.fontKey === 'google' && e.googleFont) return "'" + e.googleFont + "', sans-serif";
        if (e.fontKey === 'custom') return "'SOS Custom', sans-serif";
        return (BUILTIN_FONTS[e.fontKey] || BUILTIN_FONTS.inter).stack;
    }

    var SURFACES = '.min-card, .widget-item, .modal-panel, .p10-section, .forum-post-card, .sh-card, .fb-card';

    function applyPrefs() {
        var e = effectivePrefs(), stack = fontStack(e), css = '';
        css += 'html body, html input, html textarea, html select, html button { font-family: ' + stack + ' !important; }\n';
        var body = '';
        if (e.lineHeight) body += 'line-height:' + e.lineHeight + ';';
        if (e.letterSpacing) body += 'letter-spacing:' + e.letterSpacing + 'em;';
        if (e.wordSpacing) body += 'word-spacing:' + e.wordSpacing + 'em;';
        if (body) css += 'html body { ' + body + ' }\n';
        if (e.lineHeight) css += 'html p, html li, html label, html textarea, html #note-editor, html .forum-thread, html .p10-row-sub { line-height:' + e.lineHeight + '; }\n';
        if (e.highContrast) {
            css += 'html.sos-hc { --text-main:#fff !important; --text-muted:rgba(255,255,255,.86) !important; --glass-border-color:rgba(255,255,255,.6) !important; --glass-border:1px solid rgba(255,255,255,.6) !important; }\n';
            css += 'html.sos-hc[data-theme="light"] { --text-main:#000 !important; --text-muted:rgba(0,0,0,.82) !important; --glass-border-color:rgba(0,0,0,.65) !important; --glass-border:rgba(0,0,0,.65) !important; }\n';
            css += 'html.sos-hc ' + SURFACES.split(', ').join(', html.sos-hc ') + ', html.sos-hc button, html.sos-hc input, html.sos-hc select, html.sos-hc textarea { border:1px solid var(--glass-border-color) !important; }\n';
        }
        if (e.reduceTransparency) {
            css += 'html.sos-rt *, html.sos-rt *::before, html.sos-rt *::after { backdrop-filter:none !important; -webkit-backdrop-filter:none !important; }\n';
            css += 'html.sos-rt ' + SURFACES.split(', ').join(', html.sos-rt ') + ', html.sos-rt nav, html.sos-rt #p10-stab-sidebar, html.sos-rt #sh-sidebar { background: var(--bg-color) !important; border:1px solid var(--glass-border-color) !important; }\n';
        }
        if (e.underlineLinks) css += 'html.sos-ul a, html.sos-ul a:hover { text-decoration:underline !important; text-underline-offset:2px; }\n';
        if (e.largeTargets) css += 'html.sos-lt button, html.sos-lt [role="button"], html.sos-lt select, html.sos-lt .p10-toggle, html.sos-lt .nav-btn, html.sos-lt input[type="checkbox"], html.sos-lt input[type="radio"] { min-height:44px; }\nhtml.sos-lt button, html.sos-lt .nav-btn { min-width:44px; }\n';
        if (e.focusRing) css += 'html.sos-fr :focus-visible { outline:3px solid var(--accent, #3b82f6) !important; outline-offset:2px !important; border-radius:6px; }\n';
        ensureStyle('sos-prefs-css').textContent = css;
        root.style.setProperty('--app-font', stack);
        root.classList.toggle('sos-hc', !!e.highContrast);
        root.classList.toggle('sos-rt', !!e.reduceTransparency);
        root.classList.toggle('sos-ul', !!e.underlineLinks);
        root.classList.toggle('sos-lt', !!e.largeTargets);
        root.classList.toggle('sos-fr', !!e.focusRing);
        if (e.fontKey === 'google' && e.googleFont) loadGoogleFont(e.googleFont);
        if (e.fontKey === 'custom') loadCustomFont();
    }

    function persistPrefs() { lsSet(LS_PREFS, prefs); dbSet('os_ui_prefs', prefs); }
    function setPrefs(patch, quiet) {
        Object.assign(prefs, sanitizePrefs(patch || {}));
        persistPrefs(); applyPrefs();
        if (!quiet) emit('sos:prefs-changed', { prefs: Object.assign({}, prefs) });
        return Object.assign({}, prefs);
    }
    function loadPrefs() {
        var cloud = dbGet('os_ui_prefs', null), cache = lsGet(LS_PREFS);
        var src = cloud && typeof cloud === 'object' ? cloud : (cache && typeof cache === 'object' ? cache : {});
        prefs = Object.assign({}, DEFAULT_PREFS, sanitizePrefs(src));
        /* migrate the old "App Font" select (p13_font) once */
        if (!src.fontKey) {
            var old = lsGet('p13_font');
            if (old && BUILTIN_FONTS[old] && old !== 'inter') prefs.fontKey = old;
        }
    }

    /* ---------- Google Fonts ---------- */
    var gfStatus = { name: '', state: 'idle' };
    function loadGoogleFont(name) {
        name = cleanFontName(name);
        return new Promise(function (resolve) {
            if (!name) { resolve(false); return; }
            var href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(name).replace(/%20/g, '+') + ':wght@300;400;500;600;700&display=swap';
            var link = document.getElementById('sos-gfont');
            if (link && link.getAttribute('href') === href && gfStatus.state === 'ok') { resolve(true); return; }
            if (!link) { link = document.createElement('link'); link.id = 'sos-gfont'; link.rel = 'stylesheet'; document.head.appendChild(link); }
            gfStatus = { name: name, state: 'loading' };
            link.onload = function () {
                var fam = '16px "' + name + '"';
                var done = function (ok) { gfStatus = { name: name, state: ok ? 'ok' : 'error' }; emit('sos:font-status', gfStatus); resolve(ok); };
                if (document.fonts && document.fonts.load) {
                    document.fonts.load(fam, 'Abc').then(function (list) { done(list && list.length > 0); }, function () { done(false); });
                } else done(true);
            };
            link.onerror = function () { gfStatus = { name: name, state: 'error' }; emit('sos:font-status', gfStatus); resolve(false); };
            link.setAttribute('href', href);
        });
    }
    /* Try a Google font; only keep it if it really exists. */
    function useGoogleFont(name) {
        name = cleanFontName(name);
        if (!name) return Promise.resolve({ ok: false, reason: 'Enter a font name (letters, numbers, spaces and hyphens).' });
        return loadGoogleFont(name).then(function (ok) {
            if (!ok) return { ok: false, reason: 'Could not find "' + name + '" on Google Fonts. Check the spelling and try again.' };
            setPrefs({ googleFont: name, fontKey: 'google', dyslexia: false });
            return { ok: true, name: name };
        });
    }

    /* ---------- Custom font upload (device-local) ---------- */
    var IDB_NAME = 'sos-fonts', customLoaded = false;
    function idb() {
        return new Promise(function (res, rej) {
            if (!window.indexedDB) { rej(new Error('IndexedDB is not available')); return; }
            var r = indexedDB.open(IDB_NAME, 1);
            r.onupgradeneeded = function () { r.result.createObjectStore('fonts'); };
            r.onsuccess = function () { res(r.result); };
            r.onerror = function () { rej(r.error); };
        });
    }
    function idbOp(mode, fn) {
        return idb().then(function (db) {
            return new Promise(function (res, rej) {
                var tx = db.transaction('fonts', mode), st = tx.objectStore('fonts'), req = fn(st);
                tx.oncomplete = function () { res(req && req.result); db.close(); };
                tx.onerror = tx.onabort = function () { rej(tx.error); db.close(); };
            });
        });
    }
    var MAX_FONT_BYTES = 4 * 1024 * 1024;
    function uploadFont(file) {
        if (!file) return Promise.resolve({ ok: false, reason: 'No file chosen.' });
        var ext = (file.name.split('.').pop() || '').toLowerCase();
        if (['ttf', 'woff2', 'woff', 'otf'].indexOf(ext) < 0) return Promise.resolve({ ok: false, reason: 'Please choose a .ttf or .woff2 font file.' });
        if (file.size > MAX_FONT_BYTES) return Promise.resolve({ ok: false, reason: 'That file is larger than 4 MB.' });
        return file.arrayBuffer().then(function (buf) {
            var face = new FontFace('SOS Custom', buf.slice(0));
            return face.load().then(function () {
                document.fonts.add(face); customLoaded = true;
                return idbOp('readwrite', function (st) { return st.put({ bytes: buf, ext: ext }, 'custom'); }).catch(function () { /* still usable this session */ });
            }).then(function () {
                dbSet('os_custom_font', { name: file.name, size: file.size, ext: ext, at: Date.now() });
                setPrefs({ fontKey: 'custom', dyslexia: false });
                return { ok: true, name: file.name };
            }, function () { return { ok: false, reason: 'That file could not be read as a font.' }; });
        }, function () { return { ok: false, reason: 'The file could not be read.' }; });
    }
    function loadCustomFont() {
        if (customLoaded) return Promise.resolve(true);
        return idbOp('readonly', function (st) { return st.get('custom'); }).then(function (rec) {
            if (!rec || !rec.bytes) { emit('sos:font-status', { name: 'custom', state: 'missing' }); return false; }
            var face = new FontFace('SOS Custom', rec.bytes.slice(0));
            return face.load().then(function () { document.fonts.add(face); customLoaded = true; emit('sos:font-status', { name: 'custom', state: 'ok' }); return true; });
        }).catch(function () { emit('sos:font-status', { name: 'custom', state: 'missing' }); return false; });
    }
    function removeCustomFont() {
        customLoaded = false;
        dbSet('os_custom_font', null);
        if (prefs.fontKey === 'custom') setPrefs({ fontKey: 'inter' });
        return idbOp('readwrite', function (st) { return st.delete('custom'); }).catch(function () {});
    }
    function customFontMeta() { return dbGet('os_custom_font', null); }

    /* ================================================================
       2. THEME PROFILES
       ================================================================ */
    var HEX = /^#[0-9a-f]{6}$/i;
    var COLOR_KEYS = ['accent', 'bg', 'surface', 'text', 'muted', 'border', 'hover', 'icon', 'nav', 'modal', 'input', 'clock', 'ambient'];
    var SHADOWS = ['none', 'soft', 'strong'];

    var PRESETS = [
        { id: 'preset:dark',     name: 'Default Dark',   reset: true, tokens: { base: 'dark',  accent: '#3b82f6' } },
        { id: 'preset:light',    name: 'Default Light',  reset: true, tokens: { base: 'light', accent: '#3b82f6' } },
        { id: 'preset:midnight', name: 'Midnight',       tokens: { base: 'dark',  accent: '#7c9cff', bg: '#0b1020', surface: '#9db4ff', surfaceOpacity: 0.07, text: '#eef2ff', border: '#9db4ff', borderOpacity: 0.16 } },
        { id: 'preset:ocean',    name: 'Ocean',          tokens: { base: 'dark',  accent: '#22d3ee', bg: '#061a22', surface: '#7dd3fc', surfaceOpacity: 0.07, text: '#e6faff', border: '#7dd3fc', borderOpacity: 0.16 } },
        { id: 'preset:forest',   name: 'Forest',         tokens: { base: 'dark',  accent: '#34d399', bg: '#0a1410', surface: '#86efac', surfaceOpacity: 0.06, text: '#ecfdf5', border: '#86efac', borderOpacity: 0.15 } },
        { id: 'preset:sunset',   name: 'Sunset',         tokens: { base: 'dark',  accent: '#fb7185', bg: '#1a0f14', surface: '#fda4af', surfaceOpacity: 0.07, text: '#fff1f2', border: '#fda4af', borderOpacity: 0.16 } },
        { id: 'preset:amoled',   name: 'AMOLED Black',   tokens: { base: 'dark',  accent: '#a78bfa', bg: '#000000', surface: '#ffffff', surfaceOpacity: 0.05, text: '#ffffff', border: '#ffffff', borderOpacity: 0.12 } },
        { id: 'preset:nord',     name: 'Nord',           tokens: { base: 'dark',  accent: '#88c0d0', bg: '#2e3440', surface: '#d8dee9', surfaceOpacity: 0.08, text: '#eceff4', border: '#d8dee9', borderOpacity: 0.16 } },
        { id: 'preset:paper',    name: 'Paper',          tokens: { base: 'light', accent: '#b45309', bg: '#f1e9d8', surface: '#fffaf0', surfaceOpacity: 0.7, text: '#3b2f1e', border: '#3b2f1e', borderOpacity: 0.14 } },
        { id: 'preset:contrast', name: 'High Contrast',  tokens: { base: 'dark',  accent: '#ffd60a', bg: '#000000', surface: '#ffffff', surfaceOpacity: 0.1, text: '#ffffff', border: '#ffffff', borderOpacity: 0.6 } }
    ];

    function cleanTokens(t, strict) {
        var errors = [], o = {};
        t = t && typeof t === 'object' ? t : {};
        o.base = t.base === 'light' ? 'light' : 'dark';
        COLOR_KEYS.forEach(function (k) {
            if (t[k] === undefined || t[k] === null || t[k] === '') return;
            var v = String(t[k]).trim();
            if (HEX.test(v)) o[k] = v.toLowerCase();
            else errors.push('"' + k + '" is not a valid #rrggbb colour');
        });
        if (t.surfaceOpacity != null) o.surfaceOpacity = clamp(t.surfaceOpacity, 0, 1);
        if (t.borderOpacity != null) o.borderOpacity = clamp(t.borderOpacity, 0, 1);
        if (t.radius != null && t.radius !== '') o.radius = Math.round(clamp(t.radius, 0, 32));
        if (t.blur != null && t.blur !== '') o.blur = Math.round(clamp(t.blur, 0, 40));
        if (t.shadow != null) { if (SHADOWS.indexOf(t.shadow) >= 0) o.shadow = t.shadow; else errors.push('"shadow" must be none, soft or strong'); }
        if (t.font != null && t.font !== '') {
            var f = String(t.font);
            if (BUILTIN_FONTS[f]) o.font = f;
            else if (f.indexOf('google:') === 0 && cleanFontName(f.slice(7))) o.font = 'google:' + cleanFontName(f.slice(7));
            else errors.push('"font" must be a built-in font or google:<name>');
        }
        if (strict && errors.length) { var e = new Error(errors.join('; ')); e.list = errors; throw e; }
        return o;
    }
    function cleanName(n) { return String(n == null ? '' : n).replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40) || 'Untitled theme'; }

    function hexToRgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
    function rgba(h, a) { var c = hexToRgb(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (Math.round(a * 1000) / 1000) + ')'; }

    var themeSetProps = [];
    function setImp(name, val) { root.style.setProperty(name, val, 'important'); if (themeSetProps.indexOf(name) < 0) themeSetProps.push(name); }
    function clearThemeProps() {
        themeSetProps.forEach(function (p) { root.style.removeProperty(p); });
        themeSetProps = [];
        var s = document.getElementById('sos-theme-css'); if (s) s.textContent = '';
    }

    var applying = false;
    var activeTokens = null;   /* tokens currently applied (working copy) */
    var activeId = 'preset:dark';

    function applyTokens(t, isReset) {
        applying = true;
        try {
            t = cleanTokens(t, false);
            clearThemeProps();
            if (typeof window.setThemeMode === 'function') window.setThemeMode(t.base);
            else if (t.base === 'light') root.setAttribute('data-theme', 'light'); else root.removeAttribute('data-theme');
            if (t.accent && typeof window.setAccent === 'function') window.setAccent(t.accent);
            if (!isReset) {
                var light = t.base === 'light', hc = !!prefs.highContrast;
                if (t.accent) setImp('--accent', t.accent);
                if (t.bg) setImp('--bg-color', t.bg);
                if (t.surface || t.surfaceOpacity != null) {
                    var sOp = t.surfaceOpacity != null ? t.surfaceOpacity : (light ? 0.6 : 0.05);
                    var sCol = t.surface || (light ? '#ffffff' : '#ffffff');
                    setImp('--glass-panel', rgba(sCol, sOp));
                    setImp('--sos-card', rgba(sCol, sOp));
                }
                if (t.text && !hc) {
                    setImp('--text-main', t.text);
                    setImp('--text-muted', rgba(t.text, 0.62));
                    setImp('--glass-hover', rgba(t.text, 0.08));
                }
                if ((t.border || t.borderOpacity != null) && !hc) {
                    var bCol = t.border || (t.text || (light ? '#141823' : '#ffffff'));
                    var bOp = t.borderOpacity != null ? t.borderOpacity : 0.12;
                    setImp('--glass-border-color', rgba(bCol, bOp));
                    setImp('--glass-border', light ? rgba(bCol, bOp) : '1px solid ' + rgba(bCol, bOp));
                }
                if (t.muted && !hc) setImp('--text-muted', t.muted);
                if (t.hover) { var hv = rgba(t.hover, light ? 0.14 : 0.2); setImp('--sos-hover-surface', hv); setImp('--glass-hover', hv); }
                if (t.icon) setImp('--sos-icon', t.icon);
                if (t.nav) setImp('--sos-nav', t.nav);
                if (t.modal) setImp('--sos-modal', t.modal);
                if (t.input) setImp('--sos-input', t.input);
                var css = '';
                if (t.icon) css += 'html .nav-btn:not(.active) i, html .sh-nav-btn:not(.active) i, html .mbd-tool i, html .min-card h3 i, html .min-card i:not([class*="text-"]):not(.fa-circle-check):not(.fa-bell) { color: var(--sos-icon) !important; }\n';
                if (t.nav) css += 'html body > nav, html #sh-sidebar { background: var(--sos-nav) !important; }\n';
                if (t.modal) css += 'html .modal-panel, html .fb-modal, html .sos-remind, html .sh-toast, html .p67-modal, html .p67-confirm { background: var(--sos-modal) !important; }\n';
                if (t.input) css += 'html .bare-input, html input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]):not([type="file"]), html textarea, html select, html .p10-input, html .p10-select, html .p10-textarea, html .bd-text { background: var(--sos-input) !important; }\n';
                if (t.radius != null) css += 'html ' + SURFACES.split(', ').join(', html ') + ' { border-radius:' + t.radius + 'px !important; }\n';
                if (t.blur != null) css += 'html:not(.sos-rt) ' + SURFACES.split(', ').join(', html:not(.sos-rt) ') + ' { -webkit-backdrop-filter:blur(' + t.blur + 'px) !important; backdrop-filter:blur(' + t.blur + 'px) !important; }\n';
                if (t.shadow) {
                    var sh = { none: 'none', soft: '0 8px 24px rgba(0,0,0,.18)', strong: '0 16px 48px rgba(0,0,0,.42)' }[t.shadow];
                    css += 'html ' + SURFACES.split(', ').join(', html ') + ' { box-shadow:' + sh + ' !important; }\n';
                }
                ensureStyle('sos-theme-css').textContent = css;
                if (t.clock && typeof window.setClockColor === 'function') window.setClockColor(t.clock);
                if (t.ambient && typeof window.setBg === 'function') window.setBg(t.ambient);
                if (t.font) {
                    if (t.font.indexOf('google:') === 0) { setPrefs({ googleFont: t.font.slice(7), fontKey: 'google', dyslexia: false }); }
                    else setPrefs({ fontKey: t.font, dyslexia: t.font === 'dyslexic' });
                }
            }
            activeTokens = t;
            lsSet(LS_THEME, { id: activeId, tokens: t, reset: !!isReset });
        } finally { applying = false; }
    }

    function userProfiles() { var a = dbGet('os_theme_profiles', null); if (!Array.isArray(a)) a = lsGet('sos_theme_profiles_cache') || []; return a.filter(function (p) { return p && p.id && p.tokens; }); }
    function saveProfiles(a) { dbSet('os_theme_profiles', a); lsSet('sos_theme_profiles_cache', a); }
    function findProfile(id) {
        for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === id) return PRESETS[i];
        var u = userProfiles(); for (var j = 0; j < u.length; j++) if (u[j].id === id) return u[j];
        return null;
    }
    function applyProfile(id, quiet) {
        var p = findProfile(id); if (!p) return false;
        activeId = id;
        applyTokens(p.tokens, !!p.reset);
        dbSet('os_theme_active', id);
        if (!quiet) emit('sos:theme-changed', { id: id, tokens: activeTokens });
        return true;
    }
    function preview(tokens) {   /* live edit: apply without saving a profile */
        activeId = activeId.indexOf('preview:') === 0 ? activeId : 'preview:' + activeId;
        applyTokens(tokens, false);
        emit('sos:theme-changed', { id: activeId, tokens: activeTokens, preview: true });
    }
    function newId() { return 'user:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
    function saveProfile(name, tokens, id) {
        var list = userProfiles(), t = cleanTokens(tokens, false), rec;
        if (id) { rec = list.filter(function (p) { return p.id === id; })[0]; }
        if (rec) { rec.tokens = t; if (name) rec.name = cleanName(name); }
        else { rec = { id: newId(), name: cleanName(name), tokens: t, created: Date.now() }; list.push(rec); }
        saveProfiles(list);
        activeId = rec.id; dbSet('os_theme_active', rec.id); activeTokens = t;
        emit('sos:theme-changed', { id: rec.id, tokens: t, saved: true });
        return rec;
    }
    function renameProfile(id, name) { var l = userProfiles(); l.forEach(function (p) { if (p.id === id) p.name = cleanName(name); }); saveProfiles(l); emit('sos:theme-changed', { id: activeId }); }
    function deleteProfile(id) {
        saveProfiles(userProfiles().filter(function (p) { return p.id !== id; }));
        if (activeId === id) applyProfile('preset:dark');
        else emit('sos:theme-changed', { id: activeId });
    }
    function duplicateProfile(id) {
        var p = findProfile(id); if (!p) return null;
        return saveProfile(p.name + ' copy', p.reset ? { base: p.tokens.base, accent: p.tokens.accent } : p.tokens);
    }

    /* ---------- JSON export / import (community sharing) ---------- */
    var FORMAT = 'studentos-theme';
    function exportObject(id) {
        var p = findProfile(id) || { name: 'Current theme', tokens: activeTokens || { base: 'dark' } };
        return { format: FORMAT, version: 1, name: p.name, tokens: cleanTokens(p.tokens, false) };
    }
    function exportJSON(id) { return JSON.stringify(exportObject(id), null, 2); }
    function parseThemeJSON(text) {
        text = String(text || '').trim();
        if (!text) throw new Error('Paste or choose a theme file first.');
        if (text.length > 20000) throw new Error('That is too large to be a theme file.');
        var obj;
        try { obj = JSON.parse(text); } catch (e) { throw new Error('That is not valid JSON.'); }
        if (!obj || typeof obj !== 'object' || obj.format !== FORMAT) throw new Error('This is not a Student OS theme (missing "format": "' + FORMAT + '").');
        if (obj.version !== 1) throw new Error('Unsupported theme version.');
        if (!obj.tokens || typeof obj.tokens !== 'object') throw new Error('The theme has no "tokens".');
        return { name: cleanName(obj.name), tokens: cleanTokens(obj.tokens, true) };
    }
    function importJSON(text, applyNow) {
        var t = parseThemeJSON(text);
        var rec = saveProfile(t.name, t.tokens);
        if (applyNow !== false) applyProfile(rec.id);
        return rec;
    }
    /* compact base64 used inside forum posts */
    function toMarker(id) { return btoa(unescape(encodeURIComponent(JSON.stringify(exportObject(id))))); }
    function fromMarker(b64) { return parseThemeJSON(decodeURIComponent(escape(atob(String(b64).replace(/\s+/g, ''))))); }

    /* The existing accent picker calls setAccent(); route that into the active theme so it is not ignored */
    function hookAccent() {
        if (typeof window.setAccent !== 'function' || window.setAccent._sos) return;
        var orig = window.setAccent;
        window.setAccent = function (c) {
            var r = orig.apply(this, arguments);
            if (!applying && /^#[0-9a-f]{6}$/i.test(String(c)) && activeTokens && themeSetProps.indexOf('--accent') >= 0) {
                activeTokens = Object.assign({}, activeTokens, { accent: String(c).toLowerCase() });
                setImp('--accent', activeTokens.accent);
                emit('sos:theme-changed', { id: activeId, tokens: activeTokens, preview: true });
            }
            return r;
        };
        window.setAccent._sos = true;
    }
    function hookOldFontSelect() {
        window._p13applyFont = function (val) { setPrefs({ fontKey: BUILTIN_FONTS[val] ? val : 'inter', dyslexia: false }); };
    }

    /* ---------- boot ---------- */
    function currentBase() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }
    function restoreTheme() {
        var id = dbGet('os_theme_active', null);
        var p = id && findProfile(id);
        if (p && !p.reset) { applyProfile(id, true); return; }               /* custom colours: re-apply */
        if (p) { activeId = id; activeTokens = { base: currentBase() }; }     /* default preset: leave the app's own Light/Dark state alone */
    }
    function isCustomActive() { var p = findProfile(activeId.replace('preview:', '')); return !!(p ? !p.reset : themeSetProps.length); }
    /* Toggling Light/Dark while custom colours are active would leave unreadable colours: fall back to the matching default. */
    function hookToggles() {
        ['toggleTheme', '_p10toggleTheme'].forEach(function (name) {
            var o = window[name]; if (typeof o !== 'function' || o._sos) return;
            window[name] = function () {
                var wasCustom = isCustomActive();
                var r = o.apply(this, arguments);
                if (wasCustom && !applying) { applyProfile(currentBase() === 'light' ? 'preset:light' : 'preset:dark'); }
                return r;
            };
            window[name]._sos = true;
        });
    }
    function boot() {
        loadPrefs(); applyPrefs(); hookAccent(); hookOldFontSelect(); hookToggles(); restoreTheme();
        emit('sos:prefs-changed', {}); emit('sos:theme-changed', { id: activeId });   /* lets the Settings pages refresh whenever the restored state arrives */
    }

    /* early: from localStorage mirrors (before the cloud document is hydrated) */
    (function early() {
        var cache = lsGet(LS_PREFS); if (cache) { prefs = Object.assign({}, DEFAULT_PREFS, sanitizePrefs(cache)); applyPrefs(); }
        var th = lsGet(LS_THEME); if (th && th.tokens && !th.reset) { activeId = th.id || 'preset:dark'; try { applyTokens(th.tokens, false); } catch (e) {} }
    })();

    /* once the workspace is hydrated (initApp), apply the authoritative cloud values */
    (function waitInit(n) {
        if (typeof window.initApp === 'function' && !window.initApp._sosTT) {
            var orig = window.initApp;
            window.initApp = function () { var r = orig.apply(this, arguments); try { boot(); } catch (e) { console.warn('sos boot', e); } return r; };
            window.initApp._sosTT = true;
            return;
        }
        if (n < 200) setTimeout(function () { waitInit(n + 1); }, 100);
    })(0);
    setTimeout(function () { hookAccent(); hookOldFontSelect(); hookToggles(); }, 500);
    /* belt and braces: if initApp ran before this module loaded, still pick up the cloud values */
    setTimeout(function () { try { boot(); } catch (e) {} }, 2500);

    window.SOS = {
        version: 1,
        prefs:  { get: function () { return Object.assign({}, prefs); }, set: setPrefs, defaults: DEFAULT_PREFS },
        fonts:  { builtin: BUILTIN_FONTS, useGoogle: useGoogleFont, upload: uploadFont, removeCustom: removeCustomFont, customMeta: customFontMeta,
                  status: function () { return gfStatus; }, loadCustom: loadCustomFont },
        themes: { presets: PRESETS, user: userProfiles, find: findProfile, apply: applyProfile, preview: preview, save: saveProfile, rename: renameProfile,
                  remove: deleteProfile, duplicate: duplicateProfile, exportJSON: exportJSON, exportObject: exportObject, importJSON: importJSON,
                  parse: parseThemeJSON, toMarker: toMarker, fromMarker: fromMarker, clean: cleanTokens,
                  active: function () { return { id: activeId, tokens: Object.assign({}, activeTokens || { base: root.getAttribute('data-theme') === 'light' ? 'light' : 'dark' }) }; },
                  boot: boot }
    };
})();
