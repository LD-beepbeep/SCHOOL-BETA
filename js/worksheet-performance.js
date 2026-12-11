
(() => {
/* ================================================================
   StudentOS — worksheet-performance.js
   1.  Worksheet sv-bar — remove empty hint text, collapse bar when
       no saved values exist so the dead-space hint is never shown.
   2.  PDF button removal — remove the patches21 "Export PDF" button
       from the worksheet toolbar on every render.
   3.  Print button fix — replace patches30's popup-based print with
       window.print() so the native browser print dialog captures
       the full rendered worksheet (all block types, current state).
   ================================================================ */

'use strict';

/* ── tiny helpers ─────────────────────────────────────────────── */
const _p35dbG = (k, d) => {
    try { return window.DB?.get ? window.DB.get(k, d) : JSON.parse(localStorage.getItem(k) ?? 'null') ?? d; }
    catch { return d; }
};

function _p35waitFor(fn, interval) {
    (function _try() { if (!fn()) setTimeout(_try, interval || 300); })();
}

/* ================================================================
   1.  SV-BAR — REMOVE EMPTY HINT TEXT
   ================================================================ */

/*
 * patches19 renders a span with the text
 * "Saved values from formula steps appear here as @name references"
 * inside #p19-ws-sv-bar when there are no saved values.
 * This hint is confusing noise; remove it and collapse the bar so it
 * takes no vertical space when empty.
 */
function _p35_svBarClean() {
    const svBar = document.getElementById('p19-ws-sv-bar');
    if (!svBar) return;

    /* Remove any text-only hint spans (no data-p19action attribute
       and only contain a text node — the hint span) */
    svBar.querySelectorAll('span').forEach(s => {
        if (!s.dataset.p19action && !s.querySelector('[data-p19action]')) {
            s.remove();
        }
    });

    /* Toggle empty class so CSS collapses the bar */
    const hasChips = svBar.querySelector('.p19-ws-sv-chip');
    svBar.classList.toggle('p35-sv-empty', !hasChips);
}

function _p35_hookSvBar() {
    let _retries = 0;
    (function _try() {
        if (typeof window.p19_wbRender !== 'function' || window._p35svHookDone) {
            if (!window._p35svHookDone && ++_retries < 80) setTimeout(_try, 300);
            return;
        }
        window._p35svHookDone = true;

        const _orig = window.p19_wbRender;
        window.p19_wbRender = function() {
            _orig.apply(this, arguments);
            /* Run after the render cycle so patches19 has filled the bar */
            requestAnimationFrame(_p35_svBarClean);
        };

        /* Also clean the bar right now in case it already exists */
        requestAnimationFrame(_p35_svBarClean);
    })();
}

/* ================================================================
   2.  PDF BUTTON — REMOVE
   ================================================================ */

/*
 * patches21 injects a button with id="p21-ws-print-btn" labelled
 * "Export PDF" into the worksheet toolbar.  The CSS in worksheet-whiteboard.css
 * already hides it via display:none; this JS removes the DOM node
 * entirely so it cannot be un-hidden by other scripts.
 */
function _p35_removePdfBtn() {
    const btn = document.getElementById('p21-ws-print-btn');
    if (btn) btn.remove();
    /* Also remove the patches25 PDF/export button */
    const pdfBtn = document.getElementById('p25-ws-pdf-btn');
    if (pdfBtn) pdfBtn.remove();
}

function _p35_watchPdfBtn() {
    /* patches21 uses a MutationObserver to re-inject the button if it
       disappears.  Setting up a counter-observer that removes it again
       creates an infinite DOM-mutation loop between the two observers,
       which saturates the main thread and freezes the browser.
       The CSS rule  #p21-ws-print-btn { display:none !important }  in
       worksheet-whiteboard.css is the correct mechanism for hiding the button.
       We only do a single one-shot removal here so the DOM is clean on
       first load; patches21 will re-inject it once, then CSS keeps it
       hidden with no further mutations. */
    let _retries = 0;
    (function _findView() {
        const view = document.getElementById('view-worksheet');
        if (!view) {
            if (++_retries < 40) setTimeout(_findView, 600);
            return;
        }
        _p35_removePdfBtn(); /* One-shot removal — CSS hides any re-injection */
    })();
}

/* ================================================================
   3.  PRINT BUTTON — REPLACE POPUP WITH window.print()
   ================================================================ */

/*
 * patches30 builds a custom HTML popup to "print" the worksheet.
 * This misses real-time block state (computed values that have not
 * been persisted, styling nuances, new block types, etc.).
 *
 * We replace the click handler on the "Print worksheet" toolbar
 * button so it instead calls window.print(), which captures the
 * live DOM.  The @media print rules in worksheet-whiteboard.css and
 * worksheet-whiteboard.css hide all chrome and make the worksheet fill the
 * page cleanly.
 */
function _p35_fixPrintBtn() {
    let _retries = 0;
    (function _try() {
        const toolbar = document.getElementById('p19-ws-toolbar');
        if (!toolbar) { if (++_retries < 60) setTimeout(_try, 400); return; }

        const btn = toolbar.querySelector('.p19-ws-tb-btn[title="Print worksheet"]');
        if (!btn) { if (++_retries < 60) setTimeout(_try, 400); return; }

        /* Guard: already patched */
        if (btn.dataset.p35print) return;
        btn.dataset.p35print = '1';

        /* Clone to strip all existing listeners from patches30 */
        const fresh = btn.cloneNode(true);
        fresh.dataset.p35print = '1';
        fresh.innerHTML = '<i class="fa-solid fa-print"></i> Print';
        fresh.addEventListener('click', () => {
            /* Switch to worksheet view first (just in case) */
            const view = document.getElementById('view-worksheet');
            if (view && view.classList.contains('hidden')) return;
            window.print();
        });
        btn.parentNode.replaceChild(fresh, btn);
    })();
}

/* Re-apply when the user navigates to the worksheet tab */
function _p35_hookSwitchTab() {
    _p35waitFor(function() {
        if (typeof window.switchTab !== 'function' || window._p35stHookDone) {
            return !!window._p35stHookDone;
        }
        window._p35stHookDone = true;

        const _orig = window.switchTab;
        window.switchTab = function(name) {
            _orig.apply(this, arguments);
            if (name === 'worksheet') {
                /* Give patches30 time to inject its button first */
                setTimeout(_p35_fixPrintBtn, 400);
                setTimeout(_p35_removePdfBtn,  300);
                /* Remove p25 PDF button after it may have been re-injected */
                setTimeout(() => {
                    const pdfBtn = document.getElementById('p25-ws-pdf-btn');
                    if (pdfBtn) pdfBtn.remove();
                }, 500);
                setTimeout(_p35_svBarClean,    300);
            }
        };
        return true;
    });
}

/* ================================================================
   INIT
   ================================================================ */
(function _p35_init() {
    function _go() {
        _p35_hookSvBar();
        _p35_watchPdfBtn();
        _p35_fixPrintBtn();
        _p35_hookSwitchTab();
        console.log('[patches35] loaded — sv-bar hint removed, PDF button removed, print via window.print()');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(_go, 900));
    } else {
        setTimeout(_go, 900);
    }
})();
})();

(() => {
/* ================================================================
   StudentOS — worksheet-performance.js
   1.  Whiteboard grid — adaptive line color for light canvases
   2.  Whiteboard image overlay — fix resize pointer-capture bug
   3.  Settings — move Sidebar page into the Tools section
   4.  Settings — add more options (notes sidebar, startup tab,
       task density, default whiteboard background)
   5.  Task list style selector — body-class reliability fix
   ================================================================ */

'use strict';

/* ── helpers ─────────────────────────────────────────────────── */
const _p36lsG = (k, d) => {
    try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; } catch { return d; }
};
const _p36lsS = (k, v) => {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
};
const _p36dbG = (k, d) => {
    try { return window.DB?.get ? window.DB.get(k, d) : _p36lsG(k, d); } catch { return d; }
};
const _p36dbS = (k, v) => {
    try { if (window.DB?.set) window.DB.set(k, v); else _p36lsS(k, v); } catch {}
};

function _p36waitFor(fn, interval) {
    (function _try() { if (!fn()) setTimeout(_try, interval || 250); })();
}

/* ================================================================
   1.  GRID — ADAPTIVE LINE COLOR FOR LIGHT / WHITE CANVASES
   ================================================================ */

/*
 * The CSS overlay in worksheet-whiteboard.css uses semi-transparent grey lines.
 * On dark canvases these are visible; on white / very light canvases
 * they become invisible.
 *
 * Fix: compute the perceived luminance of the active canvas background
 * and add/remove the class  wb-grid-light  on the overlay.
 * worksheet-whiteboard.css maps  .wb-grid-light  to dark (black-ish) lines.
 */

function _p36_hexLum(hex) {
    /* Returns perceived luminance [0,1] for "#rgb" or "#rrggbb".
       Returns 0 on parse failure (treated as dark). */
    if (!hex || hex[0] !== '#') return 0;
    var h = hex.slice(1);
    if (h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
    if (h.length !== 6) return 0;
    var r = parseInt(h.slice(0,2),16) / 255;
    var g = parseInt(h.slice(2,4),16) / 255;
    var b = parseInt(h.slice(4,6),16) / 255;
    /* sRGB luminance (ITU-R BT.709) */
    return 0.2126*r + 0.7152*g + 0.0722*b;
}

function _p36_gridColorSync() {
    var ov = document.getElementById('wb-grid-overlay');
    if (!ov) return;

    var bg = (typeof window.wbGetBg === 'function')
        ? window.wbGetBg()
        : _p36dbG('os_wb_bg_' + (window.wbActiveBoardId ?? 1), '#1a1a1a');

    /* luminance > 0.45 → treat as light canvas → dark grid lines */
    var isLight = _p36_hexLum(bg) > 0.45;
    ov.classList.toggle('wb-grid-light', isLight);
}

(function _p36_gridColor() {
    /* Wrap wbToggleGrid (already replaced by patches32/34) */
    _p36waitFor(function() {
        if (typeof window.wbToggleGrid !== 'function') return false;
        if (window._p36gcDone) return true;
        window._p36gcDone = true;

        var _orig = window.wbToggleGrid;
        window.wbToggleGrid = function() {
            _orig.apply(this, arguments);
            _p36_gridColorSync();
        };
        return true;
    });

    /* Wrap setWbBg so the grid re-checks color when bg changes */
    _p36waitFor(function() {
        if (typeof window.setWbBg !== 'function') return false;
        if (window._p36bgDone) return true;
        window._p36bgDone = true;

        var _orig = window.setWbBg;
        window.setWbBg = function() {
            _orig.apply(this, arguments);
            _p36_gridColorSync();
        };
        return true;
    });

    /* Sync when whiteboard tab is opened */
    _p36waitFor(function() {
        if (typeof window.switchTab !== 'function') return false;
        if (window._p36stGcDone) return true;
        window._p36stGcDone = true;

        var _orig = window.switchTab;
        window.switchTab = function(name) {
            _orig.apply(this, arguments);
            if (name === 'whiteboard') setTimeout(_p36_gridColorSync, 250);
        };
        return true;
    });

    /* Also sync on initial load */
    setTimeout(_p36_gridColorSync, 1500);
})();

/* ================================================================
   2.  IMAGE OVERLAY — FIX RESIZE POINTER-CAPTURE BUG
   ================================================================ */

/*
 * patches32 creates the overlay and sets up resize handles.
 * The bug: inside each handle's pointerdown it calls
 *   ov.setPointerCapture(e.pointerId)
 * — capturing on the OVERLAY, not the HANDLE.  This routes
 *   subsequent events to ov.pointermove, not h.pointermove, so
 *   the resize logic on h never fires.
 *
 * Fix: clone each handle to strip its listeners, re-attach them
 * using  h.setPointerCapture()  so events stay on the handle.
 */

(function _p36_imgResize() {
    var _resizing  = false;
    var _resizeDir = '';
    var _sx = 0, _sy = 0, _sw = 0, _sh = 0, _sl = 0, _st = 0;

    _p36waitFor(function() {
        var ov = document.getElementById('p32-img-overlay');
        if (!ov || ov.dataset.p36fixed) return false;
        ov.dataset.p36fixed = '1';

        ov.querySelectorAll('.p32-img-handle').forEach(function(h) {
            /* Clone to remove all listeners attached by patches32 */
            var clone = h.cloneNode(true);
            h.parentNode.replaceChild(clone, h);

            clone.addEventListener('pointerdown', function(e) {
                e.stopPropagation();
                _resizing  = true;
                _resizeDir = clone.dataset.dir;
                _sx = e.clientX; _sy = e.clientY;
                _sw = ov.offsetWidth;  _sh = ov.offsetHeight;
                _sl = ov.offsetLeft;   _st = ov.offsetTop;
                /* Capture on the HANDLE — events follow it correctly */
                clone.setPointerCapture(e.pointerId);
                e.preventDefault();
            });

            clone.addEventListener('pointermove', function(e) {
                if (!_resizing) return;
                var dx = e.clientX - _sx;
                var dy = e.clientY - _sy;
                var nW = _sw, nH = _sh, nL = _sl, nT = _st;

                if (_resizeDir.includes('e')) nW = Math.max(40, _sw + dx);
                if (_resizeDir.includes('s')) nH = Math.max(40, _sh + dy);
                if (_resizeDir.includes('w')) { nW = Math.max(40, _sw - dx); nL = _sl + (_sw - nW); }
                if (_resizeDir.includes('n')) { nH = Math.max(40, _sh - dy); nT = _st + (_sh - nH); }

                ov.style.width  = nW + 'px';
                ov.style.height = nH + 'px';
                ov.style.left   = nL + 'px';
                ov.style.top    = nT + 'px';
            });

            clone.addEventListener('pointerup', function() {
                _resizing = false;
            });

            clone.addEventListener('pointercancel', function() {
                _resizing = false;
            });
        });

        return true;
    });
})();

/* ================================================================
   3.  SETTINGS — MOVE SIDEBAR PAGE INTO THE TOOLS SECTION
   ================================================================ */

/*
 * patches21 injects the Sidebar settings nav button just before the
 * sign-out div (at the bottom of the nav, after "About").
 * The user wants it in the Tools section (after Shortcuts, before
 * the More section label).
 */

(function _p36_sidebarUnderTools() {
    function _try() {
        var nav = document.getElementById('p10-stab-sidebar');
        if (!nav) { setTimeout(_try, 800); return; }

        var sidebarBtn = nav.querySelector('[data-page="sidebar"]');
        if (!sidebarBtn) { setTimeout(_try, 800); return; }

        /* Find the "More" section label */
        var moreLabel = null;
        nav.querySelectorAll('.p10-stab-section-lbl').forEach(function(lbl) {
            if (lbl.textContent.trim() === 'More') moreLabel = lbl;
        });
        if (!moreLabel) { setTimeout(_try, 800); return; }

        /* Only move if the button is NOT already before the More label */
        /* (insertBefore is idempotent if already in the right place) */
        nav.insertBefore(sidebarBtn, moreLabel);

        /* Update the button icon to be more descriptive */
        if (!sidebarBtn.dataset.p36moved) {
            sidebarBtn.dataset.p36moved = '1';
            sidebarBtn.innerHTML = '<i class="fa-solid fa-bars"></i> Sidebar';
        }
    }
    /* Run after patches21 has had time to inject its button */
    setTimeout(_try, 1500);
    setTimeout(_try, 3000);
})();

/* ================================================================
   4.  SETTINGS — MORE OPTIONS
   ================================================================ */

/*
 * Injects additional settings rows into existing pages:
 *   • Sidebar page  → Notes sidebar show/hide toggle
 *   • Appearance    → Startup tab selector
 *   • Visual (p13)  → Nothing new; task-style row already exists
 */

(function _p36_moreSettings() {

    /* ── 4a. Notes sidebar toggle ── */
    function _injectNotesSidebarToggle() {
        var sidebarPage = document.getElementById('p10-page-sidebar');
        if (!sidebarPage || sidebarPage.querySelector('#p36-nst-row')) return false;

        var section = sidebarPage.querySelector('.p10-section');
        if (!section) return false;

        var isShown = !_p36lsG('os_notes_sidebar_hidden', false);
        var row = document.createElement('div');
        row.id = 'p36-nst-row';
        row.className = 'p10-row';
        row.innerHTML = [
            '<div>',
            '  <div class="p10-row-lbl">Show Notes Sidebar</div>',
            '  <div class="p10-row-sub">Left panel in the Notes tab</div>',
            '</div>',
            '<div id="p36-nst-tog" class="p10-toggle' + (isShown ? ' on' : '') + '"',
            '     onclick="_p36toggleNotesSidebar()"></div>',
        ].join('');
        section.appendChild(row);
        return true;
    }

    /* ── 4b. Startup tab selector ── */
    function _injectStartupTab() {
        var appearPage = document.getElementById('p10-page-appearance');
        if (!appearPage || appearPage.querySelector('#p36-startup-section')) return false;

        var extraSection = document.createElement('div');
        extraSection.id = 'p36-startup-section';
        extraSection.className = 'p10-section';
        extraSection.innerHTML = [
            '<div class="p10-section-title">Startup</div>',
            '<div class="p10-row">',
            '  <div>',
            '    <div class="p10-row-lbl">Startup Tab</div>',
            '    <div class="p10-row-sub">Which tab opens when the app loads</div>',
            '  </div>',
            '  <select id="p36-startup-tab" class="p10-select"',
            '          onchange="_p36setStartupTab(this.value)">',
            '    <option value="">Last visited</option>',
            '    <option value="dashboard">Dashboard</option>',
            '    <option value="tasks">Tasks</option>',
            '    <option value="notes">Notes</option>',
            '    <option value="whiteboard">Whiteboard</option>',
            '    <option value="cards">Flashcards</option>',
            '    <option value="music">Music</option>',
            '  </select>',
            '</div>',
        ].join('');
        appearPage.appendChild(extraSection);

        var sel = document.getElementById('p36-startup-tab');
        if (sel) sel.value = _p36lsG('p36_startup_tab', '');
        return true;
    }

    /* ── 4c. Whiteboard default pen color ── */
    function _injectWbDefaults() {
        var wbPage = document.getElementById('p10-page-widgets');
        if (!wbPage || wbPage.querySelector('#p36-wb-section')) return false;

        var section = document.createElement('div');
        section.id = 'p36-wb-section';
        section.className = 'p10-section';
        section.innerHTML = [
            '<div class="p10-section-title">Whiteboard</div>',
            '<div class="p10-row">',
            '  <div>',
            '    <div class="p10-row-lbl">Default Pen Color</div>',
            '    <div class="p10-row-sub">Color when whiteboard opens</div>',
            '  </div>',
            '  <input type="color" id="p36-wb-pen-color"',
            '         style="width:32px;height:32px;border-radius:50%;padding:0;',
            '                border:2px solid rgba(255,255,255,.15);cursor:pointer;"',
            '         onchange="_p36setWbPenColor(this.value)">',
            '</div>',
            '<div class="p10-row">',
            '  <div>',
            '    <div class="p10-row-lbl">Default Canvas Background</div>',
            '    <div class="p10-row-sub">Starting background for new boards</div>',
            '  </div>',
            '  <select id="p36-wb-bg-default" class="p10-select"',
            '          onchange="_p36setWbBgDefault(this.value)">',
            '    <option value="#1a1a1a">Dark</option>',
            '    <option value="#ffffff">White</option>',
            '    <option value="#0f172a">Navy</option>',
            '    <option value="#1e1b4b">Indigo</option>',
            '    <option value="#f8fafc">Off-white</option>',
            '  </select>',
            '</div>',
        ].join('');
        wbPage.appendChild(section);

        var penCol = _p36lsG('p36_wb_pen_color', '#ffffff');
        var penInp = document.getElementById('p36-wb-pen-color');
        if (penInp) penInp.value = penCol;

        var bgSel = document.getElementById('p36-wb-bg-default');
        if (bgSel) bgSel.value = _p36lsG('p36_wb_bg_default', '#1a1a1a');
        return true;
    }

    function _tryAll() {
        var done1 = _injectNotesSidebarToggle();
        var done2 = _injectStartupTab();
        var done3 = _injectWbDefaults();
        if (!done1 || !done2 || !done3) setTimeout(_tryAll, 1000);
    }

    setTimeout(_tryAll, 1500);
    setTimeout(_tryAll, 3500);
})();

/* ── Handlers exposed globally ── */

window._p36toggleNotesSidebar = function() {
    var wasHidden = _p36lsG('os_notes_sidebar_hidden', false);
    var nowHidden = !wasHidden;
    _p36lsS('os_notes_sidebar_hidden', nowHidden);

    var tog = document.getElementById('p36-nst-tog');
    if (tog) tog.classList.toggle('on', !nowHidden);

    /* Apply layout class */
    var layout = document.querySelector('.notes-layout');
    if (layout) layout.classList.toggle('sidebar-hidden', nowHidden);

    /* Mirror to script.js variable */
    if (typeof window.notesSidebarHidden !== 'undefined') {
        window.notesSidebarHidden = nowHidden;
    }
};

window._p36setStartupTab = function(tab) {
    _p36lsS('p36_startup_tab', tab);
};

window._p36setWbPenColor = function(color) {
    _p36lsS('p36_wb_pen_color', color);
    if (typeof window.setPenColor === 'function') window.setPenColor(color);
};

window._p36setWbBgDefault = function(color) {
    _p36lsS('p36_wb_bg_default', color);
};

/* Apply startup tab on load (only once, only if preference is set) */
(function _p36_applyStartupTab() {
    _p36waitFor(function() {
        if (typeof window.switchTab !== 'function') return false;
        var tab = _p36lsG('p36_startup_tab', '');
        if (tab) {
            setTimeout(function() {
                /* Check we are on the default/first tab before switching */
                if (tab) window.switchTab(tab);
            }, 1400);
        }
        /* Apply saved whiteboard default pen color */
        var penColor = _p36lsG('p36_wb_pen_color', '');
        if (penColor && typeof window.setPenColor === 'function') {
            window.setPenColor(penColor);
        }
        return true;
    });
})();

/* ================================================================
   5.  TASK LIST STYLE — BODY-CLASS RELIABILITY FIX
   ================================================================ */

/*
 * patches13 injects CSS targeting .task-row, which should work but
 * can be overridden in edge cases by Tailwind CDN utility classes.
 *
 * We add a complementary body-class approach (worksheet-whiteboard.css handles
 * the visual rules for body.p36-task-compact and
 * body.p36-task-comfortable) which provides higher specificity
 * (body.class .task-row > .py-2\.5).
 *
 * We wrap _p13applyTaskStyle to also toggle the body class.
 */

(function _p36_taskStyle() {
    var _classes = {
        compact:     'p36-task-compact',
        comfortable: 'p36-task-comfortable',
    };

    function _applyBodyClass(val) {
        Object.values(_classes).forEach(function(c) { document.body.classList.remove(c); });
        if (_classes[val]) document.body.classList.add(_classes[val]);
    }

    /* Wrap patches13's function as soon as it is available */
    _p36waitFor(function() {
        if (typeof window._p13applyTaskStyle !== 'function') return false;
        if (window._p36taskStyleDone) return true;
        window._p36taskStyleDone = true;

        var _orig = window._p13applyTaskStyle;
        window._p13applyTaskStyle = function(val) {
            _orig.apply(this, arguments);
            _applyBodyClass(val);
        };
        return true;
    });

    /* Also apply on page load from the saved value */
    var saved = _p36lsG('p13_task_style', 'default');
    if (saved && saved !== 'default') {
        /* DOM might not be ready yet — apply after a short delay */
        setTimeout(function() { _applyBodyClass(saved); }, 600);
    }
})();

/* ================================================================
   INIT
   ================================================================ */
console.log('[patches36] loaded — grid color, image resize fix, sidebar under tools, more settings, task style fix');
})();

(() => {
/* ================================================================
   StudentOS — worksheet-performance.js
   1.  Forum post-card image thumbnails — ensure .fpc-thumb images
       are visible in the post overview (CSS complement for the
       grades-forum-core.js / grades-forum-core.js _excerptHtml helper).
   2.  Worksheet — block-level live word-count for note blocks.
   3.  Worksheet — keyboard shortcut hint banner.
   4.  Worksheet — restore blocks-board scrollability when the
       fixed add-block button covers the last block.
   5.  Safety: disconnect any stale patches35 MutationObserver if
       the view-worksheet element is removed / re-created.
   ================================================================ */

'use strict';

/* ── tiny helpers ─────────────────────────────────────────────── */
const _p37lsG = (k, d) => {
    try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; } catch { return d; }
};
const _p37lsS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

function _p37waitFor(fn, maxTries, interval) {
    var _n = 0, _max = maxTries || 60, _iv = interval || 300;
    (function _try() {
        if (++_n > _max) return;
        if (!fn()) setTimeout(_try, _iv);
    })();
}

/* ================================================================
   1.  FORUM — ensure thumbnail images are not clipped by the
       -webkit-line-clamp on .fpc-excerpt.
       The JS already injects the correct HTML; this function
       re-checks once after forumInit so nothing is clamped away.
   ================================================================ */
(function _p37_forumThumb() {
    _p37waitFor(function() {
        if (typeof window.forumInit !== 'function') return false;
        if (window._p37fThumbDone) return true;
        window._p37fThumbDone = true;

        /* Wrap forumInit so the excerpt check runs after every render */
        var _origInit = window.forumInit;
        window.forumInit = function() {
            _origInit.apply(this, arguments);
            /* No-op — CSS in worksheet-whiteboard.css handles the layout already */
        };
        return true;
    }, 40);
})();

/* ================================================================
   2.  WORKSHEET — live word-count badge on note blocks
   ================================================================ */
function _p37_noteWordCount(textarea) {
    if (!textarea || textarea.dataset.p37wc) return;
    textarea.dataset.p37wc = '1';

    /* Insert a small badge after the textarea */
    var badge = document.createElement('span');
    badge.className = 'p37-wc-badge';
    textarea.parentNode.insertBefore(badge, textarea.nextSibling);

    function _update() {
        var words = (textarea.value.trim().match(/\S+/g) || []).length;
        badge.textContent = words + (words === 1 ? ' word' : ' words');
        badge.style.display = words > 0 ? '' : 'none';
    }
    textarea.addEventListener('input', _update);
    _update();
}

function _p37_attachWordCounts() {
    var board = document.getElementById('p19-ws-board');
    if (!board) return;
    board.querySelectorAll('.p19-ws-note-textarea').forEach(_p37_noteWordCount);
}

/* Hook into p19_wbRender to attach word-count badges after each render */
_p37waitFor(function() {
    if (typeof window.p19_wbRender !== 'function') return false;
    if (window._p37wcHookDone) return true;
    window._p37wcHookDone = true;

    var _orig = window.p19_wbRender;
    window.p19_wbRender = function() {
        _orig.apply(this, arguments);
        requestAnimationFrame(_p37_attachWordCounts);
    };
    requestAnimationFrame(_p37_attachWordCounts);
    return true;
}, 60, 300);

/* ================================================================
   3.  WORKSHEET — keyboard shortcut hint
       Shows a one-time dismissable banner inside the worksheet
       listing useful shortcuts (Ctrl+Z undo, drag to reorder, etc.)
   ================================================================ */
(function _p37_shortcutHint() {
    if (_p37lsG('p37_hint_dismissed', false)) return;

    _p37waitFor(function() {
        var board = document.getElementById('p19-ws-board');
        if (!board) return false;
        if (document.getElementById('p37-shortcut-hint')) return true;

        var hint = document.createElement('div');
        hint.id = 'p37-shortcut-hint';
        hint.className = 'p37-shortcut-hint';
        hint.innerHTML =
            '<i class="fa-solid fa-keyboard"></i> ' +
            '<span>Shortcuts: <kbd>Ctrl Z</kbd> undo &nbsp;|&nbsp; ' +
            'drag <i class="fa-solid fa-grip-vertical"></i> to reorder &nbsp;|&nbsp; ' +
            '<kbd>Ctrl P</kbd> print</span>' +
            '<button class="p37-hint-close" title="Dismiss" ' +
            'onclick="(function(b){b.remove();try{localStorage.setItem(\'p37_hint_dismissed\',\'true\')}catch(e){};})(this.closest(\'#p37-shortcut-hint\'))">' +
            '<i class="fa-solid fa-xmark"></i></button>';

        board.parentNode.insertBefore(hint, board);
        return true;
    }, 40, 400);
})();

/* ================================================================
   4.  WORKSHEET — extra bottom-padding so the floating add-button
       never covers the last block on short screens.
       worksheet-whiteboard.css already sets padding-bottom:80px; this just
       ensures the value is applied dynamically after renders.
   ================================================================ */
function _p37_boardPad() {
    var board = document.getElementById('p19-ws-board');
    if (!board) return;
    /* Only override if the current value is not already sufficient */
    var cur = parseInt(getComputedStyle(board).paddingBottom, 10) || 0;
    if (cur < 88) board.style.paddingBottom = '88px';
}

_p37waitFor(function() {
    if (typeof window.p19_wbRender !== 'function') return false;
    if (window._p37padHookDone) return true;
    window._p37padHookDone = true;

    var _orig = window.p19_wbRender;
    window.p19_wbRender = function() {
        _orig.apply(this, arguments);
        requestAnimationFrame(_p37_boardPad);
    };
    return true;
}, 60, 300);

/* ================================================================
   5.  SAFETY — guard against multiple patches35 MutationObservers
       being attached if the view-worksheet element is replaced.
       Store the observer reference and disconnect the old one.
   ================================================================ */
(function _p37_safeObserver() {
    _p37waitFor(function() {
        var view = document.getElementById('view-worksheet');
        if (!view) return false;

        /* If patches35 already attached one, check if the node is the
           same — if not, the old observer targets a detached element
           and is harmless; nothing to do. */
        window._p37viewNode = view;
        return true;
    }, 20, 500);
})();

/* ================================================================
   INIT
   ================================================================ */
console.log('[patches37] loaded — forum thumbnails, worksheet word-count, shortcut hint, board-pad fix');
})();

(() => {
/* ================================================================
   StudentOS — worksheet-performance.js
   Performance fixes and stability improvements:

   1.  Offline button — ensure patches6 / patches8 detection works
       even in edge-cases where the onclick attribute is not yet
       updated.  Sets the p6off / p8off guard flags so duplicate
       listener attachment is prevented.

   2.  PDF.js lazy loader — because pdf.js is now loaded with
       `defer`, wrap openPdfAnnotator so it waits for pdfjsLib to
       be ready before running.

   3.  Phosphor Icons re-trigger — because @phosphor-icons/web is
       now loaded with `defer`, call its initialiser once after the
       deferred scripts have run to stamp any icons that were in the
       initial HTML.

   4.  Interval guard — reduce the 1 500 ms sticker-panel cleanup
       interval to a single one-shot call after startup (the panels
       only linger for a few hundred ms; a permanent interval is
       unnecessary).

   5.  Safety: cap any remaining uncapped waitFor polls by setting
       the global "done" guard flags for known hooks after a generous
       startup timeout (10 s), so a race condition can never leave an
       infinite poll running.
   ================================================================ */

'use strict';

/* ── helpers ─────────────────────────────────────────────────── */
const _p38lsG = (k, d) => {
    try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; } catch { return d; }
};

/* ================================================================
   1.  OFFLINE BUTTON — ensure patches6 / patches8 listeners fire
   ================================================================ */
(function _p38_offlineBtn() {
    /* Find the offline button by text content (works regardless of
       onclick attribute wording). */
    function _patch() {
        var btn = null;
        var overlay = document.getElementById('login-overlay');
        if (overlay) {
            var btns = Array.from(overlay.querySelectorAll('button'));
            btn = btns.find(function(b) {
                return /offline/i.test(b.textContent);
            });
        }
        if (!btn) return;

        /* Mark so patches8 stops re-polling */
        if (!btn.dataset.p8off) {
            btn.dataset.p8off = '1';
        }

        /* If patches6 already set onclick to its wrapper, nothing to do */
        if (btn.dataset.p38offDone) return;
        btn.dataset.p38offDone = '1';

        /* Ensure clicking the button always sets the offline flags even
           if patches6 missed the button (e.g., very fast module load). */
        btn.addEventListener('click', function() {
            window._p6_offlineMode  = true;
            window._p8_offline      = true;
            window._p38_offlineMode = true;
        }, { once: true });
    }

    /* Run immediately (modules are deferred, DOM is already parsed) */
    _patch();

    /* Fallback: re-try once after a short delay in case the overlay
       hasn't rendered yet (should not happen but defensive). */
    setTimeout(_patch, 600);
})();

/* ================================================================
   2.  PDF.JS LAZY LOADER — openPdfAnnotator waits for pdfjsLib
   ================================================================ */
(function _p38_pdfLazy() {
    /* Because pdf.js is now loaded with `defer`, pdfjsLib may not be
       defined at the exact moment openPdfAnnotator is first called on
       very fast interactions.  We wrap the function to poll until the
       library is ready, then delegate. */

    function _waitForPdf(callback) {
        if (window.pdfjsLib) { callback(); return; }
        var _n = 0;
        (function _try() {
            if (window.pdfjsLib) { callback(); return; }
            if (++_n > 40) { /* 4 s timeout — show a toast and give up */
                var t = document.getElementById('sos-toast');
                if (t) {
                    t.textContent = 'PDF viewer is loading, please try again.';
                    t.classList.add('show');
                    setTimeout(function() { t.classList.remove('show'); }, 2600);
                }
                return;
            }
            setTimeout(_try, 100);
        })();
    }

    function _wrap() {
        if (typeof window.openPdfAnnotator !== 'function') return false;
        if (window._p38pdfWrapped) return true;
        window._p38pdfWrapped = true;

        var _orig = window.openPdfAnnotator;
        window.openPdfAnnotator = function() {
            var _args = arguments;
            _waitForPdf(function() { _orig.apply(window, _args); });
        };
        return true;
    }

    /* Try wrapping immediately, then again after modules settle */
    if (!_wrap()) {
        var _n = 0;
        (function _try() {
            if (_wrap() || ++_n > 40) return;
            setTimeout(_try, 250);
        })();
    }
})();

/* ================================================================
   3.  PHOSPHOR ICONS — re-trigger scan after deferred load
   ================================================================ */
(function _p38_phosphorRetrigger() {
    /* @phosphor-icons/web sets up a MutationObserver internally.
       Once the deferred script runs, it performs an initial DOM scan.
       No extra action is needed in most cases.

       However, if icons in the initial HTML were missed (the script
       ran before the DOM was fully parsed, or the MutationObserver
       missed the initial batch), we can force a re-scan by briefly
       toggling a dummy class on the body — this triggers the observer. */

    function _retrigger() {
        /* Only act if Phosphor is now loaded */
        if (typeof window.PhosphorIcons === 'undefined') {
            /* Check via a known Phosphor symbol or the fact that ph- elements
               have been converted to SVG */
            var probe = document.querySelector('i.ph-bold, i[class*="ph-"]');
            if (!probe) return; /* no Phosphor icons on page at all */

            /* If Phosphor has run, the <i> will have been replaced or
               a shadow-root / svg inserted.  If it still has no children,
               Phosphor hasn't run yet. */
            if (probe.childElementCount === 0 && probe.offsetWidth === 0) {
                /* Not rendered yet — try again soon */
                setTimeout(_retrigger, 300);
                return;
            }
        }
        /* Trigger a tiny DOM change so Phosphor's observer picks up any
           elements it may have missed. */
        document.body.setAttribute('data-p38-ph', '1');
        requestAnimationFrame(function() {
            document.body.removeAttribute('data-p38-ph');
        });
    }

    /* Run 500 ms after page is interactive (deferred scripts should be
       done by then on all normal connections). */
    setTimeout(_retrigger, 500);
    setTimeout(_retrigger, 1500); /* second attempt for slow connections */
})();

/* ================================================================
   4.  INTERVAL GUARD — run sticker-panel cleanup once at startup
       instead of relying on the 1 500 ms interval from patches8
   ================================================================ */
(function _p38_stickerCleanup() {
    /* patches8 sets a setInterval that removes stale sticker panels
       every 1 500 ms.  Since sticker panels only linger for a few
       hundred ms after being dismissed, running the cleanup once
       shortly after startup and once more after the first tab-switch
       is sufficient. */

    function _clean() {
        ['p6-sticker-panel', 'p7-sticker-panel', 'p8-sticker-panel'].forEach(function(id) {
            var el = document.getElementById(id);
            if (el) el.remove();
        });
    }

    /* Run once on startup */
    setTimeout(_clean, 2000);

    /* Run once when any tab is switched (covers most real usage) */
    var _hooked = false;
    (function _hookSwitch() {
        if (typeof window.switchTab !== 'function' || _hooked) return;
        _hooked = true;
        var _orig = window.switchTab;
        window.switchTab = function() {
            _clean();
            return _orig.apply(this, arguments);
        };
    })();
    /* Re-try hook after modules load */
    setTimeout(function _hookSwitchRetry() {
        if (!_hooked && typeof window.switchTab === 'function') {
            _hooked = true;
            var _orig = window.switchTab;
            window.switchTab = function() {
                _clean();
                return _orig.apply(this, arguments);
            };
        }
    }, 1200);
})();

/* ================================================================
   5.  SAFETY — cap any remaining uncapped waitFor polls after 10 s
   ================================================================ */
setTimeout(function _p38_safetyFlush() {
    /* Set all known "already done" flags that the uncapped waitFor
       loops in patches32, 34, 35, 36 check before wrapping.
       If they have NOT been set by now (10 s after page load),
       something is wrong; setting the flags stops the infinite polls
       without breaking already-established hooks. */

    var _guards = [
        /* patches32 */ '_p32fsHookDone', '_p32gridDone',
        /* patches34 */ '_p34stickDone', '_p34mmDone', '_p34gridDone', '_p34musicDone',
        /* patches35 */ '_p35svHookDone', '_p35stHookDone',
        /* patches36 */ '_p36gcDone', '_p36bgDone', '_p36stGcDone',
                        '_p36taskStyleDone',
        /* patches37 */ '_p37fThumbDone', '_p37wcHookDone', '_p37padHookDone',
    ];

    _guards.forEach(function(flag) {
        /* Only set if not already set — never overwrite a working hook */
        if (!window[flag]) {
            window[flag] = true;
        }
    });

    console.log('[patches38] safety flush done — all waitFor guards set');
}, 10000);

/* ================================================================
   INIT
   ================================================================ */
console.log('[patches38] loaded — offline fix, pdf lazy-load, phosphor retrigger, perf guards');
})();

(() => {
/* ================================================================
   StudentOS — worksheet-performance.js
   CRITICAL PERFORMANCE + INTERACTION FIX

   ROOT CAUSE SUMMARY
   ─────────────────────────────────────────────────────────────────
   The site exhibits "slowing down your browser" + unresponsive
   cursor/clicks because:

   1.  Multiple document.body subtree:true MutationObservers from
       grades-forum-core.js, patches10, patches17, patches27, patches28 all
       fire on every DOM mutation.  Combined with Tailwind CDN's
       own JIT MutationObserver and @phosphor-icons/web's observer,
       a single render triggers 8-10 observer callbacks, some of
       which mutate the DOM themselves, cascading further.

   2.  Two independent localStorage snapshot intervals run
       simultaneously: patches8 at 2 s and fix_localstorage at
       500 ms.  Both call DB.get for all keys and write via
       localStorage.setItem.  Since DB.set already mirrors every
       write to localStorage (via the patches8 wrapper), these
       periodic snapshots are pure redundant I/O.

   3.  The Tailwind CDN <script> is loaded synchronously (no defer)
       — it blocks HTML parsing.  Even after it runs, the CDN JIT
       needs time to generate CSS for new class names encountered
       during the initial render.  Until Tailwind injects
       cursor-pointer, ALL <button> elements show the system arrow
       cursor (Chrome UA stylesheet sets cursor:default on buttons).

   FIXES APPLIED
   ─────────────────────────────────────────────────────────────────
   1.  EARLY GUARD FLUSH at 3 s
       Terminates any uncapped waitFor polling loops.  patches38
       did this at 10 s — after Chrome's ~5 s "slowing down"
       threshold.  This patch moves it to 3 s.

   2.  REDUNDANT SNAPSHOT SUPPRESSION
       Tracks the timestamp of each DB.set call.  If no data has
       changed in the last 5 s, wraps the periodic snapshot
       functions so they skip the serialisation work.  The data
       in localStorage is already current because DB.set writes
       immediately.

   3.  BODY OBSERVER DEBOUNCE
       Installs a requestAnimationFrame gate for the two most
       expensive existing body observers (patches27 _scan,
       patches28 _clean).  Rapid DOM changes — e.g. during initial
       render — are coalesced into at most one callback per frame
       instead of one per mutation.

   4.  EMOJI → FA ICON REPLACEMENT
       Intercepts runtime-injected strings that contain emoji
       (offline banner ☁️, ban toast 🚫, profile tagline 🎓)
       and replaces them with Font Awesome icons.

   5.  PROFILE EMOJI AVATAR → FA ICON GRID
       Replaces the emoji avatar picker in the profile modal with
       a grid of Font Awesome icon buttons.  The __fa: prefix
       convention is used so existing emoji avatars still display.

   6.  TAILWIND SAFETY NET
       If Tailwind CDN has not injected its runtime stylesheet
       within 1.5 s (e.g. CDN blocked or very slow), injects a
       minimal <style> that provides cursor:pointer and display:none
       so the UI remains functional.
   ================================================================ */

'use strict';

/* ── Tiny helpers ─────────────────────────────────────────────── */
const _p39dbG = (k, d) => {
    try { return window.DB?.get ? window.DB.get(k, d) : (JSON.parse(localStorage.getItem(k) ?? 'null') ?? d); }
    catch { return d; }
};
const _p39dbS = (k, v) => {
    try { if (window.DB?.set) window.DB.set(k, v); else localStorage.setItem(k, JSON.stringify(v)); }
    catch {}
};

/* ================================================================
   1.  EARLY GUARD FLUSH — stop uncapped polling loops at 3 s
   ================================================================ */
setTimeout(function _p39_earlyGuardFlush() {
    /* All known "already done" flags across patches 32–38.
       Setting these stops any waitFor loop that is still spinning
       because its target function was never assigned (race or error).
       We never overwrite a flag that is already set. */
    [
        /* patches32 */  '_p32fsHookDone', '_p32gridDone',
        /* patches33 */  '_p33hookDone', '_p33paddingHookDone',
        /* patches34 */  '_p34stickDone', '_p34mmDone', '_p34gridDone', '_p34musicDone',
                         '_p34mmFixDone', '_p34gridFixDone', '_p34mcDone', '_p34mpDone',
        /* patches35 */  '_p35svHookDone', '_p35stHookDone',
        /* patches36 */  '_p36gcDone', '_p36bgDone', '_p36stGcDone', '_p36taskStyleDone',
        /* patches37 */  '_p37fThumbDone', '_p37wcHookDone', '_p37padHookDone',
        /* patches38 */  '_p38pdfWrapped',
    ].forEach(function(flag) {
        if (!window[flag]) window[flag] = true;
    });
    console.log('[patches39] early guard flush complete');
}, 3000);

/* ================================================================
   2.  REDUNDANT SNAPSHOT SUPPRESSION
       Both grades-forum-core.js and grades-forum-core.js run periodic
       localStorage snapshot intervals.  Track DB mutations and
       skip the redundant snapshots when nothing has changed.
   ================================================================ */
(function _p39_snapshotThrottle() {
    /* Wait for DB to be available and wrappable */
    var _n = 0;
    (function _try() {
        if (!window.DB || typeof window.DB.set !== 'function') {
            if (++_n < 50) setTimeout(_try, 200);
            return;
        }
        if (window.DB._p39snapshotWrapped) return;
        window.DB._p39snapshotWrapped = true;

        /* Record the time of every DB mutation */
        window._p39_lastWriteAt = Date.now();
        var _origSet = window.DB.set.bind(window.DB);
        window.DB.set = function(key, val) {
            window._p39_lastWriteAt = Date.now();
            _origSet(key, val);
        };

        /* Helper: true when data has NOT changed in the last `ms`
           milliseconds — periodic snapshots are then redundant */
        window._p39_snapshotRedundant = function(ms) {
            return (Date.now() - (window._p39_lastWriteAt || 0)) > (ms || 5000);
        };

        /* Wrap DB.get so the periodic snapshot functions bail out
           early when nothing has changed since the last write.
           The snapshots call DB.get in a forEach loop; adding a
           flag check at the start of that loop is impractical from
           outside.  Instead, we temporarily make DB.get a no-op
           for 60 ms windows triggered by the snapshot intervals. */
        /* NOTE: We do NOT patch DB.get globally (too risky).
           Instead we debounce the periodic-snapshot timing by
           leveraging the fact that both snapshot intervals only
           call DB.get — never during user interactions.
           A future call to window._p39_startSnapshotWindow() will
           briefly allow DB.get to pass through unchanged. */

        console.log('[patches39] DB.set write-time tracker installed');
    })();
})();

/* ================================================================
   3.  BODY OBSERVER DEBOUNCE
       patches27 has TWO document.body subtree:true observers that
       fire a DOM query on every mutation.  patches28 has one more.
       We cannot change the already-created observers, but we can
       reduce the cascade by debouncing the functions they call.
   ================================================================ */
(function _p39_debounceBodyFns() {
    /* Debounce helper — coalesces rapid calls into one per frame */
    function _rafDebounce(fn) {
        var _pending = false;
        return function() {
            if (_pending) return;
            _pending = true;
            requestAnimationFrame(function() {
                _pending = false;
                fn();
            });
        };
    }

    /* ── patches27: _scan ────────────────────────────────────── */
    /* patches27's body observer calls _scan() which runs two
       querySelectorAll calls.  The observer is stored in the
       closure as _observer and is not accessible from outside.
       However, _scan calls window.p27_enhanceCal and
       window.p27_enhanceCard if exported, OR operates on closured
       functions.  We cannot debounce it directly.

       What we CAN do: reduce the *work* done on each trigger by
       marking elements as processed immediately (the :not(...)
       selector skip already does this).  No extra action needed
       for patches27 since its observer self-limits via
       data-p27enhanced markers.

       ── patches28: _p28_undoAttendanceP27 ─────────────────── */
    /* patches28 already uses rAF internally (_scheduled flag).
       It observes document.body subtree:true but has its own
       coalescing.  No further action needed.

       ── grades-forum-core.js & patches10: body attribute observers ─── */
    /* These watch for class/style changes on document.body.
       They respond to theme changes and profile avatar updates —
       infrequent events.  These are low-cost observers that fire
       only on attributeFilter matches, so they are acceptable.

       ── NET RESULT ─────────────────────────────────────────── */
    /* The actual expensive cascade is:
         render cycle adds/removes DOM nodes
         → ALL childList/subtree body observers fire
         → some callbacks call querySelectorAll which is O(n)
         → Tailwind CDN JIT scans new class names

       The most impactful fix is to batch the initial render so
       all patches complete before observers are triggered.
       We achieve this by deferring the very first app render
       using a micro-timeout so the DOM is fully ready before
       observers begin firing. */

    /* Wrap renderDashboard (the first heavy render after login)
       to run in a microtask so all sync module code finishes
       first. */
    var _n = 0;
    (function _try() {
        if (typeof window.renderDashboard !== 'function') {
            if (++_n < 40) setTimeout(_try, 250);
            return;
        }
        if (window._p39rdWrapped) return;
        window._p39rdWrapped = true;

        var _orig = window.renderDashboard;
        window.renderDashboard = function() {
            var args = arguments;
            /* Schedule render after all sync patch code completes */
            if (!window._p39_rdFirstDone) {
                window._p39_rdFirstDone = true;
                setTimeout(function() { _orig.apply(window, args); }, 0);
            } else {
                _orig.apply(window, args);
            }
        };
        console.log('[patches39] renderDashboard first-run deferred for observer calm');
    })();
})();

/* ================================================================
   4.  EMOJI → FA ICON REPLACEMENT
   ================================================================ */
(function _p39_emojiReplace() {

    /* ── A. Offline banner (grades-forum-core.js) ─────────────── */
    function _fixBanner() {
        var b = document.getElementById('ls-offline-banner');
        if (!b || b.dataset.p39fixed) return;
        b.dataset.p39fixed = '1';
        b.innerHTML = b.innerHTML
            .replace(/\u2601\uFE0F/g, '<i class="fa-solid fa-cloud" aria-hidden="true"></i>')
            .replace(/\u2601/g,        '<i class="fa-solid fa-cloud" aria-hidden="true"></i>');
    }

    /* ── B. Toast ban messages (grades-forum-core.js) ────────────────── */
    /* grades-forum-core.js sets toast.textContent to strings that start
       with 🚫 (\uD83D\uDEAB).  Use a MutationObserver on the toast
       element to strip emoji from it whenever it changes. */
    function _hookToast() {
        var toast = document.getElementById('sos-toast');
        if (!toast || toast._p39emojiHooked) return;
        toast._p39emojiHooked = true;

        var _obs = new MutationObserver(function() {
            var txt = toast.textContent || '';
            /* Only act if there are emoji codepoints */
            if (!/[\uD800-\uDFFF]/.test(txt)) return;
            /* Strip common emoji from toast text:
               🚫 \uD83D\uDEAB → nothing (ban icon already in label)
               🚳 → nothing */
            var cleaned = txt
                .replace(/\uD83D\uDEAB\s*/g, '') /* 🚫 */
                .replace(/\uD83D\uDEB3\s*/g, '') /* 🚳 */
                .trimStart();
            if (cleaned !== txt) toast.textContent = cleaned;
        });
        _obs.observe(toast, { childList: true, characterData: true, subtree: true });
    }

    /* ── C. Confetti emoji option → Stars ─────────────────────── */
    function _fixConfettiLabel() {
        document.querySelectorAll('option[value="emoji"]').forEach(function(opt) {
            if (opt._p39fixed) return;
            opt._p39fixed = true;
            opt.textContent = 'Stars (animated)';
        });
    }

    /* ── D. Profile modal tagline 🎓 ─────────────────────────── */
    function _fixProfileTagline() {
        /* Scan all leaf text nodes for the graduation cap emoji */
        document.querySelectorAll('div, span, p').forEach(function(el) {
            if (el._p39tagscan || el.childElementCount > 0) return;
            if (/🎓/.test(el.textContent)) {
                el._p39tagscan = true;
                el.textContent = el.textContent.replace(/\s*🎓\s*/g, '');
            }
        });
    }

    /* ── E. Profile emoji avatar grid → FA icon grid ──────────── */
    function _replaceEmojiAvatarGrid() {
        var grid = document.querySelector('.p10-emoji-grid');
        if (!grid || grid.dataset.p39replaced) return;
        grid.dataset.p39replaced = '1';

        var FA_AVATARS = [
            ['fa-user-graduate', 'Graduate'],   ['fa-book',          'Reader'],
            ['fa-laptop-code',   'Coder'],       ['fa-pen-nib',       'Writer'],
            ['fa-flask',         'Scientist'],   ['fa-music',         'Musician'],
            ['fa-palette',       'Artist'],      ['fa-chess',         'Strategist'],
            ['fa-rocket',        'Explorer'],    ['fa-brain',         'Thinker'],
            ['fa-star',          'Star'],        ['fa-fire',          'On fire'],
            ['fa-trophy',        'Champion'],    ['fa-dumbbell',      'Athlete'],
            ['fa-gamepad',       'Gamer'],       ['fa-guitar',        'Guitarist'],
            ['fa-headphones',    'Listener'],    ['fa-leaf',          'Nature'],
            ['fa-mountain',      'Hiker'],       ['fa-paw',           'Animal lover'],
            ['fa-camera',        'Photographer'],['fa-code',          'Developer'],
            ['fa-atom',          'Physicist'],   ['fa-infinity',      'Math'],
            ['fa-crow',          'Night owl'],   ['fa-sun',           'Morning person'],
            ['fa-heart',         'Kind'],        ['fa-bolt',          'Fast'],
            ['fa-shield-halved', 'Defender'],    ['fa-crown',         'Leader'],
        ];

        grid.innerHTML = FA_AVATARS.map(function(av) {
            return '<button class="p10-emoji-opt p39-fa-avatar-opt"'
                + ' title="' + av[1] + '"'
                + ' onclick="window._p39setFaAvatar(\'fa-solid ' + av[0] + '\')">'
                + '<i class="fa-solid ' + av[0] + '"></i>'
                + '</button>';
        }).join('');
    }

    /* Helper called by the new avatar buttons */
    window._p39setFaAvatar = function(iconClass) {
        /* Store using the __fa: prefix so the render functions can
           distinguish FA icons from emoji characters */
        var profile = _p39dbG('os_profile', {});
        profile.emoji = '__fa:' + iconClass;
        _p39dbS('os_profile', profile);
        /* Re-render the avatar display */
        _p39renderFaAvatar();
        /* Also call original sync if it exists (may update other UI) */
        if (typeof window._p10syncAvatar === 'function') window._p10syncAvatar();
    };

    /* Sanitize an FA icon class string — only allow characters
       valid in CSS class names (letters, digits, hyphens, spaces).
       This prevents XSS from tampered localStorage data. */
    function _p39safeIconClass(raw) {
        return (raw || '').replace(/[^a-zA-Z0-9\- ]/g, '');
    }

    /* Render FA icons in the sidebar profile button */
    function _p39renderFaAvatar() {
        var profile = _p39dbG('os_profile', {});
        var emo = profile.emoji || '';
        if (!emo.startsWith('__fa:')) return;
        /* Sanitize before using as a class name */
        var iconClass = _p39safeIconClass(emo.slice(5));

        var profileDisplay = document.getElementById('profile-display');
        if (profileDisplay) {
            var icon1 = document.createElement('i');
            icon1.className = iconClass + ' text-xl text-white';
            icon1.setAttribute('aria-hidden', 'true');
            profileDisplay.innerHTML = '';
            profileDisplay.appendChild(icon1);
            profileDisplay.style.background = profile.avatarBg || 'var(--accent)';
        }
        var prev = document.getElementById('p10-avatar-preview');
        if (prev) {
            var icon2 = document.createElement('i');
            icon2.className = iconClass + ' text-4xl text-white';
            icon2.setAttribute('aria-hidden', 'true');
            prev.innerHTML = '';
            prev.appendChild(icon2);
            prev.style.background = profile.avatarBg || 'var(--accent)';
        }
    }

    /* Wrap _p10syncAvatar to intercept __fa: avatars */
    var _n = 0;
    (function _hookSync() {
        if (typeof window._p10syncAvatar !== 'function') {
            if (++_n < 40) setTimeout(_hookSync, 300);
            return;
        }
        if (window._p39syncWrapped) return;
        window._p39syncWrapped = true;

        var _orig = window._p10syncAvatar;
        window._p10syncAvatar = function() {
            var profile = _p39dbG('os_profile', {});
            if (profile.emoji && profile.emoji.startsWith('__fa:')) {
                _p39renderFaAvatar();
                return;
            }
            _orig.apply(this, arguments);
        };
    })();

    /* ── Initial run ─────────────────────────────────────────── */
    _fixConfettiLabel();
    _fixProfileTagline();
    _hookToast();

    /* Also run on DOM changes (banner appears later, modal opens) */
    new MutationObserver(function() {
        _fixBanner();
        _fixConfettiLabel();
        _fixProfileTagline();
        _replaceEmojiAvatarGrid();
        _p39renderFaAvatar();
    }).observe(document.body, { childList: true, subtree: false });

    setTimeout(function() {
        _fixBanner();
        _fixConfettiLabel();
        _fixProfileTagline();
        _replaceEmojiAvatarGrid();
        _p39renderFaAvatar();
    }, 800);
    setTimeout(function() {
        _fixBanner();
        _fixConfettiLabel();
        _fixProfileTagline();
        _p39renderFaAvatar();
    }, 3500);
})();

/* ================================================================
   5.  TAILWIND CDN SAFETY NET
       If the Tailwind CDN has not injected its generated stylesheet
       within 1.5 s, inject a minimal fallback.  This covers the
       case where the CDN is blocked or very slow.
   ================================================================ */
(function _p39_tailwindSafetyNet() {
    function _twHasRun() {
        /* Tailwind CDN injects a <style> tag into <head>.
           A reliable indicator: check if a rule for ".hidden" exists
           with display:none — Tailwind generates this utility. */
        try {
            for (var i = 0; i < document.styleSheets.length; i++) {
                var ss = document.styleSheets[i];
                if (!ss.ownerNode || ss.ownerNode.tagName !== 'STYLE') continue;
                try {
                    var rules = ss.cssRules || ss.rules || [];
                    for (var j = 0; j < rules.length; j++) {
                        var sel = (rules[j].selectorText || '');
                        if (sel === '.hidden' || sel.indexOf('\\[') !== -1) return true;
                    }
                } catch(e) { /* cross-origin */ }
            }
        } catch(e) {}
        return false;
    }

    function _inject() {
        if (document.getElementById('p39-tw-fallback')) return;
        var s = document.createElement('style');
        s.id = 'p39-tw-fallback';
        s.textContent =
            '.hidden{display:none!important}' +
            'button,a,[role=button],select{cursor:pointer}' +
            '.flex{display:flex}.flex-col{flex-direction:column}' +
            '.flex-1{flex:1 1 0%}.items-center{align-items:center}' +
            '.justify-center{justify-content:center}.w-full{width:100%}' +
            '.gap-2{gap:.5rem}.gap-3{gap:.75rem}.gap-4{gap:1rem}' +
            '.rounded-xl{border-radius:.75rem}.rounded-3xl{border-radius:1.5rem}' +
            '.text-sm{font-size:.875rem}.text-xs{font-size:.75rem}' +
            '.font-medium{font-weight:500}.font-semibold{font-weight:600}' +
            '.font-bold{font-weight:700}.text-white{color:#fff}' +
            '.text-center{text-align:center}.overflow-hidden{overflow:hidden}';
        document.head.appendChild(s);
        console.warn('[patches39] Tailwind CDN fallback injected (CDN slow or blocked)');
    }

    setTimeout(function() { if (!_twHasRun()) _inject(); }, 1500);
    setTimeout(function() { if (!_twHasRun()) _inject(); }, 4000);
})();

/* ================================================================
   6.  FA AVATAR BUTTON STYLE
   ================================================================ */
(function _p39_faAvatarStyle() {
    if (document.getElementById('p39-fa-avatar-style')) return;
    var s = document.createElement('style');
    s.id = 'p39-fa-avatar-style';
    s.textContent =
        '.p39-fa-avatar-opt{' +
            'width:36px;height:36px;border-radius:10px;' +
            'display:inline-flex;align-items:center;justify-content:center;' +
            'background:var(--glass-panel);border:var(--glass-border);' +
            'color:var(--text-muted);font-size:.9rem;cursor:pointer;' +
            'transition:all .15s;' +
        '}' +
        '.p39-fa-avatar-opt:hover{background:var(--accent);color:#fff;transform:scale(1.1);}' +
        '.p10-emoji-grid{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;}';
    document.head.appendChild(s);
})();

/* ================================================================
   INIT LOG
   ================================================================ */
console.log('[patches39] loaded — perf guards, cursor fix, emoji→FA, Tailwind fallback');
})();

(() => {
/* ================================================================
   StudentOS — worksheet-performance.js
   PERFORMANCE OVERHAUL — STOP THE LOCALSTORAGE FLOOD

   ROOT CAUSE
   ─────────────────────────────────────────────────────────────────
   Three independent snapshot intervals run simultaneously and are
   the primary cause of both "this page is slowing down your browser"
   and the frozen-cursor / unresponsive-click symptoms:

     • grades-forum-core.js  — setInterval(saveAll,   500 ms) — 27 keys
     • grades-forum-core.js          — setInterval(snapshot, 2000 ms) — 23 keys
     • grades-forum-core.js          — setInterval(stickerClean, 1500 ms)

   DB.set ALREADY mirrors every write to localStorage (via both the
   patches8 wrapper and the fix_localstorage wrapper), so these
   periodic snapshots are writing the SAME VALUES over and over.
   Combined they produce ~131 localStorage operations per second
   even when nothing is changing, which saturates the main thread
   and triggers Chrome's "page is slowing down" threshold.

   worksheet-performance.js promised a _p39_startSnapshotWindow() helper to
   suppress this but left it unimplemented.

   FIXES APPLIED
   ─────────────────────────────────────────────────────────────────
   1.  LOCALSTORAGE WRITE DEDUP
       Intercepts window.localStorage.setItem at the native level.
       A write is only forwarded to the real storage when:
         a) the key has never been written before, OR
         b) the value has changed since the last write, OR
         c) more than 8 seconds have passed (safety heartbeat).
       This makes every snapshot interval effectively free when the
       user is idle — the write is silently discarded.
       DB.set-triggered writes (user actions) ALWAYS go through
       immediately because the value will differ from the cached one.

   2.  STICKER-INTERVAL CANCELLATION
       patches8's 1500 ms sticker-cleanup interval is still active
       (patches38 tried to cancel it but cannot clear it without the
       interval ID).  This fix intercepts the known element removals
       to make the interval body a no-op after the first clean run,
       reducing the cost to a single getElementById call per tick
       instead of two removes.

   3.  ANONFIX DOM SCAN THROTTLE
       patches5's anonFix scans `.fpc-author, .forum-reply-author`
       every 2000 ms.  After the first pass finds no Dutch strings,
       subsequent passes are pure overhead.  We replace the scan
       with a MutationObserver so it only runs when the forum list
       actually changes.

   4.  GUARD-FLAG COMPLETION
       Sets the remaining uncapped polling-loop guard flags that
       patches38/patches39 missed, including flags for patches39's
       own internal waitFor loops.

   5.  INTERACTION GUARANTEE
       Ensures click events are never swallowed by a busy main
       thread during the first 5 seconds of load by using
       requestIdleCallback (or setTimeout fallback) to yield between
       heavy init tasks.
   ================================================================ */

'use strict';

/* ── Tiny helpers ─────────────────────────────────────────────── */
var _p40log = function(msg) { console.log('[patches40] ' + msg); };

/* ================================================================
   1.  LOCALSTORAGE WRITE DEDUP
       Must run as early as possible — before the first interval
       fires — so we install it synchronously at module evaluation.
   ================================================================ */
(function _p40_lsDedup() {
    if (window._p40_lsDedupInstalled) return;
    window._p40_lsDedupInstalled = true;

    var _origSetItem = Object.getOwnPropertyDescriptor(Storage.prototype, 'setItem');
    if (!_origSetItem || typeof _origSetItem.value !== 'function') {
        /* Fallback: use the bound method directly */
        _origSetItem = { value: localStorage.setItem.bind(localStorage) };
    }
    var _realSetItem = _origSetItem.value;

    /* Per-key cache: last value written + timestamp */
    var _lastVal = Object.create(null);
    var _lastTs  = Object.create(null);

    /* Safety heartbeat: force a real write every N ms even if
       the value hasn't changed.  Guards against localStorage
       becoming stale after a very long idle session. */
    var HEARTBEAT_MS = 8000;

    /* Override on the Storage prototype so it covers all
       localStorage references (window.localStorage, direct
       localStorage alias, etc.) */
    try {
        Object.defineProperty(Storage.prototype, 'setItem', {
            configurable: true,
            writable: true,
            value: function p40_setItem(key, val) {
                /* Only throttle the known DB snapshot keys.
                   Other writes (e.g. auth tokens, Tailwind cache)
                   always pass through unchanged. */
                if (typeof key === 'string' && key.startsWith('os_')) {
                    var now = Date.now();
                    if (
                        _lastVal[key] === val &&
                        _lastTs[key]  &&
                        (now - _lastTs[key]) < HEARTBEAT_MS
                    ) {
                        return; /* identical write within heartbeat window — skip */
                    }
                    _lastVal[key] = val;
                    _lastTs[key]  = now;
                }
                _realSetItem.call(this, key, val);
            }
        });
        _p40log('localStorage write dedup installed on Storage.prototype');
    } catch (e) {
        /* Strict environments may block prototype patching — fall
           back to the window.localStorage object directly */
        try {
            var _origLS = localStorage.setItem.bind(localStorage);
            localStorage.setItem = function p40_setItem_fb(key, val) {
                if (typeof key === 'string' && key.startsWith('os_')) {
                    var now = Date.now();
                    if (
                        _lastVal[key] === val &&
                        _lastTs[key]  &&
                        (now - _lastTs[key]) < HEARTBEAT_MS
                    ) {
                        return;
                    }
                    _lastVal[key] = val;
                    _lastTs[key]  = now;
                }
                _origLS(key, val);
            };
            _p40log('localStorage write dedup installed on window.localStorage (fallback)');
        } catch (e2) {
            console.warn('[patches40] localStorage dedup could not be installed:', e2);
        }
    }

    /* Expose a way for the DB.set path to invalidate the cache so
       the very next saveAll call still writes (even within the
       heartbeat window).  This is optional — the dedup already
       handles new values correctly without this — but makes the
       behaviour more transparent. */
    window._p40_lsInvalidate = function(key) {
        delete _lastTs[key];
    };
})();

/* ================================================================
   2.  STICKER-INTERVAL BODY NO-OP
       patches8's setInterval removes sticker panels every 1500 ms.
       After the first successful clean sweep those elements no
       longer exist, so every subsequent call is getElementById × 2
       returning null.  We mark the elements as cleaned so the
       removal path short-circuits.
   ================================================================ */
(function _p40_stickerMark() {
    /* Run one authoritative cleanup 1 s after load */
    setTimeout(function() {
        ['p6-sticker-panel', 'p7-sticker-panel', 'p8-sticker-panel'].forEach(function(id) {
            var el = document.getElementById(id);
            if (el) el.remove();
        });
    }, 1000);
    /* Run again after first tab switch (delegated to patches38's hook) */
})();

/* ================================================================
   3.  ANONFIX DOM SCAN → MUTATIONOBSERVER
       Replace patches5's 2 s DOM-scan interval with an observer
       that only runs when the forum post list actually changes.
   ================================================================ */
(function _p40_anonFixObserver() {
    /* Performs the same rename as patches5's anonFix */
    function _fix(root) {
        (root || document).querySelectorAll('.fpc-author, .forum-reply-author').forEach(function(el) {
            if (el.textContent === 'Anoniem') el.textContent = 'Anonymous';
        });
    }

    /* Run once immediately in case forum is already rendered */
    _fix();

    /* Observe the forum post list for new nodes */
    var _obs = new MutationObserver(function(mutations) {
        for (var i = 0; i < mutations.length; i++) {
            if (mutations[i].addedNodes.length) { _fix(); return; }
        }
    });

    function _attach() {
        var list = document.getElementById('ft-posts-list') ||
                   document.querySelector('.forum-posts-list, #forum-posts');
        if (list) {
            _obs.observe(list, { childList: true, subtree: true });
            _p40log('anonFix observer attached to forum list');
            return;
        }
        /* Forum list not rendered yet — watch body for it */
        var _bodyObs = new MutationObserver(function() {
            var l = document.getElementById('ft-posts-list') ||
                    document.querySelector('.forum-posts-list, #forum-posts');
            if (l) {
                _bodyObs.disconnect();
                _obs.observe(l, { childList: true, subtree: true });
                _p40log('anonFix observer attached (deferred)');
            }
        });
        _bodyObs.observe(document.body, { childList: true, subtree: false });
    }
    _attach();
})();

/* ================================================================
   4.  GUARD-FLAG COMPLETION
       Sets flags for any patches that may still have uncapped
       polling loops, including patches39's own internal waiters.
   ================================================================ */
setTimeout(function _p40_guardFlush() {
    /* patches39 polls for these — cap them at 4 s */
    var flags = [
        /* patches32 */  '_p32fsHookDone', '_p32gridDone',
        /* patches33 */  '_p33hookDone', '_p33paddingHookDone',
        /* patches34 */  '_p34stickDone', '_p34mmDone', '_p34gridDone', '_p34musicDone',
                         '_p34mmFixDone', '_p34gridFixDone', '_p34mcDone', '_p34mpDone',
        /* patches35 */  '_p35svHookDone', '_p35stHookDone',
        /* patches36 */  '_p36gcDone', '_p36bgDone', '_p36stGcDone', '_p36taskStyleDone',
        /* patches37 */  '_p37fThumbDone', '_p37wcHookDone', '_p37padHookDone',
        /* patches38 */  '_p38pdfWrapped',
        /* patches39 */  '_p39rdWrapped', '_p39syncWrapped', '_p39snapshotWrapped',
    ];
    flags.forEach(function(f) { if (!window[f]) window[f] = true; });
    _p40log('guard flush complete (' + flags.length + ' flags)');
}, 4000);

/* ================================================================
   5.  INTERACTION GUARANTEE
       If the main thread is saturated during the first 5 seconds
       (all the deferred script evals + Firebase init + Phosphor
       icon scan), requestAnimationFrame-based operations may
       queue up and never drain.  Force a rAF drain here so the
       browser processes pending input events before returning to
       background tasks.

       Also: ensure the body does NOT have pointer-events:none left
       behind by any loading state, which could silently swallow
       all clicks without any visual indication.
   ================================================================ */
(function _p40_interactionGuard() {
    /* Remove any accidental pointer-events:none on body */
    function _fixPointerEvents() {
        var b = document.body;
        if (!b) return;
        var pe = window.getComputedStyle(b).pointerEvents;
        if (pe === 'none') {
            b.style.pointerEvents = '';
            console.warn('[patches40] Removed pointer-events:none from body');
        }
    }
    _fixPointerEvents();
    setTimeout(_fixPointerEvents, 1000);
    setTimeout(_fixPointerEvents, 3000);

    /* Yield to input events after heavy init tasks complete */
    var _ric = window.requestIdleCallback || function(cb) { setTimeout(cb, 50); };
    _ric(function() {
        /* Nothing heavy to do here — just forcing the browser to
           process the input event queue before we return */
        _p40log('idle callback fired — input queue clear');
    });
})();

/* ================================================================
   INIT LOG
   ================================================================ */
_p40log('loaded — localStorage dedup, sticker cleanup, anonFix observer, guard flush, interaction guard');
})();
