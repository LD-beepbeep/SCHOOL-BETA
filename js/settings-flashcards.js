
(() => {
/* ================================================================
   StudentOS — settings-flashcards.js
   1.  Worksheet picker — hardened duplicate "Checklist" button fix.
       Patches22 injects a [data-p22cl] button into the picker; the
       earlier dedup in patches49 depends on a 400 ms timeout and a
       successful content-block merge.  This patch runs its own
       cleanup at 80 ms and 200 ms after the picker opens, searching
       the entire sheet for every Checklist button that is NOT inside
       #p42-picker-sec and removing it.
   2.  Worksheet toolbar — inject a visible "BETA" badge next to the
       "Worksheet" title, and update the sidebar nav-button tooltip.
   3.  Settings — belt-and-braces: if any of the avatar-related
       elements (p43 wrapper, emoji grid, avatar preview) are still
       visible when the settings modal opens, hide them.
   ================================================================ */

(function _p50_init() {
    'use strict';

    function _wait(fn, interval, maxWait) {
        interval = interval || 80;
        maxWait  = maxWait  || 10000;
        var elapsed = 0;
        (function _try() {
            if (fn()) return;
            elapsed += interval;
            if (elapsed < maxWait) setTimeout(_try, interval);
        })();
    }

    /* ================================================================
       1.  WORKSHEET PICKER — HARDENED CHECKLIST DEDUP
       ================================================================ */

    /**
     * Remove every "Checklist" picker button that is NOT inside
     * #p42-picker-sec.  Called at two short intervals after the
     * picker opens so it catches both patches22 (60 ms) and any
     * other late injector.
     */
    function _dedupeChecklist() {
        var sheet = document.getElementById('p19-ws-picker-sheet');
        if (!sheet) return;

        var p42sec = sheet.querySelector('#p42-picker-sec');

        /* Find every picker button that looks like a Checklist button */
        var allBtns = sheet.querySelectorAll('.p19-picker-type-btn');
        allBtns.forEach(function(btn) {
            /* Identify by data-p22cl OR by button label */
            var isChecklist =
                btn.dataset.p22cl ||
                btn.textContent.trim() === 'Checklist';

            if (!isChecklist) return;

            /* Keep only the one inside #p42-picker-sec */
            var insideP42 = p42sec && p42sec.contains(btn);
            if (!insideP42) btn.remove();
        });

        /* Also remove patches28's standalone section if still present */
        var p28sec = sheet.querySelector('#p28-new-types-sec');
        if (p28sec) p28sec.remove();
    }

    _wait(function() {
        if (typeof window.p19_wbOpenPicker !== 'function') return false;
        if (window._p50pickerDone) return true;
        window._p50pickerDone = true;

        var _orig = window.p19_wbOpenPicker;
        window.p19_wbOpenPicker = function() {
            _orig.apply(this, arguments);
            /* Run dedup at two points: just after patches22 (60 ms)
               and again for safety (250 ms). */
            setTimeout(_dedupeChecklist, 80);
            setTimeout(_dedupeChecklist, 250);
        };
        return true;
    });

    /* ================================================================
       2.  WORKSHEET TOOLBAR — "BETA" BADGE + NAV TOOLTIP
       ================================================================ */

    /**
     * Inject a "BETA" badge next to the worksheet title in the toolbar.
     * patches19 creates #p19-ws-toolbar; we watch for it.
     */
    function _injectBetaBadge() {
        var toolbar = document.getElementById('p19-ws-toolbar');
        if (!toolbar) return false;
        if (toolbar.querySelector('.p50-beta-badge')) return true; /* already done */

        /* The title span contains "Worksheet" */
        var titleSpan = toolbar.querySelector('span');
        if (!titleSpan || titleSpan.textContent.trim() !== 'Worksheet') return false;

        var badge = document.createElement('span');
        badge.className = 'p50-beta-badge';
        badge.textContent = 'BETA';
        titleSpan.parentNode.insertBefore(badge, titleSpan.nextSibling);
        return true;
    }

    /* Try immediately and also watch for the toolbar being (re-)created. */
    _wait(_injectBetaBadge, 150, 15000);

    /* Hook switchTab so the badge is re-injected if the worksheet view
       is recreated (patches19 may rebuild the toolbar on tab switch). */
    _wait(function() {
        if (typeof window.switchTab !== 'function') return false;
        if (window._p50stHooked) return true;
        window._p50stHooked = true;

        var _origST = window.switchTab;
        window.switchTab = function(name) {
            _origST.apply(this, arguments);
            if (name === 'worksheet') {
                /* Give patches19 time to render the toolbar */
                setTimeout(_injectBetaBadge, 200);
            }
        };
        return true;
    });

    /* Update the sidebar nav-button tooltip */
    _wait(function() {
        var btn = document.getElementById('btn-worksheet');
        if (!btn) return false;
        if (btn.dataset.p50tip) return true;
        btn.dataset.p50tip = '1';
        btn.setAttribute('data-tooltip', 'Worksheet (Beta)');
        return true;
    });

    /* ================================================================
       3.  SETTINGS — BELT-AND-BRACES AVATAR/EMOJI SECTION CLEANUP
       ================================================================ */

    function _cleanSettingsIdentity() {
        /* Hide patches43's emoji/icon wrapper */
        var p43wrap = document.getElementById('p43-settings-profile-sections');
        if (p43wrap) p43wrap.style.display = 'none';

        /* Hide the original emoji grid */
        var emojiGrid = document.getElementById('settings-emoji-grid');
        if (emojiGrid) emojiGrid.style.display = 'none';

        /* Hide the avatar-preview inside the settings panel
           (CSS rule in settings-routines.css already does this, but JS
           ensures it works even before the stylesheet is applied). */
        var settingsAvatar = document.getElementById('settings-avatar-preview');
        if (settingsAvatar) settingsAvatar.style.display = 'none';
    }

    /* Run once the settings DOM exists */
    _wait(function() {
        var sec = document.querySelector('.p43-settings-profile');
        if (!sec) return false;
        _cleanSettingsIdentity();
        return true;
    }, 100, 8000);

    /* Re-run every time the settings modal opens */
    _wait(function() {
        if (typeof window.openModal !== 'function') return false;
        if (window._p50modalHooked) return true;
        window._p50modalHooked = true;

        var _origOpen = window.openModal;
        window.openModal = function(id) {
            _origOpen.apply(this, arguments);
            if (id === 'modal-settings') {
                setTimeout(_cleanSettingsIdentity, 0);
                setTimeout(_cleanSettingsIdentity, 300);
            }
        };
        return true;
    });

    console.log('[patches50] loaded — checklist dedup hardened, worksheet BETA badge, settings avatar cleanup');
}());
})();

(() => {
/* ================================================================
   StudentOS — settings-flashcards.js
   1.  Profile modal — inject a "Quick Preferences" section with
       accent colour, light/dark theme, and font scale.  These
       were buried in Settings > Appearance; surfacing them here
       makes the profile page a one-stop personalisation hub.
   2.  Settings — move the "Whiteboard" section (split off from
       "Widgets" by patches48) to appear after "Notes" so that
       the settings list reads logically rather than grouping
       Whiteboard next to dashboard-widget toggles.
   3.  Settings Identity — belt-and-braces guard: hide any
       residual avatar/emoji elements that may still be in the
       DOM (e.g. injected by older patches), now that the HTML
       has been cleaned up.
   ================================================================ */

(function _p51_init() {
    'use strict';

    /* ── tiny helpers ─────────────────────────────────────────── */
    function _db(key, def) {
        try {
            if (typeof DB !== 'undefined' && DB && typeof DB.get === 'function')
                return DB.get(key, def);
            var v = localStorage.getItem(key);
            return v !== null ? JSON.parse(v) : def;
        } catch (_) { return def; }
    }
    function _dbSet(key, val) {
        try {
            if (typeof DB !== 'undefined' && DB && typeof DB.set === 'function')
                return DB.set(key, val);
            localStorage.setItem(key, JSON.stringify(val));
        } catch (_) {}
    }

    function _wait(fn, interval, maxWait) {
        interval = interval || 80;
        maxWait  = maxWait  || 12000;
        var elapsed = 0;
        (function _try() {
            if (fn()) return;
            elapsed += interval;
            if (elapsed < maxWait) setTimeout(_try, interval);
        })();
    }

    /* ================================================================
       1.  PROFILE MODAL — QUICK PREFERENCES SECTION
       ================================================================ */

    var ACCENT_PRESETS = [
        { hex: '#3b82f6', cls: 'bg-blue-500'    },
        { hex: '#ef4444', cls: 'bg-red-500'      },
        { hex: '#10b981', cls: 'bg-emerald-500'  },
        { hex: '#8b5cf6', cls: 'bg-violet-500'   },
        { hex: '#f59e0b', cls: 'bg-amber-500'    },
        { hex: '#ec4899', cls: 'bg-pink-500'     },
        { hex: '#14b8a6', cls: 'bg-teal-500'     },
        { hex: '#f97316', cls: 'bg-orange-500'   },
    ];

    var FONT_SCALES = [
        { label: 'S', value: 0.85  },
        { label: 'M', value: 1     },
        { label: 'L', value: 1.12  },
    ];

    /**
     * Returns true if the app is currently in light mode.
     * Mirrors the logic used by the existing toggleTheme() implementation.
     */
    function _isLightMode() {
        return document.documentElement.classList.contains('light-mode') ||
               document.body.classList.contains('light-mode') ||
               _db('os_theme', 'dark') === 'light';
    }

    /**
     * Build and insert the Quick Preferences section into modal-profile.
     * Inserted just before the bottom action bar (Upload / Done).
     */
    function _buildProfilePrefs() {
        var modal = document.getElementById('modal-profile');
        if (!modal) return false;
        if (document.getElementById('p51-profile-prefs')) return true; /* already done */

        /* The bottom action bar is the last child div that contains the
           "Done" button. */
        var bottomBar = modal.querySelector('.px-6.py-4.flex.items-center.justify-between');
        if (!bottomBar) return false;

        var section = document.createElement('div');
        section.id = 'p51-profile-prefs';

        /* Section label */
        var lbl = document.createElement('div');
        lbl.className = 'p51-prefs-label';
        lbl.textContent = 'Quick Preferences';
        section.appendChild(lbl);

        /* ── Row 1: Light Mode toggle ──────────────────────────── */
        var themeRow = document.createElement('div');
        themeRow.className = 'p51-pref-row';

        var themeLeft = document.createElement('div');
        themeLeft.className = 'p51-pref-left';
        themeLeft.textContent = 'Light Mode';

        var themeToggle = document.createElement('button');
        themeToggle.type = 'button';
        themeToggle.className = 'p51-theme-toggle' + (_isLightMode() ? ' on' : '');
        themeToggle.id = 'p51-theme-toggle';
        var themeDot = document.createElement('div');
        themeDot.className = 'p51-theme-dot';
        themeToggle.appendChild(themeDot);
        themeToggle.addEventListener('click', function() {
            if (typeof window.toggleTheme === 'function') window.toggleTheme();
            /* The theme toggle in the settings panel is also updated by
               toggleTheme(), but sync ours visually as well. */
            setTimeout(function() {
                themeToggle.classList.toggle('on', _isLightMode());
            }, 50);
        });

        themeRow.appendChild(themeLeft);
        themeRow.appendChild(themeToggle);
        section.appendChild(themeRow);

        /* ── Row 2: Accent Colour ──────────────────────────────── */
        var accentRow = document.createElement('div');
        accentRow.className = 'p51-pref-row';

        var accentLeft = document.createElement('div');
        accentLeft.className = 'p51-pref-left';
        accentLeft.textContent = 'Accent Colour';

        var swatches = document.createElement('div');
        swatches.className = 'p51-accent-swatches';
        swatches.id = 'p51-accent-swatches';

        ACCENT_PRESETS.forEach(function(preset) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'p51-accent-swatch ' + preset.cls;
            btn.title = preset.hex;
            btn.dataset.hex = preset.hex;
            btn.addEventListener('click', function() {
                if (typeof window.setAccent === 'function') window.setAccent(preset.hex);
                _syncAccentSwatches(preset.hex);
            });
            swatches.appendChild(btn);
        });

        /* Custom colour picker */
        var customPicker = document.createElement('input');
        customPicker.type = 'color';
        customPicker.className = 'p51-accent-custom';
        customPicker.title = 'Custom accent colour';
        customPicker.value = _db('os_accent', '#3b82f6') || '#3b82f6';
        customPicker.addEventListener('change', function() {
            if (typeof window.setAccent === 'function') window.setAccent(customPicker.value);
            _syncAccentSwatches(customPicker.value);
        });
        swatches.appendChild(customPicker);

        accentRow.appendChild(accentLeft);
        accentRow.appendChild(swatches);
        section.appendChild(accentRow);

        /* ── Row 3: Font Scale ─────────────────────────────────── */
        var scaleRow = document.createElement('div');
        scaleRow.className = 'p51-pref-row';

        var scaleLeft = document.createElement('div');
        scaleLeft.className = 'p51-pref-left';
        scaleLeft.textContent = 'Text Size';
        var scaleSub = document.createElement('span');
        scaleSub.className = 'p51-pref-sub';
        scaleSub.textContent = 'App font scale';
        scaleLeft.appendChild(scaleSub);

        var scaleGroup = document.createElement('div');
        scaleGroup.className = 'p51-scale-group';
        var curScale = _db('os_font_scale', 1);

        FONT_SCALES.forEach(function(fs) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'p51-scale-btn' + (Math.abs(curScale - fs.value) < 0.01 ? ' active' : '');
            btn.textContent = fs.label;
            btn.dataset.scale = String(fs.value);
            btn.addEventListener('click', function() {
                if (typeof window.setFontScale === 'function') window.setFontScale(fs.value);
                scaleGroup.querySelectorAll('.p51-scale-btn').forEach(function(b) {
                    b.classList.toggle('active', b === btn);
                });
            });
            scaleGroup.appendChild(btn);
        });

        scaleRow.appendChild(scaleLeft);
        scaleRow.appendChild(scaleGroup);
        section.appendChild(scaleRow);

        /* Insert before the bottom bar */
        bottomBar.parentNode.insertBefore(section, bottomBar);
        return true;
    }

    /**
     * Highlight the swatch matching `hex` (or none if it's a custom value).
     */
    function _syncAccentSwatches(hex) {
        var container = document.getElementById('p51-accent-swatches');
        if (!container) return;
        var norm = (hex || '').toLowerCase();
        container.querySelectorAll('.p51-accent-swatch').forEach(function(btn) {
            btn.classList.toggle('active', (btn.dataset.hex || '').toLowerCase() === norm);
        });
    }

    /**
     * Sync the Quick Preferences section state when the profile modal opens.
     */
    function _syncProfilePrefs() {
        /* Theme toggle */
        var tt = document.getElementById('p51-theme-toggle');
        if (tt) tt.classList.toggle('on', _isLightMode());

        /* Accent swatches */
        _syncAccentSwatches(_db('os_accent', '#3b82f6'));

        /* Font scale buttons */
        var curScale = _db('os_font_scale', 1);
        document.querySelectorAll('.p51-scale-btn').forEach(function(btn) {
            var v = parseFloat(btn.dataset.scale || '1');
            btn.classList.toggle('active', Math.abs(curScale - v) < 0.01);
        });
    }

    /* Build as soon as the modal exists */
    _wait(function() {
        return _buildProfilePrefs();
    }, 100, 10000);

    /* Sync state every time the profile modal opens */
    _wait(function() {
        if (typeof window.openModal !== 'function') return false;
        if (window._p51modalHooked) return true;
        window._p51modalHooked = true;

        var _origOpen = window.openModal;
        window.openModal = function(id) {
            _origOpen.apply(this, arguments);
            if (id === 'modal-profile') {
                /* Give patches42 time to finish its own injection */
                setTimeout(_buildProfilePrefs, 0);
                setTimeout(_syncProfilePrefs,  80);
            }
        };
        return true;
    });

    /* ================================================================
       2.  SETTINGS — MOVE WHITEBOARD SECTION AFTER NOTES
           patches48 places #p48-whiteboard-section immediately after
           #p46-widgets-section.  We relocate it to follow
           #p48-notes-section so the order reads:
               … Widgets → Tasks → Calendar → Notes → Whiteboard → …
       ================================================================ */

    function _relocateWhiteboard() {
        var wbSec   = document.getElementById('p48-whiteboard-section');
        var notesSec = document.getElementById('p48-notes-section');

        /* Both sections must exist before we can reorder */
        if (!wbSec || !notesSec) return false;
        if (wbSec.dataset.p51moved) return true; /* already relocated */

        /* Only move if Whiteboard is currently before Notes (i.e. the
           default patches48 ordering).  If another patch already moved
           it, leave it alone. */
        var scroll = wbSec.parentNode;
        if (!scroll || scroll !== notesSec.parentNode) return false;

        /* Insert whiteboard right after notes */
        var afterNotes = notesSec.nextSibling;
        if (afterNotes === wbSec) {
            /* Already in correct position — just mark done */
            wbSec.dataset.p51moved = '1';
            return true;
        }

        scroll.insertBefore(wbSec, afterNotes || null);
        wbSec.dataset.p51moved = '1';
        return true;
    }

    /* Run shortly after patches48 has had a chance to inject its sections */
    _wait(function() {
        return _relocateWhiteboard();
    }, 150, 12000);

    /* ================================================================
       3.  SETTINGS IDENTITY — RESIDUAL ELEMENT CLEANUP
           Hides any leftover avatar/emoji DOM nodes that may still
           be present (e.g. injected by older patches at runtime).
       ================================================================ */

    function _cleanIdentity() {
        /* p43-injected emoji/icon wrapper */
        var p43wrap = document.getElementById('p43-settings-profile-sections');
        if (p43wrap) p43wrap.style.display = 'none';

        /* Original emoji grid (removed from HTML but guard against
           any patch re-injecting it) */
        var emojiGrid = document.getElementById('settings-emoji-grid');
        if (emojiGrid) emojiGrid.style.display = 'none';

        /* Avatar preview circle */
        var avatar = document.getElementById('settings-avatar-preview');
        if (avatar) avatar.style.display = 'none';
    }

    _wait(function() {
        var scroll = document.querySelector('#modal-settings .overflow-y-auto');
        if (!scroll) return false;
        _cleanIdentity();
        return true;
    }, 100, 8000);

    /* Re-run on every settings modal open */
    _wait(function() {
        if (typeof window.openModal !== 'function') return false;
        if (window._p51settingsHooked) return true;
        window._p51settingsHooked = true;

        /* openModal may already be wrapped by p51 for profile — reuse it */
        var _prev = window.openModal;
        window.openModal = function(id) {
            _prev.apply(this, arguments);
            if (id === 'modal-settings') {
                setTimeout(_cleanIdentity, 0);
                setTimeout(_cleanIdentity, 300);
                /* Re-check whiteboard position each time (defensive) */
                setTimeout(_relocateWhiteboard, 400);
            }
        };
        return true;
    });

    console.log('[patches51] loaded — profile quick-prefs, whiteboard reorder, identity cleanup');
}());
})();

(() => {
/* ================================================================
   StudentOS — settings-flashcards.js
   1.  Settings — remove the "Profile" tab from the sidebar so the
       settings panel no longer shows a Profile page.  The first
       visible page (Appearance) becomes the default active page.
   2.  Profile modal — add a "Language" row to the Quick Preferences
       section so users can change their interface language directly
       from the sidebar profile modal.
   ================================================================ */

(function _p52_init() {
    'use strict';

    /* ── tiny helpers ─────────────────────────────────────────── */
    function _db(key, def) {
        try {
            if (typeof DB !== 'undefined' && DB && typeof DB.get === 'function')
                return DB.get(key, def);
            var v = localStorage.getItem(key);
            return v !== null ? JSON.parse(v) : def;
        } catch (_) { return def; }
    }

    function _wait(fn, interval, maxWait) {
        interval = interval || 80;
        maxWait  = maxWait  || 12000;
        var elapsed = 0;
        (function _try() {
            if (fn()) return;
            elapsed += interval;
            if (elapsed < maxWait) setTimeout(_try, interval);
        })();
    }

    /* ================================================================
       1.  SETTINGS — REMOVE PROFILE TAB
       ================================================================ */

    function _removeSettingsProfileTab() {
        /* Hide the Profile nav button in the settings sidebar */
        var profileBtn = document.querySelector('.p10-stab-nav-btn[data-page="profile"]');
        if (!profileBtn) return false;

        profileBtn.style.display = 'none';

        /* Hide the Profile content page */
        var profilePage = document.getElementById('p10-page-profile');
        if (profilePage) profilePage.style.display = 'none';

        /* If the profile page is currently active, switch to Appearance */
        if (profilePage && profilePage.classList.contains('active')) {
            if (typeof window._p10switchSettingsPage === 'function') {
                window._p10switchSettingsPage('appearance');
            } else {
                /* Fallback: manually activate the appearance page */
                document.querySelectorAll('.p10-s-page').forEach(function(p) {
                    p.classList.remove('active');
                });
                document.querySelectorAll('.p10-stab-nav-btn').forEach(function(b) {
                    b.classList.remove('active');
                });
                var appPage = document.getElementById('p10-page-appearance');
                if (appPage) appPage.classList.add('active');
                var appBtn = document.querySelector('.p10-stab-nav-btn[data-page="appearance"]');
                if (appBtn) appBtn.classList.add('active');
            }
        }

        return true;
    }

    /* Also ensure the profile tab stays hidden if settings is re-built */
    _wait(function() {
        return _removeSettingsProfileTab();
    }, 100, 10000);

    /* Re-apply on every settings modal open */
    _wait(function() {
        if (typeof window.openModal !== 'function') return false;
        if (window._p52settingsHooked) return true;
        window._p52settingsHooked = true;

        var _prev = window.openModal;
        window.openModal = function(id) {
            _prev.apply(this, arguments);
            if (id === 'modal-settings') {
                setTimeout(_removeSettingsProfileTab, 50);
            }
        };
        return true;
    });

    /* ================================================================
       2.  PROFILE MODAL — ADD LANGUAGE ROW
       ================================================================ */

    function _buildLanguageRow() {
        /* Wait for the p51 Quick Preferences section to exist */
        var prefs = document.getElementById('p51-profile-prefs');
        if (!prefs) return false;

        /* Don't add twice */
        if (document.getElementById('p52-lang-row')) return true;

        var row = document.createElement('div');
        row.id        = 'p52-lang-row';
        row.className = 'p51-pref-row';

        var left = document.createElement('div');
        left.className   = 'p51-pref-left';
        left.textContent = 'Language';

        var sel = document.createElement('select');
        sel.id        = 'p52-lang-select';
        sel.className = 'p52-lang-select';

        var langs = [
            { value: 'en', label: '🇬🇧 English'    },
            { value: 'nl', label: '🇧🇪 Nederlands'  },
        ];
        langs.forEach(function(l) {
            var opt = document.createElement('option');
            opt.value       = l.value;
            opt.textContent = l.label;
            sel.appendChild(opt);
        });

        /* Set current value */
        sel.value = _db('os_lang', 'en') || 'en';

        sel.addEventListener('change', function() {
            if (typeof window.setLanguage === 'function') window.setLanguage(sel.value);
        });

        row.appendChild(left);
        row.appendChild(sel);

        /* Append as the last row inside the Quick Preferences section */
        prefs.appendChild(row);
        return true;
    }

    function _syncLangSelect() {
        var sel = document.getElementById('p52-lang-select');
        if (sel) sel.value = _db('os_lang', 'en') || 'en';
    }

    /* Build as soon as the p51 section exists */
    _wait(function() {
        return _buildLanguageRow();
    }, 100, 10000);

    /* Sync & build on every profile modal open */
    _wait(function() {
        if (typeof window.openModal !== 'function') return false;
        if (window._p52profileHooked) return true;
        window._p52profileHooked = true;

        var _prev = window.openModal;
        window.openModal = function(id) {
            _prev.apply(this, arguments);
            if (id === 'modal-profile') {
                setTimeout(_buildLanguageRow, 90);
                setTimeout(_syncLangSelect,  170);
            }
        };
        return true;
    });

    console.log('[patches52] loaded — settings profile tab removed, language moved to profile modal');
}());
})();

(() => {
/* ================================================================
   StudentOS — settings-flashcards.js
   1.  Cloud Sync — ensure all settings and user preferences are
       saved to the cloud DB (Firestore) rather than localStorage
       only.  Specifically:
       a.  Wraps _p39setFaAvatar to also write to window.DB and
           update window.profileData so the correct icon is shown
           without a page refresh.
       b.  Extends _collectLocalStorage to include settings keys
           added by later patches (p46/p48) so any pre-migration
           localStorage data is synced to Firestore.
   2.  Settings Reorganisation — move the Whiteboard section away
       from the "Widgets" area and into "Personalise":
       a.  In the old-style settings modal (#modal-settings): move
           #p48-whiteboard-section to appear immediately after the
           Appearance section.
       b.  In the tabbed settings view (#p10-page-appearance):
           inject a "Whiteboard" settings section so the option is
           visible regardless of which settings path is active.
   3.  Profile picture icon — fix rendering on initial boot.
       patches45 wraps renderProfileDisplay but reads from
       localStorage for FA-icon detection.  After a Firestore
       migration localStorage is cleared, so the detection may fall
       through.  This patch adds a second layer that:
       a.  Reads from window.DB (cloud-backed) as well as from the
           global profileData for reliable FA-icon detection.
       b.  Auto-corrects emoji strings that look like FA class names
           (e.g. "fa-solid fa-crown") but are missing the __fa:
           prefix, preventing them from rendering as raw text.
   ================================================================ */

(function _p53_init() {
    'use strict';

    /* ── helpers ─────────────────────────────────────────────── */
    function _db(key, def) {
        try {
            if (typeof DB !== 'undefined' && DB && typeof DB.get === 'function')
                return DB.get(key, def);
            var v = localStorage.getItem(key);
            return v !== null ? JSON.parse(v) : def;
        } catch (_) { return def; }
    }

    function _dbSet(key, val) {
        try {
            if (typeof DB !== 'undefined' && DB && typeof DB.set === 'function')
                return DB.set(key, val);
            localStorage.setItem(key, JSON.stringify(val));
        } catch (_) {}
    }

    function _wait(fn, interval, maxWait) {
        interval = interval || 80;
        maxWait  = maxWait  || 12000;
        var elapsed = 0;
        (function _try() {
            if (fn()) return;
            elapsed += interval;
            if (elapsed < maxWait) setTimeout(_try, interval);
        })();
    }

    function _safeIconClass(raw) {
        return (raw || '').replace(/[^a-zA-Z0-9\- ]/g, '');
    }

    /* Returns true if a string looks like a bare FA icon class
       (e.g. "fa-solid fa-crown") that is missing the __fa: prefix. */
    function _looksLikeFaClass(s) {
        return typeof s === 'string' &&
            /^fa-(solid|regular|brands) fa-[a-z0-9\-]+/.test(s);
    }

    /* ================================================================
       1a.  CLOUD SYNC — WRAP _p39setFaAvatar
            patches39 uses localStorage-only helpers (_p39dbG / _p39dbS).
            After a Firestore migration localStorage is cleared, so the
            chosen FA icon is lost on the next page load.
            Fix: intercept _p39setFaAvatar after it registers, re-read
            the full profile from DB, merge the new emoji value, and
            persist through DB.set().  Also update window.profileData
            so the next renderProfileDisplay() call sees the new icon.
       ================================================================ */
    _wait(function() {
        if (typeof window._p39setFaAvatar !== 'function') return false;
        if (window._p53faAvatarHooked) return true;
        window._p53faAvatarHooked = true;

        var _orig = window._p39setFaAvatar;
        window._p39setFaAvatar = function(iconClass) {
            /* Run original (writes to localStorage + re-renders) */
            _orig.apply(this, arguments);

            /* Sync to cloud DB */
            var safe    = _safeIconClass(iconClass);
            var profile = _db('os_profile', {});
            profile.emoji = '__fa:' + safe;
            profile.type  = 'icon';
            _dbSet('os_profile', profile);

            /* Keep global profileData in sync so renderProfileDisplay
               works correctly immediately and after any reload. */
            if (typeof window.profileData !== 'undefined') {
                window.profileData.emoji = '__fa:' + safe;
                window.profileData.type  = 'icon';
            }
        };
        return true;
    });

    /* ================================================================
       1b.  CLOUD SYNC — EXTEND MIGRATION KEY LIST
            _collectLocalStorage in script.js may not include keys added
            by later patches (p46, p48).  Wrap the function so that a
            subsequent migration also picks up those values.
       ================================================================ */
    _wait(function() {
        if (typeof window._collectLocalStorage !== 'function') return false;
        if (window._p53migrateHooked) return true;
        window._p53migrateHooked = true;

        var EXTRA_KEYS = [
            'os_task_sort', 'os_task_overdue_highlight',
            'os_cal_week_start', 'os_cal_default_view',
            'os_notes_sort', 'os_notes_autosave',
            'os_grade_system', 'p9_grade_scale',
            'os_startup_tab', 'os_task_show_done',
            'os_wb_default_bg', 'os_wb_grid_default',
        ];

        var _origCollect = window._collectLocalStorage;
        window._collectLocalStorage = function() {
            var data = _origCollect.apply(this, arguments) || {};
            EXTRA_KEYS.forEach(function(k) {
                if (k in data) return; /* already present */
                var raw = localStorage.getItem(k);
                if (raw !== null) {
                    try { data[k] = JSON.parse(raw); } catch(e) { data[k] = raw; }
                }
            });
            return data;
        };
        return true;
    });

    /* ================================================================
       2a.  SETTINGS (OLD MODAL) — MOVE WHITEBOARD TO "PERSONALISE"
            patches51 placed #p48-whiteboard-section after the Notes
            section.  Move it to appear immediately after the Appearance
            section so it lives in the visual-customisation area rather
            than adjacent to the dashboard-widget toggles.
       ================================================================ */
    function _moveWhiteboardInModal() {
        var wbSec  = document.getElementById('p48-whiteboard-section');
        var scroll = document.querySelector('#modal-settings .overflow-y-auto');
        if (!wbSec || !scroll) return false;
        if (wbSec.dataset.p53placed) return true;

        /* Find Appearance section */
        var appearSec = null;
        scroll.querySelectorAll('.settings-section').forEach(function(s) {
            var h = s.querySelector('.text-xs.uppercase');
            if (h && h.textContent.trim() === 'Appearance') appearSec = s;
        });
        if (!appearSec) return false;

        var insertTarget = appearSec.nextSibling;
        if (insertTarget === wbSec) {
            wbSec.dataset.p53placed = '1';
            return true;
        }

        scroll.insertBefore(wbSec, insertTarget || null);
        wbSec.dataset.p53placed = '1';
        return true;
    }

    /* Run after patches48 + patches51 have injected/relocated sections */
    _wait(function() {
        return _moveWhiteboardInModal();
    }, 300, 14000);

    /* Re-check whenever settings opens */
    _wait(function() {
        if (typeof window.openModal !== 'function') return false;
        if (window._p53modalHooked) return true;
        window._p53modalHooked = true;

        var _prev = window.openModal;
        window.openModal = function(id) {
            _prev.apply(this, arguments);
            if (id === 'modal-settings') {
                setTimeout(_moveWhiteboardInModal, 600);
            }
        };
        return true;
    });

    /* ================================================================
       2b.  SETTINGS (TABBED VIEW) — INJECT WHITEBOARD IN APPEARANCE
            The tabbed settings (#view-settings created by patches10)
            exposes the Appearance page but has no Whiteboard settings.
            Inject a "Whiteboard" section at the bottom of the Appearance
            page so users can configure it from within the
            "Personalise / Appearance" context.
       ================================================================ */
    function _injectWhiteboardIntoAppearancePage() {
        var appPage = document.getElementById('p10-page-appearance');
        if (!appPage) return false;
        if (appPage.querySelector('#p53-wb-appearance-section')) return true;

        /* ── section container ──────────────────────────────── */
        var sec = document.createElement('div');
        sec.id = 'p53-wb-appearance-section';
        sec.className = 'p10-section';

        var title = document.createElement('div');
        title.className = 'p10-section-title';
        title.textContent = 'Whiteboard';
        sec.appendChild(title);

        /* ── default background row ─────────────────────────── */
        var bgSwatches = document.createElement('div');
        bgSwatches.style.cssText = 'display:flex;align-items:center;flex-wrap:wrap;gap:6px;';

        var PRESETS = ['#1a1a1a', '#0f172a', '#ffffff', '#fef9ef', '#1e3a5f', '#14532d'];
        var bgPicker = document.createElement('input');
        bgPicker.type  = 'color';
        bgPicker.id    = 'p53-wb-bg-picker';
        bgPicker.value = _db('os_wb_default_bg', '#1a1a1a');
        bgPicker.title = 'Custom colour';
        bgPicker.style.cssText =
            'width:22px;height:22px;border-radius:50%;padding:0;cursor:pointer;' +
            'border:2px solid rgba(255,255,255,.2);';
        bgPicker.addEventListener('change', function() {
            _dbSet('os_wb_default_bg', bgPicker.value);
            /* Sync patches46 picker if present */
            var p46 = document.getElementById('p46-wb-default-bg');
            if (p46) p46.value = bgPicker.value;
            if (typeof window.wbSetBg === 'function') window.wbSetBg(bgPicker.value);
        });

        PRESETS.forEach(function(hex) {
            var btn = document.createElement('button');
            btn.type  = 'button';
            btn.title = hex;
            btn.style.cssText =
                'width:22px;height:22px;border-radius:50%;background:' + hex +
                ';border:2px solid rgba(255,255,255,.2);cursor:pointer;' +
                'flex-shrink:0;transition:transform .15s;';
            btn.addEventListener('mouseenter', function() { btn.style.transform = 'scale(1.15)'; });
            btn.addEventListener('mouseleave', function() { btn.style.transform = ''; });
            btn.addEventListener('click', function() {
                _dbSet('os_wb_default_bg', hex);
                bgPicker.value = hex;
                var p46 = document.getElementById('p46-wb-default-bg');
                if (p46) p46.value = hex;
                if (typeof window.wbSetBg === 'function') window.wbSetBg(hex);
            });
            bgSwatches.appendChild(btn);
        });
        bgSwatches.appendChild(bgPicker);

        var bgRow = document.createElement('div');
        bgRow.className = 'p10-row';
        var bgLeft = document.createElement('div');
        bgLeft.innerHTML =
            '<div class="p10-row-lbl">Default Background</div>' +
            '<div class="p10-row-sub">Colour for new boards</div>';
        bgRow.appendChild(bgLeft);
        bgRow.appendChild(bgSwatches);
        sec.appendChild(bgRow);

        /* ── grid-on-by-default toggle ──────────────────────── */
        var gridBtn = document.createElement('button');
        gridBtn.type      = 'button';
        gridBtn.id        = 'p53-wb-grid-toggle';
        gridBtn.className = 'p46-toggle' + (_db('os_wb_grid_default', false) ? ' on' : '');
        var dot = document.createElement('div');
        dot.className = 'p46-toggle-dot';
        gridBtn.appendChild(dot);
        gridBtn.addEventListener('click', function() {
            var next = !gridBtn.classList.contains('on');
            gridBtn.classList.toggle('on', next);
            _dbSet('os_wb_grid_default', next);
            /* Sync patches46 toggle if present */
            var p46 = document.getElementById('p46-wb-grid-toggle');
            if (p46) p46.classList.toggle('on', next);
            if (typeof window.wbGridOn !== 'undefined' &&
                window.wbGridOn !== next &&
                typeof window.wbToggleGrid === 'function') {
                window.wbToggleGrid();
            }
        });

        var gridRow = document.createElement('div');
        gridRow.className = 'p10-row';
        var gridLeft = document.createElement('div');
        gridLeft.innerHTML = '<div class="p10-row-lbl">Grid Lines by Default</div>';
        gridRow.appendChild(gridLeft);
        gridRow.appendChild(gridBtn);
        sec.appendChild(gridRow);

        appPage.appendChild(sec);
        return true;
    }

    _wait(function() {
        return _injectWhiteboardIntoAppearancePage();
    }, 200, 12000);

    /* ================================================================
       3.  PROFILE ICON — FIX RENDERING ON INITIAL BOOT
           Wrap renderProfileDisplay (after patches45 has wrapped it)
           so that FA-icon profiles are detected using window.DB (which
           is populated after initApp() runs) as well as via the global
           profileData variable.  Also auto-corrects emoji values that
           look like bare FA class names (e.g. "fa-solid fa-crown")
           but are missing the __fa: prefix, which would otherwise cause
           the class name to render as visible text.
       ================================================================ */
    function _renderFaInProfile(iconClass, bg) {
        var safe = _safeIconClass(iconClass);
        if (!safe) return;

        var pd = document.getElementById('profile-display');
        if (pd) {
            pd.innerHTML = '';
            var span = document.createElement('span');
            span.style.cssText =
                'width:100%;height:100%;display:flex;align-items:center;' +
                'justify-content:center;border-radius:14px;background:' + bg + ';';
            var i1 = document.createElement('i');
            i1.className = safe + ' text-xl text-white';
            i1.setAttribute('aria-hidden', 'true');
            span.appendChild(i1);
            pd.appendChild(span);
        }

        var ap = document.getElementById('avatar-preview');
        if (ap) {
            ap.innerHTML = '';
            var i2 = document.createElement('i');
            i2.className = safe + ' text-4xl text-white';
            i2.setAttribute('aria-hidden', 'true');
            ap.appendChild(i2);
            ap.style.background = bg;
            ap.style.fontSize   = '';
        }
    }

    _wait(function() {
        if (typeof window.renderProfileDisplay !== 'function') return false;
        if (window._p53profileFixed) return true;
        window._p53profileFixed = true;

        var _orig = window.renderProfileDisplay;

        window.renderProfileDisplay = function() {
            /* Read from DB (Firestore-backed), falling back to global profileData.
               patches45 reads from localStorage which may be empty after migration;
               this wrapper adds a reliable DB-based check. */
            var profile = _db('os_profile', null);

            /* If DB has no data yet (before initApp hydrates), fall back to global */
            if (!profile && typeof window.profileData !== 'undefined') {
                profile = window.profileData;
            }

            if (profile) {
                var emo = typeof profile.emoji === 'string' ? profile.emoji : '';
                var bg  = profile.bg || profile.avatarBg || '#3b82f6';

                /* Auto-correct: bare FA class name stored without __fa: prefix.
                   This prevents the class name from appearing as raw text. */
                if (!emo.startsWith('__fa:') && _looksLikeFaClass(emo)) {
                    emo = '__fa:' + emo;
                    profile.emoji = emo;
                    _dbSet('os_profile', profile);
                    if (typeof window.profileData !== 'undefined') {
                        window.profileData.emoji = emo;
                    }
                }

                if (emo.startsWith('__fa:')) {
                    _renderFaInProfile(emo.slice(5), bg);
                    return;
                }
            }

            /* Not an FA icon — delegate to original renderer */
            _orig.apply(this, arguments);
        };

        /* Apply immediately so the navbar icon is correct
           (mirrors the same pattern in patches45). */
        window.renderProfileDisplay();
        return true;
    });

    console.log('[patches53] loaded — cloud sync, whiteboard → personalise, profile icon fix');
}());
})();

(() => {
/* ================================================================
   StudentOS — settings-flashcards.js
   1.  Whiteboard Mind Map — complete overhaul of wbMmRender:
       a.  Left-click drag-and-drop that correctly distinguishes a
           click from a drag (uses a _didDrag flag set only after
           ≥5 px of movement, checked in the click handler).
       b.  Double-click → open the "Edit Node" modal (patches32
           already provides window._p32openEditNode; falls back to
           an inline prompt if unavailable).
       c.  Right-click → context menu (patches32 provides
           window._p32showMmCtx; gracefully absent otherwise).
       d.  SVG background left-click adds a node, but NOT when the
           click is the tail of a drag.
   2.  Flashcard deck overview — add a fire icon to the "X hard"
       counter on deck tiles so it visually matches the starred
       indicator.
   3.  Flashcard card list — wrap renderCardList so that starred
       cards also show a gold ★ Starred badge alongside the
       existing Hard badge in the deck-editor card list.
   ================================================================ */

(function _p54_init() {
    'use strict';

    /* ── tiny wait helper ─────────────────────────────────────── */
    function _wait(fn, interval, maxWait) {
        interval = interval || 80;
        maxWait  = maxWait  || 14000;
        var elapsed = 0;
        (function _try() {
            if (fn()) return;
            elapsed += interval;
            if (elapsed < maxWait) setTimeout(_try, interval);
        })();
    }

    /* ================================================================
       1.  MIND MAP — COMPLETE RENDER OVERHAUL
       ================================================================ */

    /* Module-level flag: did ANY node drag occur during the last
       pointer-down/up cycle?  Checked by the SVG background click
       handler to prevent an accidental "add node" after a drag. */
    var _p54mmAnyDrag = false;

    function _p54buildMmRender() {
        /* wbMmRender must exist before we can replace it */
        if (typeof window.wbMmRender !== 'function') return false;
        if (window._p54mmRenderInstalled) return true;
        window._p54mmRenderInstalled = true;

        window.wbMmRender = function() {
            var svg = document.getElementById('wb-mindmap-svg');
            if (!svg) return;

            /* Clear canvas */
            svg.innerHTML = '';

            /* Size the SVG overlay */
            var con = document.getElementById('wb-container');
            if (con) {
                svg.setAttribute('width',  con.clientWidth);
                svg.setAttribute('height', con.clientHeight);
            }

            /* ── Draw edges ─────────────────────────────────── */
            (window.wbMindMapEdges || []).forEach(function(edge) {
                var from = (window.wbMindMapNodes || []).find(function(n) {
                    return n.id === edge.from;
                });
                var to = (window.wbMindMapNodes || []).find(function(n) {
                    return n.id === edge.to;
                });
                if (!from || !to) return;

                var line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                line.setAttribute('x1', from.x); line.setAttribute('y1', from.y);
                line.setAttribute('x2', to.x);   line.setAttribute('y2', to.y);
                line.setAttribute('stroke', 'rgba(255,255,255,0.3)');
                line.setAttribute('stroke-width', '2');
                svg.appendChild(line);
            });

            /* ── Draw nodes ─────────────────────────────────── */
            (window.wbMindMapNodes || []).forEach(function(node) {
                var isSelected = (node.id === window.wbMindMapSelected);

                var g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
                g.setAttribute('transform',
                    'translate(' + node.x + ',' + node.y + ')');
                g.style.cursor = 'pointer';

                var w = Math.max(80, node.text.length * 8 + 20);

                var rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
                rect.setAttribute('x',      -(w / 2));
                rect.setAttribute('y',      '-18');
                rect.setAttribute('width',  w);
                rect.setAttribute('height', '36');
                rect.setAttribute('rx',     '10');
                rect.setAttribute('fill',   node.color || '#3b82f6');
                rect.setAttribute('stroke', isSelected ? '#fff' : 'none');
                rect.setAttribute('stroke-width', isSelected ? '2' : '0');

                var text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
                text.setAttribute('text-anchor',       'middle');
                text.setAttribute('dominant-baseline', 'middle');
                text.setAttribute('fill',              '#fff');
                text.setAttribute('font-size',         '13');
                text.setAttribute('font-family',       'Inter, sans-serif');
                text.textContent = node.text;

                g.appendChild(rect);
                g.appendChild(text);

                /* ── Per-node interaction (IIFE for closure) ── */
                (function(n) {
                    var _isDown  = false;
                    var _didDrag = false;   /* true once ≥5 px moved */
                    var _dsx = 0, _dsy = 0;
                    var _nsx = 0, _nsy = 0;

                    /* Left-click drag ───────────────────────── */
                    g.addEventListener('pointerdown', function(e) {
                        if (e.button !== 0) return;   /* left button only */
                        e.stopPropagation();
                        _isDown  = true;
                        _didDrag = false;
                        _dsx = e.clientX; _dsy = e.clientY;
                        _nsx = n.x;       _nsy = n.y;
                        g.setPointerCapture(e.pointerId);
                    });

                    g.addEventListener('pointermove', function(e) {
                        if (!_isDown) return;
                        var dx = e.clientX - _dsx;
                        var dy = e.clientY - _dsy;
                        /* Only start dragging after a 5-px threshold so
                           small wobbles on click do not move the node. */
                        if (!_didDrag &&
                                (Math.abs(dx) > 5 || Math.abs(dy) > 5)) {
                            _didDrag = true;
                            _p54mmAnyDrag = true;
                        }
                        if (_didDrag) {
                            n.x = _nsx + dx;
                            n.y = _nsy + dy;
                            window.wbMmRender();
                        }
                    });

                    g.addEventListener('pointerup', function() {
                        if (!_isDown) return;
                        _isDown = false;
                        /* Save if we actually moved the node */
                        if (_didDrag &&
                                typeof window.wbMmSave === 'function') {
                            window.wbMmSave();
                        }
                        /* NOTE: _didDrag is intentionally NOT reset here.
                           The 'click' event fires after 'pointerup'; it
                           reads _didDrag to suppress the accidental
                           select/deselect triggered by drag-end. */
                    });

                    /* Click → select / deselect (suppressed after drag) */
                    g.addEventListener('click', function(e) {
                        e.stopPropagation();
                        if (_didDrag) {
                            _didDrag = false;   /* reset for next interaction */
                            return;
                        }
                        window.wbMindMapSelected =
                            (window.wbMindMapSelected === n.id) ? null : n.id;
                        window.wbMmRender();
                    });

                    /* Double-click → edit node */
                    g.addEventListener('dblclick', function(e) {
                        e.stopPropagation();
                        if (typeof window._p32openEditNode === 'function') {
                            /* patches32 edit modal (has Edit + Delete) */
                            window._p32openEditNode(n.id);
                        } else {
                            /* Fallback inline prompt */
                            var newText = window.prompt('Edit node label:', n.text);
                            if (newText && newText.trim()) {
                                n.text = newText.trim();
                                if (typeof window.wbMmSave === 'function') {
                                    window.wbMmSave();
                                }
                                window.wbMmRender();
                            }
                        }
                    });

                    /* Right-click → context menu */
                    g.addEventListener('contextmenu', function(e) {
                        e.preventDefault();
                        e.stopPropagation();
                        if (typeof window._p32showMmCtx === 'function') {
                            window._p32showMmCtx(n.id, e.clientX, e.clientY);
                        }
                    });
                })(node);

                svg.appendChild(g);
            });

            /* ── SVG background: click to add node ─────────── */
            /* Use a click handler instead of onclick= so we can share
               the _p54mmAnyDrag guard. */
            svg.onclick = function(e) {
                if (e.target !== svg) return;
                /* Suppress click that is the tail of a node drag */
                if (_p54mmAnyDrag) {
                    _p54mmAnyDrag = false;
                    return;
                }
                var r  = svg.getBoundingClientRect();
                var cx = e.clientX - r.left;
                var cy = e.clientY - r.top;
                if (typeof window.wbMmAddNode === 'function') {
                    window.wbMmAddNode(cx, cy);
                }
            };
        };

        return true;
    }

    _wait(_p54buildMmRender, 120, 14000);

    /* Re-apply after mindmap mode is toggled (wbMmLoad calls wbMmRender
       which may have been overwritten again by re-initialisation). */
    _wait(function() {
        if (typeof window.wbToggleMindMap !== 'function') return false;
        if (window._p54mmToggleHooked) return true;
        window._p54mmToggleHooked = true;

        var _orig = window.wbToggleMindMap;
        window.wbToggleMindMap = function() {
            _orig.apply(this, arguments);
            /* Ensure our improved renderer is still in place */
            window._p54mmRenderInstalled = false;
            _p54buildMmRender();
        };
        return true;
    }, 150, 14000);

    /* ================================================================
       2.  FLASHCARD DECK OVERVIEW — ADD FIRE ICON TO HARD COUNT
           deckCard() already outputs "X hard" text; replace
           renderDecks so that the hard counter shows a fire icon
           matching the star icon used for the starred counter.
           We re-wrap deckCard via renderDecks so the change is
           self-contained.
       ================================================================ */
    _wait(function() {
        if (typeof window.deckCard !== 'function') return false;
        if (window._p54deckCardHooked) return true;
        window._p54deckCardHooked = true;

        var _origDeckCard = window.deckCard;
        window.deckCard = function(d) {
            var html = _origDeckCard.apply(this, arguments);
            /* Replace the plain "X hard" text with an icon-labelled span
               that mirrors the starred indicator style. */
            html = html.replace(
                /(<span class="text-red-400">)(\d+ hard)(<\/span>)/g,
                '$1<i class="fa-solid fa-fire" style="font-size:.55rem;margin-right:2px;"></i>$2$3'
            );
            return html;
        };
        return true;
    }, 150, 12000);

    /* ================================================================
       3.  FLASHCARD CARD LIST — ADD STARRED BADGE ON INDIVIDUAL CARDS
           renderCardList already shows a "Hard" badge; wrap it to
           also inject a gold "Starred" badge for starred cards.
       ================================================================ */
    _wait(function() {
        if (typeof window.renderCardList !== 'function') return false;
        if (window._p54cardListHooked) return true;
        window._p54cardListHooked = true;

        var _origRenderCardList = window.renderCardList;

        window.renderCardList = function() {
            /* Run original renderer */
            _origRenderCardList.apply(this, arguments);

            /* Inject starred badges */
            var container = document.getElementById('cards-list-container');
            if (!container) return;

            /* Resolve deck + cards */
            var decks = typeof window.decks !== 'undefined'
                ? window.decks
                : (typeof DB !== 'undefined'
                    ? DB.get('os_decks', [])
                    : []);
            var deckId = typeof window.activeDeckId !== 'undefined'
                ? window.activeDeckId : null;
            var deck = deckId
                ? decks.find(function(d) { return d.id === deckId; })
                : null;
            if (!deck || !deck.cards || deck.cards.length === 0) return;

            /* Match rendered rows to card data by index */
            var rows = container.querySelectorAll(
                '.flex.items-center.justify-between');
            deck.cards.forEach(function(card, i) {
                var row = rows[i];
                if (!row || !card.starred) return;
                /* Find the badge / question-label row */
                var badgeRow = row.querySelector('.flex.items-center.gap-2');
                if (!badgeRow) return;
                /* Avoid duplicate injection */
                if (badgeRow.querySelector('.card-diff-badge.starred')) return;
                var span = document.createElement('span');
                span.className = 'card-diff-badge starred';
                span.innerHTML =
                    '<i class="fa-solid fa-star" style="font-size:.55rem"></i>'
                    + ' Starred';
                badgeRow.appendChild(span);
            });
        };

        return true;
    }, 150, 12000);

    console.log('[patches54] loaded — mindmap overhaul, formula colour fix, flashcard indicators');
}());
})();

(() => {
/* ================================================================
   StudentOS — settings-flashcards.js
   1.  Whiteboard settings section — remove from settings modal at
       runtime (belt-and-braces alongside the CSS hide).
   2.  Profile modal — make scrollable on small devices (JS guard
       to remove overflow-hidden Tailwind class at open-time).
   3.  More customisation rows in the Quick Preferences section of
       the profile modal:
       a.  Reduce Motion toggle  (os_reduce_motion → html.reduce-motion)
       b.  Compact Mode toggle   (os_compact_mode  → html.compact-mode)
       c.  Startup Tab select    (os_startup_tab   — quick shortcut)
   ================================================================ */

(function _p55_init() {
    'use strict';

    /* ── helpers ─────────────────────────────────────────────── */
    function _db(key, def) {
        try {
            if (typeof DB !== 'undefined' && DB && typeof DB.get === 'function')
                return DB.get(key, def);
            var v = localStorage.getItem(key);
            return v !== null ? JSON.parse(v) : def;
        } catch (_) { return def; }
    }

    function _dbSet(key, val) {
        try {
            if (typeof DB !== 'undefined' && DB && typeof DB.set === 'function')
                return DB.set(key, val);
            localStorage.setItem(key, JSON.stringify(val));
        } catch (_) {}
    }

    function _wait(fn, interval, maxWait) {
        interval = interval || 80;
        maxWait  = maxWait  || 14000;
        var elapsed = 0;
        (function _try() {
            if (fn()) return;
            elapsed += interval;
            if (elapsed < maxWait) setTimeout(_try, interval);
        })();
    }

    /* ── toggle builder (reuses p51/p48 visual classes) ───────── */
    function _makeToggle(storageKey, defaultVal, onChange) {
        var btn = document.createElement('button');
        btn.type      = 'button';
        btn.className = 'p51-theme-toggle' + (_db(storageKey, defaultVal) ? ' on' : '');
        var dot = document.createElement('div');
        dot.className = 'p51-theme-dot';
        btn.appendChild(dot);
        btn.addEventListener('click', function() {
            var next = !btn.classList.contains('on');
            btn.classList.toggle('on', next);
            _dbSet(storageKey, next);
            if (typeof onChange === 'function') onChange(next);
        });
        return btn;
    }

    /* ================================================================
       1.  WHITEBOARD SETTINGS SECTION — REMOVE AT RUNTIME
           CSS already hides it; this removes the DOM node so it
           doesn't take up space even before CSS loads.
       ================================================================ */

    function _removeWbSettingsSection() {
        var wbSec = document.getElementById('p48-whiteboard-section');
        if (wbSec) { wbSec.remove(); return true; }
        /* Section may not exist yet — keep waiting */
        return false;
    }

    /* Run once as soon as the section appears */
    _wait(function() {
        return _removeWbSettingsSection();
    }, 200, 15000);

    /* Also re-run whenever settings modal opens */
    _wait(function() {
        if (typeof window.openModal !== 'function') return false;
        if (window._p55openModalHooked) return true;
        window._p55openModalHooked = true;

        var _prev = window.openModal;
        window.openModal = function(id) {
            _prev.apply(this, arguments);
            if (id === 'modal-settings') {
                setTimeout(_removeWbSettingsSection, 600);
            }
            if (id === 'modal-profile') {
                /* ── 2. Remove overflow-hidden from profile modal ── */
                var modal = document.getElementById('modal-profile');
                if (modal) modal.classList.remove('overflow-hidden');
                /* ── 3. Build + sync extra customisation rows ── */
                setTimeout(_buildExtraRows, 100);
                setTimeout(_syncExtraRows,  200);
            }
        };
        return true;
    });

    /* ================================================================
       2.  PROFILE MODAL — REMOVE overflow-hidden ON FIRST LOAD
       ================================================================ */

    _wait(function() {
        var modal = document.getElementById('modal-profile');
        if (!modal) return false;
        modal.classList.remove('overflow-hidden');
        return true;
    }, 80, 8000);

    /* ================================================================
       3.  PROFILE MODAL — EXTRA CUSTOMISATION ROWS
       ================================================================ */

    /* Apply saved states on boot */
    (function _applyBootStates() {
        if (_db('os_reduce_motion', false)) {
            document.documentElement.classList.add('reduce-motion');
        }
        if (_db('os_compact_mode', false)) {
            document.documentElement.classList.add('compact-mode');
        }
    })();

    var STARTUP_TABS = [
        ['dashboard',  'Dashboard'],
        ['tasks',      'Tasks'],
        ['notes',      'Notes'],
        ['cards',      'Flashcards'],
        ['grades',     'Grades'],
        ['calendar',   'Calendar'],
        ['focus',      'Focus'],
        ['whiteboard', 'Whiteboard'],
        ['calc',       'Calculator'],
        ['formulas',   'Formula Sheets'],
        ['music',      'Music'],
        ['forum',      'Forum'],
    ];

    /**
     * Build and insert the extra customisation rows into the
     * Quick Preferences section (created by patches51).
     */
    function _buildExtraRows() {
        var prefs = document.getElementById('p51-profile-prefs');
        if (!prefs) return false;

        /* Don't add twice */
        if (document.getElementById('p55-extra-rows')) return true;

        var wrapper = document.createElement('div');
        wrapper.id = 'p55-extra-rows';

        /* ── Row A: Reduce Motion ──────────────────────────── */
        var motionRow = document.createElement('div');
        motionRow.className = 'p51-pref-row';

        var motionLeft = document.createElement('div');
        motionLeft.className = 'p51-pref-left';
        motionLeft.textContent = 'Reduce Motion';
        var motionSub = document.createElement('span');
        motionSub.className = 'p51-pref-sub';
        motionSub.textContent = 'Disable animations';
        motionLeft.appendChild(motionSub);

        var motionToggle = _makeToggle('os_reduce_motion', false, function(on) {
            document.documentElement.classList.toggle('reduce-motion', on);
        });
        motionToggle.id = 'p55-motion-toggle';

        motionRow.appendChild(motionLeft);
        motionRow.appendChild(motionToggle);
        wrapper.appendChild(motionRow);

        /* ── Row B: Compact Mode ───────────────────────────── */
        var compactRow = document.createElement('div');
        compactRow.className = 'p51-pref-row';

        var compactLeft = document.createElement('div');
        compactLeft.className = 'p51-pref-left';
        compactLeft.textContent = 'Compact Mode';
        var compactSub = document.createElement('span');
        compactSub.className = 'p51-pref-sub';
        compactSub.textContent = 'Denser layout';
        compactLeft.appendChild(compactSub);

        var compactToggle = _makeToggle('os_compact_mode', false, function(on) {
            document.documentElement.classList.toggle('compact-mode', on);
        });
        compactToggle.id = 'p55-compact-toggle';

        compactRow.appendChild(compactLeft);
        compactRow.appendChild(compactToggle);
        wrapper.appendChild(compactRow);

        /* ── Row C: Startup Tab ────────────────────────────── */
        var startRow = document.createElement('div');
        startRow.className = 'p51-pref-row';

        var startLeft = document.createElement('div');
        startLeft.className = 'p51-pref-left';
        startLeft.textContent = 'Startup Tab';
        var startSub = document.createElement('span');
        startSub.className = 'p51-pref-sub';
        startSub.textContent = 'Tab opened on load';
        startLeft.appendChild(startSub);

        var startSel = document.createElement('select');
        startSel.id        = 'p55-startup-select';
        startSel.className = 'p55-startup-select';

        var curTab = _db('os_startup_tab', 'dashboard');
        STARTUP_TABS.forEach(function(t) {
            var opt = document.createElement('option');
            opt.value       = t[0];
            opt.textContent = t[1];
            if (t[0] === curTab) opt.selected = true;
            startSel.appendChild(opt);
        });

        startSel.addEventListener('change', function() {
            _dbSet('os_startup_tab', startSel.value);
            /* Sync the settings modal selector if it's open */
            var settingsSel = document.getElementById('p46-startup-tab-sel');
            if (settingsSel) settingsSel.value = startSel.value;
        });

        startRow.appendChild(startLeft);
        startRow.appendChild(startSel);
        wrapper.appendChild(startRow);

        /* Append wrapper to the Quick Preferences section */
        prefs.appendChild(wrapper);
        return true;
    }

    /**
     * Sync extra rows state when profile modal opens.
     */
    function _syncExtraRows() {
        /* Reduce Motion toggle */
        var motionToggle = document.getElementById('p55-motion-toggle');
        if (motionToggle) {
            motionToggle.classList.toggle('on', !!_db('os_reduce_motion', false));
        }

        /* Compact Mode toggle */
        var compactToggle = document.getElementById('p55-compact-toggle');
        if (compactToggle) {
            compactToggle.classList.toggle('on', !!_db('os_compact_mode', false));
        }

        /* Startup Tab select */
        var sel = document.getElementById('p55-startup-select');
        if (sel) sel.value = _db('os_startup_tab', 'dashboard') || 'dashboard';
    }

    /* Build as soon as p51 section exists */
    _wait(function() {
        return _buildExtraRows();
    }, 100, 14000);

    console.log('[patches55] loaded — whiteboard section hidden, profile modal scrollable, extra customisation rows');
}());
})();

(() => {
/* ================================================================
   StudentOS — settings-flashcards.js
   1.  Profile modal — hide Text Size, Language, Reduce Motion,
       Compact Mode and Startup Tab rows.  These settings are already
       accessible in Settings > Appearance; duplicating them in the
       profile sidebar adds clutter.
   2.  Flashcard card list — inject a persistent star-toggle button
       on every card row so users can star / un-star cards directly
       from the deck editor without having to enter study mode.
   ================================================================ */

(function _p56_init() {
    'use strict';

    /* ── tiny wait helper ─────────────────────────────────────── */
    function _wait(fn, interval, maxWait) {
        interval = interval || 80;
        maxWait  = maxWait  || 14000;
        var elapsed = 0;
        (function _try() {
            if (fn()) return;
            elapsed += interval;
            if (elapsed < maxWait) setTimeout(_try, interval);
        })();
    }

    /* ================================================================
       1.  PROFILE MODAL — HIDE DUPLICATE PREFERENCE ROWS
           CSS (worksheet-flashcards.css) already hides them via :has() and IDs;
           this JS pass is a belt-and-braces fallback for browsers
           that do not yet support :has() in selector context.
       ================================================================ */

    function _hideProfileRows() {
        /* Language row added by patches52 */
        var langRow = document.getElementById('p52-lang-row');
        if (langRow) langRow.style.display = 'none';

        /* Reduce Motion / Compact Mode / Startup Tab block added by patches55 */
        var extraRows = document.getElementById('p55-extra-rows');
        if (extraRows) extraRows.style.display = 'none';

        /* Text Size (Font Scale) row added by patches51 — no stable ID,
           locate it by the .p51-scale-group it contains. */
        var prefs = document.getElementById('p51-profile-prefs');
        if (prefs) {
            var scaleGroup = prefs.querySelector('.p51-scale-group');
            if (scaleGroup) {
                var scaleRow = scaleGroup.closest('.p51-pref-row');
                if (scaleRow) scaleRow.style.display = 'none';
            }
        }
    }

    /* Run as soon as the Quick Preferences section exists */
    _wait(function() {
        if (!document.getElementById('p51-profile-prefs')) return false;
        _hideProfileRows();
        return true;
    }, 100, 12000);

    /* Re-run every time the profile modal opens (rows may be re-built) */
    _wait(function() {
        if (typeof window.openModal !== 'function') return false;
        if (window._p56openModalHooked) return true;
        window._p56openModalHooked = true;

        var _prev = window.openModal;
        window.openModal = function(id) {
            _prev.apply(this, arguments);
            if (id === 'modal-profile') {
                /* Give patches51/52/55 time to (re-)build their rows,
                   then hide them. */
                setTimeout(_hideProfileRows, 150);
                setTimeout(_hideProfileRows, 400);
            }
        };
        return true;
    }, 100, 12000);

    /* ================================================================
       2.  FLASHCARD CARD LIST — STAR TOGGLE BUTTON
           After renderCardList has built (and any earlier patch has
           post-processed) the card rows, inject a small star button
           before the existing hover-only edit/delete buttons.
       ================================================================ */

    /**
     * Toggle the starred flag on card at index `idx` in the active deck,
     * persist to DB, then re-render the card list and deck overview.
     */
    window._p56toggleCardStar = function(idx) {
        var decks = window.decks;
        var deckId = window.activeDeckId;
        if (!Array.isArray(decks) || !deckId) return;

        var deck = decks.find(function(d) { return d.id === deckId; });
        if (!deck || !deck.cards || idx < 0 || idx >= deck.cards.length) return;

        deck.cards[idx].starred = !deck.cards[idx].starred;

        if (typeof DB !== 'undefined') DB.set('os_decks', decks);
        if (typeof window.renderCardList === 'function') window.renderCardList();
        /* Refresh the deck overview so the starred-count badge updates */
        if (typeof window.renderDecks === 'function') window.renderDecks();
    };

    /**
     * Post-process the card list DOM to inject star toggle buttons.
     * Called after the original renderCardList (and any earlier patch
     * wrappers) have built the rows.
     */
    function _injectStarButtons() {
        var container = document.getElementById('cards-list-container');
        if (!container) return;

        var decks  = window.decks;
        var deckId = window.activeDeckId;
        if (!Array.isArray(decks) || !deckId) return;

        var deck = decks.find(function(d) { return d.id === deckId; });
        if (!deck || !deck.cards || deck.cards.length === 0) return;

        /* Select card rows — mirrors the selector used by patches54 */
        var rows = container.querySelectorAll('.flex.items-center.justify-between');
        deck.cards.forEach(function(card, i) {
            var row = rows[i];
            if (!row) return;

            /* Avoid duplicate injection on re-renders */
            if (row.querySelector('.p56-star-btn')) return;

            var isStarred = !!card.starred;
            var btn = document.createElement('button');
            btn.type      = 'button';
            btn.className = 'p56-star-btn' + (isStarred ? ' on' : '');
            btn.title     = isStarred ? 'Remove star' : 'Star this card';
            btn.innerHTML = isStarred
                ? '<i class="fa-solid fa-star"></i>'
                : '<i class="fa-regular fa-star"></i>';

            /* Capture index by value so the async click closure is correct */
            btn.addEventListener('click', (function(idx) {
                return function(e) {
                    e.stopPropagation();
                    window._p56toggleCardStar(idx);
                };
            })(i));

            /* Insert the star button immediately before the
               hover-only edit/delete action group */
            var actionDiv = row.querySelector('.flex.gap-1');
            if (actionDiv) {
                row.insertBefore(btn, actionDiv);
            } else {
                /* Fallback: append to row */
                row.appendChild(btn);
            }
        });
    }

    /* Wrap renderCardList so star buttons are added after every render */
    _wait(function() {
        if (typeof window.renderCardList !== 'function') return false;
        if (window._p56cardListHooked) return true;
        window._p56cardListHooked = true;

        var _orig = window.renderCardList;
        window.renderCardList = function() {
            _orig.apply(this, arguments);
            _injectStarButtons();
        };
        return true;
    }, 200, 14000);

    /* Also inject buttons into any card list that was already rendered
       before this patch loaded (e.g. deck was open on page load). */
    _wait(function() {
        var c = document.getElementById('cards-list-container');
        if (!c) return false;
        _injectStarButtons();
        return true;
    }, 300, 8000);

    console.log('[patches56] loaded — profile modal cleaned up, flashcard star-toggle added');
}());
})();
