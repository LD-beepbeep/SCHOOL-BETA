
(() => {
/* ================================================================
   StudentOS — whiteboard-flashcards-settings.js
   Definitive Whiteboard Mind-Map Overhaul.

   Root cause of all previous mindmap glitches:
     script.js is an ES-module, so its top-level `var` declarations
     (wbMindMapNodes, wbMindMapEdges, wbMindMapSelected, wbMmRender,
     wbMmSave, wbMmDeleteNode) were never accessible via `window.*`.
     Every patch since patches32 that waited for window.wbMmRender
     therefore polled forever and never activated.

   Fix applied in script.js alongside this file:
     • window.wbMmRender / wbMmSave / wbMmDeleteNode now exported.
     • Object.defineProperty getters+setters bridge window.*
       to the module-scoped variables for wbMindMapNodes,
       wbMindMapEdges, and wbMindMapSelected.
     • Internal wbMmRender() calls in wbMmLoad, wbSwitchBoard,
       confirmMmNode and wbMmDeleteNode now dispatch through
       (window.wbMmRender || wbMmRender) so patches can intercept.

   This patch (57) then installs the definitive renderer, with:
     1.  Left-click drag-and-drop — 5 px movement threshold
         distinguishes drag from click; _didDrag suppresses the
         subsequent click event after a real drag.
     2.  Double-click to edit OR delete — opens the patches32 edit
         modal (window._p32openEditNode) which has both Edit and
         Delete actions; falls back to an inline prompt if that
         modal is not available.
     3.  Right-click context menu (patches32's window._p32showMmCtx).
     4.  SVG-background single-click adds a node, suppressed when
         the click is the tail of a node drag.
   ================================================================ */

(function _p57_init() {
    'use strict';

    /* ── tiny wait helper ─────────────────────────────────────── */
    function _wait(fn, interval, maxWait) {
        interval = interval || 100;
        maxWait  = maxWait  || 16000;
        var elapsed = 0;
        (function _try() {
            if (fn()) return;
            elapsed += interval;
            if (elapsed < maxWait) setTimeout(_try, interval);
        })();
    }

    /* Module-level flag: did ANY node drag happen in the last
       pointer cycle?  Guards the SVG-background click handler. */
    var _anyDrag = false;

    /* ================================================================
       DEFINITIVE wbMmRender
       Completely replaces window.wbMmRender.  All subsequent renders
       (triggered by node interactions or external code) go through
       this function, which uses window.wbMindMapNodes etc. — now
       live-synced to the module's own variables via getters/setters
       installed in script.js.
    ================================================================ */

    function _render() {
        var svg = document.getElementById('wb-mindmap-svg');
        if (!svg) return;

        /* Clear the canvas completely */
        svg.innerHTML = '';

        /* Size the SVG overlay to fit its container */
        var con = document.getElementById('wb-container');
        if (con && con.clientWidth > 0 && con.clientHeight > 0) {
            svg.setAttribute('width',  con.clientWidth);
            svg.setAttribute('height', con.clientHeight);
        }

        var nodes      = window.wbMindMapNodes  || [];
        var edges      = window.wbMindMapEdges  || [];
        var selectedId = window.wbMindMapSelected;

        /* ── Draw edges ─────────────────────────────────────── */
        edges.forEach(function(edge) {
            var from = nodes.find(function(n) { return n.id === edge.from; });
            var to   = nodes.find(function(n) { return n.id === edge.to;   });
            if (!from || !to) return;

            var line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', from.x); line.setAttribute('y1', from.y);
            line.setAttribute('x2', to.x);   line.setAttribute('y2', to.y);
            line.setAttribute('stroke',       'rgba(255,255,255,0.3)');
            line.setAttribute('stroke-width', '2');
            svg.appendChild(line);
        });

        /* ── Draw nodes ─────────────────────────────────────── */
        nodes.forEach(function(node) {
            var isSelected = (node.id === selectedId);

            var g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            g.setAttribute('transform',
                'translate(' + node.x + ',' + node.y + ')');
            g.style.cursor = 'pointer';

            var w = Math.max(80, (node.text || '').length * 8 + 24);

            var rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            rect.setAttribute('x',            -(w / 2));
            rect.setAttribute('y',            '-18');
            rect.setAttribute('width',         w);
            rect.setAttribute('height',       '36');
            rect.setAttribute('rx',           '10');
            rect.setAttribute('fill',          node.color || '#3b82f6');
            rect.setAttribute('stroke',        isSelected ? '#fff' : 'none');
            rect.setAttribute('stroke-width',  isSelected ? '2'   : '0');

            var text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            text.setAttribute('text-anchor',       'middle');
            text.setAttribute('dominant-baseline', 'middle');
            text.setAttribute('fill',              '#fff');
            text.setAttribute('font-size',         '13');
            text.setAttribute('font-family',       'Inter, sans-serif');
            text.textContent = node.text || '';

            g.appendChild(rect);
            g.appendChild(text);

            /* ── Per-node interaction (IIFE for closure) ─────── */
            (function(n) {
                var _isDown  = false;
                var _didDrag = false;  /* set only after ≥5 px of movement */
                var _dsx = 0, _dsy = 0;
                var _nsx = 0, _nsy = 0;

                /* ── Drag ──────────────────────────────────── */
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
                    /* Only count as drag after crossing the 5 px threshold;
                       this prevents micro-tremors from moving nodes. */
                    if (!_didDrag &&
                            (Math.abs(dx) > 5 || Math.abs(dy) > 5)) {
                        _didDrag = true;
                        _anyDrag = true;
                    }
                    if (_didDrag) {
                        n.x = _nsx + dx;
                        n.y = _nsy + dy;
                        _render();
                    }
                });

                g.addEventListener('pointerup', function() {
                    if (!_isDown) return;
                    _isDown = false;
                    if (_didDrag &&
                            typeof window.wbMmSave === 'function') {
                        window.wbMmSave();
                    }
                    /* _didDrag intentionally NOT reset here —
                       the click event fires next and reads it. */
                });

                /* ── Single click: select / deselect ─────────── */
                g.addEventListener('click', function(e) {
                    e.stopPropagation();
                    if (_didDrag) {
                        _didDrag = false;   /* reset for next interaction */
                        return;
                    }
                    window.wbMindMapSelected =
                        (window.wbMindMapSelected === n.id) ? null : n.id;
                    _render();
                });

                /* ── Double-click: edit / delete ──────────────── */
                g.addEventListener('dblclick', function(e) {
                    e.stopPropagation();
                    if (typeof window._p32openEditNode === 'function') {
                        /* patches32 modal — has Edit label, change color,
                           and a Delete button in one place */
                        window._p32openEditNode(n.id);
                    } else {
                        /* Fallback: simple inline prompt */
                        var newText = window.prompt('Edit node label:', n.text);
                        if (newText !== null && newText.trim()) {
                            n.text = newText.trim();
                            if (typeof window.wbMmSave === 'function') {
                                window.wbMmSave();
                            }
                            _render();
                        }
                    }
                });

                /* ── Right-click: context menu ────────────────── */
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

        /* ── SVG background: single-click adds a new node ────── */
        /* We use onclick (not addEventListener) so each render
           overwrites the previous handler — no accumulation. */
        svg.onclick = function(e) {
            if (e.target !== svg) return;
            /* Suppress the click that follows a drag-release */
            if (_anyDrag) { _anyDrag = false; return; }
            var r  = svg.getBoundingClientRect();
            var cx = e.clientX - r.left;
            var cy = e.clientY - r.top;
            if (typeof window.wbMmAddNode === 'function') {
                window.wbMmAddNode(cx, cy);
            }
        };
    }

    /* ================================================================
       INSTALL THE RENDERER
       Wait for window.wbMmRender to exist (now guaranteed by the
       script.js fix) then replace it with our definitive version.
    ================================================================ */

    function _installRenderer() {
        if (typeof window.wbMmRender !== 'function') return false;
        if (window._p57rendererInstalled) return true;
        window._p57rendererInstalled = true;
        window.wbMmRender = _render;
        return true;
    }

    _wait(_installRenderer, 120, 16000);

    /* ================================================================
       RE-RENDER AFTER EVERY STATE-CHANGING EVENT

       wbMmLoad, wbSwitchBoard, confirmMmNode, and wbMmDeleteNode
       all now call (window.wbMmRender || wbMmRender)() via the fix
       in script.js, so our _render is invoked automatically.

       The hooks below are belt-and-braces for older load paths and
       to ensure the renderer is re-installed if ever overwritten.
    ================================================================ */

    /* Hook wbToggleMindMap — ensures our render is active on toggle */
    _wait(function() {
        if (typeof window.wbToggleMindMap !== 'function') return false;
        if (window._p57toggleHooked) return true;
        window._p57toggleHooked = true;

        var _orig = window.wbToggleMindMap;
        window.wbToggleMindMap = function() {
            _orig.apply(this, arguments);
            /* Re-install our renderer in case another patch overwrote it */
            window._p57rendererInstalled = false;
            _installRenderer();
            /* If the mind-map was just turned ON, force a clean render */
            if (window.wbMindMapMode) {
                setTimeout(_render, 30);
            }
        };
        return true;
    }, 120, 16000);

    /* Hook wbSwitchBoard — ensures our render fires on board switch */
    _wait(function() {
        if (typeof window.wbSwitchBoard !== 'function') return false;
        if (window._p57switchHooked) return true;
        window._p57switchHooked = true;

        var _orig = window.wbSwitchBoard;
        window.wbSwitchBoard = function() {
            _orig.apply(this, arguments);
            if (window.wbMindMapMode) {
                setTimeout(_render, 30);
            }
        };
        return true;
    }, 120, 16000);

    /* Hook confirmMmNode — re-render with our handler after add */
    _wait(function() {
        if (typeof window.confirmMmNode !== 'function') return false;
        if (window._p57confirmHooked) return true;
        window._p57confirmHooked = true;

        var _orig = window.confirmMmNode;
        window.confirmMmNode = function() {
            _orig.apply(this, arguments);
            setTimeout(_render, 30);
        };
        return true;
    }, 120, 16000);

    console.log('[patches57] loaded — definitive mindmap renderer installed');
}());
})();

(() => {
/* ================================================================
   StudentOS — whiteboard-flashcards-settings.js
   1.  Whiteboard settings — remove all whiteboard-related nodes
       from the settings modal on every open (belt-and-braces on
       top of settings-flashcards.js).
   2.  Flashcard study view — inject a ★ Star button in the study
       header so users can star / unstar the current card without
       leaving the study session.
   3.  Flashcard card list — override renderCardList to include a
       ★ star toggle button on every row so users can star cards
       from the deck-editor view.
   ================================================================ */

(function _p58_init() {
    'use strict';

    /* ── helpers ──────────────────────────────────────────────── */
    function _wait(fn, interval, maxWait) {
        interval = interval || 80;
        maxWait  = maxWait  || 15000;
        var elapsed = 0;
        (function _try() {
            if (fn()) return;
            elapsed += interval;
            if (elapsed < maxWait) setTimeout(_try, interval);
        })();
    }

    function _db(key, def) {
        try {
            if (typeof DB !== 'undefined' && DB && typeof DB.set === 'function')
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

    /* ================================================================
       1.  WHITEBOARD SETTINGS — AGGRESSIVE REMOVAL
           Remove every whiteboard-related settings node that may have
           survived earlier patches.  Runs each time the settings modal
           opens, and once on page load.
       ================================================================ */

    function _removeWbSettingsNodes() {
        /* Known whiteboard section IDs */
        ['p48-whiteboard-section', 'p53-wb-appearance-section'].forEach(function(id) {
            var el = document.getElementById(id);
            if (el) el.remove();
        });

        /* If patches48 didn't extract the whiteboard rows, they may
           still be inside #p46-widgets-section as the sub-label and
           everything after it.  Remove them now. */
        var widgetSec = document.getElementById('p46-widgets-section');
        if (widgetSec) {
            var subLabel = widgetSec.querySelector('.p46-sub-label');
            if (subLabel) {
                /* Collect the sub-label and all its following siblings */
                var toRemove = [];
                var node = subLabel;
                while (node) {
                    toRemove.push(node);
                    node = node.nextElementSibling;
                }
                toRemove.forEach(function(el) { el.remove(); });
            }
        }
    }

    /* Run once on load */
    _wait(function() {
        _removeWbSettingsNodes();
        /* Return true only once p46-widgets-section has been created
           (otherwise there is nothing to clean yet). */
        return !!document.getElementById('p46-widgets-section');
    }, 200, 15000);

    /* Re-run every time the settings modal opens */
    _wait(function() {
        if (typeof window.openModal !== 'function') return false;
        if (window._p58openModalHooked) return true;
        window._p58openModalHooked = true;

        var _prev = window.openModal;
        window.openModal = function(id) {
            _prev.apply(this, arguments);
            if (id === 'modal-settings') {
                setTimeout(_removeWbSettingsNodes, 300);
                setTimeout(_removeWbSettingsNodes, 800);
            }
        };
        return true;
    });

    /* ================================================================
       2.  FLASHCARD STUDY VIEW — STAR BUTTON IN HEADER
           Injects a ★ button next to the close button in the study
           header.  Clicking it toggles card.starred on the active
           card and persists the change to DB.
       ================================================================ */

    function _injectStudyStarBtn() {
        /* Only proceed when the study header exists */
        var header = document.querySelector('#cards-study-view .flex.items-center.justify-between');
        if (!header) return false;
        if (document.getElementById('p58-study-star-btn')) return true;

        /* Build the button */
        var btn = document.createElement('button');
        btn.id        = 'p58-study-star-btn';
        btn.type      = 'button';
        btn.title     = 'Star this card';
        btn.innerHTML = '<i class="fa-solid fa-star"></i>';

        /* Insert after the close-button group */
        var leftGroup = header.querySelector('.flex.items-center.gap-4');
        if (leftGroup) {
            leftGroup.appendChild(btn);
        } else {
            header.insertBefore(btn, header.firstChild);
        }

        /* Click handler */
        btn.addEventListener('click', function() {
            _toggleCurrentCardStar();
        });

        return true;
    }

    function _toggleCurrentCardStar() {
        var deckId = typeof window.activeDeckId !== 'undefined' ? window.activeDeckId : null;
        var queue  = typeof window.studyQueue   !== 'undefined' ? window.studyQueue   : null;
        var idx    = typeof window.studyIdx     !== 'undefined' ? window.studyIdx     : 0;
        if (!deckId || !queue || idx >= queue.length) return;

        var card = queue[idx];
        if (!card) return;

        /* Toggle starred on the card object */
        card.starred = !card.starred;

        /* Persist: find the card in the real deck and update it */
        var decksArr = typeof window.decks !== 'undefined' ? window.decks : null;
        if (decksArr) {
            var deck = decksArr.find(function(d) { return d.id === deckId; });
            if (deck && deck.cards) {
                var real = deck.cards.find(function(c) { return c.id === card.id; });
                if (real) real.starred = card.starred;
                _dbSet('os_decks', decksArr);
            }
        }

        /* Update button appearance */
        _syncStudyStarBtn();

        /* Refresh the badge on the current study card */
        if (typeof window.showStudyCard === 'function') {
            /* Re-run showStudyCard to refresh badges without advancing the queue */
            var origIdx = window.studyIdx;
            window.showStudyCard();
            /* showStudyCard advances state only through studyIdx;
               we haven't changed it so the same card stays displayed. */
        }
    }

    function _syncStudyStarBtn() {
        var btn   = document.getElementById('p58-study-star-btn');
        if (!btn) return;
        var queue = typeof window.studyQueue !== 'undefined' ? window.studyQueue : null;
        var idx   = typeof window.studyIdx   !== 'undefined' ? window.studyIdx   : 0;
        var card  = (queue && idx < queue.length) ? queue[idx] : null;
        btn.classList.toggle('starred', !!(card && card.starred));
        btn.title = (card && card.starred) ? 'Unstar this card' : 'Star this card';
    }

    /* Inject once the study view DOM is present */
    _wait(function() {
        return _injectStudyStarBtn();
    }, 150, 15000);

    /* Sync star button state whenever a new card is shown */
    _wait(function() {
        if (typeof window.showStudyCard !== 'function') return false;
        if (window._p58showHooked) return true;
        window._p58showHooked = true;

        var _orig = window.showStudyCard;
        window.showStudyCard = function() {
            _orig.apply(this, arguments);
            /* Ensure button exists (study view may not have been open yet) */
            _injectStudyStarBtn();
            setTimeout(_syncStudyStarBtn, 0);
        };
        return true;
    });

    /* ================================================================
       3.  FLASHCARD CARD LIST — STAR TOGGLE BUTTON ON EACH ROW
           Wraps renderCardList so that every card row has a ★ button
           the user can click to toggle starred status.
       ================================================================ */

    /* Global function so the inline onclick can reach it */
    window._p58toggleCardStar = function(cardIndex) {
        var deckId   = typeof window.activeDeckId !== 'undefined' ? window.activeDeckId : null;
        var decksArr = typeof window.decks        !== 'undefined' ? window.decks        : null;
        if (!deckId || !decksArr) return;

        var deck = decksArr.find(function(d) { return d.id === deckId; });
        if (!deck || !deck.cards || !deck.cards[cardIndex]) return;

        deck.cards[cardIndex].starred = !deck.cards[cardIndex].starred;
        _dbSet('os_decks', decksArr);

        /* Re-render the card list to reflect the change */
        if (typeof window.renderCardList === 'function') {
            window.renderCardList();
        }
    };

    _wait(function() {
        if (typeof window.renderCardList !== 'function') return false;
        if (window._p58cardListHooked)   return true;
        window._p58cardListHooked = true;

        var _orig = window.renderCardList;

        window.renderCardList = function() {
            /* Run the upstream renderer (which may itself be a wrapper
               installed by script.js or patches54) */
            _orig.apply(this, arguments);

            /* Now add / ensure star toggle buttons are present on each row */
            var container = document.getElementById('cards-list-container');
            if (!container) return;

            var deckId   = typeof window.activeDeckId !== 'undefined' ? window.activeDeckId : null;
            var decksArr = typeof window.decks        !== 'undefined' ? window.decks        : null;
            if (!deckId || !decksArr) return;

            var deck = decksArr.find(function(d) { return d.id === deckId; });
            if (!deck || !deck.cards || deck.cards.length === 0) return;

            /* Each top-level child of the container corresponds to one card */
            var rows = container.children;
            deck.cards.forEach(function(card, i) {
                var row = rows[i];
                if (!row) return;

                /* Avoid double-injection */
                if (row.querySelector('.p58-card-star-btn')) return;

                /* Find the action-button group (opacity-0 group-hover row) */
                var actionsDiv = row.querySelector('.flex.gap-1');
                if (!actionsDiv) return;

                var starBtn = document.createElement('button');
                starBtn.type      = 'button';
                starBtn.className = 'p58-card-star-btn' + (card.starred ? ' starred' : '');
                starBtn.title     = card.starred ? 'Unstar card' : 'Star card';
                starBtn.innerHTML = '<i class="fa-' + (card.starred ? 'solid' : 'regular') + ' fa-star"></i>';
                starBtn.setAttribute('onclick', '_p58toggleCardStar(' + i + ')');

                /* Insert as first button in the actions group */
                actionsDiv.insertBefore(starBtn, actionsDiv.firstChild);
            });
        };

        return true;
    }, 150, 15000);

    console.log('[patches58] loaded — formula colour fix, flashcard star, whiteboard section removed');
}());
})();

(() => {
/* ================================================================
   StudentOS — whiteboard-flashcards-settings.js
   1.  Flashcard card list — prevent duplicate star buttons by
       removing the redundant .p58-card-star-btn buttons that
       patches58 injects, since patches56 already provides a
       working star-toggle button (.p56-star-btn) on each row.
   2.  Whiteboard settings section — belt-and-braces removal to
       ensure the section never shows, even on repeated modal opens.
   ================================================================ */

(function _p59_init() {
    'use strict';

    function _wait(fn, interval, maxWait) {
        interval = interval || 80;
        maxWait  = maxWait  || 15000;
        var elapsed = 0;
        (function _try() {
            if (fn()) return;
            elapsed += interval;
            if (elapsed < maxWait) setTimeout(_try, interval);
        })();
    }

    /* ================================================================
       1.  FLASHCARD CARD LIST — DEDUPLICATE STAR BUTTONS
           patches58 injects a second star button (.p58-card-star-btn)
           on every card row in addition to patches56's .p56-star-btn.
           Wrap renderCardList (outermost) to strip the p58 buttons
           so each row ends up with exactly one star toggle.
       ================================================================ */

    _wait(function() {
        if (typeof window.renderCardList !== 'function') return false;
        if (window._p59cardListHooked) return true;
        window._p59cardListHooked = true;

        var _orig = window.renderCardList;
        window.renderCardList = function() {
            _orig.apply(this, arguments);
            /* Remove the duplicate buttons added by patches58 */
            document.querySelectorAll('.p58-card-star-btn').forEach(function(btn) {
                btn.remove();
            });
        };
        return true;
    }, 200, 15000);

    /* ================================================================
       2.  WHITEBOARD SETTINGS SECTION — AGGRESSIVE REMOVAL
           Runs immediately on load and every time the settings modal
           opens, at multiple delays, to ensure no whiteboard section
           survives regardless of which patch created it.
       ================================================================ */

    function _nukeWbSection() {
        ['p48-whiteboard-section', 'p53-wb-appearance-section'].forEach(function(id) {
            var el = document.getElementById(id);
            if (el) el.remove();
        });
        /* Also remove the sub-label + siblings if patches48 didn't extract them */
        var widgetSec = document.getElementById('p46-widgets-section');
        if (widgetSec) {
            var subLabel = widgetSec.querySelector('.p46-sub-label');
            if (subLabel) {
                var toRemove = [];
                var node = subLabel;
                while (node) { toRemove.push(node); node = node.nextElementSibling; }
                toRemove.forEach(function(el) { el.remove(); });
            }
        }
    }

    /* Run once as soon as the widgets section has been built */
    _wait(function() {
        if (!document.getElementById('p46-widgets-section')) return false;
        _nukeWbSection();
        return true;
    }, 200, 15000);

    /* Re-run on every settings modal open at 200 ms, 500 ms, 1000 ms */
    _wait(function() {
        if (typeof window.openModal !== 'function') return false;
        if (window._p59modalHooked) return true;
        window._p59modalHooked = true;

        var _prev = window.openModal;
        window.openModal = function(id) {
            _prev.apply(this, arguments);
            if (id === 'modal-settings') {
                setTimeout(_nukeWbSection, 200);
                setTimeout(_nukeWbSection, 500);
                setTimeout(_nukeWbSection, 1000);
            }
        };
        return true;
    });

    console.log('[patches59] loaded — deduplicated card-star buttons, whiteboard section nuked');
}());
})();

(() => {
/* ================================================================
   StudentOS — whiteboard-flashcards-settings.js
   Whiteboard settings section — aggressive DOM removal.
   Runs on page load and every time the settings modal opens,
   removing every whiteboard-related node regardless of which
   earlier patch created it.
   ================================================================ */

(function _p60_init() {
    'use strict';

    function _wait(fn, interval, maxWait) {
        interval = interval || 80;
        maxWait  = maxWait  || 15000;
        var elapsed = 0;
        (function _try() {
            if (fn()) return;
            elapsed += interval;
            if (elapsed < maxWait) setTimeout(_try, interval);
        })();
    }

    /* ================================================================
       WHITEBOARD SETTINGS — REMOVE ALL NODES
       Targets:
         • #p48-whiteboard-section
         • #p53-wb-appearance-section
         • Any .p46-sub-label inside #p46-widgets-section, plus every
           element that follows it (the whiteboard rows appended by
           settings-profile-routines.js when it couldn't extract them).
    ================================================================ */

    function _nukeWb() {
        ['p48-whiteboard-section', 'p53-wb-appearance-section'].forEach(function(id) {
            var el = document.getElementById(id);
            if (el) el.remove();
        });

        var widgetSec = document.getElementById('p46-widgets-section');
        if (!widgetSec) return;

        var subLabel = widgetSec.querySelector('.p46-sub-label');
        if (!subLabel) return;

        /* Collect the sub-label and every element sibling that follows */
        var toRemove = [];
        var node = subLabel;
        while (node) {
            toRemove.push(node);
            node = node.nextElementSibling;
        }
        toRemove.forEach(function(el) { el.remove(); });
    }

    /* Run once as soon as the widgets section exists */
    _wait(function() {
        if (!document.getElementById('p46-widgets-section')) return false;
        _nukeWb();
        return true;
    }, 100, 20000);

    /* Hook openModal so removal re-runs on every settings/widgets open */
    _wait(function() {
        if (typeof window.openModal !== 'function') return false;
        if (window._p60modalHooked) return true;
        window._p60modalHooked = true;

        var _prev = window.openModal;
        window.openModal = function(id) {
            _prev.apply(this, arguments);
            if (id === 'modal-settings' || id === 'modal-widgets') {
                setTimeout(_nukeWb, 100);
                setTimeout(_nukeWb, 300);
                setTimeout(_nukeWb, 700);
                setTimeout(_nukeWb, 1500);
            }
        };
        return true;
    });

    /* Also run on DOMContentLoaded to catch nodes injected before openModal exists */
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
            setTimeout(_nukeWb, 200);
            setTimeout(_nukeWb, 600);
            setTimeout(_nukeWb, 1500);
        });
    } else {
        setTimeout(_nukeWb, 200);
    }

    console.log('[patches60] loaded — formula colours neutralised, whiteboard section removed');
}());
})();

(() => {
/* ================================================================
   StudentOS — whiteboard-flashcards-settings.js
   1.  Export PDF button — DOM-remove #p24-ws-print-btn on every
       toolbar creation.  patches24 has a MutationObserver that
       re-injects the button; CSS (worksheet-flashcards.css) keeps it hidden
       even after re-injection.  This JS removal keeps the DOM clean
       on first load and after every worksheet re-render.
   2.  Whiteboard settings (#p36-wb-section) — DOM-remove the section
       that patches36 injects into #p10-page-widgets.  Runs once when
       the widgets page is available and re-runs whenever the settings
       modal opens.
   3.  Block picker — augment the unified #p42-picker-sec section with
       Image and Canvas (draw) block types so the picker always shows
       all available block types.  Runs 500 ms after the picker opens
       (after all earlier dedup patches have finished).
   ================================================================ */

(function _p61_init() {
    'use strict';

    /* ── tiny helpers ─────────────────────────────────────────── */
    function _wait(fn, interval, maxWait) {
        interval = interval || 80;
        maxWait  = maxWait  || 15000;
        var elapsed = 0;
        (function _try() {
            if (fn()) return;
            elapsed += interval;
            if (elapsed < maxWait) setTimeout(_try, interval);
        })();
    }

    /* ── worksheet data helpers ───────────────────────────────── */
    function _p61id() {
        return Math.random().toString(36).slice(2, 10);
    }

    function _p61getWs() {
        var ws;
        try {
            if (window.DB && typeof window.DB.get === 'function') ws = window.DB.get('os_worksheet', null);
            if (!ws) ws = JSON.parse(localStorage.getItem('os_worksheet') || 'null');
        } catch (_) {}
        ws = ws || { blocks: [], savedValues: {} };
        ws.blocks     = ws.blocks     || [];
        ws.savedValues = ws.savedValues || {};
        return ws;
    }

    function _p61saveWs(ws) {
        try {
            if (window.DB && typeof window.DB.set === 'function') window.DB.set('os_worksheet', ws);
            localStorage.setItem('os_worksheet', JSON.stringify(ws));
        } catch (_) {}
    }

    /* ================================================================
       1.  EXPORT PDF BUTTON — KEEP HIDDEN / REMOVED
           CSS worksheet-flashcards.css hides the button.  This JS ensures DOM
           cleanliness on load and after worksheet re-renders.
       ================================================================ */

    function _removePdfBtns() {
        ['p24-ws-print-btn', 'p21-ws-print-btn', 'p25-ws-pdf-btn'].forEach(function(id) {
            var btn = document.getElementById(id);
            /* Style-hide rather than remove so that patches24's
               MutationObserver doesn't keep thrashing the DOM. */
            if (btn) btn.style.cssText = 'display:none!important';
        });
    }

    /* Run once the toolbar exists */
    _wait(function() {
        if (!document.getElementById('p19-ws-toolbar')) return false;
        _removePdfBtns();
        return true;
    }, 100, 20000);

    /* Re-run after each worksheet render */
    _wait(function() {
        if (typeof window.p19_wbRender !== 'function') return false;
        if (window._p61renderHooked) return true;
        window._p61renderHooked = true;

        var _orig = window.p19_wbRender;
        window.p19_wbRender = function() {
            _orig.apply(this, arguments);
            setTimeout(_removePdfBtns, 100);
            setTimeout(_removePdfBtns, 600);
        };
        return true;
    });

    /* Re-run after switchTab so the button is gone when switching to
       the worksheet tab (patches19 re-creates the toolbar). */
    _wait(function() {
        if (typeof window.switchTab !== 'function') return false;
        if (window._p61stHooked) return true;
        window._p61stHooked = true;

        var _prevSt = window.switchTab;
        window.switchTab = function(name) {
            _prevSt.apply(this, arguments);
            if (name === 'worksheet') {
                setTimeout(_removePdfBtns, 200);
                setTimeout(_removePdfBtns, 700);
            }
        };
        return true;
    });

    /* ================================================================
       2.  WHITEBOARD SETTINGS IN WIDGETS PAGE — DOM REMOVAL
           patches36 injects #p36-wb-section into #p10-page-widgets.
           CSS hides it; this JS removes the DOM node so no hidden
           HTML remains.  Also remove p48, p53 whiteboard sections
           as belt-and-braces alongside patches59/60.
       ================================================================ */

    function _nukeWbSections() {
        ['p36-wb-section', 'p48-whiteboard-section', 'p53-wb-appearance-section'].forEach(function(id) {
            var el = document.getElementById(id);
            if (el) el.remove();
        });

        /* Also remove sub-label rows inside #p46-widgets-section
           (duplicates what patches59/60 already do; belt-and-braces). */
        var widgetSec = document.getElementById('p46-widgets-section');
        if (widgetSec) {
            var subLabel = widgetSec.querySelector('.p46-sub-label');
            if (subLabel) {
                var toRemove = [];
                var node = subLabel;
                while (node) { toRemove.push(node); node = node.nextElementSibling; }
                toRemove.forEach(function(el) { el.remove(); });
            }
        }
    }

    /* Run once when either the widgets page or the settings scroll exists */
    _wait(function() {
        var hasPage  = !!document.getElementById('p10-page-widgets');
        var hasSec   = !!document.getElementById('p46-widgets-section');
        var hasP36   = !!document.getElementById('p36-wb-section');
        if (!hasPage && !hasSec && !hasP36) return false;
        _nukeWbSections();
        return true;
    }, 100, 20000);

    /* Re-run whenever settings or widgets modal opens */
    _wait(function() {
        if (typeof window.openModal !== 'function') return false;
        if (window._p61modalHooked) return true;
        window._p61modalHooked = true;

        var _prevModal = window.openModal;
        window.openModal = function(id) {
            _prevModal.apply(this, arguments);
            if (id === 'modal-settings' || id === 'modal-widgets') {
                setTimeout(_nukeWbSections, 150);
                setTimeout(_nukeWbSections, 400);
                setTimeout(_nukeWbSections, 900);
                setTimeout(_nukeWbSections, 2000);
                setTimeout(_nukeWbSections, 4000);
            }
        };
        return true;
    });

    /* Run on DOMContentLoaded as an additional safety net */
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
            setTimeout(_nukeWbSections, 300);
            setTimeout(_nukeWbSections, 1000);
            setTimeout(_nukeWbSections, 3000);
        });
    } else {
        setTimeout(_nukeWbSections, 300);
        setTimeout(_nukeWbSections, 1500);
    }

    /* ================================================================
       3.  BLOCK PICKER — ADD IMAGE AND CANVAS BLOCK TYPES
           The unified #p42-picker-sec has 8 types (table, callout,
           flashcard, calc, timer, formula, checklist, code).  Image
           (patches23) and Canvas/Draw (patches24) are not in the
           unified section; they rely on the smaller content-blocks
           section.  Add them to the unified section for reliability.
           Runs at 500 ms so all earlier dedup patches have finished.
       ================================================================ */

    function _augmentPicker() {
        var sec = document.getElementById('p42-picker-sec');
        if (!sec) return;
        var grid = sec.querySelector('.p19-picker-block-types');
        if (!grid) return;

        /* Image block */
        if (!grid.querySelector('[data-p61img]')) {
            var imgBtn = document.createElement('button');
            imgBtn.type      = 'button';
            imgBtn.className = 'p19-picker-type-btn';
            imgBtn.dataset.p61img = '1';
            imgBtn.innerHTML = '<i class="fa-solid fa-image"></i>Image';
            imgBtn.addEventListener('click', function() {
                if (typeof window.p19_wbClosePicker === 'function') window.p19_wbClosePicker();
                var ws = _p61getWs();
                ws.blocks.push({ id: _p61id(), type: 'image', dataUrl: null, caption: '' });
                _p61saveWs(ws);
                if (typeof window.p19_wbRender === 'function') window.p19_wbRender();
            });
            grid.appendChild(imgBtn);
        }

        /* Canvas (draw) block — skip if patches24 already added a Whiteboard button */
        if (!grid.querySelector('[data-p61draw]') && !grid.querySelector('[data-p24draw]')) {
            var drawBtn = document.createElement('button');
            drawBtn.type      = 'button';
            drawBtn.className = 'p19-picker-type-btn';
            drawBtn.dataset.p61draw = '1';
            drawBtn.innerHTML = '<i class="fa-solid fa-pen-nib"></i>Canvas';
            drawBtn.addEventListener('click', function() {
                if (typeof window.p19_wbClosePicker === 'function') window.p19_wbClosePicker();
                /* patches24 exposes p24_wbAddDraw; use it if available */
                if (typeof window.p24_wbAddDraw === 'function') {
                    window.p24_wbAddDraw();
                } else {
                    var ws = _p61getWs();
                    ws.blocks.push({ id: _p61id(), type: 'draw', dataUrl: null });
                    _p61saveWs(ws);
                    if (typeof window.p19_wbRender === 'function') window.p19_wbRender();
                }
            });
            grid.appendChild(drawBtn);
        }
    }

    _wait(function() {
        if (typeof window.p19_wbOpenPicker !== 'function') return false;
        if (window._p61pickerHooked) return true;
        window._p61pickerHooked = true;

        var _origPicker = window.p19_wbOpenPicker;
        window.p19_wbOpenPicker = function() {
            _origPicker.apply(this, arguments);
            /* 500 ms: after all earlier dedup/cleanup patches have run */
            setTimeout(_augmentPicker, 500);
        };
        return true;
    });

    console.log('[patches61] loaded — PDF btn removed, wb settings removed, picker augmented, formula colours fixed');
}());
})();

(() => {
/* ================================================================
   StudentOS — whiteboard-flashcards-settings.js
   1.  Whiteboard settings in Appearance — injects a Whiteboard
       section into #p10-page-appearance with ID p62-wb-appearance
       (not targeted by patches60/61 removal logic).
   2.  Routine modal scrollable — adds max-height + overflow-y to
       #modal-routine-edit so the form scrolls on small screens.
   3.  Study habit widget fix — re-renders the habit grid after
       initApp() completes so Firebase-only data shows immediately
       without requiring the user to first click "Log today".
   ================================================================ */

(function _p62_init() {
    'use strict';

    /* ── tiny helpers ─────────────────────────────────────────── */
    var _lsG = function(k, d) { try { var v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; } catch (_) { return d; } };
    var _lsS = function(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
    var _dbG = function(k, d) { try { return (window.DB && typeof window.DB.get === 'function') ? window.DB.get(k, d) : _lsG(k, d); } catch (_) { return d; } };
    var _dbS = function(k, v) { try { if (window.DB && typeof window.DB.set === 'function') window.DB.set(k, v); else _lsS(k, v); } catch (_) {} };

    function _wait(fn, interval, maxWait) {
        interval = interval || 100;
        maxWait  = maxWait  || 20000;
        var elapsed = 0;
        (function _try() {
            if (fn()) return;
            elapsed += interval;
            if (elapsed < maxWait) setTimeout(_try, interval);
        })();
    }

    /* ================================================================
       1.  WHITEBOARD SETTINGS — inject into p10 Appearance page
           Uses ID p62-wb-appearance so patches60/61 won't remove it.
       ================================================================ */
    function _injectWbAppearance() {
        var appPage = document.getElementById('p10-page-appearance');
        if (!appPage) return false;
        if (document.getElementById('p62-wb-appearance')) return true;

        var sec = document.createElement('div');
        sec.id        = 'p62-wb-appearance';
        sec.className = 'p10-section';

        /* Section title */
        var title = document.createElement('div');
        title.className   = 'p10-section-title';
        title.textContent = 'Whiteboard';
        sec.appendChild(title);

        /* ── Default background row ─────────────────────────── */
        var PRESETS = [
            { hex: '#1a1a1a', label: 'Dark'     },
            { hex: '#0f172a', label: 'Navy'     },
            { hex: '#ffffff', label: 'White'    },
            { hex: '#fef9ef', label: 'Notebook' },
            { hex: '#1e3a5f', label: 'Ocean'    },
            { hex: '#14532d', label: 'Forest'   },
        ];

        var bgPicker = document.createElement('input');
        bgPicker.type  = 'color';
        bgPicker.id    = 'p62-wb-bg-picker';
        bgPicker.title = 'Custom colour';
        bgPicker.value = _dbG('os_wb_default_bg', '#1a1a1a');
        bgPicker.className = 'p62-wb-color-swatch';
        bgPicker.addEventListener('change', function() {
            _applyBg(bgPicker.value);
        });

        var bgSwatches = document.createElement('div');
        bgSwatches.style.cssText = 'display:flex;align-items:center;flex-wrap:wrap;gap:6px;';

        PRESETS.forEach(function(p) {
            var btn = document.createElement('button');
            btn.type  = 'button';
            btn.title = p.label;
            btn.className = 'p62-wb-preset-btn';
            btn.style.background = p.hex;
            btn.addEventListener('click', function() {
                _applyBg(p.hex);
                bgPicker.value = p.hex;
            });
            bgSwatches.appendChild(btn);
        });
        bgSwatches.appendChild(bgPicker);

        function _applyBg(hex) {
            _dbS('os_wb_default_bg', hex);
            /* Sync other pickers that may exist */
            var p46 = document.getElementById('p46-wb-default-bg');
            if (p46) p46.value = hex;
            var mainPicker = document.getElementById('wb-default-bg-picker');
            if (mainPicker) mainPicker.value = hex;
            if (typeof window._setWbDefaultBg === 'function') window._setWbDefaultBg(hex);
        }

        var bgRow = document.createElement('div');
        bgRow.className = 'p10-row';
        var bgLeft = document.createElement('div');
        bgLeft.innerHTML = '<div class="p10-row-lbl">Default Background</div><div class="p10-row-sub">Colour when a new board opens</div>';
        bgRow.appendChild(bgLeft);
        bgRow.appendChild(bgSwatches);
        sec.appendChild(bgRow);

        /* ── Grid lines by default toggle ───────────────────── */
        var gridOn = _dbG('os_wb_grid_default', false);
        var gridToggle = document.createElement('div');
        gridToggle.id        = 'p62-wb-grid-toggle';
        gridToggle.className = 'p10-toggle' + (gridOn ? ' on' : '');
        gridToggle.style.cursor = 'pointer';
        gridToggle.setAttribute('role', 'switch');
        gridToggle.setAttribute('aria-checked', String(!!gridOn));
        gridToggle.addEventListener('click', function() {
            var next = !gridToggle.classList.contains('on');
            gridToggle.classList.toggle('on', next);
            gridToggle.setAttribute('aria-checked', String(next));
            _dbS('os_wb_grid_default', next);
            /* Sync main-modal toggle */
            var mainBtn = document.getElementById('wb-grid-default-toggle');
            if (mainBtn) {
                var dot = document.getElementById('wb-grid-default-dot');
                if (next) { mainBtn.style.background = 'var(--accent)'; if (dot) dot.style.transform = 'translateX(1.5rem)'; }
                else       { mainBtn.style.background = ''; if (dot) dot.style.transform = ''; }
            }
            /* Sync p46 toggle */
            var p46 = document.getElementById('p46-wb-grid-toggle');
            if (p46) p46.classList.toggle('on', next);
        });

        var gridRow = document.createElement('div');
        gridRow.className = 'p10-row';
        var gridLeft = document.createElement('div');
        gridLeft.innerHTML = '<div class="p10-row-lbl">Grid Lines by Default</div><div class="p10-row-sub">Show grid when whiteboard opens</div>';
        gridRow.appendChild(gridLeft);
        gridRow.appendChild(gridToggle);
        sec.appendChild(gridRow);

        /* ── Default pen colour row ─────────────────────────── */
        var penPicker = document.createElement('input');
        penPicker.type      = 'color';
        penPicker.id        = 'p62-wb-pen-picker';
        penPicker.title     = 'Default pen colour';
        penPicker.value     = _dbG('os_wb_pen_color', '#ffffff');
        penPicker.className = 'p62-wb-color-swatch';
        penPicker.addEventListener('change', function() {
            _dbS('os_wb_pen_color', penPicker.value);
            /* Sync p36 pen picker if present */
            var p36 = document.getElementById('p36-wb-pen-color');
            if (p36) p36.value = penPicker.value;
        });

        var penRow = document.createElement('div');
        penRow.className = 'p10-row';
        var penLeft = document.createElement('div');
        penLeft.innerHTML = '<div class="p10-row-lbl">Default Pen Colour</div><div class="p10-row-sub">Colour when whiteboard opens</div>';
        penRow.appendChild(penLeft);
        penRow.appendChild(penPicker);
        sec.appendChild(penRow);

        appPage.appendChild(sec);

        /* Sync toggle + picker values each time the settings panel opens */
        _wait(function() {
            if (typeof window.openModal !== 'function' || window._p62_omHooked) return true;
            window._p62_omHooked = true;
            var prev = window.openModal;
            window.openModal = function(id) {
                prev.apply(this, arguments);
                if (id === 'modal-settings') {
                    setTimeout(function() {
                        /* Re-read values in case they were changed from the whiteboard toolbar */
                        var bg  = _dbG('os_wb_default_bg', '#1a1a1a');
                        var grd = _dbG('os_wb_grid_default', false);
                        var pen = _dbG('os_wb_pen_color', '#ffffff');
                        var bp  = document.getElementById('p62-wb-bg-picker');
                        if (bp) bp.value = bg;
                        var gt  = document.getElementById('p62-wb-grid-toggle');
                        if (gt) { gt.classList.toggle('on', !!grd); gt.setAttribute('aria-checked', String(!!grd)); }
                        var pp  = document.getElementById('p62-wb-pen-picker');
                        if (pp) pp.value = pen;
                    }, 200);
                }
            };
            return true;
        }, 150, 10000);

        return true;
    }

    _wait(_injectWbAppearance, 200, 20000);

    /* ================================================================
       2.  ROUTINE MODAL — make scrollable
           Patches 16/17 inject #modal-routine-edit. We wait for it
           to appear then apply max-height + overflow-y so the form
           does not extend off-screen on small viewports.
       ================================================================ */
    function _makeRoutineModalScrollable() {
        var m = document.getElementById('modal-routine-edit');
        if (!m) return false;
        if (m.dataset.p62scroll) return true;
        m.dataset.p62scroll = '1';
        m.style.maxHeight   = '90vh';
        m.style.overflowY   = 'auto';
        return true;
    }

    _wait(_makeRoutineModalScrollable, 150, 20000);

    /* ================================================================
       3.  HABIT WIDGET — re-render after initApp (DB hydration)
           initApp() is always called after DB._hydrate(), so wrapping
           it guarantees _renderHabits runs with the full Firestore
           data available, fixing the issue where past studied days
           were invisible until the user clicked "Log today".
       ================================================================ */
    var _patchInitRetries = 0;
    function _patchInitApp() {
        if (typeof window.initApp !== 'function' || window._p62_initHooked) {
            if (!window._p62_initHooked && ++_patchInitRetries < 60) setTimeout(_patchInitApp, 300);
            return;
        }
        window._p62_initHooked = true;
        var orig = window.initApp;
        window.initApp = function() {
            orig.apply(this, arguments);
            /* DB is now hydrated — re-render habit widget so past days appear */
            setTimeout(function() {
                var inner = document.querySelector('#widget-habits .habit-inner');
                if (inner && typeof window._renderHabits === 'function') {
                    window._renderHabits(inner);
                }
            }, 200);
        };
    }
    _patchInitApp();

    console.log('[patches62] loaded — whiteboard appearance settings, routine modal scroll, habit widget fix');
}());
})();

(() => {
/* ================================================================
   StudentOS — whiteboard-flashcards-settings.js
   1.  Settings sync fixes — extend _p10syncSettingsValues to also
       restore the state of toggles and pickers that were previously
       left at their HTML default instead of the saved value:
       • Timer Sound toggle   (os_timer_sound)
       • Auto-break toggle    (os_pomo_autobreak)
       • Background tint picker (os_bg_color)
       • Student-name input   (os_name — read from DB, not DOM)
       • Focus duration       (os_pomo_times.focus — read from DB)
   2.  New settings rows injected into the tabbed p10 settings view:
       a.  Appearance → "Show Seconds on Clock" already exists; add
           "Focus Mode" toggle (p63_focus_mode) — dims nav during
           Pomodoro focus so you stay on task.
       b.  Focus & Timer → nothing new (already complete).
       c.  Data / General → "Startup Tab" select and
           "Show Completed Tasks" toggle exposed from patches46.
       d.  New "Tasks" section → highlight-overdue and default-sort
           rows from patches48, now visible in the p10 view.
       e.  New "Notes" section → notes sort order from patches48.
   3.  Focus-mode behaviour — adds / removes .p63-focus-mode on
       <body> when a Pomodoro focus session starts / ends so that
       worksheet-flashcards.css can dim the sidebar.
   ================================================================ */

(function _p63_init() {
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
        interval = interval || 100;
        maxWait  = maxWait  || 20000;
        var elapsed = 0;
        (function _try() {
            if (fn()) return;
            elapsed += interval;
            if (elapsed < maxWait) setTimeout(_try, interval);
        })();
    }

    /* ── p10 toggle builder ──────────────────────────────────── */
    function _toggle(storageKey, defaultVal, onChange) {
        var btn = document.createElement('div');
        btn.className = 'p10-toggle' + (_db(storageKey, defaultVal) ? ' on' : '');
        btn.addEventListener('click', function() {
            var next = !btn.classList.contains('on');
            btn.classList.toggle('on', next);
            _dbSet(storageKey, next);
            if (typeof onChange === 'function') onChange(next);
        });
        return btn;
    }

    /* ── p10 row builder ─────────────────────────────────────── */
    function _row(label, sub, control) {
        var row  = document.createElement('div');
        row.className = 'p10-row';
        var lhs  = document.createElement('div');
        var lbl  = document.createElement('div');
        lbl.className = 'p10-row-lbl';
        lbl.textContent = label;
        lhs.appendChild(lbl);
        if (sub) {
            var s = document.createElement('div');
            s.className = 'p10-row-sub';
            s.textContent = sub;
            lhs.appendChild(s);
        }
        row.appendChild(lhs);
        row.appendChild(control);
        return row;
    }

    /* ── p10 select builder ──────────────────────────────────── */
    function _select(storageKey, defaultVal, options, onChange) {
        var sel = document.createElement('select');
        sel.className = 'p10-select';
        var cur = _db(storageKey, defaultVal);
        options.forEach(function(o) {
            var opt = document.createElement('option');
            opt.value = o.value;
            opt.textContent = o.label;
            if (String(o.value) === String(cur)) opt.selected = true;
            sel.appendChild(opt);
        });
        sel.addEventListener('change', function() {
            _dbSet(storageKey, sel.value);
            if (typeof onChange === 'function') onChange(sel.value);
        });
        return sel;
    }

    /* ── p10 section builder ─────────────────────────────────── */
    function _section(title) {
        var sec = document.createElement('div');
        sec.className = 'p10-section';
        var t = document.createElement('div');
        t.className = 'p10-section-title';
        t.textContent = title;
        sec.appendChild(t);
        return sec;
    }

    /* ================================================================
       1.  FIX _p10syncSettingsValues
           Wrap the existing function (once it exists) to also sync
           the controls that the original implementation missed.
       ================================================================ */
    _wait(function() {
        if (typeof window._p10syncSettingsValues !== 'function') return false;
        if (window._p63syncPatched) return true;
        window._p63syncPatched = true;

        var _orig = window._p10syncSettingsValues;
        window._p10syncSettingsValues = function() {
            _orig.apply(this, arguments);
            try {
                /* Timer Sound toggle */
                var ts = document.getElementById('p10-timer-sound-toggle');
                if (ts) ts.classList.toggle('on', !!_db('os_timer_sound', true));

                /* Auto-break toggle */
                var ab = document.getElementById('p10-autobreak-toggle');
                if (ab) ab.classList.toggle('on', !!_db('os_pomo_autobreak', false));

                /* Background tint picker */
                var bp = document.getElementById('p10-bg-color');
                if (bp) {
                    var bgVal = _db('os_bg_color', '');
                    if (bgVal) bp.value = bgVal;
                }

                /* Student-name input — read directly from DB so it
                   works even if profile-name-input hasn't been filled */
                var ni = document.getElementById('p10-name-input');
                if (ni) {
                    var nameVal = _db('os_name', '');
                    if (nameVal) ni.value = nameVal;
                }

                /* Pomo focus duration — use the global or DB directly */
                var pf = document.getElementById('p10-pomo-focus');
                if (pf) {
                    var times = _db('os_pomo_times', { focus: 25, short: 5, long: 15 });
                    pf.value = (times && times.focus) ? times.focus : 25;
                }

                /* Startup tab select */
                var stSel = document.getElementById('p63-startup-tab');
                if (stSel) stSel.value = _db('os_startup_tab', 'dashboard');

                /* Show completed tasks toggle */
                var sct = document.getElementById('p63-show-done');
                if (sct) sct.classList.toggle('on', !!_db('os_task_show_done', true));

                /* Highlight overdue toggle */
                var hot = document.getElementById('p63-highlight-overdue');
                if (hot) hot.classList.toggle('on', !!_db('os_task_highlight_overdue', true));

                /* Task default sort */
                var tds = document.getElementById('p63-task-sort');
                if (tds) tds.value = _db('os_task_sort', 'created');

                /* Notes sort */
                var nso = document.getElementById('p63-notes-sort');
                if (nso) nso.value = _db('os_notes_sort', 'updated');

                /* Focus mode toggle */
                var fmt = document.getElementById('p63-focus-mode');
                if (fmt) fmt.classList.toggle('on', !!_db('p63_focus_mode', false));

            } catch (e) { console.warn('[p63] settings sync error:', e); }
        };
        return true;
    }, 100, 15000);

    /* ================================================================
       2.  INJECT NEW SETTINGS ROWS
       ================================================================ */

    /* ── 2a. Appearance page — Focus Mode toggle ─────────────── */
    function _injectFocusMode() {
        var appPage = document.getElementById('p10-page-appearance');
        if (!appPage) return false;
        if (document.getElementById('p63-focus-mode-row')) return true;

        /* Find the "Typography & Layout" section (last in page) and
           append the Focus Mode row to it */
        var sections = appPage.querySelectorAll('.p10-section');
        var targetSec = sections[sections.length - 1];
        if (!targetSec) return false;

        var fmToggle = _toggle('p63_focus_mode', false, function(on) {
            _applyFocusMode(on);
        });
        fmToggle.id = 'p63-focus-mode';

        var fmRow = _row('Focus Mode', 'Dim the navigation during Pomodoro focus', fmToggle);
        fmRow.id = 'p63-focus-mode-row';
        targetSec.appendChild(fmRow);
        return true;
    }

    /* ── 2b. Timer page — nothing new needed ─────────────────── */

    /* ── 2c. Data page — Startup Tab + Show Done Tasks ───────── */
    function _injectDataExtras() {
        var dataPage = document.getElementById('p10-page-data');
        if (!dataPage) return false;
        if (document.getElementById('p63-general-section')) return true;

        var TABS = [
            { value: 'dashboard',  label: 'Dashboard'   },
            { value: 'tasks',      label: 'Tasks'        },
            { value: 'calendar',   label: 'Calendar'     },
            { value: 'notes',      label: 'Notes'        },
            { value: 'whiteboard', label: 'Whiteboard'   },
            { value: 'cards',      label: 'Flashcards'   },
            { value: 'grades',     label: 'Grades'       },
            { value: 'calc',       label: 'Calculator'   },
            { value: 'focus',      label: 'Focus Timer'  },
            { value: 'forum',      label: 'Forum'        },
            { value: 'music',      label: 'Music'        },
            { value: 'formulas',   label: 'Formulas'     },
        ];
        var tabSel = _select('os_startup_tab', 'dashboard', TABS, function(val) {
            /* Nothing extra needed; initApp reads this key */
        });
        tabSel.id = 'p63-startup-tab';

        var doneTog = _toggle('os_task_show_done', true, function(on) {
            window._p46showDoneTasks = on;
            if (typeof window.renderTasks === 'function') window.renderTasks();
        });
        doneTog.id = 'p63-show-done';

        var sec = _section('General');
        sec.id = 'p63-general-section';
        sec.appendChild(_row('Startup Tab', 'Which tab to open on load', tabSel));
        sec.appendChild(_row('Show Completed Tasks', 'Display finished tasks in the list', doneTog));

        /* Insert before the first section in the Data page */
        var firstSection = dataPage.querySelector('.p10-section');
        if (firstSection) {
            dataPage.insertBefore(sec, firstSection);
        } else {
            dataPage.appendChild(sec);
        }
        return true;
    }

    /* ── 2d. Tasks section in p10 settings ───────────────────── */
    function _injectTasksSection() {
        var dataPage = document.getElementById('p10-page-data');
        if (!dataPage) return false;
        if (document.getElementById('p63-tasks-section')) return true;

        var overdueToggle = _toggle('os_task_highlight_overdue', true, function(on) {
            if (typeof window.renderTasks === 'function') window.renderTasks();
        });
        overdueToggle.id = 'p63-highlight-overdue';

        var sortSel = _select('os_task_sort', 'created', [
            { value: 'created',  label: 'Date Created'  },
            { value: 'due',      label: 'Due Date'       },
            { value: 'priority', label: 'Priority'       },
            { value: 'alpha',    label: 'Alphabetical'   },
        ], function() {
            if (typeof window.renderTasks === 'function') window.renderTasks();
        });
        sortSel.id = 'p63-task-sort';

        var sec = _section('Tasks');
        sec.id = 'p63-tasks-section';
        sec.appendChild(_row('Highlight Overdue', 'Mark tasks past their due date in red', overdueToggle));
        sec.appendChild(_row('Default Sort Order', '', sortSel));

        dataPage.appendChild(sec);
        return true;
    }

    /* ── 2e. Notes section in p10 settings ───────────────────── */
    function _injectNotesSection() {
        var dataPage = document.getElementById('p10-page-data');
        if (!dataPage) return false;
        if (document.getElementById('p63-notes-section')) return true;

        var sortSel = _select('os_notes_sort', 'updated', [
            { value: 'updated', label: 'Last Updated' },
            { value: 'created', label: 'Date Created' },
            { value: 'alpha',   label: 'Alphabetical' },
        ], function() {
            if (typeof window.renderNotes === 'function') window.renderNotes();
        });
        sortSel.id = 'p63-notes-sort';

        var sec = _section('Notes');
        sec.id = 'p63-notes-section';
        sec.appendChild(_row('Default Sort Order', '', sortSel));

        dataPage.appendChild(sec);
        return true;
    }

    /* Run injections once the p10 settings view exists */
    _wait(function() {
        var appPage  = document.getElementById('p10-page-appearance');
        var dataPage = document.getElementById('p10-page-data');
        if (!appPage || !dataPage) return false;
        if (document.getElementById('p63-general-section') &&
            document.getElementById('p63-tasks-section')   &&
            document.getElementById('p63-notes-section')   &&
            document.getElementById('p63-focus-mode-row')) return true;

        _injectFocusMode();
        _injectDataExtras();
        _injectTasksSection();
        _injectNotesSection();
        return true;
    }, 150, 20000);

    /* Re-inject on every settings open in case the view is rebuilt */
    _wait(function() {
        if (typeof window.openModal !== 'function') return false;
        if (window._p63openModalHooked) return true;
        window._p63openModalHooked = true;
        var _prev = window.openModal;
        window.openModal = function(id) {
            _prev.apply(this, arguments);
            if (id === 'modal-settings') {
                setTimeout(function() {
                    _injectFocusMode();
                    _injectDataExtras();
                    _injectTasksSection();
                    _injectNotesSection();
                }, 80);
            }
        };
        return true;
    }, 150, 20000);

    /* ================================================================
       3.  FOCUS-MODE BEHAVIOUR
           • Adds .p63-focus-mode to <body> when a Pomodoro focus
             session is running (tRun === true and mode === 'focus').
           • Removes it during breaks or when the timer is stopped.
           • Only activates when the setting is enabled.
       ================================================================ */
    function _applyFocusMode(on) {
        document.body.classList.toggle('p63-focus-mode', !!on && _isFocusing());
    }

    function _isFocusing() {
        return (typeof window.tRun !== 'undefined' && window.tRun) &&
               (typeof window.pomodoroMode === 'undefined' || window.pomodoroMode === 'focus');
    }

    /* Patch the timer tick / start / stop to apply focus mode */
    _wait(function() {
        if (typeof window.startTimer !== 'function' && typeof window.toggleTimer !== 'function') return false;
        if (window._p63timerHooked) return true;
        window._p63timerHooked = true;

        function _check() {
            if (_db('p63_focus_mode', false)) {
                _applyFocusMode(true);
            } else {
                document.body.classList.remove('p63-focus-mode');
            }
        }

        /* Hook start/stop */
        ['startTimer', 'toggleTimer', 'resetTimer', 'startPomo', 'stopTimer'].forEach(function(fn) {
            if (typeof window[fn] === 'function') {
                var orig = window[fn];
                window[fn] = function() {
                    orig.apply(this, arguments);
                    setTimeout(_check, 50);
                };
            }
        });

        /* Also check on mode change */
        ['setMode', 'setPomodoroMode', 'switchPomoMode'].forEach(function(fn) {
            if (typeof window[fn] === 'function') {
                var orig = window[fn];
                window[fn] = function() {
                    orig.apply(this, arguments);
                    setTimeout(_check, 50);
                };
            }
        });

        return true;
    }, 200, 15000);

    /* Apply focus mode on initial load if it was left on */
    _wait(function() {
        if (!document.body) return false;
        if (_db('p63_focus_mode', false) && _isFocusing()) {
            document.body.classList.add('p63-focus-mode');
        }
        return true;
    }, 300, 5000);

    console.log('[patches63] loaded — settings sync fixes, new settings rows, formula block neutral colours, focus mode');
}());
})();

(() => {
/* ================================================================
   StudentOS — whiteboard-flashcards-settings.js
   Settings sync fixes:
   1.  Extend _p10syncSettingsValues to read short/long break
       durations from DB (not just localStorage) so the correct
       saved values are shown when the settings panel opens.
   2.  Fix grade scale, week start, exam warn, daily goal, and
       sessions-before-long-break displays to read from their
       localStorage keys (consistent with how they are saved).
   ================================================================ */

(function _p64_init() {
    'use strict';

    /* ── tiny helper — reads from DB or localStorage ─────────── */
    function _db(key, def) {
        try {
            if (typeof DB !== 'undefined' && DB && typeof DB.get === 'function')
                return DB.get(key, def);
            var v = localStorage.getItem(key);
            return v !== null ? JSON.parse(v) : def;
        } catch (_) { return def; }
    }

    function _ls(key, def) {
        try {
            var v = localStorage.getItem(key);
            return v !== null ? JSON.parse(v) : def;
        } catch (_) { return def; }
    }

    function _wait(fn, interval, maxWait) {
        interval = interval || 100;
        maxWait  = maxWait  || 20000;
        var elapsed = 0;
        (function _try() {
            if (fn()) return;
            elapsed += interval;
            if (elapsed < maxWait) setTimeout(_try, interval);
        })();
    }

    /* ================================================================
       1.  Extend _p10syncSettingsValues
           Wraps the function (patched by p10 and p63) to also fix:
           • p10-pomo-short  — was reading from localStorage; now reads DB
           • p10-pomo-long   — same
           • p10-pomo-sessions, p10-daily-goal — localStorage (correct source)
           • p10-grade-scale, p10-week-start, p10-exam-warn — localStorage
       ================================================================ */
    _wait(function() {
        if (typeof window._p10syncSettingsValues !== 'function') return false;
        if (window._p64syncPatched) return true;
        window._p64syncPatched = true;

        var _orig = window._p10syncSettingsValues;
        window._p10syncSettingsValues = function() {
            _orig.apply(this, arguments);
            try {
                var times = _db('os_pomo_times', { focus: 25, short: 5, long: 15 });

                /* Short break */
                var ps = document.getElementById('p10-pomo-short');
                if (ps && times) ps.value = times.short || 5;

                /* Long break */
                var pl = document.getElementById('p10-pomo-long');
                if (pl && times) pl.value = times.long || 15;

                /* Sessions before long break */
                var pss = document.getElementById('p10-pomo-sessions');
                if (pss) pss.value = _ls('p9_pomo_sessions', 4);

                /* Daily goal */
                var dg = document.getElementById('p10-daily-goal');
                if (dg) dg.value = _ls('p9_daily_goal', 4);

                /* Grade scale */
                var gs = document.getElementById('p10-grade-scale');
                if (gs) gs.value = _ls('p9_grade_scale', 'pct');

                /* Week starts on */
                var ws = document.getElementById('p10-week-start');
                if (ws) ws.value = _ls('p9_week_start', 'mon');

                /* Exam warning days */
                var ew = document.getElementById('p10-exam-warn');
                if (ew) ew.value = _ls('p9_exam_warn_days', 14);

            } catch (e) { console.warn('[p64] settings sync error:', e); }
        };
        return true;
    }, 100, 15000);

    console.log('[patches64] loaded — settings sync fixes for short/long break and academic settings');
}());
})();
