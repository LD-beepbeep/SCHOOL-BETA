
(() => {
/* ================================================================
   StudentOS -- settings-profile-routines.js
   FEATURE UPDATE requested by the 200+ user community.

   1.  ROUTINE — recurring options
       Routine blocks are one-time by default. Users can mark a block
       as recurring and choose which days it repeats on, plus a
       frequency (weekly / bi-weekly / monthly). Recurring blocks are
       rendered on every selected day. Data stored in os_routine.

   2.  WORKSHEET — multi-worksheet support
       Allows creating multiple worksheets (tabs, like whiteboards).
       Each worksheet is stored separately in os_worksheets (array).
       Active worksheet ID tracked in os_active_ws. Cloud-synced
       through the existing DB.set / DB.get layer.

   3.  WORKSHEET — layout / overlay fixes
       Duplicate buttons no longer overlap block content. Block
       margins and padding are consistent. Action strip repositioned.

   4.  MINDMAP — comprehensive fix
       Replaces the original wbMmRender with a version that:
       - Properly sizes SVG to the container
       - Fixes event propagation (click vs drag vs dblclick)
       - Prevents ghost clicks after drag
       - Preserves patches32/34 edit and context-menu features

   5.  PROFILE — emoji avatars restored alongside FA icons
       The emoji picker grid is preserved (user can still pick an
       emoji). The FA icon grid (from patches39) is shown below it
       in a separate section. The profile picture can be either.

   6.  MINDMAP STATUS BAR — emoji replaced with FA icon

   7.  QoL — focus improvements, consistent spacing
   ================================================================ */

'use strict';

/* -- helpers --------------------------------------------------- */
const _p41dbG = (k, d) => {
    try { return window.DB?.get ? window.DB.get(k, d) : (JSON.parse(localStorage.getItem(k) ?? 'null') ?? d); }
    catch { return d; }
};
const _p41dbS = (k, v) => {
    try { if (window.DB?.set) window.DB.set(k, v); else localStorage.setItem(k, JSON.stringify(v)); }
    catch {}
};
const _p41id    = () => Math.random().toString(36).slice(2, 10);
const _p41esc   = s => { const d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML; };
const _p41toast = msg => {
    const t = document.getElementById('sos-toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 3000);
};

/* Reusable polling helper (max attempts, interval) */
function _p41waitFor(fn, maxAttempts, interval) {
    maxAttempts = maxAttempts || 60;
    interval = interval || 300;
    let n = 0;
    (function _try() {
        if (fn()) return;
        if (++n < maxAttempts) setTimeout(_try, interval);
    })();
}

/* Validate a colour is a safe CSS hex literal */
function _p41safeColor(c) {
    return typeof c === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(c) ? c : '#3b82f6';
}

/* ================================================================
   1.  ROUTINE — RECURRING OPTIONS
   ================================================================ */
(function _p41_routineRecurring() {

    const P41_DAYS = [
        { key: 'mon', label: 'Mo' }, { key: 'tue', label: 'Tu' },
        { key: 'wed', label: 'We' }, { key: 'thu', label: 'Th' },
        { key: 'fri', label: 'Fr' }, { key: 'sat', label: 'Sa' },
        { key: 'sun', label: 'Su' },
    ];

    /* A. Inject recurring options into the routine edit modal */
    _p41waitFor(function() {
        const modal = document.getElementById('modal-routine-edit');
        if (!modal) return false;
        if (document.getElementById('p41-recur-section')) return true;

        /* Find the color section to insert after it */
        const colorDiv = modal.querySelector('#p16-re-colors');
        if (!colorDiv) return false;
        const colorParent = colorDiv.closest('div.space-y-3') || colorDiv.parentElement?.parentElement;
        if (!colorParent) return false;

        const section = document.createElement('div');
        section.id = 'p41-recur-section';
        section.className = 'p41-recur-row';
        section.innerHTML = [
            '<label class="text-xs text-[var(--text-muted)] uppercase tracking-widest font-bold mb-1 block">Recurring</label>',
            '<label class="p41-recur-toggle">',
            '  <input type="checkbox" id="p41-re-recur">',
            '  <span class="text-xs" style="color:var(--text-main);">Repeat on multiple days</span>',
            '</label>',
            '<div class="p41-recur-opts" id="p41-recur-opts" style="display:none;">',
            P41_DAYS.map(d =>
                '<button type="button" class="p41-recur-day-btn" data-day="' + d.key + '">' + d.label + '</button>'
            ).join(''),
            '</div>',
            '<select id="p41-re-freq" class="p41-recur-freq" style="display:none;">',
            '  <option value="weekly">Every week</option>',
            '  <option value="biweekly">Every 2 weeks</option>',
            '  <option value="monthly">Monthly</option>',
            '</select>',
        ].join('');

        /* Insert after the color row */
        const colorRow = colorDiv.parentElement;
        if (colorRow && colorRow.nextSibling) {
            colorParent.insertBefore(section, colorRow.nextSibling);
        } else {
            colorParent.appendChild(section);
        }

        /* Toggle handler */
        const chk = document.getElementById('p41-re-recur');
        chk.addEventListener('change', function() {
            document.getElementById('p41-recur-opts').style.display = chk.checked ? 'flex' : 'none';
            document.getElementById('p41-re-freq').style.display = chk.checked ? '' : 'none';
        });

        /* Day button toggles */
        section.querySelectorAll('.p41-recur-day-btn').forEach(btn => {
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                btn.classList.toggle('active');
            });
        });

        return true;
    });

    /* B. Patch p16_openRoutineAdd to reset recurring fields */
    _p41waitFor(function() {
        if (typeof window.p16_openRoutineAdd !== 'function') return false;
        if (window._p41routineAddPatched) return true;
        window._p41routineAddPatched = true;

        const _origAdd = window.p16_openRoutineAdd;
        window.p16_openRoutineAdd = function(day) {
            _origAdd(day);
            /* Reset recurring fields */
            const chk = document.getElementById('p41-re-recur');
            if (chk) {
                chk.checked = false;
                chk.dispatchEvent(new Event('change'));
            }
            document.querySelectorAll('.p41-recur-day-btn').forEach(b => b.classList.remove('active'));
            /* Pre-select the chosen day if provided */
            if (day) {
                const btn = document.querySelector('.p41-recur-day-btn[data-day="' + day + '"]');
                if (btn) btn.classList.add('active');
            }
            const freq = document.getElementById('p41-re-freq');
            if (freq) freq.value = 'weekly';
        };

        return true;
    });

    /* C. Patch p16_openRoutineEdit to load recurring fields */
    _p41waitFor(function() {
        if (typeof window.p16_openRoutineEdit !== 'function') return false;
        if (window._p41routineEditPatched) return true;
        window._p41routineEditPatched = true;

        const _origEdit = window.p16_openRoutineEdit;
        window.p16_openRoutineEdit = function(id) {
            _origEdit(id);
            /* Load recurring data */
            const items = _p41dbG('os_routine', []);
            const item  = items.find(x => x.id === id);
            if (!item) return;

            const chk = document.getElementById('p41-re-recur');
            const isRecurring = item.recurring === true;
            if (chk) {
                chk.checked = isRecurring;
                chk.dispatchEvent(new Event('change'));
            }
            document.querySelectorAll('.p41-recur-day-btn').forEach(b => {
                b.classList.remove('active');
                if (isRecurring && Array.isArray(item.recurDays) && item.recurDays.includes(b.dataset.day)) {
                    b.classList.add('active');
                }
            });
            const freq = document.getElementById('p41-re-freq');
            if (freq) freq.value = item.recurFreq || 'weekly';
        };

        return true;
    });

    /* D. Patch p16_saveRoutine to save recurring data */
    _p41waitFor(function() {
        if (typeof window.p16_saveRoutine !== 'function') return false;
        if (window._p41routineSavePatched) return true;
        window._p41routineSavePatched = true;

        window.p16_saveRoutine = function() {
            const label    = (document.getElementById('p16-re-label')?.value || '').trim();
            const day      = document.getElementById('p16-re-day')?.value;
            const time     = document.getElementById('p16-re-time')?.value || '09:00';
            const duration = parseInt(document.getElementById('p16-re-dur')?.value || '60', 10);
            const color    = document.getElementById('p16-re-color')?.value || '#3b82f6';
            const errEl    = document.getElementById('p16-re-err');
            if (!label) { if (errEl) errEl.textContent = 'Activity name is required'; return; }
            if (errEl) errEl.textContent = '';

            /* Recurring */
            const isRecurring = document.getElementById('p41-re-recur')?.checked || false;
            const recurDays = [];
            if (isRecurring) {
                document.querySelectorAll('.p41-recur-day-btn.active').forEach(b => recurDays.push(b.dataset.day));
            }
            const recurFreq = document.getElementById('p41-re-freq')?.value || 'weekly';

            let items = _p41dbG('os_routine', []);
            const editId = document.getElementById('p16-re-id')?.value;

            const block = {
                label, day, time, duration, color: _p41safeColor(color),
                recurring: isRecurring,
                recurDays: recurDays,
                recurFreq: recurFreq,
            };

            if (editId) {
                items = items.map(x => x.id === editId ? { ...x, ...block } : x);
            } else {
                items.push({ id: _p41id(), ...block });
            }

            _p41dbS('os_routine', items);
            if (typeof closeModals === 'function') closeModals();
            if (typeof window.p16_renderRoutine === 'function') window.p16_renderRoutine();
        };

        return true;
    });

    /* E. Patch p16_renderRoutine to show recurring blocks on all their days */
    _p41waitFor(function() {
        if (typeof window.p16_renderRoutine !== 'function') return false;
        if (window._p41routineRenderPatched) return true;
        window._p41routineRenderPatched = true;

        window.p16_renderRoutine = function() {
            const items   = _p41dbG('os_routine', []);
            const dow     = new Date().getDay();
            const todayKey = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][dow];
            const P16_DAYS = [
                { key: 'mon', label: 'Mon' }, { key: 'tue', label: 'Tue' },
                { key: 'wed', label: 'Wed' }, { key: 'thu', label: 'Thu' },
                { key: 'fri', label: 'Fri' }, { key: 'sat', label: 'Sat' },
                { key: 'sun', label: 'Sun' },
            ];

            P16_DAYS.forEach(d => {
                const col = document.getElementById('p16-dblk-' + d.key);
                if (!col) return;
                const hdr = document.getElementById('p16-dhdr-' + d.key);
                if (hdr) hdr.classList.toggle('today', d.key === todayKey);

                /* Collect items for this day:
                   - Items with day === d.key (original behaviour)
                   - Recurring items that include d.key in recurDays */
                const dayItems = items.filter(x => {
                    if (x.day === d.key) return true;
                    if (x.recurring && Array.isArray(x.recurDays) && x.recurDays.includes(d.key)) return true;
                    return false;
                }).sort((a, b) => (a.time || '').localeCompare(b.time || ''));

                col.innerHTML = dayItems.map(item => {
                    const safeColor = _p41safeColor(item.color);
                    const safeTime  = _p41esc(item.time || '');
                    const safeDur   = parseInt(item.duration, 10) || 0;
                    const recurBadge = item.recurring
                        ? '<div class="p16-rb-recur"><i class="fa-solid fa-repeat"></i>' + _p41esc(item.recurFreq || 'weekly') + '</div>'
                        : '';
                    return '<div class="p16-routine-block" style="--bcolor:' + safeColor + '" onclick="p16_openRoutineEdit(\'' + _p41esc(item.id) + '\')">'
                        + '<div class="p16-rb-time"><i class="fa-regular fa-clock" style="margin-right:3px;font-size:.55rem;"></i>' + safeTime + '</div>'
                        + '<div class="p16-rb-label">' + _p41esc(item.label) + '</div>'
                        + '<div class="p16-rb-dur">' + safeDur + ' min</div>'
                        + recurBadge
                        + '</div>';
                }).join('');
            });
        };

        return true;
    });

})();


/* ================================================================
   2.  WORKSHEET — MULTI-WORKSHEET SUPPORT
       Follows the whiteboard multi-board pattern.
   ================================================================ */
(function _p41_multiWorksheet() {

    /* Storage keys */
    const WS_LIST_KEY  = 'os_ws_list';      /* Array of { id, name } */
    const WS_ACTIVE_KEY = 'os_ws_active';   /* Active worksheet id */

    function _getWsList() {
        return _p41dbG(WS_LIST_KEY, [{ id: 'default', name: 'Worksheet 1' }]);
    }
    function _getActiveId() {
        const list = _getWsList();
        const saved = _p41dbG(WS_ACTIVE_KEY, 'default');
        /* Make sure active ID exists in list */
        if (list.find(w => w.id === saved)) return saved;
        return list[0]?.id || 'default';
    }
    function _wsDataKey(id) {
        return id === 'default' ? 'os_worksheet' : 'os_worksheet_' + id;
    }
    function _wsTitleKey(id) {
        return id === 'default' ? 'os_worksheet_title' : 'os_worksheet_title_' + id;
    }

    /* Migrate: if user has data in os_worksheet but no ws_list, create list with default entry */
    function _ensureMigrated() {
        const list = _p41dbG(WS_LIST_KEY, null);
        if (list) return;
        /* First run: create the list with a default entry */
        _p41dbS(WS_LIST_KEY, [{ id: 'default', name: 'Worksheet 1' }]);
        _p41dbS(WS_ACTIVE_KEY, 'default');
    }

    /* A. Inject tabs bar into the worksheet view */
    _p41waitFor(function() {
        const view = document.getElementById('view-worksheet');
        if (!view) return false;
        if (document.getElementById('p41-ws-tabs')) return true;

        _ensureMigrated();

        /* Find the header row (first child) */
        const hdr = view.querySelector('.flex.items-center.justify-between');
        if (!hdr) return false;

        const tabsBar = document.createElement('div');
        tabsBar.id = 'p41-ws-tabs';
        tabsBar.className = 'p41-ws-tabs-bar';

        /* Insert after the header */
        if (hdr.nextSibling) {
            hdr.parentElement.insertBefore(tabsBar, hdr.nextSibling);
        } else {
            view.insertBefore(tabsBar, view.children[1] || null);
        }

        /* Cloud indicator */
        const cloudBadge = document.createElement('span');
        cloudBadge.id = 'p41-ws-cloud';
        cloudBadge.className = 'p41-ws-cloud-badge';
        cloudBadge.innerHTML = '<i class="fa-solid fa-cloud"></i> Synced';
        hdr.querySelector('.flex.gap-2')?.appendChild(cloudBadge);

        return true;
    });

    /* B. Render worksheet tabs */
    window._p41wsRenderTabs = function() {
        const bar = document.getElementById('p41-ws-tabs');
        if (!bar) return;
        const list = _getWsList();
        const activeId = _getActiveId();

        bar.innerHTML = '';
        list.forEach(ws => {
            const btn = document.createElement('button');
            btn.className = 'p41-ws-tab' + (ws.id === activeId ? ' active' : '');
            btn.textContent = ws.name;
            btn.title = ws.name;
            btn.addEventListener('click', () => _p41wsSwitchTo(ws.id));
            /* Double click to rename */
            btn.addEventListener('dblclick', (e) => {
                e.stopPropagation();
                _p41wsRename(ws.id);
            });
            /* Right click context menu for delete */
            btn.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                if (list.length > 1) {
                    _p41wsDelete(ws.id);
                }
            });
            bar.appendChild(btn);
        });

        /* Add button */
        const addBtn = document.createElement('button');
        addBtn.className = 'p41-ws-tab-add';
        addBtn.title = 'New worksheet';
        addBtn.innerHTML = '<i class="fa-solid fa-plus"></i>';
        addBtn.addEventListener('click', _p41wsNew);
        bar.appendChild(addBtn);

        /* Update cloud badge */
        const cloud = document.getElementById('p41-ws-cloud');
        if (cloud) {
            if (window.DB?.set) {
                cloud.className = 'p41-ws-cloud-badge synced';
                cloud.innerHTML = '<i class="fa-solid fa-cloud"></i> Synced';
            } else {
                cloud.className = 'p41-ws-cloud-badge';
                cloud.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Local';
            }
        }
    };

    /* C. Switch worksheet */
    function _p41wsSwitchTo(id) {
        const activeId = _getActiveId();
        if (id === activeId) return;
        _p41dbS(WS_ACTIVE_KEY, id);

        /* Point the existing worksheet data key to the new sheet */
        _p41wsReloadActive();
        _p41wsRenderTabs();
    }

    /* Reload active worksheet data into the view */
    function _p41wsReloadActive() {
        const id = _getActiveId();
        const dataKey = _wsDataKey(id);
        const data = _p41dbG(dataKey, { blocks: [], savedValues: {} });

        /* Write into the canonical os_worksheet key so all existing
           patches (p16, p19, p30) read from it seamlessly */
        _p41dbS('os_worksheet', data);

        /* Also update the title */
        const titleKey = _wsTitleKey(id);
        const title = _p41dbG(titleKey, '');
        _p41dbS('os_worksheet_title', title);

        /* Re-render */
        if (typeof window.p19_wbRender === 'function') {
            window.p19_wbRender();
        } else if (typeof window.p16_wsRender === 'function') {
            window.p16_wsRender();
            if (typeof window.p16_wsRenderLibrary === 'function') window.p16_wsRenderLibrary();
        }
    }

    /* D. Save active worksheet data back to its key */
    window._p41wsSaveActive = function() {
        const id = _getActiveId();
        const dataKey = _wsDataKey(id);
        const data = _p41dbG('os_worksheet', { blocks: [], savedValues: {} });
        _p41dbS(dataKey, data);

        const titleKey = _wsTitleKey(id);
        const title = _p41dbG('os_worksheet_title', '');
        _p41dbS(titleKey, title);
    };

    /* E. Auto-save: wrap DB.set for os_worksheet to also persist to the active sheet key */
    _p41waitFor(function() {
        if (!window.DB?.set) return false;
        if (window._p41wsAutoSave) return true;
        window._p41wsAutoSave = true;

        const _origSet = window.DB.set.bind(window.DB);
        window.DB.set = function(key, val) {
            _origSet(key, val);
            /* Mirror canonical worksheet data to the active sheet */
            if (key === 'os_worksheet') {
                const id = _getActiveId();
                if (id !== 'default') {
                    _origSet(_wsDataKey(id), val);
                }
            }
            if (key === 'os_worksheet_title') {
                const id = _getActiveId();
                if (id !== 'default') {
                    _origSet(_wsTitleKey(id), val);
                }
            }
        };
        return true;
    });

    /* F. New worksheet */
    function _p41wsNew() {
        const list = _getWsList();
        const newId = _p41id();
        const name = 'Worksheet ' + (list.length + 1);
        list.push({ id: newId, name: name });
        _p41dbS(WS_LIST_KEY, list);

        /* Save current worksheet first */
        window._p41wsSaveActive?.();

        /* Switch to new empty worksheet */
        _p41dbS(WS_ACTIVE_KEY, newId);
        _p41dbS('os_worksheet', { blocks: [], savedValues: {} });
        _p41dbS('os_worksheet_title', '');

        _p41wsReloadActive();
        _p41wsRenderTabs();
        _p41toast('New worksheet created');
    }

    /* G. Rename worksheet */
    function _p41wsRename(id) {
        const list = _getWsList();
        const ws = list.find(w => w.id === id);
        if (!ws) return;
        const newName = prompt('Rename worksheet:', ws.name);
        if (!newName || !newName.trim()) return;
        ws.name = newName.trim();
        _p41dbS(WS_LIST_KEY, list);
        _p41wsRenderTabs();
    }

    /* H. Delete worksheet */
    function _p41wsDelete(id) {
        const list = _getWsList();
        if (list.length <= 1) { _p41toast('Cannot delete the last worksheet'); return; }
        if (!confirm('Delete this worksheet?')) return;

        const newList = list.filter(w => w.id !== id);
        _p41dbS(WS_LIST_KEY, newList);

        /* If deleting active, switch to first */
        if (_getActiveId() === id) {
            _p41dbS(WS_ACTIVE_KEY, newList[0].id);
            _p41wsReloadActive();
        }

        _p41wsRenderTabs();
        _p41toast('Worksheet deleted');
    }

    /* I. Hook into switchTab to render tabs when worksheet opens */
    _p41waitFor(function() {
        if (typeof window.switchTab !== 'function') return false;
        if (window._p41wsTabHooked) return true;
        window._p41wsTabHooked = true;

        const _origSwitch = window.switchTab;
        window.switchTab = function(name) {
            _origSwitch.apply(this, arguments);
            if (name === 'worksheet') {
                _p41wsRenderTabs();
            }
        };
        return true;
    });

})();


/* ================================================================
   3.  WORKSHEET — DUPLICATE BUTTON OVERLAY FIX
       Ensure action buttons (drag, duplicate, delete) are properly
       positioned and don't cover block content.
   ================================================================ */
(function _p41_wsOverlayFix() {

    /* Patches33.css already adds padding-right fixes, but some blocks
       still get overlapped because the padding is applied with
       !important and some block types override it. This fix ensures
       all blocks have the correct structure. */

    _p41waitFor(function() {
        const board = document.getElementById('p19-ws-board');
        if (!board) return false;
        if (window._p41overlayFixed) return true;
        window._p41overlayFixed = true;

        /* Observer to fix action button positioning on new blocks */
        function _fixBlock(blockEl) {
            if (blockEl.dataset.p41fixed) return;
            blockEl.dataset.p41fixed = '1';

            const actions = blockEl.querySelector('.p19-ws-block-actions');
            if (actions) {
                /* Ensure proper stacking */
                actions.style.zIndex = '5';
                actions.style.pointerEvents = 'auto';
            }

            /* Ensure the block has position:relative for absolute actions */
            if (getComputedStyle(blockEl).position === 'static') {
                blockEl.style.position = 'relative';
            }
        }

        /* Initial pass */
        board.querySelectorAll('.p19-ws-block[data-bid]').forEach(_fixBlock);

        /* Watch for future blocks */
        new MutationObserver(() => {
            board.querySelectorAll('.p19-ws-block[data-bid]:not([data-p41fixed])').forEach(_fixBlock);
        }).observe(board, { childList: true, subtree: true });

        return true;
    }, 80, 400);
})();


/* ================================================================
   4.  MINDMAP — COMPREHENSIVE FIX
       The mindmap has multiple overlapping render functions from
       script.js, patches32, and patches34. This causes:
       - Double event listeners (click fires after drag)
       - SVG not sized correctly
       - Nodes unresponsive after certain interactions
       
       Fix: Replace wbMmRender with a clean version that handles all
       features from patches32 (edit modal, context menu) and
       patches34 (drag/click discrimination).
   ================================================================ */
(function _p41_mindmapFix() {

    _p41waitFor(function() {
        if (typeof window.wbMmRender !== 'function') return false;
        if (typeof window.wbMmSave !== 'function') return false;
        if (window._p41mmFixed) return true;
        window._p41mmFixed = true;

        /* Store reference to save/addnode/deletenode */
        const _mmSave = window.wbMmSave;
        const _mmAddNode = typeof window.wbMmAddNode === 'function' ? window.wbMmAddNode : null;

        window.wbMmRender = function() {
            var svg = document.getElementById('wb-mindmap-svg');
            if (!svg) return;

            /* Clear all existing content and event listeners */
            svg.innerHTML = '';

            /* Size SVG to container */
            var con = document.getElementById('wb-container');
            if (con && con.clientWidth > 0 && con.clientHeight > 0) {
                svg.setAttribute('width', con.clientWidth);
                svg.setAttribute('height', con.clientHeight);
            }

            var nodes = window.wbMindMapNodes || [];
            var edges = window.wbMindMapEdges || [];
            var selectedId = window.wbMindMapSelected;

            /* Draw edges */
            edges.forEach(function(edge) {
                var from = nodes.find(function(n) { return n.id === edge.from; });
                var to   = nodes.find(function(n) { return n.id === edge.to; });
                if (!from || !to) return;

                var line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                line.setAttribute('x1', from.x);
                line.setAttribute('y1', from.y);
                line.setAttribute('x2', to.x);
                line.setAttribute('y2', to.y);
                line.setAttribute('stroke', 'rgba(255,255,255,0.3)');
                line.setAttribute('stroke-width', '2');
                svg.appendChild(line);
            });

            /* Draw nodes */
            nodes.forEach(function(node) {
                var isSelected = (node.id === selectedId);
                var g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
                g.setAttribute('transform', 'translate(' + node.x + ',' + node.y + ')');
                g.style.cursor = 'pointer';

                /* Calculate width based on text length */
                var w = Math.max(80, (node.text || '').length * 8 + 24);
                var rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
                rect.setAttribute('x', -(w / 2));
                rect.setAttribute('y', '-18');
                rect.setAttribute('width', w);
                rect.setAttribute('height', '36');
                rect.setAttribute('rx', '10');
                rect.setAttribute('fill', node.color || '#3b82f6');
                rect.setAttribute('stroke', isSelected ? '#fff' : 'none');
                rect.setAttribute('stroke-width', isSelected ? '2' : '0');

                var text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
                text.setAttribute('text-anchor', 'middle');
                text.setAttribute('dominant-baseline', 'middle');
                text.setAttribute('fill', '#fff');
                text.setAttribute('font-size', '13');
                text.setAttribute('font-family', 'Inter, sans-serif');
                text.textContent = node.text || '';

                g.appendChild(rect);
                g.appendChild(text);

                /* Event handling — clean implementation that prevents
                   click from firing after drag */
                (function(n) {
                    var _isDragging = false;
                    var _didMove = false;
                    var _dsx = 0, _dsy = 0, _nsx = 0, _nsy = 0;
                    var DRAG_THRESHOLD = 4;

                    g.addEventListener('pointerdown', function(e) {
                        e.stopPropagation();
                        _isDragging = true;
                        _didMove = false;
                        _dsx = e.clientX;
                        _dsy = e.clientY;
                        _nsx = n.x;
                        _nsy = n.y;
                        g.setPointerCapture(e.pointerId);
                    });

                    g.addEventListener('pointermove', function(e) {
                        if (!_isDragging) return;
                        var dx = e.clientX - _dsx;
                        var dy = e.clientY - _dsy;
                        if (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD) {
                            _didMove = true;
                        }
                        n.x = _nsx + dx;
                        n.y = _nsy + dy;
                        /* Update transform directly instead of full re-render */
                        g.setAttribute('transform', 'translate(' + n.x + ',' + n.y + ')');
                        /* Update connected edges */
                        _updateEdges(svg, nodes, edges);
                    });

                    g.addEventListener('pointerup', function() {
                        if (_isDragging) {
                            _isDragging = false;
                            if (_didMove) {
                                _mmSave();
                            }
                        }
                    });

                    g.addEventListener('click', function(e) {
                        e.stopPropagation();
                        if (_didMove) {
                            _didMove = false;
                            return;
                        }
                        window.wbMindMapSelected = (window.wbMindMapSelected === n.id) ? null : n.id;
                        window.wbMmRender();
                    });

                    g.addEventListener('dblclick', function(e) {
                        e.stopPropagation();
                        if (typeof window._p32openEditNode === 'function') {
                            window._p32openEditNode(n.id);
                        }
                    });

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

            /* Click on empty SVG area to add node */
            svg.onclick = function(e) {
                if (e.target === svg) {
                    var r = svg.getBoundingClientRect();
                    var clickX = e.clientX - r.left;
                    var clickY = e.clientY - r.top;
                    if (_mmAddNode) {
                        _mmAddNode(clickX, clickY);
                    }
                }
            };
        };

        /* Helper: update edge positions without full re-render */
        function _updateEdges(svg, nodes, edges) {
            var lines = svg.querySelectorAll('line');
            var lineIdx = 0;
            edges.forEach(function(edge) {
                var from = nodes.find(function(n) { return n.id === edge.from; });
                var to   = nodes.find(function(n) { return n.id === edge.to; });
                if (!from || !to) return;
                if (lineIdx < lines.length) {
                    lines[lineIdx].setAttribute('x1', from.x);
                    lines[lineIdx].setAttribute('y1', from.y);
                    lines[lineIdx].setAttribute('x2', to.x);
                    lines[lineIdx].setAttribute('y2', to.y);
                }
                lineIdx++;
            });
        }

        console.log('[patches41] mindmap render replaced with clean version');
        return true;
    });

    /* Fix the mindmap status bar — replace emoji with FA icon */
    _p41waitFor(function() {
        var status = document.getElementById('mm-status');
        if (!status) return false;
        var span = status.querySelector('span');
        if (!span) return false;
        if (status.dataset.p41fixed) return true;
        status.dataset.p41fixed = '1';

        span.innerHTML = '<i class="fa-solid fa-diagram-project" style="margin-right:5px;"></i>'
            + '<strong>Mind Map Mode</strong>'
            + ' &mdash; Click empty area to add node &middot; Click to select &middot; Drag to move'
            + ' &middot; Double-click to edit &middot; Right-click for options';

        return true;
    });

})();


/* ================================================================
   5.  PROFILE — EMOJI AVATARS RESTORED ALONGSIDE FA ICONS
       patches39 replaces the emoji grid with FA icons. This patch
       restores the emoji grid above the FA grid, so users can pick
       either an emoji or an FA icon as their avatar.
   ================================================================ */
(function _p41_profileEmoji() {

    _p41waitFor(function() {
        /* Wait for the patches39 FA grid to be injected */
        var grid = document.querySelector('.p10-emoji-grid');
        if (!grid) return false;
        if (!grid.dataset.p39replaced) return false;
        if (grid.dataset.p41restored) return true;
        grid.dataset.p41restored = '1';

        /* The original emoji grid was replaced by patches39.
           We'll create a wrapper that has both sections. */
        var parent = grid.parentElement;
        if (!parent) return true;

        /* Build the emoji section */
        var wrapper = document.createElement('div');
        wrapper.className = 'p41-avatar-section';

        /* Emoji section */
        var emojiLabel = document.createElement('div');
        emojiLabel.className = 'p41-avatar-section-label';
        emojiLabel.textContent = 'Emoji';
        wrapper.appendChild(emojiLabel);

        var emojiGrid = document.createElement('div');
        emojiGrid.className = 'p41-emoji-grid';

        var EMOJIS = [
            '\uD83C\uDF93', '\uD83D\uDCDA', '\uD83E\uDDD1\u200D\uD83D\uDCBB', '\u270F\uFE0F',
            '\uD83E\uDD8A', '\uD83D\uDC31', '\uD83D\uDC3C', '\uD83E\uDD81',
            '\uD83C\uDF1F', '\uD83D\uDE80', '\uD83C\uDFAF', '\uD83D\uDCA1',
            '\uD83C\uDFAE', '\uD83D\uDD25', '\u26A1', '\uD83E\uDDE0',
            '\uD83C\uDFB8', '\uD83C\uDF08', '\uD83E\uDD8B', '\uD83C\uDF3A',
            '\uD83D\uDC09', '\uD83E\uDD84', '\uD83C\uDFC6', '\uD83C\uDFA8',
            '\uD83E\uDDE9', '\uD83C\uDFAD', '\uD83C\uDF19', '\u2600\uFE0F',
            '\uD83C\uDF40', '\uD83E\uDD85', '\uD83D\uDC2C', '\uD83C\uDF35',
        ];

        emojiGrid.innerHTML = EMOJIS.map(function(em) {
            return '<div class="emoji-opt" onclick="setProfileEmoji(\'' + em + '\')">' + em + '</div>';
        }).join('');

        wrapper.appendChild(emojiGrid);

        /* FA icon section */
        var faLabel = document.createElement('div');
        faLabel.className = 'p41-avatar-section-label';
        faLabel.style.marginTop = '8px';
        faLabel.textContent = 'Icons';
        wrapper.appendChild(faLabel);

        /* Move the existing FA grid into wrapper */
        wrapper.appendChild(grid.cloneNode(true));

        /* Copy onclick handlers from cloned grid buttons */
        var clonedGrid = wrapper.querySelector('.p10-emoji-grid');
        if (clonedGrid) {
            clonedGrid.querySelectorAll('.p39-fa-avatar-opt').forEach(function(btn) {
                var icon = btn.querySelector('i');
                if (icon) {
                    var classes = icon.className.replace(/\s*text-.*$/,'').trim();
                    btn.onclick = function() {
                        if (typeof window._p39setFaAvatar === 'function') {
                            window._p39setFaAvatar(classes);
                        }
                    };
                }
            });
        }

        /* Replace the original grid with our wrapper */
        parent.replaceChild(wrapper, grid);

        return true;
    }, 80, 500);

})();


/* ================================================================
   6.  QOL — VARIOUS IMPROVEMENTS
   ================================================================ */
(function _p41_qol() {

    /* A. Ensure Enter key works in routine modal to save */
    _p41waitFor(function() {
        var labelInput = document.getElementById('p16-re-label');
        if (!labelInput) return false;
        if (labelInput.dataset.p41enter) return true;
        labelInput.dataset.p41enter = '1';

        labelInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (typeof window.p16_saveRoutine === 'function') window.p16_saveRoutine();
            }
        });
        return true;
    });

    /* B. Ensure mindmap modal Enter key works */
    _p41waitFor(function() {
        var mmInput = document.getElementById('mm-node-text-input');
        if (!mmInput) return false;
        if (mmInput.dataset.p41enter) return true;
        mmInput.dataset.p41enter = '1';

        mmInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (typeof window.confirmMmNode === 'function') window.confirmMmNode();
            }
        });
        return true;
    });

    /* C. Worksheet — Ensure the toolbar buttons have consistent spacing */
    _p41waitFor(function() {
        var view = document.getElementById('view-worksheet');
        if (!view) return false;
        var toolbar = view.querySelector('.p16-ws-tb-btn, .flex.gap-2');
        if (!toolbar) return false;
        if (view.dataset.p41tbFixed) return true;
        view.dataset.p41tbFixed = '1';

        /* Ensure the toolbar row doesn't overflow on narrow screens */
        var hdr = view.querySelector('.flex.items-center.justify-between');
        if (hdr) {
            hdr.style.flexWrap = 'wrap';
            hdr.style.gap = '8px';
        }
        return true;
    });

})();


/* ================================================================
   INIT
   ================================================================ */
console.log('[patches41] loaded — routine recurring, multi-worksheet, mindmap fix, profile emoji restore, QoL');
})();

(() => {
/* ================================================================
   StudentOS -- settings-profile-routines.js
   1.  SETTINGS — Grade System Configuration
       Adds a "Grades" section to the settings modal where users can
       pick their grading scale: /20 (Belgian), /10, Percentage, or
       Letter grades. The chosen scale is applied throughout the app
       (renderGrades, dashboard widgets, test display).

   2.  WORKSHEET — Unified Block Picker
       Merges the block-type lists from patches27 (table, callout,
       flashcard, calc, timer, formula) and patches28 (checklist,
       code) into a single picker section so all 8 block types
       always appear.

   3.  PROFILE — Collapsible Dropdown Sections
       Replaces the flat emoji/icon grids with collapsible dropdown
       sections (Emoji ▾ / Icons ▾). Fixes margins between them.
       Also ensures FA icons render when clicking the sidebar pfp.

   4.  MINDMAP — ResizeObserver for SVG Container
       Adds a ResizeObserver so the mindmap SVG resizes correctly
       when the viewport or container changes.

   5.  QoL — Minor improvements
   ================================================================ */

'use strict';

/* -- helpers --------------------------------------------------- */
var _p42dbG = function(k, d) {
    try { return window.DB && window.DB.get ? window.DB.get(k, d) : (JSON.parse(localStorage.getItem(k) || 'null') || d); }
    catch(e) { return d; }
};
var _p42dbS = function(k, v) {
    try { if (window.DB && window.DB.set) window.DB.set(k, v); else localStorage.setItem(k, JSON.stringify(v)); }
    catch(e) {}
};

var _p42toast = function(msg) {
    var t = document.getElementById('sos-toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(function() { t.classList.remove('show'); }, 3000);
};

function _p42waitFor(fn, maxAttempts, interval) {
    maxAttempts = maxAttempts || 60;
    interval = interval || 300;
    var n = 0;
    (function _try() {
        if (fn()) return;
        if (++n < maxAttempts) setTimeout(_try, interval);
    })();
}

/* Sanitize FA icon class — only safe chars */
function _p42safeIconClass(raw) {
    return (raw || '').replace(/[^a-zA-Z0-9\- ]/g, '');
}


/* ================================================================
   1.  SETTINGS — GRADE SYSTEM CONFIGURATION
   ================================================================ */
(function _p42_gradeSettings() {

    var GRADE_KEY = 'os_grade_system';

    /* Grade system definitions */
    var GRADE_SYSTEMS = [
        { id: 'twenty',  label: 'Out of 20',            desc: 'Belgian system (0–20)',     example: '14.5 / 20', scale: 20 },
        { id: 'ten',     label: 'Out of 10',            desc: 'Common 10-point scale',     example: '7.2 / 10',  scale: 10 },
        { id: 'pct',     label: 'Percentage',            desc: '0–100% scale',              example: '85%',       scale: 100 },
        { id: 'letter',  label: 'Letter Grades (A–F)',   desc: 'American letter system',    example: 'B+',        scale: 100 },
    ];

    window._p42getGradeSystem = function() {
        return _p42dbG(GRADE_KEY, 'twenty');
    };

    window._p42setGradeSystem = function(id) {
        _p42dbS(GRADE_KEY, id);
        /* Also sync the legacy p9 key */
        _p42dbS('p9_grade_scale', id);
        _p42renderGradeOptions();
        /* Re-render grades if available */
        if (typeof window.renderGrades === 'function') window.renderGrades();
        if (typeof window.updateDashWidgets === 'function') window.updateDashWidgets();
        _p42toast('Grade system updated');
    };

    function _p42renderGradeOptions() {
        var container = document.getElementById('p42-grade-options');
        if (!container) return;
        var current = window._p42getGradeSystem();

        container.innerHTML = '';
        GRADE_SYSTEMS.forEach(function(gs) {
            var opt = document.createElement('div');
            opt.className = 'p42-grade-system-option' + (gs.id === current ? ' active' : '');
            opt.innerHTML =
                '<input type="radio" name="p42-grade-sys" value="' + gs.id + '"' + (gs.id === current ? ' checked' : '') + '>'
                + '<div>'
                + '<div class="p42-gs-label">' + gs.label + '</div>'
                + '<div class="p42-gs-desc">' + gs.desc + '</div>'
                + '</div>'
                + '<span class="p42-gs-example">' + gs.example + '</span>';
            opt.addEventListener('click', function() {
                window._p42setGradeSystem(gs.id);
            });
            container.appendChild(opt);
        });
    }

    /* A. Inject grade settings section into the settings modal */
    _p42waitFor(function() {
        var settingsScroll = document.querySelector('#modal-settings .overflow-y-auto');
        if (!settingsScroll) return false;
        if (document.getElementById('p42-grade-section')) return true;

        /* Find the Notifications section to insert before it */
        var sections = settingsScroll.querySelectorAll('.settings-section');
        var notifSection = null;
        for (var i = 0; i < sections.length; i++) {
            var title = sections[i].querySelector('.text-xs.uppercase');
            if (title && title.textContent.trim() === 'Focus Timer') {
                notifSection = sections[i];
                break;
            }
        }

        var section = document.createElement('div');
        section.className = 'settings-section';
        section.id = 'p42-grade-section';

        var header = document.createElement('div');
        header.className = 'text-xs text-[var(--text-muted)] uppercase tracking-widest font-bold mb-3';
        header.textContent = 'Grades';
        section.appendChild(header);

        var desc = document.createElement('div');
        desc.className = 'text-xs text-[var(--text-muted)] mb-3';
        desc.style.opacity = '0.7';
        desc.textContent = 'Choose how grades are displayed throughout the app.';
        section.appendChild(desc);

        var optionsContainer = document.createElement('div');
        optionsContainer.id = 'p42-grade-options';
        optionsContainer.className = 'p42-grade-section';
        section.appendChild(optionsContainer);

        if (notifSection) {
            notifSection.parentElement.insertBefore(section, notifSection);
        } else {
            settingsScroll.appendChild(section);
        }

        _p42renderGradeOptions();
        return true;
    });

    /* B. Override grade display functions to respect the chosen system */
    _p42waitFor(function() {
        if (typeof window.renderGrades !== 'function') return false;
        if (window._p42gradePatched) return true;
        window._p42gradePatched = true;

        /* Grade formatting helpers based on system */
        window._p42formatGrade = function(score, max) {
            var sys = window._p42getGradeSystem();
            var raw = score / max;
            switch (sys) {
                case 'ten':
                    return (raw * 10).toFixed(2) + ' / 10';
                case 'pct':
                    return (raw * 100).toFixed(1) + '%';
                case 'letter':
                    return _p42toLetter(raw * 100);
                case 'twenty':
                default:
                    return (raw * 20).toFixed(2) + ' / 20';
            }
        };

        window._p42formatAvg = function(avg, sys) {
            sys = sys || window._p42getGradeSystem();
            if (avg === null || avg === undefined) return '--';
            /* avg is always stored as /20 internally */
            var pct = avg / 20 * 100;
            switch (sys) {
                case 'ten':
                    return (avg / 2).toFixed(2) + ' / 10';
                case 'pct':
                    return pct.toFixed(1) + '%';
                case 'letter':
                    return _p42toLetter(pct);
                case 'twenty':
                default:
                    return avg.toFixed(2) + ' / 20';
            }
        };

        window._p42getScaleLabel = function() {
            var sys = window._p42getGradeSystem();
            switch (sys) {
                case 'ten':    return '/ 10';
                case 'pct':    return '%';
                case 'letter': return 'Letter';
                case 'twenty':
                default:       return '/ 20';
            }
        };

        window._p42avgToDisplay = function(avg) {
            if (avg === null || avg === undefined) return '--';
            var sys = window._p42getGradeSystem();
            var pct = avg / 20 * 100;
            switch (sys) {
                case 'ten':    return (avg / 2).toFixed(2);
                case 'pct':    return pct.toFixed(1) + '%';
                case 'letter': return _p42toLetter(pct);
                case 'twenty':
                default:       return avg.toFixed(2);
            }
        };

        window._p42barPct = function(avg) {
            if (avg === null) return 0;
            return (avg / 20 * 100);
        };

        function _p42toLetter(pct) {
            if (pct >= 93) return 'A';
            if (pct >= 90) return 'A-';
            if (pct >= 87) return 'B+';
            if (pct >= 83) return 'B';
            if (pct >= 80) return 'B-';
            if (pct >= 77) return 'C+';
            if (pct >= 73) return 'C';
            if (pct >= 70) return 'C-';
            if (pct >= 67) return 'D+';
            if (pct >= 63) return 'D';
            if (pct >= 60) return 'D-';
            return 'F';
        }

        /* Override renderGrades to use the system */
        var _origRenderGrades = window.renderGrades;
        window.renderGrades = function() {
            _origRenderGrades.apply(this, arguments);

            var sys = window._p42getGradeSystem();

            /* Fix the global average display */
            var gaEl = document.getElementById('global-average');
            var gpEl = document.getElementById('global-practice-avg');
            var gscaleEl = document.querySelector('#view-grades .text-xs.text-\\[var\\(--text-muted\\)\\]');

            /* Recalculate from subjects data */
            var subjects = _p42dbG('os_subjects', []);
            var allRealTests = [];
            var allPracticeTests = [];
            subjects.forEach(function(s) {
                (s.tests || []).forEach(function(t) {
                    if (t.practice) allPracticeTests.push(t); else allRealTests.push(t);
                });
            });
            function computeAvg(tests) {
                if (!tests.length) return null;
                return tests.reduce(function(a, t) { return a + (t.score / t.max * 20); }, 0) / tests.length;
            }
            var globalAvg = computeAvg(allRealTests);
            var practiceAvg = computeAvg(allPracticeTests);

            if (gaEl && globalAvg !== null) {
                gaEl.innerText = window._p42avgToDisplay(globalAvg);
            }
            if (gpEl && practiceAvg !== null) {
                gpEl.innerText = window._p42avgToDisplay(practiceAvg);
            }

            /* Fix scale label under the big number */
            var scaleLabel = document.querySelector('#view-grades #global-average');
            if (scaleLabel) {
                var scaleSibling = scaleLabel.parentElement.querySelector('.text-xs.text-\\[var\\(--text-muted\\)\\]');
                /* Look for "/ 20" label in the sidebar stat */
                var statDiv = document.querySelector('#view-grades .col-span-2');
                if (statDiv) {
                    var scaleEls = statDiv.querySelectorAll('.text-xs');
                    scaleEls.forEach(function(el) {
                        if (el.textContent.trim() === '/ 20') {
                            el.textContent = window._p42getScaleLabel();
                        }
                    });
                }
            }

            /* Fix individual subject cards */
            var container = document.getElementById('subjects-container');
            if (!container) return;
            var cards = container.children;
            for (var ci = 0; ci < cards.length && ci < subjects.length; ci++) {
                var sub = subjects[ci];
                var card = cards[ci];
                if (!card) continue;

                var avg = window.calcSubjectAvg ? window.calcSubjectAvg(sub.tests || [], false) : null;
                var pAvg = window.calcSubjectAvg ? window.calcSubjectAvg(sub.tests || [], true) : null;

                /* Fix the big average number */
                var avgNum = card.querySelector('.text-3xl');
                if (avgNum && avg !== null) {
                    avgNum.textContent = window._p42avgToDisplay(avg);
                }

                /* Fix the "/ 20" scale label under the average number */
                var scaleDivs = card.querySelectorAll('.text-xs');
                for (var si = 0; si < scaleDivs.length; si++) {
                    var txt = scaleDivs[si].textContent.trim();
                    if (txt === '/ 20' || txt === '/ 10' || txt === '%' || txt === 'Letter') {
                        scaleDivs[si].textContent = window._p42getScaleLabel();
                        break;
                    }
                }

                /* Fix individual test scores */
                var testRows = card.querySelectorAll('.border-b');
                var tests = (sub.tests || []);
                for (var ti = 0; ti < testRows.length && ti < tests.length; ti++) {
                    var boldSpan = testRows[ti].querySelector('.font-bold');
                    if (boldSpan) {
                        boldSpan.textContent = window._p42formatGrade(tests[ti].score, tests[ti].max);
                    }
                }

                /* Fix practice avg row */
                var practiceRow = card.querySelector('.practice-avg-row');
                if (practiceRow && pAvg !== null) {
                    var prSpan = practiceRow.querySelector('.font-bold');
                    if (prSpan) {
                        prSpan.textContent = window._p42formatAvg(pAvg);
                    }
                }
            }
        };

        /* Also patch dashboard widget grade display */
        _p42waitFor(function() {
            if (typeof window.updateDashWidgets !== 'function') return false;
            if (window._p42dashPatched) return true;
            window._p42dashPatched = true;

            var _origDashUpdate = window.updateDashWidgets;
            window.updateDashWidgets = function() {
                _origDashUpdate.apply(this, arguments);
                /* Fix the dashboard grade average display */
                var avgEl = document.getElementById('dash-grade-avg');
                var lblEl = document.getElementById('dash-grade-label');
                if (avgEl) {
                    var subjects = _p42dbG('os_subjects', []);
                    var allReal = [];
                    subjects.forEach(function(s) {
                        (s.tests || []).forEach(function(t) { if (!t.practice) allReal.push(t); });
                    });
                    if (allReal.length) {
                        var avg = allReal.reduce(function(a, t) { return a + (t.score / t.max * 20); }, 0) / allReal.length;
                        avgEl.innerText = window._p42avgToDisplay(avg);
                    }
                }
            };
            return true;
        });

        return true;
    });

    /* C. Migrate legacy p9_grade_scale to our key */
    (function() {
        var legacy = _p42dbG('p9_grade_scale', null);
        var current = _p42dbG(GRADE_KEY, null);
        if (!current && legacy) {
            _p42dbS(GRADE_KEY, legacy);
        }
    })();

})();


/* ================================================================
   2.  WORKSHEET — UNIFIED BLOCK PICKER
       patches27 and patches28 each inject their own picker sections.
       This patch merges them into a single "All Blocks" section so
       users always see all 8 block types.
   ================================================================ */
(function _p42_unifiedPicker() {

    _p42waitFor(function() {
        if (typeof window.p19_wbOpenPicker !== 'function') return false;
        if (window._p42pickerDone) return true;
        window._p42pickerDone = true;

        var _origPicker = window.p19_wbOpenPicker;

        window.p19_wbOpenPicker = function() {
            _origPicker.apply(this, arguments);

            setTimeout(function() {
                var sheet = document.getElementById('p19-ws-picker-sheet');
                if (!sheet) return;

                /* Remove the separate p27 and p28 sections */
                var p27sec = sheet.querySelector('#p27-picker-sec');
                var p28sec = sheet.querySelector('#p28-picker-sec');
                if (p27sec) p27sec.remove();
                if (p28sec) p28sec.remove();

                /* Also remove any existing unified section */
                var existing = sheet.querySelector('#p42-picker-sec');
                if (existing) existing.remove();

                var sec = document.createElement('div');
                sec.className = 'p19-picker-section';
                sec.id = 'p42-picker-sec';

                var hdr = document.createElement('div');
                hdr.className = 'p19-picker-section-hdr';
                hdr.textContent = 'Utilities & Study Tools';
                sec.appendChild(hdr);

                var grid = document.createElement('div');
                grid.className = 'p19-picker-block-types';

                /* All 8 block types in one place */
                var allTypes = [
                    { type: 'table',     icon: 'table',                label: 'Table'      },
                    { type: 'callout',   icon: 'circle-info',          label: 'Callout'    },
                    { type: 'flashcard', icon: 'layer-group',          label: 'Flashcards' },
                    { type: 'calc',      icon: 'calculator',           label: 'Calculator' },
                    { type: 'timer',     icon: 'stopwatch',            label: 'Timer'      },
                    { type: 'formula',   icon: 'square-root-variable', label: 'Formula'    },
                    { type: 'checklist', icon: 'list-check',           label: 'Checklist'  },
                    { type: 'code',      icon: 'code',                 label: 'Code'       },
                ];

                allTypes.forEach(function(item) {
                    var btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'p19-picker-type-btn';
                    btn.innerHTML = '<i class="fa-solid fa-' + item.icon + '"></i>' + item.label;
                    btn.addEventListener('click', function() {
                        _p42addBlock(item.type);
                    });
                    grid.appendChild(btn);
                });

                sec.appendChild(grid);
                sheet.appendChild(sec);
            }, 100);
        };

        return true;
    });

    /* Unified add block function that delegates to the right patch */
    function _p42addBlock(type) {
        var ws = _p42dbG('os_worksheet', { blocks: [], savedValues: {} });
        ws.blocks = ws.blocks || [];
        if (ws.blocks.some(function(b) { return b.type === type; })) return;
        var id = Math.random().toString(36).slice(2, 10);

        var defaults = {
            table:     { id: id, type: 'table',     rows: [['Column A', 'Column B'], ['', '']], hasHeader: true },
            callout:   { id: id, type: 'callout',   content: '', variant: 'info' },
            flashcard: { id: id, type: 'flashcard', cards: [{ front: '', back: '' }] },
            calc:      { id: id, type: 'calc',      lines: [{ expr: '', result: null }] },
            timer:     { id: id, type: 'timer',     label: 'Focus', duration: 1500 },
            formula:   { id: id, type: 'formula',   formulaId: null, title: 'New Formula', formula: '', vars: [], solveFor: '', result: null, savedAs: '' },
            checklist: { id: id, type: 'checklist',  title: '', items: [] },
            code:      { id: id, type: 'code',       content: '', language: 'text' },
        };

        if (defaults[type]) {
            ws.blocks.push(defaults[type]);
            _p42dbS('os_worksheet', ws);

            /* Close the picker */
            var picker = document.getElementById('p19-ws-picker');
            if (picker) picker.classList.add('hidden');
            var sheet = document.getElementById('p19-ws-picker-sheet');
            if (sheet) sheet.classList.add('hidden');

            /* Re-render */
            if (typeof window.p19_wbRender === 'function') {
                window.p19_wbRender();
            }

            /* Mirror to active worksheet if multi-ws is enabled */
            if (typeof window._p41wsSaveActive === 'function') {
                window._p41wsSaveActive();
            }
        }
    }

})();


/* ================================================================
   3.  PROFILE — COLLAPSIBLE DROPDOWN SECTIONS + FA ICON FIX
   ================================================================ */
(function _p42_profileDropdowns() {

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

    var EMOJIS = [
        '🎓', '📚', '🧑‍💻', '✏️',
        '🦊', '🐱', '🐼', '🦁',
        '🌟', '🚀', '🎯', '💡',
        '🎮', '🔥', '⚡', '🧠',
        '🎸', '🌈', '🦋', '🌺',
        '🐉', '🦄', '🏆', '🎨',
        '🧩', '🎭', '🌙', '☀️',
        '🍀', '🦅', '🐬', '🌵',
    ];

    _p42waitFor(function() {
        var modal = document.getElementById('modal-profile');
        if (!modal) return false;
        /* Wait for both patches39 and patches41 to have run */
        var emojiArea = modal.querySelector('.px-6.pt-4.pb-2');
        if (!emojiArea) return false;
        if (document.getElementById('p42-profile-sections')) return true;

        /* Build collapsible sections to replace the flat content */
        var wrapper = document.createElement('div');
        wrapper.id = 'p42-profile-sections';
        wrapper.style.padding = '10px 16px 6px';

        /* -- Emoji section -- */
        var emojiSection = _buildCollapsible('Emojis', '<i class="fa-solid fa-face-smile" style="font-size:.7rem;"></i>', true);
        var emojiGrid = document.createElement('div');
        emojiGrid.className = 'p42-emoji-grid';

        var profile = _p42dbG('os_profile', {});
        var currentEmoji = profile.emoji || '';

        EMOJIS.forEach(function(em) {
            var opt = document.createElement('div');
            opt.className = 'emoji-opt' + (currentEmoji === em ? ' selected' : '');
            opt.textContent = em;
            opt.addEventListener('click', function() {
                if (typeof window.setProfileEmoji === 'function') {
                    window.setProfileEmoji(em);
                }
                /* Update selected state */
                emojiGrid.querySelectorAll('.emoji-opt').forEach(function(o) {
                    o.classList.toggle('selected', o.textContent === em);
                });
                iconGrid.querySelectorAll('.p42-icon-opt').forEach(function(o) {
                    o.classList.remove('selected');
                });
            });
            emojiGrid.appendChild(opt);
        });
        emojiSection.body.appendChild(emojiGrid);

        /* -- Icon section -- */
        var iconSection = _buildCollapsible('Icons', '<i class="fa-solid fa-icons" style="font-size:.7rem;"></i>', false);
        var iconGrid = document.createElement('div');
        iconGrid.className = 'p42-icon-grid';

        FA_AVATARS.forEach(function(av) {
            var opt = document.createElement('button');
            opt.className = 'p42-icon-opt' + (currentEmoji === '__fa:fa-solid ' + av[0] ? ' selected' : '');
            opt.title = av[1];
            opt.type = 'button';
            opt.innerHTML = '<i class="fa-solid ' + av[0] + '"></i>';
            opt.addEventListener('click', function() {
                var iconClass = 'fa-solid ' + av[0];
                if (typeof window._p39setFaAvatar === 'function') {
                    window._p39setFaAvatar(iconClass);
                }
                /* Update selected state */
                iconGrid.querySelectorAll('.p42-icon-opt').forEach(function(o) {
                    o.classList.toggle('selected', o === opt);
                });
                emojiGrid.querySelectorAll('.emoji-opt').forEach(function(o) {
                    o.classList.remove('selected');
                });
            });
            iconGrid.appendChild(opt);
        });
        iconSection.body.appendChild(iconGrid);

        wrapper.appendChild(emojiSection.el);
        wrapper.appendChild(iconSection.el);

        /* Replace the original emoji area */
        emojiArea.parentElement.insertBefore(wrapper, emojiArea);
        emojiArea.style.display = 'none';

        /* Also hide patches41's section if present */
        var p41section = modal.querySelector('.p41-avatar-section');
        if (p41section) p41section.style.display = 'none';

        return true;
    }, 80, 400);

    function _buildCollapsible(title, iconHTML, startOpen) {
        var section = document.createElement('div');
        section.className = 'p42-profile-section';

        var header = document.createElement('div');
        header.className = 'p42-profile-section-header';
        header.innerHTML =
            '<span class="p42-section-title">' + iconHTML + ' ' + title + '</span>'
            + '<i class="fa-solid fa-chevron-down p42-chevron' + (startOpen ? ' open' : '') + '"></i>';

        var body = document.createElement('div');
        body.className = 'p42-profile-section-body' + (startOpen ? ' open' : '');

        header.addEventListener('click', function() {
            var isOpen = body.classList.contains('open');
            body.classList.toggle('open', !isOpen);
            header.querySelector('.p42-chevron').classList.toggle('open', !isOpen);
        });

        section.appendChild(header);
        section.appendChild(body);

        return { el: section, header: header, body: body };
    }

    /* B. Fix sidebar profile display for FA icons */
    _p42waitFor(function() {
        if (typeof window.renderProfileDisplay !== 'function') return false;
        if (window._p42profileFixed) return true;
        window._p42profileFixed = true;

        var _origRender = window.renderProfileDisplay;
        window.renderProfileDisplay = function() {
            var profile = _p42dbG('os_profile', {});
            /* If it's an FA icon, handle it ourselves */
            if (profile.emoji && typeof profile.emoji === 'string' && profile.emoji.indexOf('__fa:') === 0) {
                var iconClass = _p42safeIconClass(profile.emoji.slice(5));
                var bg = profile.bg || profile.avatarBg || '#3b82f6';

                var pd = document.getElementById('profile-display');
                if (pd) {
                    pd.innerHTML = '';
                    var span = document.createElement('span');
                    span.style.cssText = 'width:100%;height:100%;display:flex;align-items:center;justify-content:center;border-radius:14px;background:' + bg + ';';
                    var icon = document.createElement('i');
                    icon.className = iconClass + ' text-xl text-white';
                    icon.setAttribute('aria-hidden', 'true');
                    span.appendChild(icon);
                    pd.appendChild(span);
                }

                var ap = document.getElementById('avatar-preview');
                if (ap) {
                    ap.innerHTML = '';
                    var icon2 = document.createElement('i');
                    icon2.className = iconClass + ' text-4xl text-white';
                    icon2.setAttribute('aria-hidden', 'true');
                    ap.appendChild(icon2);
                    ap.style.background = bg;
                }
                return;
            }
            /* Otherwise use original */
            _origRender.apply(this, arguments);
        };

        /* Re-render to apply fix immediately */
        window.renderProfileDisplay();
        return true;
    });

    /* C. Sync profile selection state when modal opens */
    _p42waitFor(function() {
        if (typeof window.openModal !== 'function') return false;
        if (window._p42modalHooked) return true;
        window._p42modalHooked = true;

        var _origOpen = window.openModal;
        window.openModal = function(id) {
            _origOpen.apply(this, arguments);

            if (id === 'modal-profile') {
                setTimeout(function() {
                    var profile = _p42dbG('os_profile', {});
                    var currentEmoji = profile.emoji || '';

                    /* Sync emoji selection */
                    var emojiGrid = document.querySelector('#p42-profile-sections .p42-emoji-grid');
                    if (emojiGrid) {
                        emojiGrid.querySelectorAll('.emoji-opt').forEach(function(o) {
                            o.classList.toggle('selected', o.textContent === currentEmoji);
                        });
                    }

                    /* Sync icon selection */
                    var iconGrid = document.querySelector('#p42-profile-sections .p42-icon-grid');
                    if (iconGrid) {
                        iconGrid.querySelectorAll('.p42-icon-opt').forEach(function(o) {
                            var iconEl = o.querySelector('i');
                            if (iconEl) {
                                var expected = '__fa:' + iconEl.className.replace(/\s*text-.*$/, '').trim();
                                o.classList.toggle('selected', expected === currentEmoji);
                            }
                        });
                    }
                }, 50);
            }
        };
        return true;
    });

})();


/* ================================================================
   4.  MINDMAP — RESIZE OBSERVER + EDGE FIX
   ================================================================ */
(function _p42_mindmapResize() {

    _p42waitFor(function() {
        var container = document.getElementById('wb-container');
        if (!container) return false;
        if (window._p42mmResizeObserved) return true;
        window._p42mmResizeObserved = true;

        /* Use ResizeObserver to keep SVG sized correctly */
        if (typeof ResizeObserver !== 'undefined') {
            var ro = new ResizeObserver(function(entries) {
                var svg = document.getElementById('wb-mindmap-svg');
                if (!svg) return;
                /* Only resize if mindmap is visible */
                if (svg.style.display === 'none') return;
                var entry = entries[0];
                if (entry) {
                    var w = entry.contentRect.width;
                    var h = entry.contentRect.height;
                    if (w > 0 && h > 0) {
                        svg.setAttribute('width', w);
                        svg.setAttribute('height', h);
                    }
                }
            });
            ro.observe(container);
        }

        /* Also handle window resize as fallback */
        window.addEventListener('resize', function() {
            var svg = document.getElementById('wb-mindmap-svg');
            if (!svg || svg.style.display === 'none') return;
            if (container.clientWidth > 0 && container.clientHeight > 0) {
                svg.setAttribute('width', container.clientWidth);
                svg.setAttribute('height', container.clientHeight);
            }
        });

        return true;
    });

    /* Fix: Re-render mindmap when switching to whiteboard mindmap mode */
    _p42waitFor(function() {
        if (typeof window.wbMmRender !== 'function') return false;
        if (window._p42mmModeHooked) return true;
        window._p42mmModeHooked = true;

        /* Watch for mindmap SVG becoming visible */
        var svg = document.getElementById('wb-mindmap-svg');
        if (svg) {
            var mo = new MutationObserver(function(mutations) {
                mutations.forEach(function(m) {
                    if (m.type === 'attributes' && m.attributeName === 'style') {
                        if (svg.style.display !== 'none') {
                            /* Re-size and re-render when made visible */
                            var con = document.getElementById('wb-container');
                            if (con && con.clientWidth > 0 && con.clientHeight > 0) {
                                svg.setAttribute('width', con.clientWidth);
                                svg.setAttribute('height', con.clientHeight);
                            }
                            window.wbMmRender();
                        }
                    }
                });
            });
            mo.observe(svg, { attributes: true, attributeFilter: ['style'] });
        }

        return true;
    });

})();


/* ================================================================
   5.  QoL — MINOR IMPROVEMENTS
   ================================================================ */
(function _p42_qol() {

    /* A. Settings modal: sync grade system on open */
    _p42waitFor(function() {
        if (typeof window.openModal !== 'function') return false;
        if (window._p42settingsHooked) return true;
        window._p42settingsHooked = true;

        /* We already hooked openModal in the profile section,
           so just add logic to the existing hook */
        var _prevOpen = window.openModal;
        window.openModal = function(id) {
            _prevOpen.apply(this, arguments);

            if (id === 'modal-settings') {
                /* Sync grade system selection */
                var container = document.getElementById('p42-grade-options');
                if (container) {
                    var current = window._p42getGradeSystem ? window._p42getGradeSystem() : 'twenty';
                    container.querySelectorAll('.p42-grade-system-option').forEach(function(opt) {
                        var radio = opt.querySelector('input[type="radio"]');
                        if (radio) {
                            var isActive = radio.value === current;
                            opt.classList.toggle('active', isActive);
                            radio.checked = isActive;
                        }
                    });
                }
            }
        };
        return true;
    });

    /* B. Auto-focus on subject name when adding subject */
    _p42waitFor(function() {
        var inp = document.getElementById('subject-name');
        if (!inp) return false;
        if (inp.dataset.p42focus) return true;
        inp.dataset.p42focus = '1';

        /* Watch for modal becoming visible */
        var modal = document.getElementById('modal-add-subject');
        if (modal) {
            new MutationObserver(function() {
                if (!modal.classList.contains('hidden')) {
                    setTimeout(function() { inp.focus(); }, 50);
                }
            }).observe(modal, { attributes: true, attributeFilter: ['class'] });
        }
        return true;
    });

    /* C. Auto-focus on test score when adding test */
    _p42waitFor(function() {
        var inp = document.getElementById('test-score');
        if (!inp) return false;
        if (inp.dataset.p42focus) return true;
        inp.dataset.p42focus = '1';

        var modal = document.getElementById('modal-add-test');
        if (modal) {
            new MutationObserver(function() {
                if (!modal.classList.contains('hidden')) {
                    setTimeout(function() { inp.focus(); }, 50);
                }
            }).observe(modal, { attributes: true, attributeFilter: ['class'] });
        }
        return true;
    });

})();


/* ================================================================
   INIT
   ================================================================ */
console.log('[patches42] loaded — grade system config, unified block picker, profile dropdowns, mindmap resize, QoL');
})();

(() => {
/* ================================================================
   StudentOS — settings-profile-routines.js
   1.  Settings inline profile — keep the settings-embedded profile
       editor in sync with profile state (avatar, emoji, name).
       Also inject collapsible Emoji + Icon sections (matching
       patches42's profile modal upgrade).
   2.  Font Awesome brands preload — ensure FA webfont files are
       fetched early so brand icons render on first paint.
   ================================================================ */

(function _p43_init() {

    /* ── Helpers ────────────────────────────────────────── */
    function _p43dbG(key, fallback) {
        try {
            var v = localStorage.getItem(key);
            return v ? JSON.parse(v) : fallback;
        } catch (_) { return fallback; }
    }

    function _p43safeIconClass(raw) {
        return (raw || '').replace(/[^a-zA-Z0-9\- ]/g, '');
    }

    /* Poll until a condition is met (like patches42's _p42waitFor) */
    function _p43waitFor(fn, interval, maxWait) {
        interval = interval || 80;
        maxWait  = maxWait  || 5000;
        var elapsed = 0;
        var id = setInterval(function() {
            elapsed += interval;
            if (fn() || elapsed >= maxWait) clearInterval(id);
        }, interval);
    }

    /* Collapsible section builder (same UX as patches42) */
    function _p43buildCollapsible(title, iconHTML, startOpen) {
        var section = document.createElement('div');
        section.className = 'p42-profile-section';

        var header = document.createElement('div');
        header.className = 'p42-profile-section-header';
        header.innerHTML =
            '<span class="p42-section-title">' + iconHTML + ' ' + title + '</span>'
            + '<i class="fa-solid fa-chevron-down p42-chevron' + (startOpen ? ' open' : '') + '"></i>';

        var body = document.createElement('div');
        body.className = 'p42-profile-section-body' + (startOpen ? ' open' : '');

        header.addEventListener('click', function() {
            var isOpen = body.classList.contains('open');
            body.classList.toggle('open', !isOpen);
            header.querySelector('.p42-chevron').classList.toggle('open', !isOpen);
        });

        section.appendChild(header);
        section.appendChild(body);
        return { el: section, header: header, body: body };
    }

    /* Same emoji + icon data as patches42 */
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

    var EMOJIS = [
        '🎓', '📚', '🧑‍💻', '✏️',
        '🦊', '🐱', '🐼', '🦁',
        '🌟', '🚀', '🎯', '💡',
        '🎮', '🔥', '⚡', '🧠',
        '🎸', '🌈', '🦋', '🌺',
        '🐉', '🦄', '🏆', '🎨',
        '🧩', '🎭', '🌙', '☀️',
        '🍀', '🦅', '🐬', '🌵',
    ];

    /* ================================================================
       1A.  INJECT COLLAPSIBLE EMOJI + ICON SECTIONS IN SETTINGS
       ================================================================ */

    _p43waitFor(function() {
        var settingsGrid = document.getElementById('settings-emoji-grid');
        if (!settingsGrid) return false;
        if (document.getElementById('p43-settings-profile-sections')) return true;

        var profile = _p43dbG('os_profile', {});
        var currentEmoji = profile.emoji || '';

        var wrapper = document.createElement('div');
        wrapper.id = 'p43-settings-profile-sections';

        /* -- Emoji section -- */
        var emojiSection = _p43buildCollapsible('Emojis', '<i class="fa-solid fa-face-smile" style="font-size:.7rem;"></i>', true);
        var emojiGrid = document.createElement('div');
        emojiGrid.className = 'p42-emoji-grid';

        EMOJIS.forEach(function(em) {
            var opt = document.createElement('div');
            opt.className = 'emoji-opt' + (currentEmoji === em ? ' selected' : '');
            opt.textContent = em;
            opt.addEventListener('click', function() {
                if (typeof window.setProfileEmoji === 'function') {
                    window.setProfileEmoji(em);
                }
                emojiGrid.querySelectorAll('.emoji-opt').forEach(function(o) {
                    o.classList.toggle('selected', o.textContent === em);
                });
                iconGrid.querySelectorAll('.p42-icon-opt').forEach(function(o) {
                    o.classList.remove('selected');
                });
            });
            emojiGrid.appendChild(opt);
        });
        emojiSection.body.appendChild(emojiGrid);

        /* -- Icon section -- */
        var iconSection = _p43buildCollapsible('Icons', '<i class="fa-solid fa-icons" style="font-size:.7rem;"></i>', false);
        var iconGrid = document.createElement('div');
        iconGrid.className = 'p42-icon-grid';

        FA_AVATARS.forEach(function(av) {
            var opt = document.createElement('button');
            opt.className = 'p42-icon-opt' + (currentEmoji === '__fa:fa-solid ' + av[0] ? ' selected' : '');
            opt.title = av[1];
            opt.type = 'button';
            opt.innerHTML = '<i class="fa-solid ' + av[0] + '"></i>';
            opt.addEventListener('click', function() {
                var iconClass = 'fa-solid ' + av[0];
                if (typeof window._p39setFaAvatar === 'function') {
                    window._p39setFaAvatar(iconClass);
                }
                iconGrid.querySelectorAll('.p42-icon-opt').forEach(function(o) {
                    o.classList.toggle('selected', o === opt);
                });
                emojiGrid.querySelectorAll('.emoji-opt').forEach(function(o) {
                    o.classList.remove('selected');
                });
            });
            iconGrid.appendChild(opt);
        });
        iconSection.body.appendChild(iconGrid);

        wrapper.appendChild(emojiSection.el);
        wrapper.appendChild(iconSection.el);

        /* Replace the plain emoji grid with the enhanced version */
        settingsGrid.parentNode.insertBefore(wrapper, settingsGrid);
        settingsGrid.style.display = 'none';

        return true;
    }, 80, 5000);

    /* ================================================================
       1B.  SETTINGS INLINE PROFILE SYNC
       ================================================================ */

    /*
     * Whenever the settings modal opens, sync the inline profile
     * editor to match the current profile data (avatar preview,
     * selected emoji, name input).
     */
    _p43waitFor(function() {
        if (typeof window.openModal !== 'function') return false;
        if (window._p43modalHooked) return true;
        window._p43modalHooked = true;

        var _origOpen = window.openModal;
        window.openModal = function(id) {
            _origOpen.apply(this, arguments);
            if (id === 'modal-settings') {
                _p43syncSettingsProfile();
            }
        };
        return true;
    });

    /* Sync the inline profile editor inside settings */
    function _p43syncSettingsProfile() {
        var profile = _p43dbG('os_profile', { type: 'emoji', emoji: '🎓', bg: '#3b82f6' });
        var name    = _p43dbG('os_name', '');

        /* Name input */
        var nameInp = document.getElementById('student-name-input');
        if (nameInp && name) nameInp.value = name;

        /* Avatar preview */
        var ap = document.getElementById('settings-avatar-preview');
        if (ap) {
            var emoji = profile.emoji || '🎓';
            var bg    = profile.bg || profile.avatarBg || '#3b82f6';

            if (profile.type === 'image' && profile.img) {
                var img = document.createElement('img');
                img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:16px;';
                img.alt = '';
                /* Only allow safe image data: URIs and https: URLs */
                var imgSrc = String(profile.img || '');
                var safeDataUri = /^data:image\/(png|jpeg|jpg|gif|webp|bmp)(;base64)?,/.test(imgSrc);
                if (safeDataUri || imgSrc.indexOf('https://') === 0) {
                    img.src = imgSrc;
                }
                ap.innerHTML = '';
                ap.appendChild(img);
                ap.style.background = '';
            } else if (typeof emoji === 'string' && emoji.indexOf('__fa:') === 0) {
                var iconClass = _p43safeIconClass(emoji.slice(5));
                ap.innerHTML = '';
                var icon = document.createElement('i');
                icon.className = iconClass + ' text-2xl text-white';
                icon.setAttribute('aria-hidden', 'true');
                ap.appendChild(icon);
                ap.style.background = bg;
            } else {
                ap.textContent = emoji;
                ap.style.background = bg;
                ap.style.fontSize = '1.6rem';
            }
        }

        /* Highlight selected emoji/icon in settings sections */
        var wrapper = document.getElementById('p43-settings-profile-sections');
        if (wrapper) {
            var currentEmoji = profile.emoji || '🎓';
            wrapper.querySelectorAll('.emoji-opt').forEach(function(opt) {
                opt.classList.toggle('selected', opt.textContent.trim() === currentEmoji);
            });
            wrapper.querySelectorAll('.p42-icon-opt').forEach(function(opt) {
                var iEl = opt.querySelector('i');
                if (iEl) {
                    var cls = iEl.className.replace(/\s*text-.*$/, '').trim();
                    opt.classList.toggle('selected', currentEmoji === '__fa:' + cls);
                }
            });
        }
    }

    /* Also update settings avatar when profile changes */
    _p43waitFor(function() {
        if (typeof window.renderProfileDisplay !== 'function') return false;
        if (window._p43renderHooked) return true;
        window._p43renderHooked = true;

        var _origRender = window.renderProfileDisplay;
        window.renderProfileDisplay = function() {
            _origRender.apply(this, arguments);
            /* Also update the settings inline avatar */
            _p43syncSettingsProfile();
        };
        return true;
    });

    /* ================================================================
       2.  FONT AWESOME BRANDS — EARLY WEBFONT FETCH
       ================================================================ */

    /*
     * Font Awesome loads webfonts lazily — the CSS is fetched first,
     * then the browser downloads the .woff2 files only when an icon
     * is first painted.  Pre-fetching the brands font file ensures
     * fa-brands icons render on first paint without a blank flash.
     *
     * We do this by creating a hidden element with fa-brands class,
     * which forces the browser to request the brands webfont early.
     */
    (function _prefetchFaBrands() {
        var probe = document.createElement('i');
        probe.className = 'fa-brands fa-font-awesome';
        probe.setAttribute('aria-hidden', 'true');
        probe.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;opacity:0;';
        document.body.appendChild(probe);
        /* Remove after fonts have had time to load */
        setTimeout(function() {
            if (probe.parentNode) probe.parentNode.removeChild(probe);
        }, 5000);
    })();

    /* ================================================================
       3.  WORKSHEET — ADD .p43-has-height CLASS FOR RESIZED BLOCKS
       ================================================================ */

    /*
     * worksheet-whiteboard.js sets el.style.minHeight on resized blocks.
     * We observe the board and tag blocks that have a custom height
     * with .p43-has-height so CSS can apply overflow:hidden.
     */
    _p43waitFor(function() {
        var board = document.getElementById('p19-ws-board');
        if (!board) return false;
        if (window._p43heightObsDone) return true;
        window._p43heightObsDone = true;

        function _tagResizedBlocks() {
            board.querySelectorAll('.p19-ws-block').forEach(function(block) {
                block.classList.toggle('p43-has-height', !!block.style.minHeight);
            });
        }

        var obs = new MutationObserver(_tagResizedBlocks);
        obs.observe(board, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
        _tagResizedBlocks();
        return true;
    }, 200, 10000);

    /* ================================================================
       4.  SETTINGS NAME → PROFILE NAME SYNC
       ================================================================ */

    _p43waitFor(function() {
        var inp = document.getElementById('student-name-input');
        if (!inp) return false;
        if (window._p43nameSyncDone) return true;
        window._p43nameSyncDone = true;

        inp.addEventListener('input', function() {
            var pi = document.getElementById('profile-name-input');
            if (pi) pi.value = inp.value;
        });
        return true;
    });

    console.log('[patches43] loaded — settings profile sync, FA brands preload');
})();
})();

(() => {
/* ================================================================
   StudentOS — settings-profile-routines.js
   1.  Worksheet picker deduplication — remove legacy p27/p28
       block-type sections whenever the unified p42 section is
       present so each block type only appears once.
   2.  "Custom Formula" rename — the Formula block type in the
       worksheet picker is labelled "Custom Formula", and the
       Formula Sheets view heading / nav tooltip are updated.
   3.  Deck overview hard & starred — always show both counts on
       every deck card (even when the counts are zero).
   4.  Notes per-letter font — preserve the editor selection when
       a toolbar font button is clicked so the font applies to the
       selected characters rather than the whole note.
   ================================================================ */

(function _p44_init() {

    /* ── tiny helpers ───────────────────────────────────────── */
    function _p44waitFor(fn, interval, maxWait) {
        interval = interval || 80;
        maxWait  = maxWait  || 6000;
        var elapsed = 0;
        var id = setInterval(function () {
            elapsed += interval;
            if (fn() || elapsed >= maxWait) clearInterval(id);
        }, interval);
    }

    /* ================================================================
       1.  WORKSHEET PICKER DEDUPLICATION
           patches27 adds #p27-picker-sec (6 block types)
           patches28 adds #p28-new-types-sec (2 block types)
           patches42 adds #p42-picker-sec (all 8 types unified)
           → whenever p42's section is in the sheet, remove the older
             partial sections so each type only appears once.
       ================================================================ */

    function _p44cleanPicker() {
        var sheet = document.getElementById('p19-ws-picker-sheet');
        if (!sheet) return false;

        /* Watch for future mutations (p28 injects at 240 ms) */
        if (!sheet._p44observed) {
            sheet._p44observed = true;
            var mo = new MutationObserver(function () {
                _p44removeLegacySections(sheet);
            });
            mo.observe(sheet, { childList: true, subtree: false });
        }

        _p44removeLegacySections(sheet);
        return true;
    }

    function _p44removeLegacySections(sheet) {
        if (!sheet.querySelector('#p42-picker-sec')) return;
        var legacy = ['#p27-picker-sec', '#p28-new-types-sec'];
        legacy.forEach(function (sel) {
            var el = sheet.querySelector(sel);
            if (el) el.remove();
        });
    }

    /* Patch p19_wbOpenPicker once it exists */
    _p44waitFor(function () {
        if (typeof window.p19_wbOpenPicker !== 'function') return false;
        if (window._p44pickerDone) return true;
        window._p44pickerDone = true;

        var _orig = window.p19_wbOpenPicker;
        window.p19_wbOpenPicker = function () {
            _orig.apply(this, arguments);
            /* Run after all patch timeouts (longest is p28 at ~240 ms) */
            setTimeout(_p44cleanPicker, 350);
        };
        return true;
    });

    /* ================================================================
       2.  "CUSTOM FORMULA" RENAME
           a) Worksheet block-type button: patch _p42addBlock /
              p42-picker-sec to show "Custom Formula" instead of
              "Formula".
           b) Formula Sheets nav tooltip → "Custom Formula".
           c) Formula Sheets view h1 → "Custom Formula".
       ================================================================ */

    /* Rename the "Formula" button label inside the p42 picker section */
    function _p44renameFormulaBtn(sheet) {
        var sec = sheet && sheet.querySelector('#p42-picker-sec');
        if (!sec) return;
        sec.querySelectorAll('.p19-picker-type-btn').forEach(function (btn) {
            if (btn.textContent.trim() === 'Formula') {
                /* Keep the icon, replace just the text node */
                var icon = btn.querySelector('i');
                btn.textContent = 'Custom Formula';
                if (icon) btn.insertBefore(icon, btn.firstChild);
            }
        });
    }

    /* Also rename p27's button (in case p42 section hasn't loaded yet) */
    function _p44renameAllFormulaBtns() {
        document.querySelectorAll('.p19-picker-type-btn').forEach(function (btn) {
            if (btn.textContent.trim() === 'Formula') {
                var icon = btn.querySelector('i');
                btn.textContent = 'Custom Formula';
                if (icon) btn.insertBefore(icon, btn.firstChild);
            }
        });
    }

    /* Patch picker to rename on each open */
    _p44waitFor(function () {
        if (typeof window.p19_wbOpenPicker !== 'function') return false;
        if (window._p44formulaRenameDone) return true;
        window._p44formulaRenameDone = true;

        var _origPicker = window.p19_wbOpenPicker;
        window.p19_wbOpenPicker = function () {
            _origPicker.apply(this, arguments);
            setTimeout(function () {
                var sheet = document.getElementById('p19-ws-picker-sheet');
                _p44renameFormulaBtn(sheet);
                _p44renameAllFormulaBtns();
            }, 360);
        };
        return true;
    });

    /* Nav tooltip */
    _p44waitFor(function () {
        var btn = document.getElementById('btn-formulas');
        if (!btn) return false;
        if (btn.dataset.tooltip !== 'Formulas') return true; /* already patched */
        btn.dataset.tooltip = 'Custom Formula';
        return true;
    });

    /* View h1 */
    _p44waitFor(function () {
        var view = document.getElementById('view-formulas');
        if (!view) return false;
        var h1 = view.querySelector('h1');
        if (!h1) return false;
        h1.innerHTML = 'Custom <span>Formula</span>';
        return true;
    });

    /* ================================================================
       3.  DECK OVERVIEW — ALWAYS SHOW HARD & STARRED COUNTS
           Patch window.deckCard so both counters always render,
           even when their values are zero.
       ================================================================ */

    _p44waitFor(function () {
        if (typeof window.deckCard !== 'function') return false;
        if (window._p44deckCardDone) return true;
        window._p44deckCardDone = true;

        window.deckCard = function (d) {
            var count        = (d.cards || []).length;
            var cardStats    = (typeof window.cardStats !== 'undefined') ? window.cardStats : {};
            var hardCount    = (d.cards || []).filter(function (c) {
                return (cardStats[d.id + '_' + c.id] || 0) > 0;
            }).length;
            var starredCount = (d.cards || []).filter(function (c) {
                return c.starred;
            }).length;

            var hardSpan    = '<span class="' + (hardCount    > 0 ? 'text-red-400'    : 'p44-muted') + '">'
                            + hardCount + ' hard</span>';
            var starSpan    = '<span class="' + (starredCount > 0 ? 'text-yellow-400' : 'p44-muted') + '">'
                            + '<i class="fa-solid fa-star" style="font-size:.55rem"></i> '
                            + starredCount + ' starred</span>';

            var deckName = d.name.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

            return '<div class="min-card p-4 hover-effect cursor-pointer" onclick="openDeck(' + d.id + ')">'
                + '<div class="flex justify-between items-start mb-3">'
                + '<div class="text-2xl">' + (d.emoji || '📖') + '</div>'
                + '<button onclick="event.stopPropagation();deleteDeck(' + d.id + ')" class="text-[var(--text-muted)] hover:text-red-400 transition text-xs">\u00d7</button>'
                + '</div>'
                + '<h3 class="font-semibold text-sm mb-1 truncate">' + d.name + '</h3>'
                + '<div class="text-xs text-[var(--text-muted)]">'
                + count + ' card' + (count !== 1 ? 's' : '')
                + ' · ' + hardSpan
                + ' · ' + starSpan
                + '</div>'
                + '<button onclick="event.stopPropagation();p4OpenImport(' + d.id + ',\'' + deckName + '\')"'
                + ' style="margin-top:8px;width:100%;display:flex;align-items:center;justify-content:center;gap:5px;padding:5px 0;border-radius:8px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);color:var(--text-muted);font-size:.68rem;font-weight:700;cursor:pointer;"'
                + ' onmouseenter="this.style.background=\'rgba(255,255,255,.1)\';this.style.color=\'var(--text-main)\'"'
                + ' onmouseleave="this.style.background=\'rgba(255,255,255,.05)\';this.style.color=\'var(--text-muted)\'">'
                + '<i class="fa-solid fa-file-import"></i> Import</button>'
                + '</div>';
        };

        /* Re-render decks immediately so the new format takes effect */
        if (typeof window.renderDecks === 'function') window.renderDecks();

        return true;
    });

    /* ================================================================
       4.  NOTES PER-LETTER FONT — PRESERVE SELECTION
           When a toolbar font button is clicked, the editor may lose
           focus (mousedown blur). Save the selection on mousedown so
           setNoteFont can restore and apply it to just the selected
           characters.
       ================================================================ */

    var _p44savedRange = null;

    /* Save selection when the editor loses focus */
    _p44waitFor(function () {
        var editor = document.getElementById('note-editor');
        if (!editor) return false;
        if (editor._p44blurWired) return true;
        editor._p44blurWired = true;

        editor.addEventListener('mouseup', function () {
            var sel = window.getSelection();
            if (sel && sel.rangeCount > 0) {
                _p44savedRange = sel.getRangeAt(0).cloneRange();
            }
        });

        editor.addEventListener('keyup', function () {
            var sel = window.getSelection();
            if (sel && sel.rangeCount > 0) {
                _p44savedRange = sel.getRangeAt(0).cloneRange();
            }
        });

        return true;
    });

    /* Patch setNoteFont to restore the saved range before applying */
    _p44waitFor(function () {
        if (typeof window.setNoteFont !== 'function') return false;
        if (window._p44fontDone) return true;
        window._p44fontDone = true;

        var _origSetFont = window.setNoteFont;
        window.setNoteFont = function (font, cls, silent) {
            var editor = document.getElementById('note-editor');

            /* If there is a saved non-collapsed range, restore it so the
               font applies to just the selected characters */
            if (!silent && _p44savedRange && editor && !_p44savedRange.collapsed) {
                try {
                    editor.focus();
                    var sel = window.getSelection();
                    sel.removeAllRanges();
                    sel.addRange(_p44savedRange);
                } catch (e) { /* Range restoration can fail if DOM changed since save; fall through to original behaviour */ }
            }

            _origSetFont.apply(this, arguments);
        };

        return true;
    });

    console.log('[patches44] loaded — picker dedup, Custom Formula rename, deck stats, notes font fix');

}());
})();

(() => {
/* ================================================================
   StudentOS — settings-profile-routines.js
   1.  Profile FA icon — fix immediate rendering on page load.
       Wraps window.renderProfileDisplay so FA-icon profiles (stored
       with the __fa: prefix) render as an icon element instead of
       raw text, with no startup delay.
   2.  Mindmap double-click edit — debounce the single-click
       re-render so the dblclick event fires on a live DOM node.
   3.  Settings profile layout — ensure the collapsible profile
       sections injected by patches43 match the profile modal
       layout (padding, upload button, avatar sync for FA icons).
   ================================================================ */

(function _p45_init() {

    /* ── helpers ────────────────────────────────────────────── */
    function _p45dbG(key, fallback) {
        try {
            var v = localStorage.getItem(key);
            return v ? JSON.parse(v) : fallback;
        } catch (_) { return fallback; }
    }

    function _p45safeIconClass(raw) {
        return (raw || '').replace(/[^a-zA-Z0-9\- ]/g, '');
    }

    function _p45waitFor(fn, interval, maxWait) {
        interval = interval || 80;
        maxWait  = maxWait  || 8000;
        var elapsed = 0;
        (function _try() {
            if (fn()) return;
            elapsed += interval;
            if (elapsed < maxWait) setTimeout(_try, interval);
        })();
    }

    /* ================================================================
       1.  FIX PROFILE FA-ICON RENDERING
           renderProfileDisplay() in script.js doesn't handle the
           __fa: prefix, so FA-icon profiles show as raw text until
           patches39's 800 ms timeout fires.
           Fix: wrap window.renderProfileDisplay so __fa: profiles are
           rendered immediately, then re-call it once on load.
       ================================================================ */

    _p45waitFor(function() {
        if (typeof window.renderProfileDisplay !== 'function') return false;
        if (window._p45profileFixed) return true;
        window._p45profileFixed = true;

        var _orig = window.renderProfileDisplay;

        window.renderProfileDisplay = function() {
            var profile = _p45dbG('os_profile', {});
            var emo     = typeof profile.emoji === 'string' ? profile.emoji : '';

            if (emo.indexOf('__fa:') === 0) {
                /* FA icon profile — render icon elements directly */
                var iconClass = _p45safeIconClass(emo.slice(5));
                var bg = profile.bg || profile.avatarBg || '#3b82f6';

                /* Sidebar profile button */
                var pd = document.getElementById('profile-display');
                if (pd) {
                    pd.innerHTML = '';
                    var span = document.createElement('span');
                    span.style.cssText = 'width:100%;height:100%;display:flex;align-items:center;' +
                        'justify-content:center;border-radius:14px;background:' + bg + ';';
                    var icon1 = document.createElement('i');
                    icon1.className = iconClass + ' text-xl text-white';
                    icon1.setAttribute('aria-hidden', 'true');
                    span.appendChild(icon1);
                    pd.appendChild(span);
                }

                /* Profile modal avatar preview */
                var ap = document.getElementById('avatar-preview');
                if (ap) {
                    ap.innerHTML = '';
                    var icon2 = document.createElement('i');
                    icon2.className = iconClass + ' text-4xl text-white';
                    icon2.setAttribute('aria-hidden', 'true');
                    ap.appendChild(icon2);
                    ap.style.background = bg;
                    ap.style.fontSize   = '';
                }

                /* Settings avatar preview */
                var sap = document.getElementById('settings-avatar-preview');
                if (sap) {
                    sap.innerHTML = '';
                    var icon3 = document.createElement('i');
                    icon3.className = iconClass + ' text-3xl text-white';
                    icon3.setAttribute('aria-hidden', 'true');
                    sap.appendChild(icon3);
                    sap.style.background = bg;
                    sap.style.fontSize   = '';
                }
                return;
            }

            /* Not an FA icon — use the original renderer, then also
               mirror the result to the settings avatar */
            _orig.apply(this, arguments);

            /* Mirror updated emoji/image to settings avatar */
            var sap2 = document.getElementById('settings-avatar-preview');
            if (sap2) {
                if (profile.type === 'image' && profile.img) {
                    var imgSrc    = String(profile.img);
                    var safeData  = /^data:image\/(png|jpe?g|gif|webp|bmp);base64,[A-Za-z0-9+/]+=*$/.test(imgSrc);
                    var safeHttps = imgSrc.indexOf('https://') === 0;
                    if (safeData || safeHttps) {
                        sap2.innerHTML = '';
                        var simg = document.createElement('img');
                        simg.src   = imgSrc;
                        simg.alt   = '';
                        simg.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:16px;';
                        sap2.appendChild(simg);
                        sap2.style.background = '';
                        sap2.style.fontSize   = '';
                    }
                } else {
                    sap2.textContent      = profile.emoji || '🎓';
                    sap2.style.background = profile.bg || '#3b82f6';
                    sap2.style.fontSize   = '1.6rem';
                }
            }
        };

        /* Apply the fix immediately so the navbar icon is correct */
        window.renderProfileDisplay();
        return true;
    });

    /* ================================================================
       2.  MINDMAP DOUBLE-CLICK EDIT — DEBOUNCE CLICK RE-RENDER
           patches41 replaced wbMmRender and calls wbMmRender() on
           every single click, which destroys and rebuilds the SVG.
           The dblclick event therefore fires on a detached <g> and
           window._p32openEditNode is never called.
           Fix: wrap wbMmRender to produce a version where node clicks
           wait 220 ms before re-rendering, giving dblclick time to
           cancel the pending re-render and open the edit modal.
       ================================================================ */

    _p45waitFor(function() {
        if (typeof window.wbMmRender !== 'function') return false;
        if (window._p45mmFixed) return true;
        window._p45mmFixed = true;

        var _mmSave    = window.wbMmSave;
        var _mmAddNode = typeof window.wbMmAddNode === 'function' ? window.wbMmAddNode : null;

        /* Constants used inside wbMmRender */
        var DRAG_THRESHOLD   = 4;   /* px before a move is counted as a drag */
        var CLICK_DEBOUNCE   = 220; /* ms to wait before a single-click re-renders,
                                       giving dblclick time to cancel it */

        window.wbMmRender = function() {
            var svg = document.getElementById('wb-mindmap-svg');
            if (!svg) return;

            svg.innerHTML = '';

            /* Size SVG to container */
            var con = document.getElementById('wb-container');
            if (con && con.clientWidth > 0 && con.clientHeight > 0) {
                svg.setAttribute('width',  con.clientWidth);
                svg.setAttribute('height', con.clientHeight);
            }

            var nodes      = window.wbMindMapNodes || [];
            var edges      = window.wbMindMapEdges || [];
            var selectedId = window.wbMindMapSelected;

            /* Draw edges first */
            edges.forEach(function(edge) {
                var from = nodes.find(function(n) { return n.id === edge.from; });
                var to   = nodes.find(function(n) { return n.id === edge.to;   });
                if (!from || !to) return;
                var line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                line.setAttribute('x1', from.x);
                line.setAttribute('y1', from.y);
                line.setAttribute('x2', to.x);
                line.setAttribute('y2', to.y);
                line.setAttribute('stroke', 'rgba(255,255,255,0.3)');
                line.setAttribute('stroke-width', '2');
                svg.appendChild(line);
            });

            /* Draw nodes */
            nodes.forEach(function(node) {
                var isSelected = (node.id === selectedId);
                var g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
                g.setAttribute('transform', 'translate(' + node.x + ',' + node.y + ')');
                g.style.cursor = 'pointer';

                var w    = Math.max(80, (node.text || '').length * 8 + 24);
                var rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
                rect.setAttribute('x',            -(w / 2));
                rect.setAttribute('y',            '-18');
                rect.setAttribute('width',         w);
                rect.setAttribute('height',       '36');
                rect.setAttribute('rx',           '10');
                rect.setAttribute('fill',          node.color || '#3b82f6');
                rect.setAttribute('stroke',        isSelected ? '#fff' : 'none');
                rect.setAttribute('stroke-width',  isSelected ? '2' : '0');

                var text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
                text.setAttribute('text-anchor',      'middle');
                text.setAttribute('dominant-baseline', 'middle');
                text.setAttribute('fill',             '#fff');
                text.setAttribute('font-size',        '13');
                text.setAttribute('font-family',      'Inter, sans-serif');
                text.textContent = node.text || '';

                g.appendChild(rect);
                g.appendChild(text);

                /* ── Per-node event handling ──────────────────────── */
                (function(n) {
                    var _isDragging = false;
                    var _didMove    = false;
                    var _dsx = 0, _dsy = 0, _nsx = 0, _nsy = 0;

                    /* Debounce token: cancel single-click re-render when
                       dblclick fires on the same node. */
                    var _clickTimer = null;

                    g.addEventListener('pointerdown', function(e) {
                        e.stopPropagation();
                        _isDragging = true;
                        _didMove    = false;
                        _dsx = e.clientX; _dsy = e.clientY;
                        _nsx = n.x;       _nsy = n.y;
                        g.setPointerCapture(e.pointerId);
                    });

                    g.addEventListener('pointermove', function(e) {
                        if (!_isDragging) return;
                        var dx = e.clientX - _dsx;
                        var dy = e.clientY - _dsy;
                        if (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD) {
                            _didMove = true;
                        }
                        n.x = _nsx + dx;
                        n.y = _nsy + dy;
                        g.setAttribute('transform', 'translate(' + n.x + ',' + n.y + ')');
                        _updateEdges(svg, nodes, edges);
                    });

                    g.addEventListener('pointerup', function() {
                        if (_isDragging) {
                            _isDragging = false;
                            if (_didMove && _mmSave) _mmSave();
                        }
                    });

                    g.addEventListener('click', function(e) {
                        e.stopPropagation();
                        if (_didMove) { _didMove = false; return; }
                        /* Defer re-render by CLICK_DEBOUNCE ms so a following
                           dblclick can cancel it before the DOM is rebuilt. */
                        clearTimeout(_clickTimer);
                        var nid = n.id;
                        _clickTimer = setTimeout(function() {
                            window.wbMindMapSelected =
                                (window.wbMindMapSelected === nid) ? null : nid;
                            window.wbMmRender();
                        }, CLICK_DEBOUNCE);
                    });

                    g.addEventListener('dblclick', function(e) {
                        e.stopPropagation();
                        /* Cancel the pending single-click re-render so the
                           edit modal opens on the current DOM node. */
                        clearTimeout(_clickTimer);
                        if (typeof window._p32openEditNode === 'function') {
                            window._p32openEditNode(n.id);
                        }
                    });

                    g.addEventListener('contextmenu', function(e) {
                        e.preventDefault();
                        e.stopPropagation();
                        clearTimeout(_clickTimer);
                        if (typeof window._p32showMmCtx === 'function') {
                            window._p32showMmCtx(n.id, e.clientX, e.clientY);
                        }
                    });
                })(node);

                svg.appendChild(g);
            });

            /* Click on empty SVG area to add a node */
            svg.onclick = function(e) {
                if (e.target === svg) {
                    var r = svg.getBoundingClientRect();
                    if (_mmAddNode) _mmAddNode(e.clientX - r.left, e.clientY - r.top);
                }
            };
        };

        /* Edge-position helper (unchanged from patches41) */
        function _updateEdges(svg, nodes, edges) {
            var lines    = svg.querySelectorAll('line');
            var lineIdx  = 0;
            edges.forEach(function(edge) {
                var from = nodes.find(function(n) { return n.id === edge.from; });
                var to   = nodes.find(function(n) { return n.id === edge.to;   });
                if (!from || !to) return;
                if (lineIdx < lines.length) {
                    lines[lineIdx].setAttribute('x1', from.x);
                    lines[lineIdx].setAttribute('y1', from.y);
                    lines[lineIdx].setAttribute('x2', to.x);
                    lines[lineIdx].setAttribute('y2', to.y);
                }
                lineIdx++;
            });
        }

        console.log('[patches45] mindmap render replaced — dblclick edit fixed');
        return true;
    });

    /* ================================================================
       3.  SETTINGS PROFILE — UPLOAD BUTTON + LAYOUT
           patches43 already injects collapsible emoji/icon sections
           into the settings modal, but the Upload Photo button is
           missing from that context and the avatar sync for FA icons
           relies on renderProfileDisplay being on window (now fixed).
           Here we ensure:
           a) An "Upload Photo" button appears below the sections.
           b) The settings avatar preview is synced when the settings
              modal opens (handles FA icons correctly).
       ================================================================ */

    /* a) Ensure Upload Photo button exists inside settings profile */
    _p45waitFor(function() {
        var wrapper = document.getElementById('p43-settings-profile-sections');
        if (!wrapper) return false;
        if (wrapper.querySelector('.p45-upload-btn')) return true;

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'p45-upload-btn';
        btn.innerHTML = '<i class="ph-bold ph-upload"></i> Upload Photo';
        btn.addEventListener('click', function() {
            var inp = document.getElementById('profile-img-input');
            if (inp) inp.click();
        });
        wrapper.appendChild(btn);
        return true;
    });

    /* b) Sync settings avatar on modal open */
    _p45waitFor(function() {
        if (typeof window.openModal !== 'function') return false;
        if (window._p45modalHooked) return true;
        window._p45modalHooked = true;

        var _prevOpen = window.openModal;
        window.openModal = function(id) {
            _prevOpen.apply(this, arguments);
            if (id === 'modal-settings') {
                /* Re-render so settings avatar picks up the current
                   profile state (including FA icons). */
                if (typeof window.renderProfileDisplay === 'function') {
                    window.renderProfileDisplay();
                }
            }
        };
        return true;
    });

})();

console.log('[patches45] loaded — profile FA icon, mindmap dblclick, settings profile');
})();

(() => {
/* ================================================================
   StudentOS — settings-profile-routines.js
   1.  General section injected into Settings modal:
       • Startup tab preference  (os_startup_tab)
       • Show completed tasks    (os_task_show_done)
   2.  Focus Timer section expanded:
       • Short-break duration    (os_pomo_times.short)
       • Long-break duration     (os_pomo_times.long)
       • Auto-break toggle       (os_pomo_autobreak)
   3.  Widgets & Whiteboard section injected into Settings modal:
       • All widget visibility toggles (synced with modal-widgets)
       • Whiteboard default background (os_wb_default_bg)
       • Whiteboard grid on by default (os_wb_grid_default)
   4.  Startup-tab applied after initApp() completes.
   5.  wbNewBoard() hooked to apply default background.
   6.  All new settings use DB.get / DB.set for cloud sync.
   ================================================================ */

(function _p46_init() {
    'use strict';

    /* ── tiny helpers ─────────────────────────────────────────── */
    function _wait(fn, interval, maxWait) {
        interval = interval || 80;
        maxWait  = maxWait  || 8000;
        var elapsed = 0;
        (function _try() {
            if (fn()) return;
            elapsed += interval;
            if (elapsed < maxWait) setTimeout(_try, interval);
        })();
    }

    function _db(key, def) {
        return (typeof DB !== 'undefined' && DB && typeof DB.get === 'function')
            ? DB.get(key, def) : def;
    }

    function _dbSet(key, val) {
        if (typeof DB !== 'undefined' && DB && typeof DB.set === 'function') {
            DB.set(key, val);
        } else {
            try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
        }
    }

    /* ── toggle helper ────────────────────────────────────────── */
    function _makeToggle(key, defaultOn, onToggle) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'p46-toggle' + (_db(key, defaultOn) ? ' on' : '');
        var dot = document.createElement('div');
        dot.className = 'p46-toggle-dot';
        btn.appendChild(dot);
        btn.addEventListener('click', function() {
            var next = !btn.classList.contains('on');
            btn.classList.toggle('on', next);
            _dbSet(key, next);
            if (onToggle) onToggle(next);
        });
        return btn;
    }

    /* ── row builder ──────────────────────────────────────────── */
    function _row(label, desc, control) {
        var row = document.createElement('div');
        row.className = 'settings-row';
        var left = document.createElement('div');
        var span = document.createElement('span');
        span.className = 'text-sm';
        span.textContent = label;
        left.appendChild(span);
        if (desc) {
            var sub = document.createElement('span');
            sub.className = 'text-xs text-[var(--text-muted)]';
            sub.textContent = desc;
            left.appendChild(document.createElement('br'));
            left.appendChild(sub);
        }
        row.appendChild(left);
        row.appendChild(control);
        return row;
    }

    /* ── section builder ──────────────────────────────────────── */
    function _section(title) {
        var sec = document.createElement('div');
        sec.className = 'settings-section';
        var hdr = document.createElement('div');
        hdr.className = 'text-xs text-[var(--text-muted)] uppercase tracking-widest font-bold mb-3';
        hdr.textContent = title;
        sec.appendChild(hdr);
        return sec;
    }

    /* ================================================================
       1.  GENERAL SECTION
           Injected after Identity, before Appearance.
       ================================================================ */
    _wait(function() {
        var scroll = document.querySelector('#modal-settings .overflow-y-auto');
        if (!scroll) return false;
        if (document.getElementById('p46-general-section')) return true;

        /* Find the Appearance section */
        var appearanceSection = null;
        scroll.querySelectorAll('.settings-section').forEach(function(s) {
            var hdr = s.querySelector('.text-xs.uppercase');
            if (hdr && hdr.textContent.trim() === 'Appearance') appearanceSection = s;
        });
        if (!appearanceSection) return false;

        var sec = _section('General');
        sec.id  = 'p46-general-section';

        /* Startup tab */
        var tabs = [
            ['dashboard', 'Dashboard'], ['tasks', 'Tasks'], ['notes', 'Notes'],
            ['cards', 'Flashcards'], ['grades', 'Grades'], ['calendar', 'Calendar'],
            ['focus', 'Focus'], ['whiteboard', 'Whiteboard'], ['calc', 'Calculator'],
            ['formulas', 'Custom Formula'], ['music', 'Music'], ['forum', 'Forum'],
        ];
        var sel = document.createElement('select');
        sel.className = 'p46-select';
        sel.id = 'p46-startup-tab-sel';
        var cur = _db('os_startup_tab', 'dashboard');
        tabs.forEach(function(t) {
            var opt = document.createElement('option');
            opt.value = t[0];
            opt.textContent = t[1];
            if (t[0] === cur) opt.selected = true;
            sel.appendChild(opt);
        });
        sel.addEventListener('change', function() {
            _dbSet('os_startup_tab', sel.value);
        });
        sec.appendChild(_row('Startup Tab', 'Tab opened on load', sel));

        /* Show completed tasks */
        var doneToggle = _makeToggle('os_task_show_done', true, function(on) {
            if (typeof window.renderTasks === 'function') window.renderTasks();
        });
        doneToggle.id = 'p46-task-done-toggle';
        sec.appendChild(_row('Show Completed Tasks', null, doneToggle));

        scroll.insertBefore(sec, appearanceSection);
        return true;
    });

    /* ================================================================
       2.  FOCUS TIMER — expand with short break, long break, auto-break
       ================================================================ */
    _wait(function() {
        var scroll = document.querySelector('#modal-settings .overflow-y-auto');
        if (!scroll) return false;
        if (document.getElementById('p46-pomo-extras')) return true;

        /* Find Focus Timer section */
        var timerSection = null;
        scroll.querySelectorAll('.settings-section').forEach(function(s) {
            var hdr = s.querySelector('.text-xs.uppercase');
            if (hdr && hdr.textContent.trim() === 'Focus Timer') timerSection = s;
        });
        if (!timerSection) return false;

        var extras = document.createElement('div');
        extras.id = 'p46-pomo-extras';

        /* Short break */
        var shortInput = document.createElement('input');
        shortInput.type      = 'number';
        shortInput.min       = '1';
        shortInput.max       = '60';
        shortInput.className = 'p46-num bare-input';
        shortInput.id        = 'p46-pomo-short';
        var times = _db('os_pomo_times', { focus: 25, short: 5, long: 15 });
        shortInput.value = times.short || 5;
        shortInput.addEventListener('change', function() {
            var t = _db('os_pomo_times', { focus: 25, short: 5, long: 15 });
            t.short = parseInt(shortInput.value) || 5;
            if (typeof window.pomodoroTimes !== 'undefined') window.pomodoroTimes = t;
            _dbSet('os_pomo_times', t);
        });
        extras.appendChild(_row('Short Break', 'Minutes', shortInput));

        /* Long break */
        var longInput = document.createElement('input');
        longInput.type      = 'number';
        longInput.min       = '1';
        longInput.max       = '120';
        longInput.className = 'p46-num bare-input';
        longInput.id        = 'p46-pomo-long';
        longInput.value     = times.long || 15;
        longInput.addEventListener('change', function() {
            var t = _db('os_pomo_times', { focus: 25, short: 5, long: 15 });
            t.long = parseInt(longInput.value) || 15;
            if (typeof window.pomodoroTimes !== 'undefined') window.pomodoroTimes = t;
            _dbSet('os_pomo_times', t);
        });
        extras.appendChild(_row('Long Break', 'Minutes', longInput));

        /* Auto-break */
        var autoBreakToggle = _makeToggle('os_pomo_autobreak', false, function(on) {
            if (typeof window.pomodoroAutoBreak !== 'undefined') window.pomodoroAutoBreak = on;
            /* Sync label in the focus view if present */
            var lbl = document.getElementById('pomo-autobreak-label');
            if (lbl) lbl.textContent = on ? 'On' : 'Off';
            var btn = document.getElementById('pomo-autobreak');
            if (btn) btn.classList.toggle('active-tool', on);
        });
        autoBreakToggle.id = 'p46-autobreak-toggle';
        extras.appendChild(_row('Auto-Break', 'Start breaks automatically', autoBreakToggle));

        timerSection.appendChild(extras);
        return true;
    });

    /* Keep p46 pomo inputs in sync when the focus view changes the same setting */
    _wait(function() {
        if (window._p46pomoSyncHooked) return true;
        window._p46pomoSyncHooked = true;

        /* Poll for changes every 2 s (lightweight; user rarely has both open) */
        setInterval(function() {
            var si = document.getElementById('p46-pomo-short');
            var li = document.getElementById('p46-pomo-long');
            var at = document.getElementById('p46-autobreak-toggle');
            if (!si || !li || !at) return;
            var t = _db('os_pomo_times', { focus: 25, short: 5, long: 15 });
            /* Only update if input isn't focused (user not typing) */
            if (document.activeElement !== si) si.value = t.short || 5;
            if (document.activeElement !== li) li.value = t.long  || 15;
            var ab = _db('os_pomo_autobreak', false);
            at.classList.toggle('on', !!ab);
        }, 2000);
        return true;
    });

    /* ================================================================
       3.  WIDGETS & WHITEBOARD SECTION
           Injected before Notifications section.
       ================================================================ */
    _wait(function() {
        var scroll = document.querySelector('#modal-settings .overflow-y-auto');
        if (!scroll) return false;
        if (document.getElementById('p46-widgets-section')) return true;

        /* Find Notifications section */
        var notifSection = null;
        scroll.querySelectorAll('.settings-section').forEach(function(s) {
            var hdr = s.querySelector('.text-xs.uppercase');
            if (hdr && hdr.textContent.trim() === 'Notifications') notifSection = s;
        });
        if (!notifSection) return false;

        var sec = _section('Widgets & Whiteboard');
        sec.id  = 'p46-widgets-section';

        /* --- Widget visibility rows --------------------------------- */
        var widgetDefs = [
            { id: 'links',       label: 'Quick Links',    hasColor: true,  def: '#3b82f6' },
            { id: 'goals',       label: 'Daily Goals',    hasColor: true,  def: '#22c55e' },
            { id: 'upnext',      label: 'Up Next',        hasColor: true,  def: '#f59e0b' },
            { id: 'studystats',  label: 'Study Stats',    hasColor: false, def: null      },
            { id: 'grades',      label: 'Grades Overview',hasColor: false, def: null      },
            { id: 'minicalendar',label: 'Upcoming Events',hasColor: false, def: null      },
            { id: 'quicknote',   label: 'Quick Note',     hasColor: false, def: null      },
            { id: 'exams',       label: 'Exam Countdown', hasColor: false, def: null      },
            { id: 'music',       label: 'Music Player',   hasColor: false, def: null      },
            { id: 'forum',       label: 'Forum Quick Ask',hasColor: false, def: null      },
        ];

        widgetDefs.forEach(function(w) {
            var cfg = (typeof widgetConfig !== 'undefined' && widgetConfig)
                ? (widgetConfig[w.id] || {}) : {};
            var visible = (cfg.visible !== false);

            var row = document.createElement('div');
            row.className = 'p46-widget-row';

            var left = document.createElement('div');
            left.style.cssText = 'display:flex;align-items:center;gap:8px;';

            var cb = document.createElement('input');
            cb.type    = 'checkbox';
            cb.id      = 'p46-wv-' + w.id;
            cb.checked = visible;
            cb.addEventListener('change', function() {
                if (typeof window.setWidgetVisible === 'function') {
                    window.setWidgetVisible(w.id, cb.checked);
                }
                /* Also sync the modal-widgets checkboxes */
                var mwCb = document.getElementById('wv-' + w.id);
                if (mwCb) mwCb.checked = cb.checked;
            });

            var lbl = document.createElement('label');
            lbl.htmlFor     = 'p46-wv-' + w.id;
            lbl.textContent = w.label;
            left.appendChild(cb);
            left.appendChild(lbl);
            row.appendChild(left);

            if (w.hasColor) {
                var cp = document.createElement('input');
                cp.type  = 'color';
                cp.value = cfg.color || w.def;
                cp.title = 'Tint color';
                cp.style.cssText = 'width:22px;height:22px;border-radius:50%;padding:0;cursor:pointer;border:2px solid rgba(255,255,255,.2);';
                cp.addEventListener('change', function() {
                    if (typeof window.setWidgetColor === 'function') {
                        window.setWidgetColor(w.id, cp.value);
                    }
                    /* Sync modal-widgets color picker */
                    var mwCp = document.getElementById('wc-' + w.id);
                    if (mwCp) mwCp.value = cp.value;
                });
                row.appendChild(cp);
            }

            sec.appendChild(row);
        });

        /* Sync p46 widget checkboxes when modal-widgets checkboxes change */
        widgetDefs.forEach(function(w) {
            var mwCb = document.getElementById('wv-' + w.id);
            if (mwCb && !mwCb._p46synced) {
                mwCb._p46synced = true;
                mwCb.addEventListener('change', function() {
                    var p46cb = document.getElementById('p46-wv-' + w.id);
                    if (p46cb) p46cb.checked = mwCb.checked;
                });
            }
        });

        /* --- Whiteboard sub-section --------------------------------- */
        var wbLabel = document.createElement('div');
        wbLabel.className = 'p46-sub-label';
        wbLabel.textContent = 'Whiteboard Defaults';
        sec.appendChild(wbLabel);

        /* Default background color */
        var bgRight = document.createElement('div');
        bgRight.style.cssText = 'display:flex;align-items:center;gap:8px;';

        var presetBgs = ['#1a1a1a', '#0f172a', '#ffffff', '#fef9ef', '#1e3a5f', '#14532d'];
        presetBgs.forEach(function(hex) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.title = hex;
            btn.style.cssText = 'width:22px;height:22px;border-radius:50%;background:' + hex
                + ';border:2px solid rgba(255,255,255,.2);cursor:pointer;flex-shrink:0;transition:transform .15s;';
            btn.addEventListener('mouseenter', function() { btn.style.transform = 'scale(1.15)'; });
            btn.addEventListener('mouseleave', function() { btn.style.transform = ''; });
            btn.addEventListener('click', function() {
                _dbSet('os_wb_default_bg', hex);
                bgPicker.value = hex;
                /* If whiteboard is open, update current board's bg too */
                if (typeof window.wbSetBg === 'function') window.wbSetBg(hex);
            });
            bgRight.appendChild(btn);
        });

        var bgPicker = document.createElement('input');
        bgPicker.type  = 'color';
        bgPicker.id    = 'p46-wb-default-bg';
        bgPicker.value = _db('os_wb_default_bg', '#1a1a1a');
        bgPicker.title = 'Custom default background';
        bgPicker.style.cssText = 'width:22px;height:22px;border-radius:50%;padding:0;cursor:pointer;border:2px solid rgba(255,255,255,.2);';
        bgPicker.addEventListener('change', function() {
            _dbSet('os_wb_default_bg', bgPicker.value);
        });
        bgRight.appendChild(bgPicker);

        sec.appendChild(_row('Default Background', 'Color for new boards', bgRight));

        /* Grid on by default */
        var gridToggle = _makeToggle('os_wb_grid_default', false, function(on) {
            /* If whiteboard is active, toggle grid immediately */
            if (typeof window.wbGridOn !== 'undefined') {
                var currently = window.wbGridOn;
                if (currently !== on && typeof window.wbToggleGrid === 'function') {
                    window.wbToggleGrid();
                }
            }
        });
        gridToggle.id = 'p46-wb-grid-toggle';
        sec.appendChild(_row('Grid Lines by Default', null, gridToggle));

        scroll.insertBefore(sec, notifSection);
        return true;
    });

    /* ================================================================
       4.  APPLY STARTUP TAB AFTER initApp()
       ================================================================ */
    _wait(function() {
        if (typeof window.initApp !== 'function') return false;
        if (window._p46initHooked) return true;
        window._p46initHooked = true;

        var _origInit = window.initApp;
        window.initApp = function() {
            _origInit.apply(this, arguments);
            /* Apply startup tab preference after a short delay so all
               renders triggered by initApp have a chance to complete. */
            var tab = _db('os_startup_tab', 'dashboard');
            if (tab && tab !== 'dashboard') {
                setTimeout(function() {
                    if (typeof window.switchTab === 'function') window.switchTab(tab);
                }, 120);
            }
        };
        return true;
    });

    /* ================================================================
       5.  HOOK wbNewBoard() TO USE DEFAULT BACKGROUND
       ================================================================ */
    _wait(function() {
        if (typeof window.wbNewBoard !== 'function') return false;
        if (window._p46wbHooked) return true;
        window._p46wbHooked = true;

        var _origNew = window.wbNewBoard;
        window.wbNewBoard = function() {
            _origNew.apply(this, arguments);
            var defBg = _db('os_wb_default_bg', '');
            if (defBg && typeof window.wbSetBg === 'function') {
                window.wbSetBg(defBg);
            }
            /* Apply grid preference */
            var gridDef = _db('os_wb_grid_default', false);
            if (typeof window.wbGridOn !== 'undefined' && window.wbGridOn !== gridDef) {
                if (typeof window.wbToggleGrid === 'function') window.wbToggleGrid();
            }
        };
        return true;
    });

    /* ================================================================
       6.  POPULATE p46 CONTROLS WHEN SETTINGS MODAL OPENS
       ================================================================ */
    _wait(function() {
        if (typeof window.openModal !== 'function') return false;
        if (window._p46modalHooked) return true;
        window._p46modalHooked = true;

        var _prev = window.openModal;
        window.openModal = function(id) {
            _prev.apply(this, arguments);
            if (id !== 'modal-settings') return;

            /* Refresh pomo inputs */
            var t  = _db('os_pomo_times', { focus: 25, short: 5, long: 15 });
            var si = document.getElementById('p46-pomo-short');
            var li = document.getElementById('p46-pomo-long');
            if (si) si.value = t.short || 5;
            if (li) li.value = t.long  || 15;

            var at = document.getElementById('p46-autobreak-toggle');
            if (at) at.classList.toggle('on', !!_db('os_pomo_autobreak', false));

            /* Refresh startup tab */
            var tabSel = document.getElementById('p46-startup-tab-sel');
            if (tabSel) tabSel.value = _db('os_startup_tab', 'dashboard');

            /* Refresh task show-done */
            var doneT = document.getElementById('p46-task-done-toggle');
            if (doneT) doneT.classList.toggle('on', !!_db('os_task_show_done', true));

            /* Refresh wb default bg */
            var bgP = document.getElementById('p46-wb-default-bg');
            if (bgP) bgP.value = _db('os_wb_default_bg', '#1a1a1a');

            /* Refresh grid toggle */
            var gridT = document.getElementById('p46-wb-grid-toggle');
            if (gridT) gridT.classList.toggle('on', !!_db('os_wb_grid_default', false));

            /* Refresh widget checkboxes */
            var cfg = (typeof widgetConfig !== 'undefined' && widgetConfig) ? widgetConfig : {};
            ['links','goals','upnext','studystats','grades','minicalendar','quicknote','exams','music','forum']
                .forEach(function(id) {
                    var cb = document.getElementById('p46-wv-' + id);
                    if (cb) cb.checked = (cfg[id] || {}).visible !== false;
                });
        };
        return true;
    });

    /* ================================================================
       7.  APPLY os_task_show_done TO renderTasks IF SUPPORTED
       ================================================================ */
    _wait(function() {
        if (typeof window.renderTasks !== 'function') return false;
        if (window._p46tasksDoneHooked) return true;
        window._p46tasksDoneHooked = true;

        var _origRT = window.renderTasks;
        window.renderTasks = function() {
            /* Expose the preference on window so existing render logic
               can read it — do not alter original renderTasks internals */
            window._p46showDoneTasks = !!_db('os_task_show_done', true);
            _origRT.apply(this, arguments);
        };
        return true;
    });

    console.log('[patches46] loaded — General, expanded Focus Timer, Widgets & Whiteboard settings');
}());
})();

(() => {
/* ================================================================
   StudentOS — settings-profile-routines.js
   1.  In-app notifications — replace browser Notification API
       with styled in-app toast messages. No browser permission
       needed. The existing os_notif_cal / os_notif_tasks flags
       continue to gate whether toasts are shown.
       The Settings Notifications section is rewritten to show
       toggle switches instead of "Enable" browser-permission
       buttons.
   2.  Worksheet picker dedup — removes the duplicate "Code"
       button injected by patches23 (patches42 already provides
       Code in the unified section).
   3.  Settings profile parity — makes the Identity section in
       Settings look identical to the profile modal:
       • hides the stray "Choose Emoji" label
       • hides the duplicate original Upload Photo button
       • adds comfortable padding/margin to match the modal
   4.  Performance — no new polling loops; uses event-driven
       and one-shot MutationObserver patterns throughout.
   ================================================================ */

(function _p47_init() {
    'use strict';

    /* ── helpers ─────────────────────────────────────────────── */
    function _p47dbG(key, def) {
        try {
            if (typeof DB !== 'undefined' && DB && typeof DB.get === 'function')
                return DB.get(key, def);
            var v = localStorage.getItem(key);
            return v !== null ? JSON.parse(v) : def;
        } catch (_) { return def; }
    }
    function _p47dbS(key, val) {
        try {
            if (typeof DB !== 'undefined' && DB && typeof DB.set === 'function')
                return DB.set(key, val);
            localStorage.setItem(key, JSON.stringify(val));
        } catch (_) {}
    }

    function _p47wait(fn, interval, maxWait) {
        interval = interval || 80;
        maxWait  = maxWait  || 8000;
        var elapsed = 0;
        (function _try() {
            if (fn()) return;
            elapsed += interval;
            if (elapsed < maxWait) setTimeout(_try, interval);
        })();
    }

    /* ================================================================
       1.  IN-APP TOAST NOTIFICATION SYSTEM
       ================================================================ */

    /* Container for stacked toasts */
    var _p47toastContainer = null;

    function _p47getContainer() {
        if (_p47toastContainer && _p47toastContainer.isConnected) return _p47toastContainer;
        var c = document.createElement('div');
        c.id = 'p47-toast-container';
        document.body.appendChild(c);
        _p47toastContainer = c;
        return c;
    }

    /**
     * Show a non-blocking in-app toast.
     * @param {string} title  - Bold headline text
     * @param {string} [body] - Optional body text below the headline
     * @param {number} [ms]   - Auto-dismiss after this many ms (default 4500)
     */
    function _p47toast(title, body, ms) {
        ms = ms || 4500;
        var container = _p47getContainer();

        var el = document.createElement('div');
        el.className = 'p47-toast';
        el.setAttribute('role', 'status');
        el.setAttribute('aria-live', 'polite');

        var titleEl = document.createElement('div');
        titleEl.className = 'p47-toast-title';
        titleEl.textContent = title;
        el.appendChild(titleEl);

        if (body) {
            var bodyEl = document.createElement('div');
            bodyEl.className = 'p47-toast-body';
            bodyEl.textContent = body;
            el.appendChild(bodyEl);
        }

        var closeBtn = document.createElement('button');
        closeBtn.className = 'p47-toast-close';
        closeBtn.setAttribute('aria-label', 'Dismiss');
        closeBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
        closeBtn.addEventListener('click', function() { _p47dismissToast(el); });
        el.appendChild(closeBtn);

        container.appendChild(el);

        /* Animate in */
        requestAnimationFrame(function() {
            requestAnimationFrame(function() {
                el.classList.add('show');
            });
        });

        /* Auto-dismiss */
        var timer = setTimeout(function() { _p47dismissToast(el); }, ms);
        el._p47timer = timer;
    }

    function _p47dismissToast(el) {
        if (!el || !el.isConnected) return;
        clearTimeout(el._p47timer);
        el.classList.remove('show');
        el.classList.add('hide');
        setTimeout(function() {
            if (el.parentNode) el.parentNode.removeChild(el);
        }, 320);
    }

    /* ── Override browser notification functions ─────────────── */

    window.sendSystemNotification = function(title, body) {
        _p47toast(title, body);
    };

    window.scheduleNotification = function(title, body, atTime) {
        var delay = atTime - Date.now();
        if (delay < 0) return;
        setTimeout(function() { _p47toast(title, body); }, delay);
    };

    window.requestCalNotifications = function() {
        _p47dbS('os_notif_cal', true);
        _p47updateNotifToggles();
        _p47toast('Calendar Reminders', 'Upcoming events will show an in-app alert.');
    };

    window.requestTaskNotifications = function() {
        _p47dbS('os_notif_tasks', true);
        _p47updateNotifToggles();
        _p47toast('Task Reminders', 'Due tasks will show an in-app alert.');
    };

    /* ── Rewrite the settings Notifications section ─────────── */

    function _p47updateNotifToggles() {
        var calToggle  = document.getElementById('p47-notif-cal-toggle');
        var taskToggle = document.getElementById('p47-notif-task-toggle');
        if (calToggle)  calToggle.classList.toggle('on', !!_p47dbG('os_notif_cal',  false));
        if (taskToggle) taskToggle.classList.toggle('on', !!_p47dbG('os_notif_tasks', false));
    }

    _p47wait(function() {
        /* Find the Notifications settings section by its heading text */
        var sections = document.querySelectorAll('.settings-section');
        var notifSection = null;
        sections.forEach(function(s) {
            var hdr = s.querySelector('.text-xs.uppercase');
            if (hdr && hdr.textContent.trim() === 'Notifications') notifSection = s;
        });
        if (!notifSection) return false;
        if (notifSection.dataset.p47done) return true;
        notifSection.dataset.p47done = '1';

        /* Replace each row's "Enable" button with a p47 toggle */
        var rows = notifSection.querySelectorAll('.settings-row');
        rows.forEach(function(row) {
            var span = row.querySelector('.text-sm');
            if (!span) return;

            var isCalRow  = span.textContent.indexOf('Calendar') !== -1;
            var isTaskRow = span.textContent.indexOf('Task')     !== -1;
            if (!isCalRow && !isTaskRow) return;

            var key     = isCalRow ? 'os_notif_cal' : 'os_notif_tasks';
            var toggleId = isCalRow ? 'p47-notif-cal-toggle' : 'p47-notif-task-toggle';

            /* Remove old button */
            var oldBtn = row.querySelector('button, .text-xs');
            if (oldBtn) oldBtn.remove();

            /* Build toggle */
            var toggle = document.createElement('button');
            toggle.type = 'button';
            toggle.id = toggleId;
            toggle.className = 'p47-toggle' + (_p47dbG(key, false) ? ' on' : '');
            var dot = document.createElement('div');
            dot.className = 'p47-toggle-dot';
            toggle.appendChild(dot);
            toggle.addEventListener('click', function() {
                var next = !toggle.classList.contains('on');
                toggle.classList.toggle('on', next);
                _p47dbS(key, next);
                if (next) {
                    var label = isCalRow ? 'Calendar Reminders' : 'Task Reminders';
                    _p47toast(label, 'In-app alerts are now active.');
                }
            });

            row.appendChild(toggle);
        });
        return true;
    });

    /* ================================================================
       2.  WORKSHEET PICKER — REMOVE DUPLICATE CODE BUTTON
           patches23 adds a Code button to the first
           .p19-picker-block-types it finds (which ends up being
           inside patches42's unified section after p42 renders).
           patches42 already provides a Code entry, so we remove
           patches23's duplicate after the picker opens.
       ================================================================ */

    _p47wait(function() {
        if (typeof window.p19_wbOpenPicker !== 'function') return false;
        if (window._p47pickerDone) return true;
        window._p47pickerDone = true;

        var _origPicker = window.p19_wbOpenPicker;
        window.p19_wbOpenPicker = function() {
            _origPicker.apply(this, arguments);
            /* Run after patches23's 60 ms timeout has added its buttons */
            setTimeout(function() {
                /* Remove any button that patches23 injected for 'code' */
                var codeBtn = document.querySelector('[data-p23code]');
                if (codeBtn) codeBtn.remove();

                /* patches23's Image button (data-p23img) is fine — Image
                   is not in the unified section and allows multiples. */
            }, 150);
        };
        return true;
    });

    /* ================================================================
       3.  SETTINGS PROFILE PARITY
           After patches43 has injected #p43-settings-profile-sections,
           clean up the stale elements that patches43 leaves behind.
       ================================================================ */

    _p47wait(function() {
        var p43wrapper = document.getElementById('p43-settings-profile-sections');
        if (!p43wrapper) return false;
        if (p43wrapper.dataset.p47profileDone) return true;
        p43wrapper.dataset.p47profileDone = '1';

        var settingsProfile = document.querySelector('.p43-settings-profile');
        if (!settingsProfile) return true;

        /* ── 3a. Hide "Choose Emoji" label (text-xs uppercase inside the
                 profile wrapper) ──────────────────────────────────────── */
        settingsProfile.querySelectorAll('.text-xs.uppercase, .font-bold.text-xs').forEach(function(el) {
            if (el.textContent.trim() === 'Choose Emoji') el.style.display = 'none';
        });

        /* ── 3b. Hide the original Upload Photo button (.mt-3 wrapper)
                 that lives after #settings-emoji-grid ─────────────────── */
        var origMt3 = settingsProfile.querySelector('.mt-3');
        if (origMt3) {
            var origBtn = origMt3.querySelector('button');
            if (origBtn && origBtn.textContent.indexOf('Upload') !== -1) {
                origMt3.style.display = 'none';
            }
        }

        return true;
    }, 100, 8000);

    console.log('[patches47] loaded — in-app toasts, picker dedup, settings profile parity');
})();
})();

(() => {
/* ================================================================
   StudentOS — settings-profile-routines.js
   1.  Worksheet picker — remove the duplicate "Checklist" (and
       "Code") section injected by patches28; patches42's unified
       "Utilities & Study Tools" section already contains both.
   2.  Settings reorganisation — splits the combined
       "Widgets & Whiteboard" section (patches46) into two
       separate sections: "Widgets" and "Whiteboard".
   3.  New settings sections:
       • Tasks   — default sort order, highlight overdue tasks
       • Calendar — month-view week-start day (Sun / Mon)
       • Notes    — sidebar sort order
   4.  Enhanced global search — overrides window._p11doSearch to
       also surface: calendar events, quick links, subjects/grades,
       goals, routine items, and individual flashcards.
   ================================================================ */

(function _p48_init() {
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
        maxWait  = maxWait  || 10000;
        var elapsed = 0;
        (function _try() {
            if (fn()) return;
            elapsed += interval;
            if (elapsed < maxWait) setTimeout(_try, interval);
        })();
    }

    function _esc(s) {
        var d = document.createElement('div');
        d.textContent = String(s || '');
        return d.innerHTML;
    }

    /* Strip HTML tags for text-only search matching.
       Result is only used as a search corpus, never inserted into DOM.
       Entity decoding is intentionally omitted to avoid double-escaping. */
    function _stripHtml(html) {
        return String(html || '')
            .replace(/<[^>]*>/g, ' ')   /* remove complete tags */
            .replace(/<[^>]*/g, ' ')    /* remove any unclosed tag fragment */
            .replace(/\s+/g, ' ').trim();
    }

    /* ── toggle builder ──────────────────────────────────────── */
    function _makeToggle(key, defaultOn, onToggle) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'p48-toggle' + (_db(key, defaultOn) ? ' on' : '');
        var dot = document.createElement('div');
        dot.className = 'p48-toggle-dot';
        btn.appendChild(dot);
        btn.addEventListener('click', function() {
            var next = !btn.classList.contains('on');
            btn.classList.toggle('on', next);
            _dbSet(key, next);
            if (onToggle) onToggle(next);
        });
        return btn;
    }

    /* ── row / section builders ──────────────────────────────── */
    function _row(label, desc, control) {
        var row = document.createElement('div');
        row.className = 'settings-row';
        var left = document.createElement('div');
        var span = document.createElement('span');
        span.className = 'text-sm';
        span.textContent = label;
        left.appendChild(span);
        if (desc) {
            var sub = document.createElement('span');
            sub.className = 'text-xs text-[var(--text-muted)]';
            sub.textContent = desc;
            left.appendChild(document.createElement('br'));
            left.appendChild(sub);
        }
        row.appendChild(left);
        row.appendChild(control);
        return row;
    }

    function _section(title) {
        var sec = document.createElement('div');
        sec.className = 'settings-section';
        var hdr = document.createElement('div');
        hdr.className = 'text-xs text-[var(--text-muted)] uppercase tracking-widest font-bold mb-3';
        hdr.textContent = title;
        sec.appendChild(hdr);
        return sec;
    }

    function _select(key, defaultVal, options, onChange) {
        var sel = document.createElement('select');
        sel.className = 'p48-select';
        options.forEach(function(o) {
            var opt = document.createElement('option');
            opt.value = o.value;
            opt.textContent = o.label;
            if (String(o.value) === String(_db(key, defaultVal))) opt.selected = true;
            sel.appendChild(opt);
        });
        sel.addEventListener('change', function() {
            _dbSet(key, sel.value);
            if (onChange) onChange(sel.value);
        });
        return sel;
    }

    /* ================================================================
       1.  WORKSHEET PICKER — REMOVE p28 DUPLICATE SECTION
           patches28 injects #p28-new-types-sec with Checklist + Code.
           patches42 already provides both in #p42-picker-sec, so
           the p28 section is redundant.
       ================================================================ */

    _wait(function() {
        if (typeof window.p19_wbOpenPicker !== 'function') return false;
        if (window._p48pickerDone) return true;
        window._p48pickerDone = true;

        var _origPicker = window.p19_wbOpenPicker;
        window.p19_wbOpenPicker = function() {
            _origPicker.apply(this, arguments);
            setTimeout(function() {
                /* Remove patches28's standalone "Checklists & Code" section */
                var p28sec = document.querySelector('#p28-new-types-sec');
                if (p28sec) p28sec.remove();
            }, 300);
        };
        return true;
    });

    /* ================================================================
       2.  SETTINGS REORGANISATION
           a.  Rename "Widgets & Whiteboard" → "Widgets"
           b.  Extract whiteboard rows → new "Whiteboard" section
           c.  Inject Tasks, Calendar, Notes sections
       ================================================================ */

    function _reorganiseSettings() {
        var scroll = document.querySelector('#modal-settings .overflow-y-auto');
        if (!scroll) return false;
        if (scroll.dataset.p48done) return true;
        scroll.dataset.p48done = '1';

        /* ── 2a + 2b: split Widgets & Whiteboard ──────────────── */
        var widgetSec = document.getElementById('p46-widgets-section');
        if (widgetSec) {
            /* Rename header */
            var hdr = widgetSec.querySelector('.text-xs.uppercase');
            if (hdr) hdr.textContent = 'Widgets';

            /* Find the sub-label "Whiteboard Defaults" and everything after */
            var subLabel = widgetSec.querySelector('.p46-sub-label');
            if (subLabel) {
                /* Collect: sub-label + all following siblings inside widgetSec */
                var toMove = [];
                var node = subLabel;
                while (node) {
                    toMove.push(node);
                    node = node.nextElementSibling;
                }

                /* Build new Whiteboard section */
                var wbSec = _section('Whiteboard');
                wbSec.id = 'p48-whiteboard-section';
                /* Reuse the label text as a plain sub-label if desired */
                toMove.forEach(function(el) {
                    if (el.classList && el.classList.contains('p46-sub-label')) return; /* skip old sub-label */
                    wbSec.appendChild(el); /* moves the node */
                });

                /* Insert Whiteboard section right after widgetSec */
                if (widgetSec.nextSibling) {
                    scroll.insertBefore(wbSec, widgetSec.nextSibling);
                } else {
                    scroll.appendChild(wbSec);
                }

                /* Remove the now-empty sub-label from widgetSec */
                if (subLabel.parentNode === widgetSec) subLabel.remove();
            }
        }

        /* ── 2c: inject new settings sections ─────────────────── */
        _injectTasksSection(scroll);
        _injectCalendarSection(scroll);
        _injectNotesSection(scroll);

        return true;
    }

    /* ── Tasks section ───────────────────────────────────────── */
    function _injectTasksSection(scroll) {
        if (document.getElementById('p48-tasks-section')) return;

        var sec = _section('Tasks');
        sec.id  = 'p48-tasks-section';

        /* Default sort */
        var sortSel = _select('os_task_sort', 'priority',
            [
                { value: 'priority', label: 'Priority (default)' },
                { value: 'date',     label: 'Due date' },
                { value: 'name',     label: 'Name A–Z' },
                { value: 'added',    label: 'Recently added' },
            ],
            function() { if (typeof window.renderTasks === 'function') window.renderTasks(); }
        );
        sortSel.id = 'p48-task-sort-sel';
        sec.appendChild(_row('Default Sort', 'How tasks are ordered', sortSel));

        /* Highlight overdue tasks */
        var overdueToggle = _makeToggle('os_task_overdue_highlight', true, function() {
            _p48applyOverdueHighlight();
        });
        overdueToggle.id = 'p48-overdue-toggle';
        sec.appendChild(_row('Highlight Overdue', 'Red tint on past-due tasks', overdueToggle));

        /* Find General section (patches46) and insert Tasks after it */
        var generalSec = document.getElementById('p46-general-section');
        if (generalSec && generalSec.nextSibling) {
            scroll.insertBefore(sec, generalSec.nextSibling);
        } else {
            /* Fallback: insert before Appearance */
            var appearSec = null;
            scroll.querySelectorAll('.settings-section').forEach(function(s) {
                var h = s.querySelector('.text-xs.uppercase');
                if (h && h.textContent.trim() === 'Appearance') appearSec = s;
            });
            scroll.insertBefore(sec, appearSec || scroll.firstChild);
        }
    }

    /* ── Calendar section ────────────────────────────────────── */
    function _injectCalendarSection(scroll) {
        if (document.getElementById('p48-calendar-section')) return;

        var sec = _section('Calendar');
        sec.id  = 'p48-calendar-section';

        /* Week start day */
        var weekSel = _select('os_cal_week_start', '1',
            [
                { value: '1', label: 'Monday' },
                { value: '0', label: 'Sunday' },
            ],
            function() { if (typeof window.renderCalendar === 'function') window.renderCalendar(); }
        );
        weekSel.id = 'p48-cal-week-start-sel';
        sec.appendChild(_row('Week Starts On', 'First column in month view', weekSel));

        /* Default calendar view */
        var viewSel = _select('os_cal_default_view', 'month',
            [
                { value: 'month',  label: 'Month' },
                { value: 'week',   label: 'Week' },
                { value: 'agenda', label: 'Agenda' },
            ]
        );
        viewSel.id = 'p48-cal-view-sel';
        sec.appendChild(_row('Default View', 'View when opening Calendar', viewSel));

        /* Insert after Appearance section */
        var appearSec = null;
        scroll.querySelectorAll('.settings-section').forEach(function(s) {
            var h = s.querySelector('.text-xs.uppercase');
            if (h && h.textContent.trim() === 'Appearance') appearSec = s;
        });
        if (appearSec && appearSec.nextSibling) {
            scroll.insertBefore(sec, appearSec.nextSibling);
        } else {
            scroll.appendChild(sec);
        }
    }

    /* ── Notes section ───────────────────────────────────────── */
    function _injectNotesSection(scroll) {
        if (document.getElementById('p48-notes-section')) return;

        var sec = _section('Notes');
        sec.id  = 'p48-notes-section';

        /* Sidebar sort */
        var sortSel = _select('os_notes_sort', 'newest',
            [
                { value: 'newest', label: 'Newest first' },
                { value: 'oldest', label: 'Oldest first' },
                { value: 'alpha',  label: 'A–Z' },
            ],
            function() { if (typeof window.renderNotes === 'function') window.renderNotes(); }
        );
        sortSel.id = 'p48-notes-sort-sel';
        sec.appendChild(_row('Note Order', 'Sidebar sort for ungrouped notes', sortSel));

        /* Auto-save toggle */
        var asToggle = _makeToggle('os_notes_autosave', true);
        asToggle.id = 'p48-notes-autosave-toggle';
        sec.appendChild(_row('Auto-Save', 'Save while you type', asToggle));

        /* Insert after Calendar section (if injected) or after Appearance */
        var calSec = document.getElementById('p48-calendar-section');
        var insertBefore = calSec ? calSec.nextSibling : null;
        if (!insertBefore) {
            var appearSec = null;
            scroll.querySelectorAll('.settings-section').forEach(function(s) {
                var h = s.querySelector('.text-xs.uppercase');
                if (h && h.textContent.trim() === 'Appearance') appearSec = s;
            });
            insertBefore = appearSec ? appearSec.nextSibling : null;
        }
        if (insertBefore) scroll.insertBefore(sec, insertBefore);
        else scroll.appendChild(sec);
    }

    /* Hook openModal to run reorganisation when settings opens */
    _wait(function() {
        if (typeof window.openModal !== 'function') return false;
        if (window._p48modalHooked) return true;
        window._p48modalHooked = true;

        var _prevOpenModal = window.openModal;
        window.openModal = function(id) {
            _prevOpenModal.apply(this, arguments);
            if (id !== 'modal-settings') return;
            /* Run after patches46 has had a chance to inject its sections */
            setTimeout(_reorganiseSettings, 60);
            /* Refresh our controls */
            setTimeout(_p48refreshSettings, 120);
        };
        return true;
    });

    function _p48refreshSettings() {
        var ts = document.getElementById('p48-task-sort-sel');
        if (ts) ts.value = _db('os_task_sort', 'priority');

        var ot = document.getElementById('p48-overdue-toggle');
        if (ot) ot.classList.toggle('on', !!_db('os_task_overdue_highlight', true));

        var ws = document.getElementById('p48-cal-week-start-sel');
        if (ws) ws.value = String(_db('os_cal_week_start', '1'));

        var cv = document.getElementById('p48-cal-view-sel');
        if (cv) cv.value = _db('os_cal_default_view', 'month');

        var ns = document.getElementById('p48-notes-sort-sel');
        if (ns) ns.value = _db('os_notes_sort', 'newest');

        var nat = document.getElementById('p48-notes-autosave-toggle');
        if (nat) nat.classList.toggle('on', !!_db('os_notes_autosave', true));
    }

    /* ── Apply default calendar view when switching to Calendar tab ── */
    _wait(function() {
        if (typeof window.switchTab !== 'function') return false;
        if (window._p48tabHooked) return true;
        window._p48tabHooked = true;

        var _origSwitch = window.switchTab;
        window.switchTab = function(name) {
            _origSwitch.apply(this, arguments);
            if (name === 'calendar') {
                var view = _db('os_cal_default_view', 'month');
                if (typeof window.switchCalView === 'function') {
                    setTimeout(function() { window.switchCalView(view); }, 60);
                }
            }
        };
        return true;
    });

    /* ── Hook renderMonthView for week-start preference ──────── */
    _wait(function() {
        if (typeof window.renderMonthView !== 'function') return false;
        if (window._p48monthHooked) return true;
        window._p48monthHooked = true;

        var _origMonth = window.renderMonthView;
        window.renderMonthView = function() {
            var startDay = parseInt(_db('os_cal_week_start', '1'), 10); /* 0=Sun, 1=Mon */
            /* Update the day-header labels if they exist */
            var hdr = document.getElementById('cal-day-headers');
            if (hdr) {
                var allDays = startDay === 0
                    ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
                    : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
                var cells = hdr.children;
                for (var i = 0; i < cells.length && i < allDays.length; i++) {
                    cells[i].textContent = allDays[i];
                }
            }
            _origMonth.apply(this, arguments);
        };
        return true;
    });

    /* ── Hook renderTasks for sort preference ────────────────── */
    _wait(function() {
        if (typeof window.renderTasks !== 'function') return false;
        if (window._p48tasksHooked) return true;
        window._p48tasksHooked = true;

        var _origRT = window.renderTasks;
        window.renderTasks = function() {
            var sort = _db('os_task_sort', 'priority');

            if (sort !== 'priority') {
                /* Re-sort the global tasks array (as a temporary copy) so
                   the original renderTasks renders in the preferred order.
                   We swap it back immediately after to keep state intact. */
                var savedTasks = window.tasks ? window.tasks.slice() : null;
                if (window.tasks && savedTasks) {
                    window.tasks.sort(function(a, b) {
                        if (sort === 'date') {
                            var da = a.date || '9999-99-99';
                            var db_ = b.date || '9999-99-99';
                            return da < db_ ? -1 : da > db_ ? 1 : 0;
                        } else if (sort === 'name') {
                            var ta = (a.text || a.title || '').toLowerCase();
                            var tb = (b.text || b.title || '').toLowerCase();
                            return ta < tb ? -1 : ta > tb ? 1 : 0;
                        } else if (sort === 'added') {
                            return (a.id || 0) - (b.id || 0);
                        }
                        return 0;
                    });
                    _origRT.apply(this, arguments);
                    /* Restore original order */
                    window.tasks.length = 0;
                    savedTasks.forEach(function(t) { window.tasks.push(t); });
                } else {
                    _origRT.apply(this, arguments);
                }
            } else {
                _origRT.apply(this, arguments);
            }

            /* Apply overdue highlight after render */
            _p48applyOverdueHighlight();
        };
        return true;
    });

    /* ── Hook renderNotes for sort preference ────────────────── */
    _wait(function() {
        if (typeof window.renderNotes !== 'function') return false;
        if (window._p48notesHooked) return true;
        window._p48notesHooked = true;

        var _origRN = window.renderNotes;
        window.renderNotes = function() {
            var sort = _db('os_notes_sort', 'newest');
            if (sort !== 'newest' && window.notes && Array.isArray(window.notes)) {
                var savedNotes = window.notes.slice();
                window.notes.sort(function(a, b) {
                    if (sort === 'oldest') {
                        return (a.id || 0) - (b.id || 0);
                    } else if (sort === 'alpha') {
                        var ta = (a.title || '').toLowerCase();
                        var tb = (b.title || '').toLowerCase();
                        return ta < tb ? -1 : ta > tb ? 1 : 0;
                    }
                    return 0;
                });
                _origRN.apply(this, arguments);
                window.notes.length = 0;
                savedNotes.forEach(function(n) { window.notes.push(n); });
            } else {
                _origRN.apply(this, arguments);
            }
        };
        return true;
    });

    function _p48applyOverdueHighlight() {
        var on = _db('os_task_overdue_highlight', true);
        var today = new Date().toISOString().slice(0, 10);
        document.querySelectorAll('.task-row').forEach(function(row) {
            var dateEl = row.querySelector('.text-\\[10px\\].text-\\[var\\(--text-muted\\)\\]');
            if (!dateEl) return;
            var dateText = (dateEl.textContent || '').trim();
            /* Accept YYYY-MM-DD format */
            var isOverdue = on && dateText && dateText < today;
            row.classList.toggle('p48-overdue', isOverdue);
        });
    }

    /* ================================================================
       4.  ENHANCED GLOBAL SEARCH
           Overrides window._p11doSearch (patches11 checks this first
           via:  (window._p11doSearch || _p11doSearch)(input.value)
           ) with an extended version that adds:
           • Calendar events
           • Quick links
           • Subjects / grades
           • Goals
           • Routine items
           • Individual flashcards
       ================================================================ */

    _wait(function() {
        /* Wait until the search overlay has been built at least once,
           or until _p11openSearch is available. */
        if (typeof window._p11openSearch !== 'function') return false;
        if (window._p48searchDone) return true;
        window._p48searchDone = true;

        /* Update placeholder text */
        _wait(function() {
            var inp = document.getElementById('p11-search-input');
            if (!inp) return false;
            inp.placeholder = 'Search tasks, notes, events, links, formulas…';
            return true;
        });

        /* Build extended search items */
        function _collectExtended() {
            var items = [];

            /* Calendar events (os_events is keyed by date string) */
            try {
                var events = _db('os_events', {});
                Object.keys(events).forEach(function(dateKey) {
                    var dayEvs = events[dateKey];
                    if (!Array.isArray(dayEvs)) return;
                    dayEvs.forEach(function(ev) {
                        if (!ev || !ev.title) return;
                        items.push({
                            type: 'event',
                            title: ev.title,
                            sub: dateKey + (ev.time ? ' · ' + ev.time : ''),
                            icon: 'ph-calendar-blank',
                            color: ev.color || '#ec4899',
                            action: function() { if (typeof window.switchTab === 'function') window.switchTab('calendar'); }
                        });
                    });
                });
            } catch(_) {}

            /* Quick Links */
            try {
                var links = _db('os_links', []);
                links.forEach(function(l) {
                    if (!l || !l.name) return;
                    items.push({
                        type: 'link',
                        title: l.name,
                        sub: l.url || '',
                        icon: 'ph-link',
                        color: '#3b82f6',
                        action: function() {
                            if (l.url) {
                                var m = l.mode || 'newtab';
                                if (m === 'modal' && typeof window.openLinkModal === 'function') {
                                    window.openLinkModal(l.url);
                                } else {
                                    window.open(l.url, '_blank');
                                }
                            }
                        }
                    });
                });
            } catch(_) {}

            /* Subjects / Grades */
            try {
                var subjects = _db('os_subjects', []);
                subjects.forEach(function(s) {
                    if (!s || !s.name) return;
                    items.push({
                        type: 'subject',
                        title: s.name,
                        sub: s.grade != null ? 'Grade: ' + s.grade : '',
                        icon: 'ph-chart-bar',
                        color: '#14b8a6',
                        action: function() { if (typeof window.switchTab === 'function') window.switchTab('grades'); }
                    });
                });
            } catch(_) {}

            /* Goals */
            try {
                var goals = _db('os_goals', []);
                goals.forEach(function(g) {
                    if (!g || !g.text) return;
                    items.push({
                        type: 'goal',
                        title: g.text,
                        sub: g.done ? 'Completed' : 'Pending',
                        icon: 'ph-star',
                        color: '#22c55e',
                        action: function() { if (typeof window.switchTab === 'function') window.switchTab('dashboard'); }
                    });
                });
            } catch(_) {}

            /* Routine items */
            try {
                var routines = _db('os_routine', []);
                routines.forEach(function(r) {
                    if (!r || !r.title) return;
                    items.push({
                        type: 'routine',
                        title: r.title,
                        sub: (r.time || '') + (r.cat ? ' · ' + r.cat : ''),
                        icon: 'ph-calendar-check',
                        color: '#22c55e',
                        action: function() { if (typeof window.switchTab === 'function') window.switchTab('routine'); }
                    });
                });
            } catch(_) {}

            /* Individual flashcards */
            try {
                var decks = _db('os_decks', []);
                decks.forEach(function(d) {
                    if (!d || !Array.isArray(d.cards)) return;
                    d.cards.forEach(function(c) {
                        if (!c) return;
                        var front = _stripHtml(c.front || c.q || '');
                        var back  = _stripHtml(c.back  || c.a || '');
                        if (!front) return;
                        items.push({
                            type: 'card',
                            title: front.slice(0, 80),
                            sub: (d.name || 'Deck') + (back ? ' · ' + back.slice(0, 50) : ''),
                            icon: 'ph-cards',
                            color: '#ec4899',
                            deckId: d.id,
                            action: function() { if (typeof window.switchTab === 'function') window.switchTab('cards'); }
                        });
                    });
                });
            } catch(_) {}

            return items;
        }

        /* ── New _p11doSearch that merges original + extended items ── */
        window._p11doSearch = function(q) {
            var _selIdx = -1;
            var results = document.getElementById('p11-search-results');
            if (!results) return;

            /* --- Quick-navigation tabs (same as patches11) --- */
            var tabs = [
                { label:'Dashboard',   icon:'ph-squares-four',      color:'#3b82f6', action:function(){if(typeof window.switchTab==='function')window.switchTab('dashboard');} },
                { label:'Tasks',       icon:'ph-check-circle',      color:'#22c55e', action:function(){if(typeof window.switchTab==='function')window.switchTab('tasks');} },
                { label:'Calendar',    icon:'ph-calendar-blank',    color:'#ec4899', action:function(){if(typeof window.switchTab==='function')window.switchTab('calendar');} },
                { label:'Notes',       icon:'ph-notebook',          color:'#f59e0b', action:function(){if(typeof window.switchTab==='function')window.switchTab('notes');} },
                { label:'Whiteboard',  icon:'ph-pencil-simple',     color:'#8b5cf6', action:function(){if(typeof window.switchTab==='function')window.switchTab('whiteboard');} },
                { label:'Cards',       icon:'ph-cards',             color:'#ec4899', action:function(){if(typeof window.switchTab==='function')window.switchTab('cards');} },
                { label:'Grades',      icon:'ph-chart-bar',         color:'#14b8a6', action:function(){if(typeof window.switchTab==='function')window.switchTab('grades');} },
                { label:'Calculator',  icon:'ph-calculator',        color:'#6b7280', action:function(){if(typeof window.switchTab==='function')window.switchTab('calc');} },
                { label:'Focus Timer', icon:'ph-timer',             color:'#f97316', action:function(){if(typeof window.switchTab==='function')window.switchTab('focus');} },
                { label:'Music',       icon:'ph-music-note',        color:'#8b5cf6', action:function(){if(typeof window.switchTab==='function')window.switchTab('music');} },
                { label:'Formulas',    icon:'ph-math-operations',   color:'#8b5cf6', action:function(){if(typeof window.switchTab==='function')window.switchTab('formulas');} },
                { label:'Forum',       icon:'ph-chats-teardrop',    color:'#3b82f6', action:function(){if(typeof window.switchTab==='function')window.switchTab('forum');} },
                { label:'Routine',     icon:'ph-calendar-check',    color:'#22c55e', action:function(){if(typeof window.switchTab==='function')window.switchTab('routine');} },
                { label:'Attendance',  icon:'ph-user-check',        color:'#14b8a6', action:function(){if(typeof window.switchTab==='function')window.switchTab('attendance');} },
                { label:'Worksheet',   icon:'ph-stack',             color:'#f59e0b', action:function(){if(typeof window.switchTab==='function')window.switchTab('worksheet');} },
                { label:'Settings',    icon:'ph-gear',              color:'#6b7280', action:function(){if(typeof window.openModal==='function')window.openModal('modal-settings');} },
            ];

            var query = q.trim().toLowerCase();
            var matchTabs  = !query ? tabs : tabs.filter(function(t) { return t.label.toLowerCase().indexOf(query) !== -1; });

            /* --- Content items: base (patches11) + extended --- */
            var baseItems = [];
            try {
                /* Tasks */
                (_db('os_tasks', [])).forEach(function(t) {
                    baseItems.push({ type:'task', title:t.text||t.title||'Task', sub:t.date||'', icon:'ph-check-circle', color:'#22c55e', action:function(){if(typeof window.switchTab==='function')window.switchTab('tasks');} });
                });
                /* Notes */
                (_db('os_notes', [])).forEach(function(n) {
                    baseItems.push({ type:'note', title:n.title||'Untitled Note', sub:_stripHtml(n.body||'').slice(0,60), icon:'ph-notebook', color:'#f59e0b', id:n.id, action:function(){window.switchTab&&window.switchTab('notes');setTimeout(function(){if(typeof window.loadNote==='function')window.loadNote(n.id);},200);} });
                });
                /* Formulas */
                (_db('os_formulas', [])).forEach(function(f) {
                    baseItems.push({ type:'formula', title:f.title||'Formula', sub:f.formula||'', icon:'ph-math-operations', color:'#8b5cf6', action:function(){if(typeof window.switchTab==='function')window.switchTab('formulas');} });
                });
                /* Decks (by name) */
                (_db('os_decks', [])).forEach(function(d) {
                    baseItems.push({ type:'deck', title:d.name||'Deck', sub:(d.cards&&d.cards.length||0)+' cards', icon:'ph-cards', color:'#ec4899', action:function(){if(typeof window.switchTab==='function')window.switchTab('cards');} });
                });
            } catch(_) {}

            var extItems = _collectExtended();
            var allItems = baseItems.concat(extItems);

            var matchItems = !query ? [] : allItems.filter(function(it) {
                var combined = ((it.title||'') + ' ' + (it.sub||'')).toLowerCase();
                return combined.indexOf(query) !== -1;
            }).slice(0, 18);

            /* Empty states */
            if (!query && !matchTabs.length) {
                results.innerHTML = '<div class="p11-search-empty"><i class="ph ph-magnifying-glass"></i><span>Start typing to search…</span></div>';
                return;
            }
            if (query && !matchItems.length && !matchTabs.length) {
                results.innerHTML = '<div class="p11-search-empty"><i class="ph ph-smiley-sad"></i><span>No results for "<strong>' + _esc(q) + '</strong>"</span></div>';
                return;
            }

            /* Store tab actions for onclick */
            window._p48_tabActions = matchTabs.map(function(t) { return t.action; });

            function highlight(text, q) {
                if (!q) return _esc(text);
                var lo = (text||'').toLowerCase();
                var idx = lo.indexOf(q.toLowerCase());
                if (idx < 0) return _esc(text);
                return _esc(text.slice(0, idx))
                    + '<mark class="p11-result-mark">' + _esc(text.slice(idx, idx + q.length)) + '</mark>'
                    + _esc(text.slice(idx + q.length));
            }

            var html = '';

            if (matchTabs.length) {
                html += '<div class="p11-result-group-lbl">' + (query ? 'Pages' : 'Quick Navigation') + '</div>';
                html += matchTabs.map(function(t, i) {
                    return '<div class="p11-result-item" data-idx="' + i + '" onclick="if(window._p48_tabActions&&window._p48_tabActions[' + i + '])window._p48_tabActions[' + i + ']();if(typeof window._p11closeSearch===\'function\')window._p11closeSearch()">'
                        + '<div class="p11-result-icon" style="background:' + t.color + '22;color:' + t.color + '"><i class="ph ' + t.icon + '"></i></div>'
                        + '<div class="p11-result-text"><div class="p11-result-title">' + highlight(t.label, query) + '</div></div>'
                        + '<i class="ph ph-arrow-right p11-result-arrow"></i>'
                        + '</div>';
                }).join('');
            }

            if (matchItems.length) {
                var grouped = {};
                matchItems.forEach(function(it) {
                    if (!grouped[it.type]) grouped[it.type] = [];
                    grouped[it.type].push(it);
                });

                var typeLabels = {
                    task:'Tasks', note:'Notes', formula:'Formulas',
                    deck:'Flashcard Decks', card:'Flashcards',
                    event:'Calendar Events', link:'Quick Links',
                    subject:'Subjects', goal:'Goals',
                    routine:'Routine', card:'Flashcards'
                };

                /* Store item actions */
                window._p48_itemActions = [];
                var globalIdx = matchTabs.length;

                Object.keys(grouped).forEach(function(type) {
                    var grpItems = grouped[type];
                    html += '<div class="p11-result-group-lbl">' + (typeLabels[type] || type) + '</div>';
                    html += grpItems.map(function(it) {
                        var gi = globalIdx++;
                        window._p48_itemActions[gi] = it.action;
                        return '<div class="p11-result-item" data-idx="' + gi + '" onclick="if(window._p48_itemActions&&window._p48_itemActions[' + gi + '])window._p48_itemActions[' + gi + ']();if(typeof window._p11closeSearch===\'function\')window._p11closeSearch()">'
                            + '<div class="p11-result-icon" style="background:' + it.color + '22;color:' + it.color + '"><i class="ph ' + it.icon + '"></i></div>'
                            + '<div class="p11-result-text">'
                            + '<div class="p11-result-title">' + highlight(it.title, query) + '</div>'
                            + (it.sub ? '<div class="p11-result-sub">' + _esc(it.sub) + '</div>' : '')
                            + '</div>'
                            + '<i class="ph ph-arrow-right p11-result-arrow"></i>'
                            + '</div>';
                    }).join('');
                });
            }

            results.innerHTML = html;
        };

        return true;
    });

    console.log('[patches48] loaded — picker dedup, settings reorg, more settings, enhanced search');
}());
})();

(() => {
/* ================================================================
   StudentOS — settings-profile-routines.js
   1.  Profile modal — hide "Background" colour row when an FA icon
       is the active pfp (the colour option has no visible effect
       on icon-type profiles so we hide it to reduce confusion).
   2.  Settings Identity section — replace the inline emoji/icon
       grids (injected by patches43) with a compact "Edit Profile"
       button that opens modal-profile.  All changes to avatar,
       emoji, and icon are made exclusively via that modal or via
       the sidebar profile button.
   3.  Worksheet picker — merge "Content blocks" and
       "Utilities & Study Tools" into a single "Blocks" section
       and remove the duplicate "Checklists & Code" section
       injected by patches28 (#p28-new-types-sec).
   ================================================================ */

(function _p49_init() {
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
       1.  PROFILE MODAL — HIDE COLOUR ROW FOR FA ICON PROFILES
       ================================================================ */

    function _p49isIconProfile() {
        var profile = _db('os_profile', {});
        return typeof profile.emoji === 'string' && profile.emoji.indexOf('__fa:') === 0;
    }

    /**
     * Show or hide the "Background:" colour row inside modal-profile
     * based on whether the current pfp is an FA icon.
     */
    function _p49updateColorRow() {
        var modal = document.getElementById('modal-profile');
        if (!modal) return;
        var isIcon = _p49isIconProfile();
        /* The colour row contains a <span> with text "Background:" */
        var divs = modal.querySelectorAll('div');
        for (var i = 0; i < divs.length; i++) {
            var span = divs[i].querySelector(':scope > span');
            if (span && span.textContent.trim() === 'Background:') {
                divs[i].style.display = isIcon ? 'none' : '';
            }
        }
    }

    /* ================================================================
       2.  SETTINGS — COMPACT IDENTITY: REPLACE CLUTTER WITH BUTTON
       ================================================================ */

    function _p49simplifySettings() {
        var settingsProfile = document.querySelector('.p43-settings-profile');
        if (!settingsProfile) return false;

        /* Hide background colour row (contains a span "Background:") */
        var allDivs = settingsProfile.querySelectorAll('div');
        for (var i = 0; i < allDivs.length; i++) {
            var sp = allDivs[i].querySelector(':scope > span');
            if (sp && sp.textContent.trim() === 'Background:') {
                allDivs[i].style.display = 'none';
            }
        }

        /* Hide emoji/icon sections injected by patches43 */
        var p43wrapper = document.getElementById('p43-settings-profile-sections');
        if (p43wrapper) p43wrapper.style.display = 'none';

        /* Hide the original emoji grid */
        var emojiGrid = document.getElementById('settings-emoji-grid');
        if (emojiGrid) emojiGrid.style.display = 'none';

        /* Hide the "Choose Emoji" heading label (if patches47 missed it) */
        var allSmall = settingsProfile.querySelectorAll('.text-xs, .font-bold');
        for (var j = 0; j < allSmall.length; j++) {
            if (allSmall[j].textContent.trim() === 'Choose Emoji') {
                allSmall[j].style.display = 'none';
            }
        }

        /* Hide the original "Upload Photo" button wrapper */
        var mt3s = settingsProfile.querySelectorAll('.mt-3');
        for (var k = 0; k < mt3s.length; k++) {
            var uploadBtn = mt3s[k].querySelector('button');
            if (uploadBtn && uploadBtn.textContent.indexOf('Upload') !== -1) {
                mt3s[k].style.display = 'none';
            }
        }

        /* Add the "Edit Profile" button once */
        if (!document.getElementById('p49-edit-profile-btn')) {
            var editBtn = document.createElement('button');
            editBtn.id        = 'p49-edit-profile-btn';
            editBtn.type      = 'button';
            editBtn.className = 'p49-edit-profile-btn';
            editBtn.innerHTML = '<i class="ph-bold ph-pencil-simple"></i> Edit Profile';
            editBtn.addEventListener('click', function() {
                if (typeof window.openModal === 'function') window.openModal('modal-profile');
            });

            /* Insert after the avatar + name row */
            var firstRow = settingsProfile.querySelector('.flex.items-center.gap-4');
            if (firstRow) {
                firstRow.parentNode.insertBefore(editBtn, firstRow.nextSibling);
            } else {
                settingsProfile.appendChild(editBtn);
            }
        }

        return true;
    }

    /* Run once the settings profile container exists in the DOM */
    _wait(function() {
        return _p49simplifySettings();
    }, 200, 10000);

    /* ================================================================
       SHARED openModal HOOK
       Handles profile-modal colour row AND settings simplification.
       ================================================================ */

    _wait(function() {
        if (typeof window.openModal !== 'function') return false;
        if (window._p49modalHooked) return true;
        window._p49modalHooked = true;

        var _orig = window.openModal;
        window.openModal = function(id) {
            _orig.apply(this, arguments);
            if (id === 'modal-profile') {
                /* Update colour row visibility after the modal is shown */
                setTimeout(_p49updateColorRow, 0);
            }
            if (id === 'modal-settings') {
                /* Re-run simplification after patches43 has synced its sections */
                setTimeout(_p49simplifySettings, 250);
            }
        };
        return true;
    });

    /* Also update the colour row whenever profile state changes */
    _wait(function() {
        if (typeof window.renderProfileDisplay !== 'function') return false;
        if (window._p49renderHooked) return true;
        window._p49renderHooked = true;

        var _orig = window.renderProfileDisplay;
        window.renderProfileDisplay = function() {
            _orig.apply(this, arguments);
            _p49updateColorRow();
        };
        return true;
    });

    /* ================================================================
       3.  WORKSHEET PICKER — ONE UNIFIED "BLOCKS" CATEGORY
           Runs at 400 ms — after patches28 (240 ms) and
           patches42 (100 ms) have both injected their sections.
       ================================================================ */

    _wait(function() {
        if (typeof window.p19_wbOpenPicker !== 'function') return false;
        if (window._p49pickerDone) return true;
        window._p49pickerDone = true;

        var _orig = window.p19_wbOpenPicker;
        window.p19_wbOpenPicker = function() {
            _orig.apply(this, arguments);
            setTimeout(function() {
                var sheet = document.getElementById('p19-ws-picker-sheet');
                if (!sheet) return;

                /* 1. Remove duplicate p28 "Checklists & Code" section */
                var p28dup = sheet.querySelector('#p28-new-types-sec');
                if (p28dup) p28dup.remove();

                /* 2. Locate the patches42 unified section */
                var p42sec  = sheet.querySelector('#p42-picker-sec');
                if (!p42sec) return;

                /* 3. Rename its header from "Utilities & Study Tools" → "Blocks" */
                var p42hdr  = p42sec.querySelector('.p19-picker-section-hdr');
                if (p42hdr) p42hdr.textContent = 'Blocks';

                var p42grid = p42sec.querySelector('.p19-picker-block-types');
                if (!p42grid) return;

                /* 4. Find the original p19 "Content blocks" section (no ID,
                      contains Heading / Text note / Divider buttons) */
                var sections = sheet.querySelectorAll('.p19-picker-section');
                var contentSec = null;
                for (var i = 0; i < sections.length; i++) {
                    var hdr = sections[i].querySelector('.p19-picker-section-hdr');
                    if (hdr && hdr.textContent.trim() === 'Content blocks') {
                        contentSec = sections[i];
                        break;
                    }
                }

                if (contentSec) {
                    /* Move heading/text/divider buttons to the top of #p42-picker-sec */
                    var contentGrid = contentSec.querySelector('.p19-picker-block-types');
                    if (contentGrid) {
                        var btns = Array.from(contentGrid.querySelectorAll('.p19-picker-type-btn'));
                        var firstChild = p42grid.firstChild;
                        btns.reverse().forEach(function(btn) {
                            p42grid.insertBefore(btn, firstChild);
                            firstChild = btn;
                        });
                    }
                    contentSec.remove();
                }

                /* 5. Remove the patches22 duplicate Checklist button — patches22 added
                      it to the content-blocks grid at 60 ms; after the merge above it
                      ends up inside p42grid alongside patches42's own Checklist entry. */
                var p22cl = p42grid.querySelector('[data-p22cl]');
                if (p22cl) p22cl.remove();
            }, 400);
        };

        return true;
    });

    console.log('[patches49] loaded — icon colour row, settings edit button, unified picker, checklist dedup');
}());
})();
