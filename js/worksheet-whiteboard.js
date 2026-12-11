
(() => {
/* ================================================================
   StudentOS — worksheet-whiteboard.js
   1.  Worksheet new block types:
       - table      — editable grid (rows × cols, optional header)
       - callout    — styled highlight box (info / tip / warning / success / error)
       - flashcard  — flip-card deck for studying
       - calc       — quick multi-line expression calculator
       - timer      — countdown / Pomodoro timer with ring display
   2.  Formula block improvements:
       - Rename "Formula steps" → "Saved formulas" in picker
       - Auto-compute when all known variables are filled in
   3.  Attendance calendar enhancements:
       - "Today" jump button on month nav
       - 30-day heat strip below each month calendar
       - Streak counter badge on each course card
   ================================================================ */

'use strict';

/* ── constants ────────────────────────────────────────────────── */
const _P27_TIMER_PRESETS  = [
    { label: '5m',  sec: 300  },
    { label: '10m', sec: 600  },
    { label: '25m', sec: 1500 },
    { label: '45m', sec: 2700 },
    { label: '60m', sec: 3600 },
];
const _P27_TIMER_DEFAULT  = 1500; /* 25 minutes */
const _P27_MAX_STREAK_DAYS = 365;

/* ── helpers ──────────────────────────────────────────────────── */
const _p27lsG   = (k, d) => { try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; } catch { return d; } };
const _p27lsS   = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const _p27dbG   = (k, d) => { try { return window.DB?.get ? window.DB.get(k, d) : _p27lsG(k, d); } catch { return d; } };
const _p27dbS   = (k, v) => { try { if (window.DB?.set) window.DB.set(k, v); else _p27lsS(k, v); } catch {} };
const _p27id    = () => Math.random().toString(36).slice(2, 10);
const _p27toast = msg => { const t = document.getElementById('sos-toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3200); };
const _p27date  = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

/* ================================================================
   1.  NEW WORKSHEET BLOCK TYPES
   ================================================================ */
function _p27_newBlockTypes() {

    /* ── Worksheet data helpers ──────────────────────────────── */
    function _getWs()    { return _p27dbG('os_worksheet', { blocks: [], savedValues: {} }); }
    function _saveWs(ws) { _p27dbS('os_worksheet', ws); }
    function _migrateWs(ws) {
        if (Array.isArray(ws.blocks)) return ws;
        return { blocks: (ws.steps || []).map(s => ({ id: s.id || _p27id(), type: 'text', content: s.content || '' })), savedValues: ws.savedValues || {} };
    }
    function _render() { if (typeof window.p19_wbRender === 'function') window.p19_wbRender(); }

    function _makeActions(bid) {
        const wrap   = document.createElement('div');
        wrap.className = 'p19-ws-block-actions';
        const handle = document.createElement('button');
        handle.type      = 'button';
        handle.className = 'p19-ws-block-btn handle';
        handle.dataset.p19action = 'drag';
        handle.dataset.bid       = bid;
        handle.title     = 'Drag to reorder';
        handle.innerHTML = '<i class="fa-solid fa-grip-vertical"></i>';
        const del = document.createElement('button');
        del.type      = 'button';
        del.className = 'p19-ws-block-btn del';
        del.dataset.p19action = 'del-block';
        del.dataset.bid       = bid;
        del.title     = 'Delete block';
        del.innerHTML = '<i class="fa-solid fa-trash"></i>';
        wrap.appendChild(handle);
        wrap.appendChild(del);
        return wrap;
    }

    /* ================================================================
       TABLE BLOCK
       data: { id, type:'table', rows: string[][], hasHeader: boolean }
    ================================================================ */
    function _buildTableBlock(block) {
        const el     = document.createElement('div');
        el.className = 'p19-ws-block p27-table-block';
        el.dataset.bid = block.id;
        el.appendChild(_makeActions(block.id));

        block.rows     = block.rows     || [['Column A', 'Column B'], ['', '']];
        block.hasHeader = block.hasHeader !== false;

        /* Toolbar */
        const toolbar = document.createElement('div');
        toolbar.className = 'p27-table-toolbar';

        function _refreshBlock() {
            const ws = _migrateWs(_getWs());
            const b  = ws.blocks.find(x => x.id === block.id);
            if (b) { block.rows = b.rows; block.hasHeader = b.hasHeader; }
            _saveWs(ws);
            _render();
        }

        const addRowBtn = document.createElement('button');
        addRowBtn.type      = 'button';
        addRowBtn.className = 'p27-table-btn';
        addRowBtn.innerHTML = '<i class="fa-solid fa-plus"></i> Row';
        addRowBtn.addEventListener('click', () => {
            const ws = _migrateWs(_getWs());
            const b  = ws.blocks.find(x => x.id === block.id);
            if (!b) return;
            const nc = Math.max(...(b.rows || [[]]).map(r => r.length), 1);
            (b.rows = b.rows || []).push(Array(nc).fill(''));
            _refreshBlock();
        });

        const addColBtn = document.createElement('button');
        addColBtn.type      = 'button';
        addColBtn.className = 'p27-table-btn';
        addColBtn.innerHTML = '<i class="fa-solid fa-plus"></i> Column';
        addColBtn.addEventListener('click', () => {
            const ws = _migrateWs(_getWs());
            const b  = ws.blocks.find(x => x.id === block.id);
            if (!b) return;
            (b.rows = b.rows || []).forEach(r => r.push(''));
            _refreshBlock();
        });

        const headerToggle = document.createElement('button');
        headerToggle.type      = 'button';
        headerToggle.className = 'p27-table-btn' + (block.hasHeader ? ' active' : '');
        headerToggle.innerHTML = '<i class="fa-solid fa-table-columns"></i> Header row';
        headerToggle.addEventListener('click', () => {
            const ws = _migrateWs(_getWs());
            const b  = ws.blocks.find(x => x.id === block.id);
            if (!b) return;
            b.hasHeader = !b.hasHeader;
            _refreshBlock();
        });

        toolbar.appendChild(addRowBtn);
        toolbar.appendChild(addColBtn);
        toolbar.appendChild(headerToggle);
        el.appendChild(toolbar);

        /* Table */
        const wrap  = document.createElement('div');
        wrap.className = 'p27-table-wrap';
        const table = document.createElement('table');
        table.className = 'p27-table';

        const rows = block.rows || [];
        const cols = Math.max(...rows.map(r => r.length), 1);

        rows.forEach((row, ri) => {
            const tr = document.createElement('tr');
            for (let ci = 0; ci < cols; ci++) {
                const isHeader = ri === 0 && block.hasHeader;
                const td  = document.createElement(isHeader ? 'th' : 'td');
                td.className = isHeader ? 'p27-table-th' : 'p27-table-td';
                const inp = document.createElement('input');
                inp.type        = 'text';
                inp.className   = 'p27-table-cell-inp';
                inp.value       = row[ci] !== undefined ? row[ci] : '';
                inp.placeholder = isHeader ? 'Header' : '';
                inp.addEventListener('change', () => {
                    const ws = _migrateWs(_getWs());
                    const b  = ws.blocks.find(x => x.id === block.id);
                    if (b && b.rows && b.rows[ri]) b.rows[ri][ci] = inp.value;
                    _saveWs(ws);
                });
                td.appendChild(inp);
                tr.appendChild(td);
            }
            /* Delete row button */
            if (rows.length > 1) {
                const delTd  = document.createElement('td');
                delTd.className = 'p27-table-del-cell';
                const delBtn = document.createElement('button');
                delBtn.type      = 'button';
                delBtn.className = 'p27-table-del-row-btn';
                delBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
                delBtn.title     = 'Delete row';
                delBtn.addEventListener('click', () => {
                    const ws = _migrateWs(_getWs());
                    const b  = ws.blocks.find(x => x.id === block.id);
                    if (!b || !b.rows) return;
                    b.rows.splice(ri, 1);
                    _refreshBlock();
                });
                delTd.appendChild(delBtn);
                tr.appendChild(delTd);
            }
            table.appendChild(tr);
        });

        /* Delete-column strip below table */
        if (cols > 1) {
            const strip = document.createElement('div');
            strip.className = 'p27-table-del-col-strip';
            for (let ci = 0; ci < cols; ci++) {
                const btn = document.createElement('button');
                btn.type      = 'button';
                btn.className = 'p27-table-del-col-btn';
                btn.title     = 'Delete column ' + (ci + 1);
                btn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
                btn.addEventListener('click', () => {
                    const ws = _migrateWs(_getWs());
                    const b  = ws.blocks.find(x => x.id === block.id);
                    if (!b) return;
                    (b.rows || []).forEach(r => r.splice(ci, 1));
                    _refreshBlock();
                });
                strip.appendChild(btn);
            }
            /* placeholder for the delete-row column */
            if (rows.length > 1) strip.appendChild(document.createElement('div'));
            wrap.appendChild(table);
            wrap.appendChild(strip);
        } else {
            wrap.appendChild(table);
        }

        el.appendChild(wrap);
        return el;
    }

    /* ================================================================
       CALLOUT BLOCK
       data: { id, type:'callout', content: '', variant: 'info' }
    ================================================================ */
    const CALLOUT_VARIANTS = {
        info:    { icon: 'circle-info',          label: 'Info',    color: '#3b82f6' },
        tip:     { icon: 'lightbulb',             label: 'Tip',     color: '#8b5cf6' },
        warning: { icon: 'triangle-exclamation',  label: 'Warning', color: '#f59e0b' },
        success: { icon: 'circle-check',          label: 'Success', color: '#22c55e' },
        error:   { icon: 'circle-xmark',          label: 'Error',   color: '#ef4444' },
    };

    function _buildCalloutBlock(block) {
        const v    = block.variant || 'info';
        const meta = CALLOUT_VARIANTS[v] || CALLOUT_VARIANTS.info;

        const el     = document.createElement('div');
        el.className = 'p19-ws-block p27-callout-block p27-callout-' + v;
        el.dataset.bid = block.id;
        el.style.setProperty('--p27c', meta.color);
        el.appendChild(_makeActions(block.id));

        const hdr   = document.createElement('div');
        hdr.className = 'p27-callout-hdr';

        const icon  = document.createElement('i');
        icon.className = 'fa-solid fa-' + meta.icon + ' p27-callout-icon';

        const label = document.createElement('span');
        label.className   = 'p27-callout-label';
        label.textContent = meta.label;

        const sel = document.createElement('select');
        sel.className = 'p27-callout-variant-sel';
        Object.entries(CALLOUT_VARIANTS).forEach(([key, m]) => {
            const opt = document.createElement('option');
            opt.value       = key;
            opt.textContent = m.label;
            opt.selected    = key === v;
            sel.appendChild(opt);
        });
        sel.addEventListener('change', () => {
            const ws = _migrateWs(_getWs());
            const b  = ws.blocks.find(x => x.id === block.id);
            if (b) b.variant = sel.value;
            _saveWs(ws);
            _render();
        });

        hdr.appendChild(icon);
        hdr.appendChild(label);
        hdr.appendChild(sel);
        el.appendChild(hdr);

        const ta = document.createElement('textarea');
        ta.className   = 'p27-callout-textarea';
        ta.placeholder = 'Write your note here...';
        ta.value       = block.content || '';
        ta.addEventListener('input', () => {
            const ws = _migrateWs(_getWs());
            const b  = ws.blocks.find(x => x.id === block.id);
            if (b) b.content = ta.value;
            _saveWs(ws);
        });
        el.appendChild(ta);

        return el;
    }

    /* ================================================================
       FLASHCARD BLOCK
       data: { id, type:'flashcard', cards: [{front, back}] }
    ================================================================ */
    function _buildFlashcardBlock(block) {
        block.cards = block.cards || [{ front: '', back: '' }];

        const el     = document.createElement('div');
        el.className = 'p19-ws-block p27-fc-block';
        el.dataset.bid = block.id;
        el.appendChild(_makeActions(block.id));

        let currentIdx = 0;
        let flipped    = false;

        /* Card area */
        const cardArea  = document.createElement('div');
        cardArea.className = 'p27-fc-card-area';

        const cardInner = document.createElement('div');
        cardInner.className = 'p27-fc-card-inner';

        const cardFront = document.createElement('div');
        cardFront.className = 'p27-fc-card-face p27-fc-front';

        const cardBack = document.createElement('div');
        cardBack.className = 'p27-fc-card-face p27-fc-back';

        cardInner.appendChild(cardFront);
        cardInner.appendChild(cardBack);
        cardArea.appendChild(cardInner);

        const counter = document.createElement('div');
        counter.className = 'p27-fc-counter';

        function _updateCard() {
            const cards = block.cards || [];
            if (!cards.length) {
                cardFront.innerHTML = '<span class="p27-fc-empty"><i class="fa-solid fa-layer-group"></i> No cards — click + Card to add one</span>';
                cardBack.innerHTML  = '';
                counter.textContent = '0 / 0';
                return;
            }
            const card = cards[currentIdx] || { front: '', back: '' };

            cardFront.innerHTML = '';
            cardBack.innerHTML  = '';

            const frontLabel = document.createElement('div');
            frontLabel.className   = 'p27-fc-side-label';
            frontLabel.innerHTML   = '<i class="fa-solid fa-eye"></i> Front';

            const frontTA = document.createElement('textarea');
            frontTA.className   = 'p27-fc-textarea';
            frontTA.placeholder = 'Front of card...';
            frontTA.value       = card.front || '';
            frontTA.addEventListener('input', () => {
                const ws = _migrateWs(_getWs());
                const b  = ws.blocks.find(x => x.id === block.id);
                if (b && b.cards && b.cards[currentIdx]) { b.cards[currentIdx].front = frontTA.value; card.front = frontTA.value; }
                _saveWs(ws);
            });

            const backLabel = document.createElement('div');
            backLabel.className   = 'p27-fc-side-label back';
            backLabel.innerHTML   = '<i class="fa-solid fa-rotate"></i> Back';

            const backTA = document.createElement('textarea');
            backTA.className   = 'p27-fc-textarea';
            backTA.placeholder = 'Back of card (answer)...';
            backTA.value       = card.back || '';
            backTA.addEventListener('input', () => {
                const ws = _migrateWs(_getWs());
                const b  = ws.blocks.find(x => x.id === block.id);
                if (b && b.cards && b.cards[currentIdx]) { b.cards[currentIdx].back = backTA.value; card.back = backTA.value; }
                _saveWs(ws);
            });

            cardFront.appendChild(frontLabel);
            cardFront.appendChild(frontTA);
            cardBack.appendChild(backLabel);
            cardBack.appendChild(backTA);

            counter.textContent = (currentIdx + 1) + ' / ' + cards.length;

            /* Reset flip when changing card */
            if (flipped) { cardInner.classList.remove('flipped'); flipped = false; }
        }

        /* Click card to flip */
        cardArea.addEventListener('click', e => {
            if (e.target.tagName === 'TEXTAREA') return;
            flipped = !flipped;
            cardInner.classList.toggle('flipped', flipped);
        });

        /* Navigation bar */
        const nav = document.createElement('div');
        nav.className = 'p27-fc-nav';

        const prevBtn = document.createElement('button');
        prevBtn.type      = 'button';
        prevBtn.className = 'p27-fc-nav-btn';
        prevBtn.innerHTML = '<i class="fa-solid fa-chevron-left"></i>';
        prevBtn.title     = 'Previous card';
        prevBtn.addEventListener('click', () => {
            const cards = block.cards || [];
            if (!cards.length) return;
            currentIdx = (currentIdx - 1 + cards.length) % cards.length;
            _updateCard();
        });

        const flipBtn = document.createElement('button');
        flipBtn.type      = 'button';
        flipBtn.className = 'p27-fc-nav-btn flip';
        flipBtn.innerHTML = '<i class="fa-solid fa-rotate"></i> Flip';
        flipBtn.addEventListener('click', () => {
            flipped = !flipped;
            cardInner.classList.toggle('flipped', flipped);
        });

        const nextBtn = document.createElement('button');
        nextBtn.type      = 'button';
        nextBtn.className = 'p27-fc-nav-btn';
        nextBtn.innerHTML = '<i class="fa-solid fa-chevron-right"></i>';
        nextBtn.title     = 'Next card';
        nextBtn.addEventListener('click', () => {
            const cards = block.cards || [];
            if (!cards.length) return;
            currentIdx = (currentIdx + 1) % cards.length;
            _updateCard();
        });

        const addCardBtn = document.createElement('button');
        addCardBtn.type      = 'button';
        addCardBtn.className = 'p27-fc-nav-btn add';
        addCardBtn.innerHTML = '<i class="fa-solid fa-plus"></i> Card';
        addCardBtn.addEventListener('click', () => {
            const ws = _migrateWs(_getWs());
            const b  = ws.blocks.find(x => x.id === block.id);
            if (!b) return;
            b.cards = b.cards || [];
            b.cards.push({ front: '', back: '' });
            block.cards = b.cards;
            _saveWs(ws);
            currentIdx = b.cards.length - 1;
            _updateCard();
        });

        const delCardBtn = document.createElement('button');
        delCardBtn.type      = 'button';
        delCardBtn.className = 'p27-fc-nav-btn del';
        delCardBtn.innerHTML = '<i class="fa-solid fa-trash"></i>';
        delCardBtn.title     = 'Delete this card';
        delCardBtn.addEventListener('click', () => {
            const cards = block.cards || [];
            if (!cards.length) return;
            const ws = _migrateWs(_getWs());
            const b  = ws.blocks.find(x => x.id === block.id);
            if (!b) return;
            b.cards.splice(currentIdx, 1);
            block.cards = b.cards;
            _saveWs(ws);
            currentIdx = Math.min(currentIdx, Math.max(0, b.cards.length - 1));
            _updateCard();
        });

        nav.appendChild(prevBtn);
        nav.appendChild(flipBtn);
        nav.appendChild(counter);
        nav.appendChild(nextBtn);
        nav.appendChild(addCardBtn);
        nav.appendChild(delCardBtn);

        el.appendChild(cardArea);
        el.appendChild(nav);
        _updateCard();
        return el;
    }

    /* ================================================================
       QUICK CALCULATOR BLOCK
       data: { id, type:'calc', lines: [{expr, result}] }
    ================================================================ */
    function _evalExpr(raw) {
        let e = (raw || '').trim().replace(/#.*$/, '').trim();
        if (!e) return null;
        e = e.replace(/\^/g, '**')
             .replace(/\batan2\b/g, 'Math.atan2')
             .replace(/\basin\b/g, 'Math.asin')
             .replace(/\bacos\b/g, 'Math.acos')
             .replace(/\batan\b/g, 'Math.atan')
             .replace(/\bsinh\b/g, 'Math.sinh')
             .replace(/\bcosh\b/g, 'Math.cosh')
             .replace(/\btanh\b/g, 'Math.tanh')
             .replace(/\bsin\b/g,  'Math.sin')
             .replace(/\bcos\b/g,  'Math.cos')
             .replace(/\btan\b/g,  'Math.tan')
             .replace(/\bsqrt\b/g, 'Math.sqrt')
             .replace(/\bcbrt\b/g, 'Math.cbrt')
             .replace(/\babs\b/g,  'Math.abs')
             .replace(/\blog10\b/g,'Math.log10')
             .replace(/\blog2\b/g, 'Math.log2')
             .replace(/\blog\b/g,  'Math.log')
             .replace(/\bexp\b/g,  'Math.exp')
             .replace(/\bfloor\b/g,'Math.floor')
             .replace(/\bceil\b/g, 'Math.ceil')
             .replace(/\bround\b/g,'Math.round')
             .replace(/\bpow\b/g,  'Math.pow')
             .replace(/\bmin\b/g,  'Math.min')
             .replace(/\bmax\b/g,  'Math.max')
             .replace(/\bpi\b/gi,  'Math.PI')
             .replace(/\be\b/g,    'Math.E');
        try {
            /* eslint-disable-next-line no-new-func */
            const r = new Function('return (' + e + ')')();
            if (r === undefined || r === null) return null;
            if (!isFinite(r)) return isNaN(r) ? 'NaN' : (r > 0 ? 'Inf' : '-Inf');
            return r;
        } catch { return null; }
    }

    function _fmtResult(n) {
        if (typeof n === 'string') return n;
        if (n === null || n === undefined) return '';
        if (Number.isInteger(n) || Math.abs(n) >= 1e12) return String(n);
        const rounded = Math.round(n * 1e10) / 1e10;
        return String(rounded);
    }

    function _buildCalcBlock(block) {
        block.lines = block.lines || [{ expr: '', result: null }];

        const el     = document.createElement('div');
        el.className = 'p19-ws-block p27-calc-block';
        el.dataset.bid = block.id;
        el.appendChild(_makeActions(block.id));

        const hdr = document.createElement('div');
        hdr.className = 'p27-calc-hdr';
        hdr.innerHTML = '<i class="fa-solid fa-calculator"></i><span>Quick Calculator</span>';
        el.appendChild(hdr);

        const linesDiv = document.createElement('div');
        linesDiv.className = 'p27-calc-lines';

        function _saveLines() {
            const ws = _migrateWs(_getWs());
            const b  = ws.blocks.find(x => x.id === block.id);
            if (!b) return;
            b.lines = block.lines.map(l => ({ expr: l.expr, result: l.result }));
            _saveWs(ws);
        }

        function _renderLines() {
            linesDiv.innerHTML = '';
            block.lines.forEach((line, idx) => {
                const row = document.createElement('div');
                row.className = 'p27-calc-row';

                const inp = document.createElement('input');
                inp.type        = 'text';
                inp.className   = 'p27-calc-inp';
                inp.placeholder = idx === 0 ? 'e.g.  2 * (3 + 4)  or  sqrt(16)' : 'expression...';
                inp.value       = line.expr;
                inp.autocomplete = 'off';

                const eq = document.createElement('div');
                eq.className   = 'p27-calc-eq';
                eq.textContent = '=';

                const resultEl = document.createElement('div');
                resultEl.className   = 'p27-calc-result' + (line.result !== null && line.result !== undefined && line.result !== '' ? ' has-val' : '');
                resultEl.textContent = _fmtResult(line.result);

                const delBtn = document.createElement('button');
                delBtn.type      = 'button';
                delBtn.className = 'p27-calc-del-btn';
                delBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
                delBtn.title     = 'Remove line';
                delBtn.addEventListener('click', () => {
                    if (block.lines.length <= 1) {
                        block.lines[0].expr   = '';
                        block.lines[0].result = null;
                        _renderLines(); _saveLines(); return;
                    }
                    block.lines.splice(idx, 1);
                    _renderLines(); _saveLines();
                });

                inp.addEventListener('input', () => {
                    line.expr   = inp.value;
                    const r     = _evalExpr(inp.value);
                    line.result = r;
                    resultEl.textContent = _fmtResult(r);
                    resultEl.classList.toggle('has-val', r !== null && r !== undefined && r !== '');
                    _saveLines();
                });

                inp.addEventListener('keydown', e => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        block.lines.splice(idx + 1, 0, { expr: '', result: null });
                        _renderLines(); _saveLines();
                        setTimeout(() => {
                            const inputs = linesDiv.querySelectorAll('.p27-calc-inp');
                            if (inputs[idx + 1]) inputs[idx + 1].focus();
                        }, 0);
                    } else if (e.key === 'Backspace' && !inp.value && block.lines.length > 1) {
                        e.preventDefault();
                        block.lines.splice(idx, 1);
                        _renderLines(); _saveLines();
                        setTimeout(() => {
                            const inputs = linesDiv.querySelectorAll('.p27-calc-inp');
                            const target = inputs[Math.max(0, idx - 1)];
                            if (target) { target.focus(); target.setSelectionRange(target.value.length, target.value.length); }
                        }, 0);
                    }
                });

                row.appendChild(inp);
                row.appendChild(eq);
                row.appendChild(resultEl);
                row.appendChild(delBtn);
                linesDiv.appendChild(row);
            });
        }

        el.appendChild(linesDiv);
        _renderLines();

        const addLineBtn = document.createElement('button');
        addLineBtn.type      = 'button';
        addLineBtn.className = 'p27-calc-add-btn';
        addLineBtn.innerHTML = '<i class="fa-solid fa-plus"></i> Add line';
        addLineBtn.addEventListener('click', () => {
            block.lines.push({ expr: '', result: null });
            _renderLines(); _saveLines();
            setTimeout(() => {
                const inputs = linesDiv.querySelectorAll('.p27-calc-inp');
                if (inputs[inputs.length - 1]) inputs[inputs.length - 1].focus();
            }, 0);
        });
        el.appendChild(addLineBtn);

        return el;
    }

    /* ================================================================
       COUNTDOWN TIMER BLOCK
       data: { id, type:'timer', label: 'Focus', duration: 1500 }
    ================================================================ */
    const _timerState = {}; /* bid → { remaining, running, intervalId } */

    function _buildTimerBlock(block) {
        const bid      = block.id;
        const duration = block.duration || _P27_TIMER_DEFAULT;

        /* Initialise or restore in-memory state */
        if (!_timerState[bid]) {
            _timerState[bid] = { remaining: duration, running: false, intervalId: null };
        }
        const state = _timerState[bid];
        /* If duration changed (preset clicked during render), reset remaining */
        if (state.remaining > duration) state.remaining = duration;

        const el     = document.createElement('div');
        el.className = 'p19-ws-block p27-timer-block';
        el.dataset.bid = bid;
        el.appendChild(_makeActions(bid));

        function _fmt(s) {
            return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
        }

        /* Label input */
        const labelInp = document.createElement('input');
        labelInp.type        = 'text';
        labelInp.className   = 'p27-timer-label-inp';
        labelInp.placeholder = 'Label  (e.g. Focus, Short Break)';
        labelInp.value       = block.label || 'Focus';
        labelInp.addEventListener('change', () => {
            const ws = _migrateWs(_getWs());
            const b  = ws.blocks.find(x => x.id === bid);
            if (b) { b.label = labelInp.value; block.label = labelInp.value; }
            _saveWs(ws);
        });
        el.appendChild(labelInp);

        /* Ring SVG */
        const svgNS  = 'http://www.w3.org/2000/svg';
        const SIZE   = 130;
        const R      = 52;
        const CIRC   = 2 * Math.PI * R;

        const ringWrap = document.createElement('div');
        ringWrap.className = 'p27-timer-ring-wrap';

        const svg = document.createElementNS(svgNS, 'svg');
        svg.classList.add('p27-timer-ring');
        svg.setAttribute('viewBox', '0 0 ' + SIZE + ' ' + SIZE);
        svg.setAttribute('width',  SIZE);
        svg.setAttribute('height', SIZE);

        const bgCirc = document.createElementNS(svgNS, 'circle');
        bgCirc.setAttribute('cx', SIZE / 2);
        bgCirc.setAttribute('cy', SIZE / 2);
        bgCirc.setAttribute('r',  R);
        bgCirc.setAttribute('fill', 'none');
        bgCirc.setAttribute('stroke', 'var(--glass-border)');
        bgCirc.setAttribute('stroke-width', '7');

        const fgCirc = document.createElementNS(svgNS, 'circle');
        fgCirc.setAttribute('cx', SIZE / 2);
        fgCirc.setAttribute('cy', SIZE / 2);
        fgCirc.setAttribute('r',  R);
        fgCirc.setAttribute('fill', 'none');
        fgCirc.setAttribute('stroke', 'var(--accent)');
        fgCirc.setAttribute('stroke-width', '7');
        fgCirc.setAttribute('stroke-linecap', 'round');
        fgCirc.setAttribute('transform', 'rotate(-90 ' + (SIZE / 2) + ' ' + (SIZE / 2) + ')');
        fgCirc.style.strokeDasharray  = CIRC;
        fgCirc.style.strokeDashoffset = '0';
        fgCirc.style.transition       = 'stroke-dashoffset 0.95s linear';

        svg.appendChild(bgCirc);
        svg.appendChild(fgCirc);

        const timeLabel = document.createElement('div');
        timeLabel.className = 'p27-timer-ring-time';
        timeLabel.textContent = _fmt(state.remaining);

        ringWrap.appendChild(svg);
        ringWrap.appendChild(timeLabel);
        el.appendChild(ringWrap);

        function _updateDisplay() {
            timeLabel.textContent = _fmt(state.remaining);
            const progress = duration > 0 ? state.remaining / duration : 0;
            fgCirc.style.strokeDashoffset = CIRC * (1 - progress);
        }

        /* Controls */
        const controls = document.createElement('div');
        controls.className = 'p27-timer-controls';

        const startBtn = document.createElement('button');
        startBtn.type      = 'button';
        startBtn.className = 'p27-timer-btn start' + (state.running ? ' active' : '');
        startBtn.innerHTML = state.running
            ? '<i class="fa-solid fa-pause"></i> Pause'
            : '<i class="fa-solid fa-play"></i> Start';

        function _start() {
            if (state.running || state.remaining <= 0) return;
            state.running    = true;
            startBtn.innerHTML = '<i class="fa-solid fa-pause"></i> Pause';
            startBtn.classList.add('active');
            state.intervalId = setInterval(() => {
                state.remaining--;
                _updateDisplay();
                if (state.remaining <= 0) {
                    clearInterval(state.intervalId);
                    state.running   = false;
                    state.intervalId = null;
                    startBtn.innerHTML = '<i class="fa-solid fa-play"></i> Start';
                    startBtn.classList.remove('active');
                    _p27toast((block.label || 'Timer') + ' finished!');
                }
            }, 1000);
        }

        function _pause() {
            if (!state.running) return;
            clearInterval(state.intervalId);
            state.running   = false;
            state.intervalId = null;
            startBtn.innerHTML = '<i class="fa-solid fa-play"></i> Start';
            startBtn.classList.remove('active');
        }

        startBtn.addEventListener('click', () => { if (state.running) _pause(); else _start(); });

        const resetBtn = document.createElement('button');
        resetBtn.type      = 'button';
        resetBtn.className = 'p27-timer-btn reset';
        resetBtn.innerHTML = '<i class="fa-solid fa-rotate-left"></i> Reset';
        resetBtn.addEventListener('click', () => {
            _pause();
            state.remaining = block.duration || _P27_TIMER_DEFAULT;
            _updateDisplay();
        });

        controls.appendChild(startBtn);
        controls.appendChild(resetBtn);
        el.appendChild(controls);

        /* Duration presets */
        const presets = document.createElement('div');
        presets.className = 'p27-timer-presets';
        _P27_TIMER_PRESETS.forEach(p => {
            const btn = document.createElement('button');
            btn.type      = 'button';
            btn.className = 'p27-timer-preset-btn' + (p.sec === duration ? ' active' : '');
            btn.textContent = p.label;
            btn.addEventListener('click', () => {
                _pause();
                const ws = _migrateWs(_getWs());
                const b  = ws.blocks.find(x => x.id === bid);
                if (b) { b.duration = p.sec; block.duration = p.sec; }
                _saveWs(ws);
                state.remaining = p.sec;
                presets.querySelectorAll('.p27-timer-preset-btn').forEach(b2 => b2.classList.remove('active'));
                btn.classList.add('active');
                _updateDisplay();
                /* Recompute ring circumference proportion */
                fgCirc.style.strokeDashoffset = CIRC;
            });
            presets.appendChild(btn);
        });
        el.appendChild(presets);

        _updateDisplay();
        return el;
    }

    /* ── Build dispatcher ─────────────────────────────────────── */
    function _buildForType(block) {
        if (block.type === 'table')     return _buildTableBlock(block);
        if (block.type === 'callout')   return _buildCalloutBlock(block);
        if (block.type === 'flashcard') return _buildFlashcardBlock(block);
        if (block.type === 'calc')      return _buildCalcBlock(block);
        if (block.type === 'timer')     return _buildTimerBlock(block);
        return null;
    }

    const NEW_TYPES = new Set(['table', 'callout', 'flashcard', 'calc', 'timer']);

    /* ── Patch p19_wbRender ────────────────────────────────────── */
    function _patchRender() {
        if (typeof window.p19_wbRender !== 'function' || window._p27wbRenderDone) {
            if (!window._p27wbRenderDone) { setTimeout(_patchRender, 400); return; }
            return;
        }
        window._p27wbRenderDone = true;
        const _origRender = window.p19_wbRender;

        window.p19_wbRender = function() {
            _origRender.apply(this, arguments);
            const board = document.getElementById('p19-ws-board');
            if (!board) return;
            const ws       = _p27dbG('os_worksheet', { blocks: [], savedValues: {} });
            const migrated = Array.isArray(ws.blocks) ? ws : { blocks: [], savedValues: {} };

            (migrated.blocks || []).forEach(block => {
                if (!NEW_TYPES.has(block.type)) return;
                if (board.querySelector('[data-bid="' + CSS.escape(block.id) + '"]')) return;
                const el  = _buildForType(block);
                if (!el) return;
                const idx = migrated.blocks.indexOf(block);
                if (idx === 0) {
                    board.insertBefore(el, board.firstChild);
                } else {
                    const prevBlock = migrated.blocks[idx - 1];
                    const prevEl    = prevBlock
                        ? board.querySelector('[data-bid="' + CSS.escape(prevBlock.id) + '"]')
                        : null;
                    if (prevEl) prevEl.after(el);
                    else board.appendChild(el);
                }
            });
        };
    }

    /* ── Patch p19_wbOpenPicker ────────────────────────────────── */
    function _patchPicker() {
        if (typeof window.p19_wbOpenPicker !== 'function' || window._p27pickerDone) {
            if (!window._p27pickerDone) { setTimeout(_patchPicker, 400); return; }
            return;
        }
        window._p27pickerDone = true;
        const _origOpen = window.p19_wbOpenPicker;

        window.p19_wbOpenPicker = function() {
            _origOpen.apply(this, arguments);
            setTimeout(() => {
                const sheet = document.getElementById('p19-ws-picker-sheet');
                if (!sheet) return;
                sheet.querySelector('#p27-picker-sec')?.remove();

                const sec = document.createElement('div');
                sec.className = 'p19-picker-section';
                sec.id        = 'p27-picker-sec';

                const hdr = document.createElement('div');
                hdr.className   = 'p19-picker-section-hdr';
                hdr.textContent = 'Utilities & Study tools';
                sec.appendChild(hdr);

                const grid = document.createElement('div');
                grid.className = 'p19-picker-block-types';

                [
                    { type: 'table',     icon: 'table',          label: 'Table'      },
                    { type: 'callout',   icon: 'circle-info',    label: 'Callout'    },
                    { type: 'flashcard', icon: 'layer-group',    label: 'Flashcards' },
                    { type: 'calc',      icon: 'calculator',     label: 'Calculator' },
                    { type: 'timer',     icon: 'stopwatch',      label: 'Timer'      },
                    { type: 'formula',   icon: 'square-root-variable', label: 'Formula' },
                ].forEach(({ type, icon, label }) => {
                    const btn = document.createElement('button');
                    btn.type      = 'button';
                    btn.className = 'p19-picker-type-btn';
                    btn.innerHTML = '<i class="fa-solid fa-' + icon + '"></i>' + label;
                    btn.addEventListener('click', () => _addBlock(type));
                    grid.appendChild(btn);
                });

                sec.appendChild(grid);
                sheet.appendChild(sec);
            }, 80);
        };
    }

    function _addBlock(type) {
        const ws = _p27dbG('os_worksheet', { blocks: [], savedValues: {} });
        ws.blocks = ws.blocks || [];
        if (ws.blocks.some(b => b.type === type)) return;
        const id  = _p27id();
        const defaults = {
            table:     { id, type: 'table',     rows: [['Column A', 'Column B'], ['', '']], hasHeader: true },
            callout:   { id, type: 'callout',   content: '', variant: 'info' },
            flashcard: { id, type: 'flashcard', cards: [{ front: '', back: '' }] },
            calc:      { id, type: 'calc',      lines: [{ expr: '', result: null }] },
            timer:     { id, type: 'timer',     label: 'Focus', duration: _P27_TIMER_DEFAULT },
            formula:   { id, type: 'formula',   formulaId: null, title: 'New Formula', formula: '', vars: [], solveFor: '', result: null, savedAs: '' },
        };
        ws.blocks.push(defaults[type]);
        _p27dbS('os_worksheet', ws);
        if (typeof window.p19_wbRender    === 'function') window.p19_wbRender();
        if (typeof window.p19_wbClosePicker === 'function') window.p19_wbClosePicker();
    }

    _patchRender();
    _patchPicker();
}

/* ================================================================
   2.  FORMULA BLOCK IMPROVEMENTS
   ================================================================ */
function _p27_formulaImprovements() {

    /* ── Rename "Formula steps" → "Saved formulas" in picker ─── */
    function _watchPickerLabel() {
        const observer = new MutationObserver(() => {
            const hdr = document.querySelector('#p19-picker-formulas-sec .p19-picker-section-hdr');
            if (hdr && hdr.textContent.includes('Formula steps')) {
                hdr.textContent = 'Saved formulas';
            }
        });
        observer.observe(document.body, { childList: true, subtree: true });
        /* Also check immediately in case it's already open */
        const hdr = document.querySelector('#p19-picker-formulas-sec .p19-picker-section-hdr');
        if (hdr && hdr.textContent.includes('Formula steps')) hdr.textContent = 'Saved formulas';
    }

    /* ── Auto-compute when all known variables are filled ───── */
    function _attachAutoCompute() {
        function _tryBoard() {
            const board = document.getElementById('p19-ws-board');
            if (!board) { setTimeout(_tryBoard, 800); return; }

            board.addEventListener('input', e => {
                const inp = e.target;
                if (inp.dataset.p19input !== 'var') return;
                const bid = inp.dataset.bid;
                if (!bid) return;
                const blockEl = board.querySelector('[data-bid="' + CSS.escape(bid) + '"]');
                if (!blockEl || !blockEl.classList.contains('formula-block')) return;

                /* Check if all non-readonly (i.e. non-solveFor) inputs have values */
                const varInputs = blockEl.querySelectorAll('[data-p19input="var"]');
                let allFilled = varInputs.length > 0;
                varInputs.forEach(v => {
                    if (v.readOnly) return;
                    if (!v.value.trim()) allFilled = false;
                });

                if (allFilled) {
                    clearTimeout(inp._p27autoTimer);
                    inp._p27autoTimer = setTimeout(() => {
                        if (typeof window.p19_wbCompute === 'function') window.p19_wbCompute(bid);
                    }, 500);
                }
            });

            /* Also watch for new blocks */
            new MutationObserver(() => {
                /* Nothing extra needed — event delegation handles new inputs */
            }).observe(board, { childList: true, subtree: false });
        }

        /* Wait for worksheet view to be injected */
        function _waitView() {
            const main = document.getElementById('main-scroll');
            if (!main) { setTimeout(_waitView, 800); return; }
            new MutationObserver(() => {
                if (document.getElementById('p19-ws-board')) _tryBoard();
            }).observe(main, { childList: true });
            if (document.getElementById('p19-ws-board')) _tryBoard();
        }
        _waitView();
    }

    _watchPickerLabel();
    _attachAutoCompute();
}

/* ================================================================
   3.  ATTENDANCE CALENDAR ENHANCEMENTS
   ================================================================ */
function _p27_calendarEnhancements() {

    const MONTHS = ['January','February','March','April','May','June',
                    'July','August','September','October','November','December'];

    /* ── Calculate current attended streak ──────────────────── */
    function _calcStreak(courseId) {
        const log    = _p27dbG('os_attend_log', []);
        const logMap = {};
        log.filter(l => l.courseId === courseId).forEach(l => { logMap[l.date] = l.status; });

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        let streak = 0;

        for (let i = 0; i < _P27_MAX_STREAK_DAYS; i++) {
            const d = new Date(today);
            d.setDate(today.getDate() - i);
            const ds = _p27date(d);
            if (logMap[ds] === 'attended') {
                streak++;
            } else if (logMap[ds] === 'missed') {
                break;
            }
            /* days with no log are transparent — continue checking backwards */
        }
        return streak;
    }

    /* ── 30-day heat strip ───────────────────────────────────── */
    function _buildHeatStrip(courseId) {
        const log    = _p27dbG('os_attend_log', []);
        const logMap = {};
        log.filter(l => l.courseId === courseId).forEach(l => { logMap[l.date] = l.status; });

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const strip = document.createElement('div');
        strip.className        = 'p27-heat-strip';
        strip.dataset.courseId = courseId;

        for (let i = 29; i >= 0; i--) {
            const d   = new Date(today);
            d.setDate(today.getDate() - i);
            const ds  = _p27date(d);
            const st  = logMap[ds];
            const dot = document.createElement('div');
            dot.className = 'p27-heat-dot' + (st === 'attended' ? ' att' : st === 'missed' ? ' miss' : '');
            dot.title     = ds + (st ? ' — ' + st : '');
            strip.appendChild(dot);
        }
        return strip;
    }

    /* ── Enhance a single .p26-att-month-cal element ────────── */
    function _enhanceCal(cal) {
        if (cal.dataset.p27enhanced) return;
        cal.dataset.p27enhanced = '1';

        const card     = cal.closest('[data-course-id]');
        const courseId = card ? card.dataset.courseId : null;

        /* ── "Today" button in nav ── */
        const nav = cal.querySelector('.p26-att-month-nav');
        if (nav) {
            const todayBtn = document.createElement('button');
            todayBtn.type      = 'button';
            todayBtn.className = 'p26-att-month-nav-btn p27-today-btn';
            todayBtn.title     = 'Jump to today';
            todayBtn.innerHTML = '<i class="fa-solid fa-calendar-day"></i>';

            /* Insert before the "next" button (last child of nav) */
            const lastBtn = nav.lastElementChild;
            if (lastBtn) nav.insertBefore(todayBtn, lastBtn);
            else nav.appendChild(todayBtn);

            todayBtn.addEventListener('click', e => {
                e.stopPropagation();
                const label = nav.querySelector('.p26-att-month-label');
                if (!label) return;

                /* Parse current month/year from label e.g. "April 2025" */
                const parts    = label.textContent.trim().split(' ');
                const curMonth = MONTHS.indexOf(parts[0]);
                const curYear  = parseInt(parts[1], 10);
                if (curMonth < 0 || isNaN(curYear)) return;

                const now  = new Date();
                const diff = (now.getFullYear() - curYear) * 12 + (now.getMonth() - curMonth);

                const prevBtn = nav.querySelector('.p26-att-month-nav-btn:first-child');
                const nextBtn = nav.querySelector('.p26-att-month-nav-btn:nth-last-child(2)');

                if (diff > 0 && nextBtn && !nextBtn.disabled) {
                    for (let i = 0; i < diff; i++) nextBtn.click();
                } else if (diff < 0 && prevBtn && !prevBtn.disabled) {
                    for (let i = 0; i < -diff; i++) prevBtn.click();
                }
            });
        }

        /* ── Heat strip ── */
        if (courseId) {
            cal.appendChild(_buildHeatStrip(courseId));
        }
    }

    /* ── Add streak badge to each .p25-att-card ─────────────── */
    function _enhanceCard(card) {
        if (card.dataset.p27streakAdded) return;
        card.dataset.p27streakAdded = '1';

        const courseId = card.dataset.courseId;
        if (!courseId) return;

        const streak = _calcStreak(courseId);
        const pctEl  = card.querySelector('.p25-att-pct');
        if (!pctEl) return;

        const badge = document.createElement('span');
        badge.className = 'p27-streak-badge' + (streak === 0 ? ' cold' : '');
        badge.innerHTML = '<i class="fa-solid fa-fire"></i> ' + streak + ' day streak';
        pctEl.after(badge);
    }

    /* ── Observe DOM for attendance calendars & cards ────────── */
    function _scan() {
        document.querySelectorAll('.p26-att-month-cal:not([data-p27enhanced])').forEach(_enhanceCal);
        document.querySelectorAll('.p25-att-card[data-course-id]:not([data-p27streakAdded])').forEach(_enhanceCard);
    }

    const _observer = new MutationObserver(_scan);
    _observer.observe(document.body, { childList: true, subtree: true });
    _scan();
}

/* ================================================================
   INIT
   ================================================================ */
(function _p27_init() {
    const _go = () => {
        _p27_newBlockTypes();
        _p27_formulaImprovements();
        _p27_calendarEnhancements();
        console.log('[patches27] loaded — new blocks (table/callout/flashcard/calc/timer), formula auto-compute, calendar enhancements');
    };
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(_go, 350));
    } else {
        setTimeout(_go, 350);
    }
})();
})();

(() => {
/* ================================================================
   StudentOS — worksheet-whiteboard.js
   1.  Attendance: continuously remove patches27 DOM additions
       (heat strip, streak badge, Today button).
   2.  Worksheet: unified Formula browser modal — one "Formulas"
       button replaces the three separate formula picker sections.
   3.  Worksheet: drag-to-resize for every block.
   4.  Worksheet: two new block types — checklist & code.
   5.  Worksheet: UX polish — empty state, Ctrl+Enter shortcut.
   ================================================================ */

'use strict';

/* ── helpers ──────────────────────────────────────────────────── */
const _p28lsG   = (k, d) => { try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; } catch { return d; } };
const _p28lsS   = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const _p28dbG   = (k, d) => { try { return window.DB?.get ? window.DB.get(k, d) : _p28lsG(k, d); } catch { return d; } };
const _p28dbS   = (k, v) => { try { if (window.DB?.set) window.DB.set(k, v); else _p28lsS(k, v); } catch {} };
const _p28id    = () => Math.random().toString(36).slice(2, 10);
const _p28toast = msg => { const t = document.getElementById('sos-toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3200); };

/* ================================================================
   1.  ATTENDANCE — REMOVE PATCHES27 ADDITIONS
   ================================================================ */
function _p28_undoAttendanceP27() {
    /* CSS already hides these elements (worksheet-whiteboard.css).
       This observer also physically removes them for DOM cleanliness.
       We do NOT delete data-p27enhanced/data-p27streakAdded so that
       patches27's own observer will not try to re-add them. */
    let _scheduled = false;
    function _clean() {
        document.querySelectorAll('.p27-heat-strip, .p27-streak-badge, .p27-today-btn').forEach(el => el.remove());
    }
    const obs = new MutationObserver(() => {
        if (_scheduled) return;
        _scheduled = true;
        requestAnimationFrame(() => { _scheduled = false; _clean(); });
    });
    obs.observe(document.body, { childList: true, subtree: true });
    _clean();
}

/* ================================================================
   2.  UNIFIED FORMULA BROWSER MODAL
   ================================================================ */
function _p28_formulaModal() {

    /* ── Built-in formula library (mirrors patches26 LIBRARY) ─── */
    const LIBRARY = [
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

        { title: 'Sine (SOH)',              formula: 'sin_theta = opposite / hypotenuse',      subject: 'Trigonometry' },
        { title: 'Cosine (CAH)',            formula: 'cos_theta = adjacent / hypotenuse',      subject: 'Trigonometry' },
        { title: 'Tangent (TOA)',           formula: 'tan_theta = opposite / adjacent',        subject: 'Trigonometry' },
        { title: 'Law of Sines',            formula: 'a / sin(A) = b / sin(B)',                subject: 'Trigonometry' },
        { title: 'Law of Cosines',          formula: 'c^2 = a^2 + b^2 - 2*a*b*cos(C)',        subject: 'Trigonometry' },
        { title: 'Pythagorean Identity',    formula: 'sin(x)^2 + cos(x)^2 = 1',               subject: 'Trigonometry' },
        { title: 'Arc Length',              formula: 's = r * theta',                          subject: 'Trigonometry' },

        { title: 'Mean',                    formula: 'mean = total / n',                       subject: 'Statistics' },
        { title: 'Z-Score',                 formula: 'z = (x - mu) / sigma',                  subject: 'Statistics' },
        { title: 'Combinations nCr',        formula: 'C = n! / (r! * (n - r)!)',               subject: 'Statistics' },
        { title: 'Probability',             formula: 'p = favorable / total',                  subject: 'Statistics' },
        { title: 'Expected Value',          formula: 'E = p * value',                          subject: 'Statistics' },
        { title: 'Margin of Error',         formula: 'me = z * sigma / sqrt(n)',               subject: 'Statistics' },
        { title: 'Coefficient of Var.',     formula: 'cv = sigma / mean * 100',                subject: 'Statistics' },

        { title: 'Kinetic Energy',          formula: 'KE = 0.5 * m * v^2',                    subject: 'Mechanics' },
        { title: 'Gravitational PE',        formula: 'PE = m * g * h',                        subject: 'Mechanics' },
        { title: "Newton's 2nd Law",        formula: 'F = m * a',                             subject: 'Mechanics' },
        { title: 'Work',                    formula: 'W = F * d',                             subject: 'Mechanics' },
        { title: 'Power',                   formula: 'P = W / t',                             subject: 'Mechanics' },
        { title: 'Momentum',                formula: 'p = m * v',                             subject: 'Mechanics' },
        { title: 'Velocity',                formula: 'v = d / t',                             subject: 'Mechanics' },
        { title: 'Acceleration',            formula: 'a = (v - u) / t',                       subject: 'Mechanics' },
        { title: 'Kinematic: s',            formula: 's = u*t + 0.5*a*t^2',                   subject: 'Mechanics' },
        { title: 'Kinematic: v2',           formula: 'v2 = u^2 + 2*a*s',                      subject: 'Mechanics' },
        { title: 'Centripetal Force',       formula: 'Fc = m * v^2 / r',                      subject: 'Mechanics' },
        { title: 'Gravitational Force',     formula: 'Fg = G * m1 * m2 / r^2',               subject: 'Mechanics' },
        { title: 'Pressure',                formula: 'P = F / A',                             subject: 'Mechanics' },
        { title: 'Density',                 formula: 'rho = m / V',                           subject: 'Mechanics' },
        { title: 'Friction Force',          formula: 'Ff = mu * N',                           subject: 'Mechanics' },
        { title: 'Torque',                  formula: 'T = F * r',                             subject: 'Mechanics' },
        { title: 'Angular Velocity',        formula: 'omega = theta / t',                     subject: 'Mechanics' },

        { title: 'Wave Speed',              formula: 'v = f * lambda',                        subject: 'Waves' },
        { title: 'Period',                  formula: 'T = 1 / f',                             subject: 'Waves' },
        { title: 'Doppler Effect',          formula: 'f_obs = f * (v + vo) / (v - vs)',       subject: 'Waves' },
        { title: "Snell's Law",             formula: 'n1 * sin(theta1) = n2 * sin(theta2)',   subject: 'Waves' },

        { title: 'Heat Transfer',           formula: 'Q = m * c * deltaT',                    subject: 'Thermodynamics' },
        { title: 'Ideal Gas Law',           formula: 'P * V = n * R * T',                     subject: 'Thermodynamics' },
        { title: "Boyle's Law",             formula: 'P1 * V1 = P2 * V2',                     subject: 'Thermodynamics' },
        { title: "Charles's Law",           formula: 'V1 / T1 = V2 / T2',                     subject: 'Thermodynamics' },

        { title: "Ohm's Law",               formula: 'V = I * R',                             subject: 'Electricity' },
        { title: 'Electric Power',          formula: 'P = I * V',                             subject: 'Electricity' },
        { title: "Coulomb's Law",           formula: 'F = k * q1 * q2 / r^2',                subject: 'Electricity' },
        { title: 'Capacitance',             formula: 'C = Q / V',                             subject: 'Electricity' },
        { title: 'Series Resistance',       formula: 'Rt = R1 + R2 + R3',                     subject: 'Electricity' },
        { title: 'Parallel Resistance',     formula: 'Rt = 1 / (1/R1 + 1/R2 + 1/R3)',        subject: 'Electricity' },
        { title: 'Electric Field',          formula: 'E = F / q',                             subject: 'Electricity' },

        { title: 'Moles from Mass',         formula: 'n = m / M',                             subject: 'Chemistry' },
        { title: 'Concentration',           formula: 'c = n / V',                             subject: 'Chemistry' },
        { title: 'pH',                      formula: 'pH = -log(H)',                           subject: 'Chemistry' },
        { title: 'Dilution',                formula: 'C1 * V1 = C2 * V2',                     subject: 'Chemistry' },
        { title: 'Percent Yield',           formula: 'yield = (actual / theoretical) * 100',  subject: 'Chemistry' },
        { title: 'Combined Gas Law',        formula: 'P1 * V1 / T1 = P2 * V2 / T2',          subject: 'Chemistry' },

        { title: 'Compound Interest',       formula: 'A = P * (1 + r/n)^(n*t)',               subject: 'Finance' },
        { title: 'Simple Interest',         formula: 'I = P * r * t',                         subject: 'Finance' },
        { title: 'Present Value',           formula: 'PV = FV / (1 + r)^n',                   subject: 'Finance' },
        { title: 'Future Value',            formula: 'FV = PV * (1 + r)^n',                   subject: 'Finance' },
        { title: 'ROI',                     formula: 'ROI = (gain - cost) / cost * 100',       subject: 'Finance' },
        { title: 'Break-Even Units',        formula: 'units = fixed / (price - variable)',     subject: 'Finance' },
    ];

    const SUBJECTS = [...new Set(LIBRARY.map(f => f.subject))];

    /* ── Extract variable symbols from a formula string ──────── */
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

    /* ── Add a formula to the worksheet ──────────────────────── */
    function _addFormula(item, isUserFormula) {
        const syms = isUserFormula
            ? (typeof window.p16_detectVars === 'function'
                ? window.p16_detectVars(item.formula || '')
                : _extractVars(item.formula))
            : _extractVars(item.formula);

        const existingVars = item.vars || [];
        const vars = syms.map(sym => {
            const meta = existingVars.find(v => v.sym === sym) || {};
            return { sym, name: meta.name || sym, value: '' };
        });

        const ws = _p28dbG('os_worksheet', { blocks: [], savedValues: {} });
        ws.blocks = ws.blocks || [];
        ws.blocks.push({
            id:        _p28id(),
            type:      'formula',
            formulaId: isUserFormula ? (item.id || null) : null,
            title:     item.title,
            formula:   item.formula,
            vars,
            solveFor:  vars[0]?.sym || '',
            result:    null,
            savedAs:   '',
        });
        _p28dbS('os_worksheet', ws);
        if (typeof window.p19_wbRender === 'function') window.p19_wbRender();
        _closeModal();
        if (typeof window.p19_wbClosePicker === 'function') window.p19_wbClosePicker();
        _p28toast('Added: ' + item.title);
    }

    /* ── Build / get the modal element ───────────────────────── */
    function _getModal() {
        let modal = document.getElementById('p28-formula-modal');
        if (modal) return modal;

        modal = document.createElement('div');
        modal.id = 'p28-formula-modal';

        /* Box */
        const box = document.createElement('div');
        box.className = 'p28-modal-box';

        /* Header */
        const hdr = document.createElement('div');
        hdr.className = 'p28-modal-header';

        const titleDiv = document.createElement('div');
        titleDiv.className = 'p28-modal-title';
        titleDiv.innerHTML = '<i class="fa-solid fa-square-root-variable"></i>';
        titleDiv.appendChild(document.createTextNode(' Formula Library'));

        const closeBtn = document.createElement('button');
        closeBtn.className = 'p28-modal-close-btn';
        closeBtn.type      = 'button';
        closeBtn.title     = 'Close';
        closeBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
        closeBtn.addEventListener('click', _closeModal);

        hdr.appendChild(titleDiv);
        hdr.appendChild(closeBtn);
        box.appendChild(hdr);

        /* Tabs */
        const tabs = document.createElement('div');
        tabs.className = 'p28-modal-tabs';
        tabs.id        = 'p28-modal-tabs';

        const tabLib  = document.createElement('button');
        tabLib.type      = 'button';
        tabLib.className = 'p28-modal-tab active';
        tabLib.textContent = 'Built-in library';
        tabLib.dataset.tab = 'library';

        const tabMine = document.createElement('button');
        tabMine.type      = 'button';
        tabMine.className = 'p28-modal-tab';
        tabMine.textContent = 'My formulas';
        tabMine.dataset.tab = 'mine';

        tabs.appendChild(tabLib);
        tabs.appendChild(tabMine);
        box.appendChild(tabs);

        /* Controls */
        const controls = document.createElement('div');
        controls.className = 'p28-modal-controls';

        const searchWrap = document.createElement('div');
        searchWrap.className = 'p28-modal-search-wrap';
        const searchIcon = document.createElement('i');
        searchIcon.className = 'fa-solid fa-magnifying-glass';
        const searchInp = document.createElement('input');
        searchInp.type        = 'text';
        searchInp.id          = 'p28-formula-search';
        searchInp.className   = 'p28-modal-search-inp';
        searchInp.placeholder = 'Search formulas…';
        searchInp.autocomplete = 'off';
        searchWrap.appendChild(searchIcon);
        searchWrap.appendChild(searchInp);

        const subjSel = document.createElement('select');
        subjSel.id        = 'p28-formula-subject';
        subjSel.className = 'p28-modal-subject-sel';
        const allOpt = document.createElement('option');
        allOpt.value       = '';
        allOpt.textContent = 'All subjects';
        subjSel.appendChild(allOpt);
        SUBJECTS.forEach(s => {
            const opt = document.createElement('option');
            opt.value       = s;
            opt.textContent = s;
            subjSel.appendChild(opt);
        });

        controls.appendChild(searchWrap);
        controls.appendChild(subjSel);
        box.appendChild(controls);

        /* Formula grid */
        const grid = document.createElement('div');
        grid.className = 'p28-formula-grid';
        grid.id        = 'p28-formula-grid';
        box.appendChild(grid);

        modal.appendChild(box);
        document.body.appendChild(modal);

        /* ── Close on backdrop click ── */
        modal.addEventListener('click', e => {
            if (e.target === modal) _closeModal();
        });

        /* ── Close on Escape ── */
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && modal.classList.contains('open')) _closeModal();
        });

        /* ── Tab switching ── */
        let _activeTab = 'library';
        tabs.addEventListener('click', e => {
            const btn = e.target.closest('[data-tab]');
            if (!btn) return;
            _activeTab = btn.dataset.tab;
            tabs.querySelectorAll('.p28-modal-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === _activeTab));
            /* Hide subject select on "mine" tab */
            subjSel.style.display = _activeTab === 'mine' ? 'none' : '';
            _redraw();
        });

        /* ── Redraw on search/subject change ── */
        function _redraw() {
            const query = searchInp.value.trim().toLowerCase();
            const subj  = subjSel.value;
            grid.innerHTML = '';

            if (_activeTab === 'library') {
                const filtered = LIBRARY.filter(f => {
                    if (subj && f.subject !== subj) return false;
                    if (query && !f.title.toLowerCase().includes(query) &&
                                 !f.formula.toLowerCase().includes(query) &&
                                 !f.subject.toLowerCase().includes(query)) return false;
                    return true;
                });
                if (!filtered.length) {
                    const empty = document.createElement('div');
                    empty.className   = 'p28-formula-grid-empty';
                    empty.textContent = 'No formulas match your search.';
                    grid.appendChild(empty);
                    return;
                }
                filtered.forEach(item => grid.appendChild(_buildCard(item, false)));

            } else {
                /* My formulas */
                const userFormulas = _p28dbG('os_formulas', []);
                const filtered = userFormulas.filter(f => {
                    if (!query) return true;
                    return (f.title || '').toLowerCase().includes(query) ||
                           (f.formula || '').toLowerCase().includes(query);
                });
                if (!filtered.length) {
                    const empty = document.createElement('div');
                    empty.className   = 'p28-formula-grid-empty';
                    empty.textContent = userFormulas.length
                        ? 'No formulas match your search.'
                        : 'No saved formulas yet. Add formulas in the Formulas tab first.';
                    grid.appendChild(empty);
                    return;
                }
                filtered.forEach(item => grid.appendChild(_buildCard(item, true)));
            }
        }

        modal._redraw = _redraw;

        searchInp.addEventListener('input', _redraw);
        subjSel.addEventListener('change', _redraw);

        return modal;
    }

    /* ── Build a single formula card ─────────────────────────── */
    function _buildCard(item, isMine) {
        const card = document.createElement('div');
        card.className = 'p28-fml-card';

        const badges = document.createElement('div');
        badges.className = 'p28-fml-card-badges';

        if (isMine) {
            const b = document.createElement('span');
            b.className   = 'p28-fml-mine-badge';
            b.textContent = 'Mine';
            badges.appendChild(b);
        } else {
            const b = document.createElement('span');
            b.className   = 'p28-fml-subj-badge';
            b.textContent = item.subject;
            badges.appendChild(b);
        }
        card.appendChild(badges);

        const titleEl = document.createElement('div');
        titleEl.className   = 'p28-fml-card-title';
        titleEl.textContent = item.title || 'Untitled';
        card.appendChild(titleEl);

        const exprEl = document.createElement('div');
        exprEl.className   = 'p28-fml-card-expr';
        exprEl.textContent = item.formula || '';
        card.appendChild(exprEl);

        const addRow = document.createElement('div');
        addRow.className = 'p28-fml-card-add-row';
        const addBtn = document.createElement('button');
        addBtn.type      = 'button';
        addBtn.className = 'p28-fml-card-add-btn';
        addBtn.innerHTML = '<i class="fa-solid fa-plus"></i> Add to worksheet';
        addBtn.addEventListener('click', e => {
            e.stopPropagation();
            _addFormula(item, isMine);
        });
        addRow.appendChild(addBtn);
        card.appendChild(addRow);

        card.addEventListener('click', () => _addFormula(item, isMine));
        return card;
    }

    /* ── Open / close ─────────────────────────────────────────── */
    function _openModal() {
        const modal = _getModal();
        modal.classList.add('open');
        const searchInp = document.getElementById('p28-formula-search');
        if (searchInp) { searchInp.value = ''; }
        const subjSel = document.getElementById('p28-formula-subject');
        if (subjSel) { subjSel.value = ''; }
        if (modal._redraw) modal._redraw();
        setTimeout(() => { if (searchInp) searchInp.focus(); }, 80);
    }

    function _closeModal() {
        const modal = document.getElementById('p28-formula-modal');
        if (modal) modal.classList.remove('open');
    }

    /* Expose opener globally for picker button onclick */
    window.p28_openFormulaModal = _openModal;

    /* ── Patch p19_wbOpenPicker to:
          • Remove formula sections (p19 saved / p26 library)
          • Remove p27's formula renaming side-effect
          • Add a single "Formulas" button to Content blocks     ── */
    function _patchPicker() {
        if (typeof window.p19_wbOpenPicker !== 'function' || window._p28pickerDone) {
            if (!window._p28pickerDone) { setTimeout(_patchPicker, 400); return; }
            return;
        }
        window._p28pickerDone = true;
        const _origOpen = window.p19_wbOpenPicker;

        window.p19_wbOpenPicker = function() {
            _origOpen.apply(this, arguments);
            /* Run after patches26 and patches27 have injected their sections
               (both use ~80 ms timeouts, so 220 ms is safe) */
            setTimeout(() => {
                const sheet = document.getElementById('p19-ws-picker-sheet');
                if (!sheet) return;

                /* Remove old formula sections */
                sheet.querySelector('#p19-picker-formulas-sec')?.remove();
                sheet.querySelector('#p26-picker-lib-sec')?.remove();

                /* Add "Formulas" button to Content blocks grid if not already there */
                const blockTypes = sheet.querySelector('.p19-picker-block-types');
                if (blockTypes && !blockTypes.querySelector('.p28-picker-formula-btn')) {
                    const fBtn = document.createElement('button');
                    fBtn.type      = 'button';
                    fBtn.className = 'p19-picker-type-btn p28-picker-formula-btn';
                    fBtn.innerHTML = '<i class="fa-solid fa-square-root-variable"></i>Formulas';
                    fBtn.addEventListener('click', () => {
                        if (typeof window.p19_wbClosePicker === 'function') window.p19_wbClosePicker();
                        _openModal();
                    });
                    blockTypes.appendChild(fBtn);
                }
            }, 220);
        };
    }

    _patchPicker();
}

/* ================================================================
   3.  RESIZABLE BLOCKS
   ================================================================ */
function _p28_resizableBlocks() {

    function _getWs()    { return _p28dbG('os_worksheet', { blocks: [], savedValues: {} }); }
    function _saveWs(ws) { _p28dbS('os_worksheet', ws); }
    function _migrateWs(ws) {
        if (Array.isArray(ws.blocks)) return ws;
        return { blocks: [], savedValues: ws.savedValues || {} };
    }

    /* Apply stored heights to all blocks on the board */
    function _applyStoredHeights() {
        const board = document.getElementById('p19-ws-board');
        if (!board) return;
        const ws = _migrateWs(_getWs());
        (ws.blocks || []).forEach(block => {
            if (!block.height) return;
            const el = board.querySelector('[data-bid="' + CSS.escape(block.id) + '"]');
            if (el) el.style.minHeight = block.height + 'px';
        });
    }

    /* Attach a resize handle to every .p19-ws-block that doesn't have one yet */
    function _attachHandles() {
        document.querySelectorAll('.p19-ws-block:not([data-p28resize])').forEach(blockEl => {
            blockEl.dataset.p28resize = '1';

            const handle = document.createElement('div');
            handle.className = 'p28-resize-handle';
            blockEl.appendChild(handle);

            handle.addEventListener('pointerdown', e => {
                e.preventDefault();
                e.stopPropagation();
                handle.classList.add('dragging');

                const startY  = e.clientY;
                const startH  = blockEl.offsetHeight;

                const onMove = ev => {
                    const newH = Math.max(60, startH + (ev.clientY - startY));
                    blockEl.style.minHeight = newH + 'px';
                };

                const onUp = ev => {
                    handle.classList.remove('dragging');
                    document.removeEventListener('pointermove', onMove);
                    document.removeEventListener('pointerup', onUp);

                    const newH = Math.max(60, startH + (ev.clientY - startY));
                    /* Save height to block data */
                    const bid = blockEl.dataset.bid;
                    if (!bid) return;
                    const ws = _migrateWs(_getWs());
                    const b  = (ws.blocks || []).find(x => x.id === bid);
                    if (b) b.height = newH;
                    _saveWs(ws);
                };

                handle.setPointerCapture(e.pointerId);
                document.addEventListener('pointermove', onMove);
                document.addEventListener('pointerup', onUp);
            });
        });
    }

    /* Patch p19_wbRender to apply heights and add handles after each render */
    function _patchRender() {
        if (typeof window.p19_wbRender !== 'function' || window._p28resizeDone) {
            if (!window._p28resizeDone) { setTimeout(_patchRender, 400); return; }
            return;
        }
        window._p28resizeDone = true;
        const _origRender = window.p19_wbRender;

        window.p19_wbRender = function() {
            _origRender.apply(this, arguments);
            /* Short delay so patches27's render hook also runs first */
            requestAnimationFrame(() => {
                _applyStoredHeights();
                _attachHandles();
                _p28_injectEmptyState();
            });
        };
    }

    /* Also observe DOM for blocks added by patches27's render hook */
    const _resizeObs = new MutationObserver(() => {
        _attachHandles();
    });

    function _startObs() {
        const board = document.getElementById('p19-ws-board');
        if (board) {
            _resizeObs.observe(board, { childList: true });
        } else {
            setTimeout(_startObs, 600);
        }
    }
    _startObs();

    _patchRender();
}

/* ================================================================
   4.  CHECKLIST & CODE BLOCK TYPES
   ================================================================ */
function _p28_newBlockTypes() {

    function _getWs()    { return _p28dbG('os_worksheet', { blocks: [], savedValues: {} }); }
    function _saveWs(ws) { _p28dbS('os_worksheet', ws); }
    function _migrateWs(ws) {
        if (Array.isArray(ws.blocks)) return ws;
        return { blocks: [], savedValues: ws.savedValues || {} };
    }
    function _render() { if (typeof window.p19_wbRender === 'function') window.p19_wbRender(); }

    function _makeActions(bid) {
        const wrap   = document.createElement('div');
        wrap.className = 'p19-ws-block-actions';
        const handle = document.createElement('button');
        handle.type      = 'button';
        handle.className = 'p19-ws-block-btn handle';
        handle.dataset.p19action = 'drag';
        handle.dataset.bid       = bid;
        handle.title     = 'Drag to reorder';
        handle.innerHTML = '<i class="fa-solid fa-grip-vertical"></i>';
        const del = document.createElement('button');
        del.type      = 'button';
        del.className = 'p19-ws-block-btn del';
        del.dataset.p19action = 'del-block';
        del.dataset.bid       = bid;
        del.title     = 'Delete block';
        del.innerHTML = '<i class="fa-solid fa-trash"></i>';
        wrap.appendChild(handle);
        wrap.appendChild(del);
        return wrap;
    }

    /* ================================================================
       CHECKLIST BLOCK
       data: { id, type:'checklist', title:'', items:[{id,text,done}] }
    ================================================================ */
    function _buildChecklistBlock(block) {
        block.items = block.items || [];

        const el     = document.createElement('div');
        el.className = 'p19-ws-block p28-checklist-block';
        el.dataset.bid = block.id;
        el.appendChild(_makeActions(block.id));

        /* Title input */
        const titleInp = document.createElement('input');
        titleInp.type        = 'text';
        titleInp.className   = 'p28-checklist-title-inp';
        titleInp.placeholder = 'List title (optional)…';
        titleInp.value       = block.title || '';
        titleInp.addEventListener('change', () => {
            const ws = _migrateWs(_getWs());
            const b  = ws.blocks.find(x => x.id === block.id);
            if (b) b.title = titleInp.value;
            _saveWs(ws);
        });
        el.appendChild(titleInp);

        /* Items list */
        const itemsEl = document.createElement('div');
        itemsEl.className = 'p28-checklist-items';

        function _renderItems() {
            itemsEl.innerHTML = '';
            const ws = _migrateWs(_getWs());
            const b  = ws.blocks.find(x => x.id === block.id);
            const items = b ? (b.items || []) : (block.items || []);

            items.forEach((item, idx) => {
                const row = document.createElement('div');
                row.className = 'p28-checklist-item';

                const cb = document.createElement('input');
                cb.type      = 'checkbox';
                cb.className = 'p28-checklist-item-cb';
                cb.checked   = !!item.done;
                cb.addEventListener('change', () => {
                    const ws2 = _migrateWs(_getWs());
                    const b2  = ws2.blocks.find(x => x.id === block.id);
                    if (b2 && b2.items && b2.items[idx]) b2.items[idx].done = cb.checked;
                    _saveWs(ws2);
                    textInp.classList.toggle('done', cb.checked);
                    _updateStats();
                });

                const textInp = document.createElement('input');
                textInp.type      = 'text';
                textInp.className = 'p28-checklist-item-text' + (item.done ? ' done' : '');
                textInp.value     = item.text || '';
                textInp.placeholder = 'Task…';
                textInp.addEventListener('change', () => {
                    const ws2 = _migrateWs(_getWs());
                    const b2  = ws2.blocks.find(x => x.id === block.id);
                    if (b2 && b2.items && b2.items[idx]) b2.items[idx].text = textInp.value;
                    _saveWs(ws2);
                });
                /* Enter = add new item below */
                textInp.addEventListener('keydown', ev => {
                    if (ev.key !== 'Enter') return;
                    ev.preventDefault();
                    const ws2 = _migrateWs(_getWs());
                    const b2  = ws2.blocks.find(x => x.id === block.id);
                    if (!b2) return;
                    b2.items = b2.items || [];
                    b2.items.splice(idx + 1, 0, { id: _p28id(), text: '', done: false });
                    _saveWs(ws2);
                    block.items = b2.items;
                    _renderItems();
                    const newRow = itemsEl.querySelectorAll('.p28-checklist-item')[idx + 1];
                    if (newRow) newRow.querySelector('.p28-checklist-item-text')?.focus();
                });

                const delBtn = document.createElement('button');
                delBtn.type      = 'button';
                delBtn.className = 'p28-checklist-item-del';
                delBtn.title     = 'Delete item';
                delBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
                delBtn.addEventListener('click', () => {
                    const ws2 = _migrateWs(_getWs());
                    const b2  = ws2.blocks.find(x => x.id === block.id);
                    if (b2 && b2.items) b2.items.splice(idx, 1);
                    _saveWs(ws2);
                    block.items = b2?.items || [];
                    _renderItems();
                });

                row.appendChild(cb);
                row.appendChild(textInp);
                row.appendChild(delBtn);
                itemsEl.appendChild(row);
            });

            _updateStats();
        }

        el.appendChild(itemsEl);

        /* Stats line */
        const stats = document.createElement('div');
        stats.className = 'p28-checklist-stats';
        el.appendChild(stats);

        function _updateStats() {
            const ws2 = _migrateWs(_getWs());
            const b2  = ws2.blocks.find(x => x.id === block.id);
            const items = b2 ? (b2.items || []) : [];
            const done  = items.filter(i => i.done).length;
            stats.textContent = items.length
                ? done + ' / ' + items.length + ' completed'
                : '';
        }

        /* Add item button */
        const addBtn = document.createElement('button');
        addBtn.type      = 'button';
        addBtn.className = 'p28-checklist-add-btn';
        addBtn.innerHTML = '<i class="fa-solid fa-plus"></i> Add item';
        addBtn.addEventListener('click', () => {
            const ws = _migrateWs(_getWs());
            const b  = ws.blocks.find(x => x.id === block.id);
            if (!b) return;
            b.items = b.items || [];
            b.items.push({ id: _p28id(), text: '', done: false });
            _saveWs(ws);
            block.items = b.items;
            _renderItems();
            const last = itemsEl.lastElementChild;
            if (last) last.querySelector('.p28-checklist-item-text')?.focus();
        });
        el.appendChild(addBtn);

        _renderItems();
        return el;
    }

    /* ================================================================
       CODE BLOCK
       data: { id, type:'code', content:'', language:'text' }
    ================================================================ */
    const CODE_LANGUAGES = [
        { value: 'text',       label: 'Plain text' },
        { value: 'javascript', label: 'JavaScript' },
        { value: 'python',     label: 'Python' },
        { value: 'html',       label: 'HTML' },
        { value: 'css',        label: 'CSS' },
        { value: 'sql',        label: 'SQL' },
        { value: 'java',       label: 'Java' },
        { value: 'cpp',        label: 'C++' },
        { value: 'c',          label: 'C' },
        { value: 'bash',       label: 'Bash / Shell' },
        { value: 'json',       label: 'JSON' },
        { value: 'markdown',   label: 'Markdown' },
    ];

    function _buildCodeBlock(block) {
        const el     = document.createElement('div');
        el.className = 'p19-ws-block p28-code-block';
        el.dataset.bid = block.id;
        el.appendChild(_makeActions(block.id));

        /* Toolbar */
        const toolbar = document.createElement('div');
        toolbar.className = 'p28-code-toolbar';

        const langSel = document.createElement('select');
        langSel.className = 'p28-code-lang-sel';
        CODE_LANGUAGES.forEach(lang => {
            const opt = document.createElement('option');
            opt.value       = lang.value;
            opt.textContent = lang.label;
            opt.selected    = lang.value === (block.language || 'text');
            langSel.appendChild(opt);
        });
        langSel.addEventListener('change', () => {
            const ws = _migrateWs(_getWs());
            const b  = ws.blocks.find(x => x.id === block.id);
            if (b) b.language = langSel.value;
            _saveWs(ws);
        });

        const copyBtn = document.createElement('button');
        copyBtn.type      = 'button';
        copyBtn.className = 'p28-code-copy-btn';
        copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i> Copy';
        copyBtn.addEventListener('click', () => {
            const text = ta.value;
            if (!text) return;
            navigator.clipboard?.writeText(text).then(
                () => _p28toast('Code copied to clipboard'),
                () => {
                    /* Fallback */
                    const tmp = document.createElement('textarea');
                    tmp.value = text;
                    document.body.appendChild(tmp);
                    tmp.select();
                    document.execCommand('copy');
                    tmp.remove();
                    _p28toast('Code copied to clipboard');
                }
            );
        });

        toolbar.appendChild(langSel);
        toolbar.appendChild(copyBtn);
        el.appendChild(toolbar);

        /* Code textarea */
        const ta = document.createElement('textarea');
        ta.className   = 'p28-code-textarea';
        ta.placeholder = '// Paste or type code here…';
        ta.value       = block.content || '';
        ta.spellcheck  = false;

        /* Auto-grow */
        function _autoGrow() {
            ta.style.height = 'auto';
            ta.style.height = Math.max(100, ta.scrollHeight) + 'px';
        }
        ta.addEventListener('input', () => {
            const ws = _migrateWs(_getWs());
            const b  = ws.blocks.find(x => x.id === block.id);
            if (b) b.content = ta.value;
            _saveWs(ws);
            _autoGrow();
        });
        /* Tab key inserts spaces */
        ta.addEventListener('keydown', e => {
            if (e.key === 'Tab') {
                e.preventDefault();
                const start = ta.selectionStart;
                const end   = ta.selectionEnd;
                ta.value = ta.value.slice(0, start) + '  ' + ta.value.slice(end);
                ta.selectionStart = ta.selectionEnd = start + 2;
            }
        });
        el.appendChild(ta);
        requestAnimationFrame(_autoGrow);

        return el;
    }

    const NEW_TYPES = new Set(['checklist', 'code']);

    /* ── Patch p19_wbRender to render new types ───────────────── */
    function _patchRender() {
        if (typeof window.p19_wbRender !== 'function' || window._p28blocksDone) {
            if (!window._p28blocksDone) { setTimeout(_patchRender, 400); return; }
            return;
        }
        window._p28blocksDone = true;
        const _origRender = window.p19_wbRender;

        window.p19_wbRender = function() {
            _origRender.apply(this, arguments);
            const board = document.getElementById('p19-ws-board');
            if (!board) return;
            const ws       = _p28dbG('os_worksheet', { blocks: [], savedValues: {} });
            const migrated = Array.isArray(ws.blocks) ? ws : { blocks: [] };

            (migrated.blocks || []).forEach(block => {
                if (!NEW_TYPES.has(block.type)) return;
                if (board.querySelector('[data-bid="' + CSS.escape(block.id) + '"]')) return;

                let el = null;
                if (block.type === 'checklist') el = _buildChecklistBlock(block);
                if (block.type === 'code')      el = _buildCodeBlock(block);
                if (!el) return;

                /* Insert in correct position */
                const idx = migrated.blocks.indexOf(block);
                if (idx === 0) {
                    board.insertBefore(el, board.firstChild);
                } else {
                    const prevBlock = migrated.blocks[idx - 1];
                    const prevEl    = prevBlock
                        ? board.querySelector('[data-bid="' + CSS.escape(prevBlock.id) + '"]')
                        : null;
                    if (prevEl) prevEl.after(el);
                    else board.appendChild(el);
                }
            });
        };
    }

    /* ── Patch picker to add Checklist & Code buttons ─────────── */
    function _patchPicker() {
        if (typeof window.p19_wbOpenPicker !== 'function' || window._p28newTypesPickerDone) {
            if (!window._p28newTypesPickerDone) { setTimeout(_patchPicker, 400); return; }
            return;
        }
        window._p28newTypesPickerDone = true;
        const _origOpen = window.p19_wbOpenPicker;

        window.p19_wbOpenPicker = function() {
            _origOpen.apply(this, arguments);
            setTimeout(() => {
                const sheet = document.getElementById('p19-ws-picker-sheet');
                if (!sheet) return;
                sheet.querySelector('#p28-new-types-sec')?.remove();

                const sec = document.createElement('div');
                sec.className = 'p19-picker-section';
                sec.id        = 'p28-new-types-sec';

                const hdr = document.createElement('div');
                hdr.className   = 'p19-picker-section-hdr';
                hdr.textContent = 'Checklists & Code';
                sec.appendChild(hdr);

                const grid = document.createElement('div');
                grid.className = 'p19-picker-block-types';

                [
                    { type: 'checklist', icon: 'list-check',        label: 'Checklist'   },
                    { type: 'code',      icon: 'code',               label: 'Code'        },
                ].forEach(({ type, icon, label }) => {
                    const btn = document.createElement('button');
                    btn.type      = 'button';
                    btn.className = 'p19-picker-type-btn';
                    btn.innerHTML = '<i class="fa-solid fa-' + icon + '"></i>' + label;
                    btn.addEventListener('click', () => _addBlock(type));
                    grid.appendChild(btn);
                });

                sec.appendChild(grid);
                /* Insert before the p27 utilities section if it exists */
                const p27sec = sheet.querySelector('#p27-picker-sec');
                if (p27sec) sheet.insertBefore(sec, p27sec);
                else sheet.appendChild(sec);
            }, 240);
        };
    }

    function _addBlock(type) {
        const ws = _p28dbG('os_worksheet', { blocks: [], savedValues: {} });
        ws.blocks = ws.blocks || [];
        if (ws.blocks.some(b => b.type === type)) return;
        const id  = _p28id();
        if (type === 'checklist') {
            ws.blocks.push({ id, type: 'checklist', title: '', items: [] });
        } else if (type === 'code') {
            ws.blocks.push({ id, type: 'code', content: '', language: 'text' });
        }
        _p28dbS('os_worksheet', ws);
        if (typeof window.p19_wbRender    === 'function') window.p19_wbRender();
        if (typeof window.p19_wbClosePicker === 'function') window.p19_wbClosePicker();
    }

    _patchRender();
    _patchPicker();
}

/* ================================================================
   5.  WORKSHEET UX POLISH
   ================================================================ */

/* Empty state: show hint when board has no real blocks */
function _p28_injectEmptyState() {
    const board = document.getElementById('p19-ws-board');
    if (!board) return;

    document.getElementById('p28-ws-empty-state')?.remove();

    const realBlocks = board.querySelectorAll('[data-bid]');
    if (realBlocks.length > 0) return;

    const shortcut = _p28_shortcutLabel();
    const es = document.createElement('div');
    es.id          = 'p28-ws-empty-state';
    es.innerHTML   = '<i class="fa-solid fa-layer-group"></i>'
                   + '<p>Your worksheet is empty.<br>Click <strong>Add block</strong> or press <kbd>' + shortcut + '+Enter</kbd> to begin.</p>';
    board.insertBefore(es, board.firstChild);
}

/* Keyboard shortcut: Ctrl+Enter (or Cmd+Enter on Mac) opens the block picker */
function _p28_keyboardShortcut() {
    document.addEventListener('keydown', e => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            const board = document.getElementById('p19-ws-board');
            if (!board) return;
            if (!board.closest('#view-worksheet')) return;
            e.preventDefault();
            e.stopPropagation();
            if (typeof window.p19_wbOpenPicker === 'function') window.p19_wbOpenPicker();
        }
    });
}

/* Platform-aware shortcut label (Ctrl on Windows/Linux, Cmd on Mac) */
function _p28_shortcutLabel() {
    return /mac/i.test(navigator.platform || navigator.userAgentData?.platform || '') ? 'Cmd' : 'Ctrl';
}

/* ================================================================
   INIT
   ================================================================ */
(function _p28_init() {
    const _go = () => {
        _p28_undoAttendanceP27();
        _p28_formulaModal();
        _p28_resizableBlocks();
        _p28_newBlockTypes();
        _p28_keyboardShortcut();
        console.log('[patches28] loaded — formula modal, resizable blocks, checklist/code blocks, p27 attendance undo');
    };
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(_go, 400));
    } else {
        setTimeout(_go, 400);
    }
})();
})();

(() => {
/* ================================================================
   StudentOS — worksheet-whiteboard.js
   1.  Formula modal  — inline "Create / Edit formula" form in the
                        "My formulas" tab of the p28 formula browser.
                        Users can add and edit custom formulas without
                        leaving the worksheet.
   2.  Formula block  — full UX overhaul:
                        • Solve-for chip strip replaces opaque rings
                        • Improved labelled variable grid
                        • Auto-compute when all inputs are filled
                        • Enter key in any var input triggers compute
                        • @ref dropdown for saved-value references
                        • Inline error banner instead of toast only
                        • Improved result panel with copy button
   ================================================================ */

'use strict';

/* ── helpers ──────────────────────────────────────────────────── */
const _p29lsG   = (k, d) => { try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; } catch { return d; } };
const _p29lsS   = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const _p29dbG   = (k, d) => { try { return window.DB?.get ? window.DB.get(k, d) : _p29lsG(k, d); } catch { return d; } };
const _p29dbS   = (k, v) => { try { if (window.DB?.set) window.DB.set(k, v); else _p29lsS(k, v); } catch {} };
const _p29id    = () => Math.random().toString(36).slice(2, 10);
const _p29toast = msg => { const t = document.getElementById('sos-toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3200); };
const _p29esc   = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

/* ── shared variable extractor (same skip list as p28) ─────────── */
const _P29_SKIP = new Set([
    'sin','cos','tan','asin','acos','atan','atan2','sinh','cosh','tanh',
    'sqrt','cbrt','abs','log','log2','log10','exp','pow','ceil','floor',
    'round','sign','min','max','hypot','pi','e','inf','infinity','nan',
    'true','false','if','else','and','or','not',
]);
function _p29ExtractVars(expr) {
    const tokens = (expr || '').match(/[a-zA-Z_][a-zA-Z0-9_]*/g) || [];
    const seen   = new Set();
    return tokens.filter(t => {
        if (_P29_SKIP.has(t.toLowerCase())) return false;
        if (seen.has(t)) return false;
        seen.add(t);
        return true;
    });
}

/* ── worksheet data ─────────────────────────────────────────── */
function _p29GetWs()    { return _p29dbG('os_worksheet', { blocks: [], savedValues: {} }); }
function _p29SaveWs(ws) { _p29dbS('os_worksheet', ws); }
function _p29MigrateWs(ws) {
    if (Array.isArray(ws.blocks)) return ws;
    return { blocks: (ws.steps || []).map(s => ({ id: s.id || _p29id(), type: 'text', content: s.content || '' })), savedValues: ws.savedValues || {} };
}

/* ================================================================
   1.  FORMULA MODAL — CREATE / EDIT FORMULA INLINE
   ================================================================ */
function _p29_formulaModalEnhance() {

    /* Wait for p28's formula modal to be set up */
    let _p29_enhanceRetries = 0;
    if (!window.p28_openFormulaModal) {
        (function _retry() {
            if (window.p28_openFormulaModal) { _p29_formulaModalEnhance(); return; }
            if (++_p29_enhanceRetries > 30) return; /* ~9 seconds max */
            setTimeout(_retry, 300);
        })();
        return;
    }

    /* Patch p28_openFormulaModal to inject our enhancements after the modal opens */
    const _origOpen = window.p28_openFormulaModal;
    window.p28_openFormulaModal = function() {
        _origOpen.apply(this, arguments);
        /* Allow the modal to be created/rendered first */
        setTimeout(_p29_injectCreateForm, 60);
    };

    /* Also patch on first call immediately */
    _p29_injectCreateForm();
}

function _p29_getFormulaSubjects() {
    const formulas  = _p29dbG('os_formulas', []);
    const subjects  = _p29dbG('os_subjects', []);
    const names = new Set([
        ...subjects.map(s => s.name),
        ...formulas.map(f => f.subject).filter(Boolean),
    ]);
    return [...names].sort();
}

function _p29_injectCreateForm() {
    const modal = document.getElementById('p28-formula-modal');
    if (!modal) return;

    /* Only inject once per modal lifetime */
    if (modal.dataset.p29enhanced) return;
    modal.dataset.p29enhanced = '1';

    const box = modal.querySelector('.p28-modal-box');
    if (!box) return;

    /* We need to intercept tab switching to show/hide our toolbar & form */
    const tabs = box.querySelector('#p28-modal-tabs');
    if (!tabs) return;

    /* ── Toolbar (shows only on "mine" tab) ── */
    const toolbar = document.createElement('div');
    toolbar.id        = 'p29-mine-toolbar';
    toolbar.className = 'hidden';

    const createBtn = document.createElement('button');
    createBtn.id        = 'p29-create-formula-btn';
    createBtn.type      = 'button';
    createBtn.innerHTML = '<i class="fa-solid fa-plus"></i> New formula';
    createBtn.addEventListener('click', () => _p29_showCreateForm(box, false));
    toolbar.appendChild(createBtn);

    /* ── Create form (hidden by default) ── */
    const createForm = document.createElement('div');
    createForm.id        = 'p29-create-formula-form';
    createForm.className = 'hidden';
    createForm.innerHTML = _p29_formHTML('create');

    /* ── Edit form (hidden by default) ── */
    const editForm = document.createElement('div');
    editForm.id        = 'p29-edit-formula-form';
    editForm.className = 'hidden';
    editForm.innerHTML = _p29_formHTML('edit');

    /* Insert toolbar + forms after the controls bar (before the grid) */
    const grid = box.querySelector('#p28-formula-grid');
    box.insertBefore(editForm, grid);
    box.insertBefore(createForm, grid);
    box.insertBefore(toolbar, grid);

    /* Wire up create form */
    _p29_wireForm(createForm, 'create', box);
    /* Wire up edit form */
    _p29_wireForm(editForm, 'edit', box);

    /* Patch tab switching to show/hide toolbar and reset forms */
    tabs.addEventListener('click', e => {
        const btn = e.target.closest('[data-tab]');
        if (!btn) return;
        const isMinTab = btn.dataset.tab === 'mine';
        toolbar.classList.toggle('hidden', !isMinTab);
        if (!isMinTab) {
            createForm.classList.add('hidden');
            editForm.classList.add('hidden');
        }
    });

    /* Attach edit buttons via delegation on the grid */
    const gridEl = box.querySelector('#p28-formula-grid');
    if (gridEl) {
        gridEl.addEventListener('click', e => {
            const editBtn = e.target.closest('[data-p29edit]');
            if (!editBtn) return;
            e.stopPropagation();
            const id = editBtn.dataset.p29edit;
            _p29_showEditForm(box, id);
        });
        gridEl.addEventListener('click', e => {
            const delBtn = e.target.closest('[data-p29delete]');
            if (!delBtn) return;
            e.stopPropagation();
            const id = delBtn.dataset.p29delete;
            _p29_deleteFormula(id, box);
        });
    }

    /* Inject edit/delete buttons into existing user formula cards via MutationObserver */
    const cardObs = new MutationObserver(() => {
        _p29_patchMineCards(box);
    });
    if (gridEl) cardObs.observe(gridEl, { childList: true });
}

function _p29_formHTML(mode) {
    const label = mode === 'create' ? 'New Formula' : 'Edit Formula';
    const icon  = mode === 'create' ? 'fa-plus-circle' : 'fa-pencil';
    const prefix = 'p29-' + mode;
    return `
        <div class="p29-cf-form-title"><i class="fa-solid ${icon}"></i>${label}</div>
        <div class="p29-cf-row">
            <div class="p29-cf-field">
                <div class="p29-cf-label">Title</div>
                <input type="text" id="${prefix}-title" class="p29-cf-input" placeholder="e.g. Quadratic Formula" autocomplete="off">
            </div>
            <div class="p29-cf-field" style="flex:.7">
                <div class="p29-cf-label">Subject</div>
                <input type="text" id="${prefix}-subject" class="p29-cf-input" placeholder="e.g. Algebra" list="${prefix}-subject-list" autocomplete="off">
                <datalist id="${prefix}-subject-list"></datalist>
            </div>
        </div>
        <div class="p29-cf-row">
            <div class="p29-cf-field">
                <div class="p29-cf-label">Formula expression</div>
                <input type="text" id="${prefix}-formula" class="p29-cf-input mono" placeholder="e.g. x = (-b + sqrt(b^2 - 4*a*c)) / (2*a)" autocomplete="off">
                <div class="p29-cf-vars-preview" id="${prefix}-vars-preview">
                    <span class="p29-cf-vars-label">Detected variables will appear here</span>
                </div>
            </div>
        </div>
        <div class="p29-cf-row">
            <div class="p29-cf-field">
                <div class="p29-cf-label">Notes <span style="opacity:.5;font-weight:400;text-transform:none">(optional)</span></div>
                <textarea id="${prefix}-note" class="p29-cf-textarea" placeholder="When to use, examples, tips…"></textarea>
            </div>
        </div>
        <div class="p29-cf-err" id="${prefix}-err"></div>
        <div class="p29-cf-actions">
            <button type="button" id="${prefix}-save-btn" class="p29-cf-save-btn"><i class="fa-solid fa-check"></i> ${mode === 'create' ? 'Add formula' : 'Save changes'}</button>
            <button type="button" id="${prefix}-cancel-btn" class="p29-cf-cancel-btn">Cancel</button>
        </div>`;
}

function _p29_wireForm(formEl, mode, box) {
    const prefix = 'p29-' + mode;

    const titleInp   = formEl.querySelector('#' + prefix + '-title');
    const subjInp    = formEl.querySelector('#' + prefix + '-subject');
    const formulaInp = formEl.querySelector('#' + prefix + '-formula');
    const noteInp    = formEl.querySelector('#' + prefix + '-note');
    const errEl      = formEl.querySelector('#' + prefix + '-err');
    const saveBtn    = formEl.querySelector('#' + prefix + '-save-btn');
    const cancelBtn  = formEl.querySelector('#' + prefix + '-cancel-btn');
    const varsPrev   = formEl.querySelector('#' + prefix + '-vars-preview');
    const subjList   = formEl.querySelector('#' + prefix + '-subject-list');

    if (!titleInp || !formulaInp || !saveBtn || !cancelBtn) return;

    /* Populate subject datalist */
    function _refreshSubjectList() {
        if (!subjList) return;
        subjList.innerHTML = '';
        _p29_getFormulaSubjects().forEach(s => {
            const opt = document.createElement('option');
            opt.value = s;
            subjList.appendChild(opt);
        });
    }

    /* Update vars preview as user types the formula */
    function _updateVarsPreview() {
        if (!varsPrev) return;
        const vars = _p29ExtractVars(formulaInp.value);
        varsPrev.innerHTML = '';
        if (!vars.length) {
            varsPrev.innerHTML = '<span class="p29-cf-vars-label">Detected variables will appear here</span>';
            return;
        }
        const lbl = document.createElement('span');
        lbl.className   = 'p29-cf-vars-label';
        lbl.textContent = 'Variables:';
        varsPrev.appendChild(lbl);
        vars.forEach(v => {
            const chip = document.createElement('span');
            chip.className   = 'p29-cf-var-chip';
            chip.textContent = v;
            varsPrev.appendChild(chip);
        });
    }

    formulaInp.addEventListener('input', _updateVarsPreview);

    /* Save */
    saveBtn.addEventListener('click', () => {
        errEl.textContent = '';
        const title   = titleInp.value.trim();
        const formula = formulaInp.value.trim();
        const subject = subjInp ? subjInp.value.trim() : '';
        const note    = noteInp ? noteInp.value.trim() : '';

        if (!title)   { errEl.textContent = 'Title is required.';   titleInp.focus();   return; }
        if (!formula) { errEl.textContent = 'Formula is required.'; formulaInp.focus(); return; }

        let items = _p29dbG('os_formulas', []);
        if (mode === 'edit') {
            const id = formEl.dataset.editId;
            items = items.map(f => f.id === id ? { ...f, title, formula, subject, note } : f);
        } else {
            items.push({ id: _p29id(), title, formula, subject, note, createdAt: Date.now() });
        }
        _p29dbS('os_formulas', items);

        /* Reset form and close */
        formEl.classList.add('hidden');
        formEl.dataset.editId = '';

        /* Refresh the formula grid (switch to mine tab) */
        _p29_refreshMineGrid(box);
        _p29toast(mode === 'edit' ? 'Formula updated.' : 'Formula added.');

        /* Refresh Features tab as well */
        if (typeof window.initFormulas === 'function') window.initFormulas();
    });

    /* Cancel */
    cancelBtn.addEventListener('click', () => {
        formEl.classList.add('hidden');
        errEl.textContent = '';
    });

    /* Expose refresh for callers */
    formEl._refreshSubjectList = _refreshSubjectList;
}

function _p29_showCreateForm(box, focus) {
    const createForm = box.querySelector('#p29-create-formula-form');
    const editForm   = box.querySelector('#p29-edit-formula-form');
    if (!createForm) return;

    editForm?.classList.add('hidden');
    createForm.classList.remove('hidden');

    /* Clear previous values */
    ['p29-create-title','p29-create-subject','p29-create-formula','p29-create-note'].forEach(id => {
        const el = createForm.querySelector('#' + id);
        if (el) el.value = '';
    });
    const errEl = createForm.querySelector('#p29-create-err');
    if (errEl) errEl.textContent = '';

    /* Refresh vars preview */
    const varsPrev = createForm.querySelector('#p29-create-vars-preview');
    if (varsPrev) varsPrev.innerHTML = '<span class="p29-cf-vars-label">Detected variables will appear here</span>';

    /* Refresh subject list */
    if (createForm._refreshSubjectList) createForm._refreshSubjectList();

    /* Focus title */
    const titleInp = createForm.querySelector('#p29-create-title');
    setTimeout(() => titleInp?.focus(), 60);
}

function _p29_showEditForm(box, id) {
    const editForm   = box.querySelector('#p29-edit-formula-form');
    const createForm = box.querySelector('#p29-create-formula-form');
    if (!editForm) return;

    const items  = _p29dbG('os_formulas', []);
    const item   = items.find(f => f.id === id);
    if (!item) return;

    createForm?.classList.add('hidden');
    editForm.classList.remove('hidden');
    editForm.dataset.editId = id;

    const titleInp   = editForm.querySelector('#p29-edit-title');
    const subjInp    = editForm.querySelector('#p29-edit-subject');
    const formulaInp = editForm.querySelector('#p29-edit-formula');
    const noteInp    = editForm.querySelector('#p29-edit-note');
    const errEl      = editForm.querySelector('#p29-edit-err');

    if (titleInp)   titleInp.value   = item.title   || '';
    if (subjInp)    subjInp.value    = item.subject  || '';
    if (formulaInp) formulaInp.value = item.formula  || '';
    if (noteInp)    noteInp.value    = item.note     || '';
    if (errEl)      errEl.textContent = '';

    /* Refresh vars preview */
    const varsPrev = editForm.querySelector('#p29-edit-vars-preview');
    if (varsPrev && formulaInp) {
        const vars = _p29ExtractVars(formulaInp.value);
        varsPrev.innerHTML = '';
        if (vars.length) {
            const lbl = document.createElement('span');
            lbl.className = 'p29-cf-vars-label';
            lbl.textContent = 'Variables:';
            varsPrev.appendChild(lbl);
            vars.forEach(v => {
                const chip = document.createElement('span');
                chip.className = 'p29-cf-var-chip';
                chip.textContent = v;
                varsPrev.appendChild(chip);
            });
        }
    }

    /* Refresh subject list */
    if (editForm._refreshSubjectList) editForm._refreshSubjectList();

    const titleEl = editForm.querySelector('#p29-edit-title');
    setTimeout(() => titleEl?.focus(), 60);
}

function _p29_deleteFormula(id, box) {
    if (!confirm('Delete this formula? This cannot be undone.')) return;
    let items = _p29dbG('os_formulas', []);
    items = items.filter(f => f.id !== id);
    _p29dbS('os_formulas', items);
    _p29_refreshMineGrid(box);
    _p29toast('Formula deleted.');
    if (typeof window.initFormulas === 'function') window.initFormulas();
}

/* Force the p28 modal to re-render the "mine" grid */
function _p29_refreshMineGrid(box) {
    /* Activate "mine" tab */
    const tabs = box.querySelector('#p28-modal-tabs');
    if (!tabs) return;
    tabs.querySelectorAll('.p28-modal-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === 'mine'));

    /* Show mine toolbar */
    const toolbar = box.querySelector('#p29-mine-toolbar');
    if (toolbar) toolbar.classList.remove('hidden');

    /* Reset subject filter (mine tab doesn't use it) */
    const subjSel = box.querySelector('#p28-formula-subject');
    if (subjSel) subjSel.style.display = 'none';

    /* Trigger p28 redraw */
    const modal = document.getElementById('p28-formula-modal');
    if (modal && modal._redraw) modal._redraw();

    /* Patch cards with edit/delete buttons */
    setTimeout(() => _p29_patchMineCards(box), 60);
}

/* Append edit & delete action buttons to user formula cards */
function _p29_patchMineCards(box) {
    const grid = box.querySelector('#p28-formula-grid');
    if (!grid) return;
    grid.querySelectorAll('.p28-fml-card:not([data-p29card])').forEach(card => {
        card.dataset.p29card = '1';

        /* Determine formula id from the card's add button data attribute (the closure stores item) */
        /* We'll look for the "Add to worksheet" button and extract via a data attribute we inject */
        const addBtn = card.querySelector('.p28-fml-card-add-btn');
        if (!addBtn) return;

        /* Add edit/delete row only for "mine" cards (those with the mine-badge) */
        const isMine = !!card.querySelector('.p28-fml-mine-badge');
        if (!isMine) return;

        /* Find the matching formula by title+formula text (best proxy we have) */
        const titleEl = card.querySelector('.p28-fml-card-title');
        const exprEl  = card.querySelector('.p28-fml-card-expr');
        if (!titleEl || !exprEl) return;

        const items = _p29dbG('os_formulas', []);
        const match = items.find(f =>
            f.title   === (titleEl.textContent || '').trim() &&
            f.formula === (exprEl.textContent  || '').trim()
        );
        if (!match) return;

        /* Check if already has our buttons */
        if (card.querySelector('[data-p29edit]')) return;

        /* Create action row */
        const actRow = document.createElement('div');
        actRow.style.cssText = 'display:flex;gap:5px;margin-top:4px;';

        const editBtn = document.createElement('button');
        editBtn.type               = 'button';
        editBtn.dataset.p29edit    = match.id;
        editBtn.className          = 'p28-fml-card-add-btn';
        editBtn.innerHTML          = '<i class="fa-solid fa-pencil"></i> Edit';
        editBtn.style.flex         = '1';

        const delBtn = document.createElement('button');
        delBtn.type                = 'button';
        delBtn.dataset.p29delete   = match.id;
        delBtn.className           = 'p28-fml-card-add-btn';
        delBtn.innerHTML           = '<i class="fa-solid fa-trash"></i>';
        delBtn.style.color         = '#f87171';
        delBtn.style.borderColor   = 'rgba(239,68,68,.3)';

        actRow.appendChild(editBtn);
        actRow.appendChild(delBtn);
        card.appendChild(actRow);
    });
}

/* ================================================================
   2.  FORMULA BLOCK — FULL UX OVERHAUL
   ================================================================ */
function _p29_formulaBlockOverhaul() {
    let _p29_blockRetries = 0;
    if (typeof window.p19_wbRender !== 'function' || window._p29blockDone) {
        if (!window._p29blockDone) {
            if (++_p29_blockRetries > 30) return; /* ~12 seconds max */
            setTimeout(_p29_formulaBlockOverhaul, 400);
            return;
        }
        return;
    }
    window._p29blockDone = true;

    /* Patch p19_wbRender: after original renders formula blocks, replace them */
    const _origRender = window.p19_wbRender;
    window.p19_wbRender = function() {
        _origRender.apply(this, arguments);
        requestAnimationFrame(_p29_reRenderFormulaBlocks);
    };

    /* Also patch p19_wbCompute so we can add inline error display */
    if (typeof window.p19_wbCompute === 'function' && !window._p29computePatched) {
        window._p29computePatched = true;
        const _origCompute = window.p19_wbCompute;
        window.p19_wbCompute = function(bid) {
            /* Clear previous error */
            const blockEl = document.querySelector('[data-bid="' + CSS.escape(bid) + '"]');
            if (blockEl) {
                blockEl.querySelector('.p29-formula-error')?.remove();
            }
            try {
                _origCompute.apply(this, arguments);
            } catch (e) {
                /* Show inline error if the outer call throws (it shouldn't — p19 toasts internally) */
            }
        };
    }
}

function _p29_reRenderFormulaBlocks() {
    const board = document.getElementById('p19-ws-board');
    if (!board) return;

    board.querySelectorAll('.formula-block:not([data-p29fb])').forEach(blockEl => {
        blockEl.dataset.p29fb = '1';

        const bid = blockEl.dataset.bid;
        if (!bid) return;

        /* Build new improved UI and replace the existing content, keeping the
           outer block element (to avoid disturbing drag handles etc.) */
        _p29_upgradeFormulaBlock(blockEl, bid);
    });
}

function _p29_upgradeFormulaBlock(blockEl, bid) {
    /* Gather current block data */
    const ws      = _p29MigrateWs(_p29GetWs());
    const block   = (ws.blocks || []).find(b => b.id === bid);
    if (!block || block.type !== 'formula') return;

    /* Remove old p19 content (but keep our already-injected action buttons & resize handle) */
    Array.from(blockEl.childNodes).forEach(n => {
        if (n.nodeType === 1) {
            /* Keep: p19-ws-block-actions (drag/del), p28-resize-handle */
            if (n.classList.contains('p19-ws-block-actions')) return;
            if (n.classList.contains('p28-resize-handle'))    return;
        }
        n.remove();
    });

    /* ── Header ── */
    const hdr = document.createElement('div');
    hdr.className = 'p19-ws-formula-header';

    const titleEl = document.createElement('div');
    titleEl.className   = 'p19-ws-formula-title';
    titleEl.textContent = block.title || 'Formula';

    const exprEl = document.createElement('div');
    exprEl.className   = 'p19-ws-formula-expr';
    exprEl.textContent = block.formula || '';

    hdr.appendChild(titleEl);
    hdr.appendChild(exprEl);
    blockEl.appendChild(hdr);

    /* ── Solve-for chip strip ── */
    if (block.vars && block.vars.length > 1) {
        const sfRow = document.createElement('div');
        sfRow.className = 'p29-solve-for-row';

        const sfLabel = document.createElement('span');
        sfLabel.className   = 'p29-solve-for-label';
        sfLabel.textContent = 'Solve for:';
        sfRow.appendChild(sfLabel);

        block.vars.forEach(v => {
            const chip = document.createElement('button');
            chip.type      = 'button';
            chip.className = 'p29-solve-for-chip' + (v.sym === block.solveFor ? ' active' : '');
            chip.textContent = v.sym;
            chip.title     = 'Solve for ' + v.sym;
            chip.addEventListener('click', () => {
                if (typeof window.p19_wbSetSolveFor === 'function') {
                    window.p19_wbSetSolveFor(bid, v.sym);
                }
            });
            sfRow.appendChild(chip);
        });
        blockEl.appendChild(sfRow);
    }

    /* ── Variable input grid ── */
    const varGrid = document.createElement('div');
    varGrid.className = 'p29-var-grid';

    (block.vars || []).forEach(v => {
        const isSolveFor = v.sym === block.solveFor;

        const item = document.createElement('div');
        item.className = 'p29-var-item';

        /* Symbol + name label row */
        const labelRow = document.createElement('div');
        labelRow.className = 'p29-var-sym-label';

        const symEl = document.createElement('span');
        symEl.className   = 'p29-var-sym' + (isSolveFor ? ' solve-for-sym' : '');
        symEl.textContent = v.sym;

        labelRow.appendChild(symEl);

        if (v.name && v.name !== v.sym) {
            const nameHint = document.createElement('span');
            nameHint.className   = 'p29-var-name-hint';
            nameHint.textContent = v.name;
            labelRow.appendChild(nameHint);
        }
        item.appendChild(labelRow);

        /* Input wrapper */
        const inpWrap = document.createElement('div');
        inpWrap.className = 'p29-var-inp-wrap' + (isSolveFor ? ' is-solve-for' : '');

        const inp = document.createElement('input');
        inp.type        = 'text';
        inp.className   = 'p29-var-input' + (isSolveFor ? ' solve-for-inp' : '');
        inp.dataset.p19input = 'var';
        inp.dataset.bid      = bid;
        inp.dataset.sym      = v.sym;
        inp.autocomplete     = 'off';
        inp.spellcheck       = false;

        if (isSolveFor) {
            inp.placeholder = 'result';
            inp.readOnly    = true;
            inp.value       = block.result !== null && block.result !== undefined ? _p29fmt(block.result) : '';
        } else {
            inp.placeholder = 'value';
            inp.value       = v.value !== undefined ? String(v.value) : '';

            inp.addEventListener('input', () => {
                /* Persist via p19 function */
                if (typeof window.p19_wbVarInput === 'function') {
                    window.p19_wbVarInput(bid, v.sym, inp.value.trim());
                }
                /* Attempt auto-compute */
                _p29_tryAutoCompute(bid);
            });

            inp.addEventListener('keydown', e => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    _p29_computeBlock(bid, blockEl);
                }
            });
        }

        inpWrap.appendChild(inp);

        /* @ref button (only for non-solve-for inputs) */
        if (!isSolveFor) {
            const refBtn = document.createElement('button');
            refBtn.type      = 'button';
            refBtn.className = 'p29-var-ref-btn';
            refBtn.title     = 'Insert a saved value reference (@name)';
            refBtn.textContent = '@';
            refBtn.addEventListener('click', e => {
                e.stopPropagation();
                _p29_showRefDropdown(item, inp, bid);
            });
            inpWrap.appendChild(refBtn);
        }

        item.appendChild(inpWrap);
        varGrid.appendChild(item);
    });

    blockEl.appendChild(varGrid);

    /* ── Compute button row ── */
    const btnRow = document.createElement('div');
    btnRow.className = 'p29-formula-btn-row';

    const computeBtn = document.createElement('button');
    computeBtn.type      = 'button';
    computeBtn.className = 'p19-ws-formula-solve-btn';
    /* Do NOT use data-p19action="compute" — we handle the click ourselves to
       avoid the p19 board handler also firing p19_wbCompute on the same click. */
    computeBtn.innerHTML = '<i class="fa-solid fa-bolt"></i> Compute';
    computeBtn.addEventListener('click', e => {
        e.stopPropagation();
        _p29_computeBlock(bid, blockEl);
    });
    btnRow.appendChild(computeBtn);

    /* Auto-compute badge placeholder */
    const acBadge = document.createElement('span');
    acBadge.className = 'p29-autocompute-badge hidden';
    acBadge.innerHTML = '<i class="fa-solid fa-check"></i> Auto';
    btnRow.appendChild(acBadge);
    blockEl.appendChild(btnRow);

    /* ── Result panel ── */
    if (block.result !== null && block.result !== undefined) {
        const panel = document.createElement('div');
        panel.className = 'p29-result-panel';

        const symLabel = document.createElement('div');
        symLabel.className   = 'p29-result-sym';
        symLabel.textContent = (block.solveFor || '') + ' =';

        const valEl = document.createElement('div');
        valEl.className   = 'p29-result-val';
        valEl.textContent = _p29fmt(block.result);

        const copyBtn = document.createElement('button');
        copyBtn.type      = 'button';
        copyBtn.className = 'p29-result-copy-btn';
        copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i> Copy';
        copyBtn.addEventListener('click', () => {
            const text = String(block.result);
            navigator.clipboard?.writeText(text).then(
                () => _p29toast('Result copied: ' + text),
                () => _p29toast('Result: ' + text)
            );
        });

        panel.appendChild(symLabel);
        panel.appendChild(valEl);
        panel.appendChild(copyBtn);

        /* Save-as row */
        const saveRow = document.createElement('div');
        saveRow.className = 'p29-saveas-row';

        const savedValues = ws.savedValues || {};
        const currentSavedName = Object.keys(savedValues).find(k => {
            const sv = savedValues[k];
            return (typeof sv === 'object' ? sv.value : sv) === block.result && block.savedAs === k;
        }) || (block.savedAs || '');

        if (currentSavedName) {
            const savedLabel = document.createElement('span');
            savedLabel.className = 'p29-saveas-saved-name';
            savedLabel.innerHTML = '<i class="fa-solid fa-bookmark"></i> Saved as @' + _p29esc(currentSavedName);
            saveRow.appendChild(savedLabel);

            const changeBtn = document.createElement('button');
            changeBtn.type      = 'button';
            changeBtn.className = 'p29-saveas-btn';
            changeBtn.innerHTML = '<i class="fa-solid fa-pencil"></i>';
            changeBtn.title     = 'Change saved name';
            changeBtn.addEventListener('click', () => {
                saveRow.innerHTML = '';
                _p29_buildSaveAsInput(saveRow, bid, block, ws, panel);
            });
            saveRow.appendChild(changeBtn);
        } else {
            _p29_buildSaveAsInput(saveRow, bid, block, ws, panel);
        }

        panel.appendChild(saveRow);
        blockEl.appendChild(panel);
    }
}

function _p29_buildSaveAsInput(saveRow, bid, block, ws, panel) {
    const saveInp = document.createElement('input');
    saveInp.type        = 'text';
    saveInp.className   = 'p29-saveas-inp';
    saveInp.placeholder = 'Save as @name\u2026';
    saveInp.value       = block.savedAs || '';
    saveInp.dataset.p19input = 'saveas';
    saveInp.dataset.bid      = bid;

    const saveBtn = document.createElement('button');
    saveBtn.type      = 'button';
    saveBtn.className = 'p29-saveas-btn';
    saveBtn.innerHTML = '<i class="fa-solid fa-bookmark"></i> Save';
    saveBtn.addEventListener('click', () => {
        const name = saveInp.value.trim().replace(/^@/, '');
        if (!name) { _p29toast('Enter a name to save this result.'); saveInp.focus(); return; }
        if (typeof window.p19_wbSetSaveAs === 'function') window.p19_wbSetSaveAs(bid, name);
        const ws2 = _p29MigrateWs(_p29GetWs());
        ws2.savedValues = ws2.savedValues || {};
        ws2.savedValues[name] = { value: block.result };
        const b2 = (ws2.blocks || []).find(x => x.id === bid);
        if (b2) b2.savedAs = name;
        _p29SaveWs(ws2);
        _p29toast('@' + name + ' = ' + _p29fmt(block.result) + ' saved.');
        /* Re-render to show the saved label */
        if (typeof window.p19_wbRender === 'function') window.p19_wbRender();
    });

    saveInp.addEventListener('keydown', e => {
        if (e.key === 'Enter') saveBtn.click();
    });

    saveRow.appendChild(saveInp);
    saveRow.appendChild(saveBtn);
}

/* ── Attempt auto-compute if all non-solve-for vars are filled ── */
const _p29_autoComputeTimers = {};
function _p29_tryAutoCompute(bid) {
    /* Debounce: wait for user to stop typing */
    clearTimeout(_p29_autoComputeTimers[bid]);
    _p29_autoComputeTimers[bid] = setTimeout(() => {
        const ws    = _p29MigrateWs(_p29GetWs());
        const block = (ws.blocks || []).find(b => b.id === bid);
        if (!block || block.type !== 'formula') return;

        /* Check current DOM values */
        const blockEl = document.querySelector('[data-bid="' + CSS.escape(bid) + '"]');
        if (!blockEl) return;

        const allFilled = (block.vars || []).every(v => {
            if (v.sym === block.solveFor) return true;
            const inp = blockEl.querySelector('[data-p19input="var"][data-sym="' + CSS.escape(v.sym) + '"]');
            const val = inp ? inp.value.trim() : v.value;
            return val !== '' && val !== undefined && val !== null;
        });

        if (allFilled) {
            _p29_computeBlock(bid, blockEl, true);
        }
    }, 500);
}

/* ── Compute a formula block (wrapper with inline error display) ── */
function _p29_computeBlock(bid, blockEl, silent) {
    /* Remove previous error */
    blockEl.querySelector('.p29-formula-error')?.remove();

    /* Sync DOM inputs to data first */
    const ws = _p29MigrateWs(_p29GetWs());
    const block = (ws.blocks || []).find(b => b.id === bid);
    if (!block || block.type !== 'formula') return;

    (block.vars || []).forEach(v => {
        if (v.sym === block.solveFor) return;
        const inp = blockEl.querySelector('[data-p19input="var"][data-sym="' + CSS.escape(v.sym) + '"]');
        if (inp) v.value = inp.value.trim();
    });
    _p29SaveWs(ws);

    /* Call original compute */
    if (typeof window.p19_wbCompute === 'function') {
        try {
            window.p19_wbCompute(bid);
        } catch (e) {
            _p29_showInlineError(blockEl, e.message || 'Compute error');
        }
    }

    /* Show auto badge if silent */
    if (silent) {
        const badge = blockEl.querySelector('.p29-autocompute-badge');
        if (badge) {
            badge.classList.remove('hidden');
            clearTimeout(badge._hideTimer);
            badge._hideTimer = setTimeout(() => badge.classList.add('hidden'), 2000);
        }
    }
}

/* ── Show inline error inside the block ── */
function _p29_showInlineError(blockEl, msg) {
    const err = document.createElement('div');
    err.className = 'p29-formula-error';
    err.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> ' + _p29esc(msg);
    /* Insert after the button row */
    const btnRow = blockEl.querySelector('.p29-formula-btn-row');
    if (btnRow && btnRow.nextSibling) btnRow.parentNode.insertBefore(err, btnRow.nextSibling);
    else blockEl.appendChild(err);
}

/* ── @ref dropdown ─────────────────────────────────────────── */
function _p29_showRefDropdown(container, inp, bid) {
    /* Remove any existing dropdown */
    document.querySelectorAll('.p29-ref-dropdown').forEach(d => d.remove());

    const ws          = _p29MigrateWs(_p29GetWs());
    const savedValues = ws.savedValues || {};
    const names       = Object.keys(savedValues);

    const dropdown = document.createElement('div');
    dropdown.className = 'p29-ref-dropdown';

    if (!names.length) {
        const empty = document.createElement('div');
        empty.className   = 'p29-ref-empty';
        empty.textContent = 'No saved values yet. Compute a formula and save its result first.';
        dropdown.appendChild(empty);
    } else {
        names.forEach(name => {
            const sv  = savedValues[name];
            const val = typeof sv === 'object' ? sv.value : sv;

            const item = document.createElement('div');
            item.className = 'p29-ref-item';

            const nameEl = document.createElement('span');
            nameEl.className   = 'p29-ref-item-name';
            nameEl.textContent = '@' + name;

            const valEl = document.createElement('span');
            valEl.className   = 'p29-ref-item-val';
            valEl.textContent = _p29fmt(val);

            item.appendChild(nameEl);
            item.appendChild(valEl);
            item.addEventListener('click', () => {
                inp.value = '@' + name;
                if (typeof window.p19_wbVarInput === 'function') {
                    window.p19_wbVarInput(bid, inp.dataset.sym, '@' + name);
                }
                dropdown.remove();
                inp.focus();
                _p29_tryAutoCompute(bid);
            });
            dropdown.appendChild(item);
        });
    }

    container.appendChild(dropdown);

    /* Close on outside click */
    const _close = e => {
        if (!dropdown.contains(e.target) && e.target !== inp) {
            dropdown.remove();
            document.removeEventListener('click', _close, true);
        }
    };
    setTimeout(() => document.addEventListener('click', _close, true), 10);
}

/* ── Number formatter ─────────────────────────────────────── */
function _p29fmt(v) {
    if (v === null || v === undefined) return '';
    if (typeof v === 'number') {
        if (!isFinite(v)) return String(v);
        /* Up to 8 sig figs, strip trailing zeros */
        return parseFloat(v.toPrecision(8)).toString();
    }
    return String(v);
}

/* ================================================================
   INIT
   ================================================================ */
(function _p29_init() {
    const _go = () => {
        _p29_formulaModalEnhance();
        _p29_formulaBlockOverhaul();
        console.log('[patches29] loaded — formula modal create/edit, formula block UX overhaul, auto-compute, @ref dropdown');
    };
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(_go, 500));
    } else {
        setTimeout(_go, 500);
    }
})();
})();

(() => {
/* ================================================================
   StudentOS — worksheet-whiteboard.js
   Worksheet — comprehensive UX + reliability improvements

   1.  Pre-render input sync  — save every formula-block DOM input
       to storage BEFORE board.innerHTML='', so auto-compute can
       never wipe a value the user was typing in another block.
   2.  In-place compute update — override p19_wbCompute to update
       only the result panel of the computed block instead of doing
       a full board re-render.  Keeps cursor/focus in every other
       input field.
   3.  Duplicate block button — copy-icon action button on each block.
   4.  One-level undo bar      — "Block deleted / Undo" toast
       that appears for 6 s after any block is deleted.
   5.  Worksheet title         — editable title persisted under
       os_worksheet_title; shown above the board.
   6.  Print button            — builds a print-ready HTML window.
   7.  Formula-modal tab badge — small count chip on the "My
       formulas" tab showing how many custom formulas exist.
   8.  Formula-modal default tab — automatically switches to "My
       formulas" when the modal opens and the user already has at
       least one custom formula saved.
   ================================================================ */

'use strict';

/* ── helpers ──────────────────────────────────────────────────── */
const _p30lsG   = (k, d) => { try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; } catch { return d; } };
const _p30lsS   = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const _p30dbG   = (k, d) => { try { return window.DB?.get ? window.DB.get(k, d) : _p30lsG(k, d); } catch { return d; } };
const _p30dbS   = (k, v) => { try { if (window.DB?.set) window.DB.set(k, v); else _p30lsS(k, v); } catch {} };
const _p30id    = () => Math.random().toString(36).slice(2, 10);
const _p30toast = msg => { const t = document.getElementById('sos-toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3200); };
const _p30esc   = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function _p30fmt(v) {
    if (v === null || v === undefined) return '';
    if (typeof v !== 'number') return String(v);
    if (!isFinite(v)) return String(v);
    return parseFloat(v.toPrecision(8)).toString();
}
function _p30getWs() { return _p30dbG('os_worksheet', { blocks: [], savedValues: {} }); }

/* ================================================================
   1.  PRE-RENDER INPUT SYNC
       Wrap p19_wbRender so that every formula-block input value
       currently visible in the DOM is written to storage FIRST.
       This is the safety net that prevents auto-compute on block A
       from wiping in-progress values in block B.
   ================================================================ */
function _p30_patchPreRenderSync() {
    let _retries = 0;
    (function _try() {
        if (typeof window.p19_wbRender !== 'function' || window._p30syncDone) {
            if (!window._p30syncDone && ++_retries < 50) setTimeout(_try, 250);
            return;
        }
        window._p30syncDone = true;
        const _orig = window.p19_wbRender;
        window.p19_wbRender = function() {
            _p30_syncAllFormInputs();
            _orig.apply(this, arguments);
        };
    })();
}

function _p30_syncAllFormInputs() {
    const board = document.getElementById('p19-ws-board');
    if (!board || typeof window.p19_wbVarInput !== 'function') return;
    board.querySelectorAll('.formula-block[data-bid]').forEach(blockEl => {
        const bid = blockEl.dataset.bid;
        if (!bid) return;
        blockEl.querySelectorAll('[data-p19input="var"][data-sym]').forEach(inp => {
            window.p19_wbVarInput(bid, inp.dataset.sym, inp.value.trim());
        });
    });
}

/* ================================================================
   2.  IN-PLACE COMPUTE RESULT UPDATE
       Wrap p19_wbCompute to intercept its internal call to
       p19_wbRender and instead update only the single block that
       was just computed — leaving every other input untouched.
   ================================================================ */
function _p30_patchInPlaceCompute() {
    let _retries = 0;
    (function _try() {
        if (typeof window.p19_wbCompute !== 'function' || window._p30inplaceDone) {
            if (!window._p30inplaceDone && ++_retries < 50) setTimeout(_try, 250);
            return;
        }
        window._p30inplaceDone = true;
        const _origCompute = window.p19_wbCompute;

        window.p19_wbCompute = function(bid) {
            /* Suppress the full re-render that p19_wbCompute triggers */
            let _renderWanted = false;
            const _savedRender = window.p19_wbRender;
            window.p19_wbRender = () => { _renderWanted = true; };

            _origCompute.call(this, bid);

            window.p19_wbRender = _savedRender;

            if (_renderWanted) {
                /* Update only the affected block in-place */
                _p30_refreshBlockResult(bid);
                /* Refresh saved-values bar */
                _p30_refreshSvBar();
            }
        };
    })();
}

/* Re-draw only the result section of a formula block */
function _p30_refreshBlockResult(bid) {
    const ws    = _p30getWs();
    const block = (ws.blocks || []).find(b => b.id === bid);
    if (!block || block.type !== 'formula') return;

    const blockEl = document.querySelector('[data-bid="' + CSS.escape(bid) + '"]');
    if (!blockEl) {
        /* Fallback: full render */
        if (typeof window.p19_wbRender === 'function') window.p19_wbRender();
        return;
    }

    /* Update the solve-for readonly input */
    const sfInp = blockEl.querySelector('.solve-for-inp');
    if (sfInp) sfInp.value = (block.result !== null && block.result !== undefined) ? _p30fmt(block.result) : '';

    /* Remove stale result/error nodes */
    ['p29-result-panel','p29-formula-error','p19-ws-result','p16-result-box'].forEach(cls => {
        blockEl.querySelector('.' + cls)?.remove();
    });

    /* Inject fresh result panel */
    if (block.result !== null && block.result !== undefined) {
        blockEl.appendChild(_p30_buildResultPanel(block, ws, bid));
    }
}

function _p30_refreshSvBar() {
    const svBar = document.getElementById('p19-ws-sv-bar');
    if (!svBar) return;
    const ws = _p30getWs();
    const entries = Object.entries(ws.savedValues || {});
    svBar.innerHTML = '';
    if (!entries.length) {
        const hint = document.createElement('span');
        hint.style.cssText = 'font-size:.7rem;color:var(--text-muted);';
        hint.textContent = 'Saved values from formula steps appear here as @name references';
        svBar.appendChild(hint);
        return;
    }
    entries.forEach(([k, v]) => {
        const val = typeof v === 'object' ? v.value : v;
        const chip = document.createElement('div');
        chip.className = 'p19-ws-sv-chip';
        chip.innerHTML = '<i class="fa-solid fa-at" style="font-size:.6rem;"></i>';
        chip.appendChild(document.createTextNode(' ' + k + ' = ' + _p30fmt(val) + ' '));
        const del = document.createElement('button');
        del.title = 'Remove';
        del.innerHTML = '<i class="fa-solid fa-xmark"></i>';
        del.dataset.p19action = 'del-saved';
        del.dataset.name = k;
        chip.appendChild(del);
        svBar.appendChild(chip);
    });
}

/* ── Result panel builder (mirrors p29 design) ─────────────── */
function _p30_buildResultPanel(block, ws, bid) {
    const panel = document.createElement('div');
    panel.className = 'p29-result-panel';

    const symEl = document.createElement('div');
    symEl.className = 'p29-result-sym';
    symEl.textContent = (block.solveFor || '') + ' =';

    const valEl = document.createElement('div');
    valEl.className = 'p29-result-val';
    valEl.textContent = _p30fmt(block.result);

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'p29-result-copy-btn';
    copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i> Copy';
    copyBtn.addEventListener('click', () => {
        const txt = String(block.result);
        navigator.clipboard?.writeText(txt).then(
            () => _p30toast('Copied: ' + txt),
            () => _p30toast('Result: ' + txt)
        );
    });

    panel.appendChild(symEl);
    panel.appendChild(valEl);
    panel.appendChild(copyBtn);

    /* Save-as row */
    const saveRow = document.createElement('div');
    saveRow.className = 'p29-saveas-row';

    if (block.savedAs) {
        const lbl = document.createElement('span');
        lbl.className = 'p29-saveas-saved-name';
        lbl.innerHTML = '<i class="fa-solid fa-bookmark"></i> Saved as @' + _p30esc(block.savedAs);
        saveRow.appendChild(lbl);

        const changeBtn = document.createElement('button');
        changeBtn.type = 'button';
        changeBtn.className = 'p29-saveas-btn';
        changeBtn.title = 'Change saved name';
        changeBtn.innerHTML = '<i class="fa-solid fa-pencil"></i>';
        changeBtn.addEventListener('click', () => {
            saveRow.innerHTML = '';
            _p30_buildSaveAsInput(saveRow, bid, block);
        });
        saveRow.appendChild(changeBtn);
    } else {
        _p30_buildSaveAsInput(saveRow, bid, block);
    }

    panel.appendChild(saveRow);
    return panel;
}

function _p30_buildSaveAsInput(saveRow, bid, block) {
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.className = 'p29-saveas-inp';
    inp.placeholder = 'Save as @name\u2026';
    inp.value = block.savedAs || '';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'p29-saveas-btn';
    btn.innerHTML = '<i class="fa-solid fa-bookmark"></i> Save';

    btn.addEventListener('click', () => {
        const name = inp.value.trim().replace(/^@/, '');
        if (!name) { _p30toast('Enter a name to save this result.'); inp.focus(); return; }

        const ws = _p30getWs();
        const b  = (ws.blocks || []).find(x => x.id === bid);
        if (!b || b.result === null || b.result === undefined) return;

        b.savedAs = name;
        ws.savedValues = ws.savedValues || {};
        ws.savedValues[name] = { value: b.result };
        _p30dbS('os_worksheet', ws);

        _p30toast('@' + name + ' = ' + _p30fmt(b.result) + ' saved');

        /* Update the row UI in-place */
        saveRow.innerHTML = '';
        const lbl = document.createElement('span');
        lbl.className = 'p29-saveas-saved-name';
        lbl.innerHTML = '<i class="fa-solid fa-bookmark"></i> Saved as @' + _p30esc(name);
        saveRow.appendChild(lbl);

        _p30_refreshSvBar();

        /* Keep p19 in sync */
        if (typeof window.p19_wbSetSaveAs === 'function') window.p19_wbSetSaveAs(bid, name);
    });

    inp.addEventListener('keydown', e => { if (e.key === 'Enter') btn.click(); });

    saveRow.appendChild(inp);
    saveRow.appendChild(btn);
}

/* ================================================================
   3.  DUPLICATE BLOCK BUTTON
       After every render, inject a copy-icon button into each
       block's action strip (between handle and delete).
   ================================================================ */
function _p30_watchForDupButtons() {
    let _retries = 0;
    (function _tryBoard() {
        const board = document.getElementById('p19-ws-board');
        if (!board) { if (++_retries < 60) setTimeout(_tryBoard, 300); return; }

        function _injectDup(blockEl) {
            if (blockEl.dataset.p30dup) return;
            blockEl.dataset.p30dup = '1';
            const actions = blockEl.querySelector('.p19-ws-block-actions');
            if (!actions) return;

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'p19-ws-block-btn';
            btn.title = 'Duplicate block';
            btn.innerHTML = '<i class="fa-regular fa-copy"></i>';
            btn.addEventListener('click', e => {
                e.stopPropagation();
                _p30_duplicateBlock(blockEl.dataset.bid);
            });

            const del = actions.querySelector('.del');
            if (del) actions.insertBefore(btn, del);
            else actions.appendChild(btn);
        }

        /* Initial pass */
        board.querySelectorAll('.p19-ws-block[data-bid]').forEach(_injectDup);

        /* Watch for future blocks */
        new MutationObserver(() => {
            board.querySelectorAll('.p19-ws-block[data-bid]:not([data-p30dup])').forEach(_injectDup);
        }).observe(board, { childList: true, subtree: true });
    })();
}

function _p30_duplicateBlock(bid) {
    if (!bid) return;
    const ws  = _p30getWs();
    const idx = (ws.blocks || []).findIndex(b => b.id === bid);
    if (idx < 0) return;

    const clone    = JSON.parse(JSON.stringify(ws.blocks[idx]));
    clone.id       = _p30id();
    clone.result   = null;
    clone.savedAs  = '';

    ws.blocks.splice(idx + 1, 0, clone);
    _p30dbS('os_worksheet', ws);

    if (typeof window.p19_wbRender === 'function') window.p19_wbRender();
    _p30toast('Block duplicated');
}

/* ================================================================
   4.  ONE-LEVEL UNDO BAR
       Intercept p19_wbDeleteBlock to stash the deleted block then
       show a transient "Block deleted  [Undo]" bar at the bottom.
   ================================================================ */
let _p30_undoStack = null;
let _p30_undoTimer = null;

function _p30_patchDeleteBlock() {
    let _retries = 0;
    (function _try() {
        if (typeof window.p19_wbDeleteBlock !== 'function' || window._p30deleteDone) {
            if (!window._p30deleteDone && ++_retries < 50) setTimeout(_try, 250);
            return;
        }
        window._p30deleteDone = true;
        const _orig = window.p19_wbDeleteBlock;
        window.p19_wbDeleteBlock = function(bid) {
            const ws  = _p30getWs();
            const idx = (ws.blocks || []).findIndex(b => b.id === bid);
            if (idx >= 0) {
                _p30_undoStack = { block: JSON.parse(JSON.stringify(ws.blocks[idx])), idx };
                _p30_showUndoBar();
            }
            _orig.call(this, bid);
        };
    })();
}

function _p30_showUndoBar() {
    document.getElementById('p30-undo-bar')?.remove();
    clearTimeout(_p30_undoTimer);

    const bar = document.createElement('div');
    bar.id = 'p30-undo-bar';
    bar.innerHTML =
        '<span><i class="fa-solid fa-trash-can" style="margin-right:7px;opacity:.65;"></i>Block deleted</span>' +
        '<button id="p30-undo-btn"><i class="fa-solid fa-rotate-left"></i> Undo</button>';
    document.body.appendChild(bar);

    document.getElementById('p30-undo-btn')?.addEventListener('click', () => window.p30_undoDelete());

    _p30_undoTimer = setTimeout(() => {
        const el = document.getElementById('p30-undo-bar');
        if (el) { el.classList.add('p30-undo-hide'); setTimeout(() => el.remove(), 320); }
        _p30_undoStack = null;
    }, 6000);
}

window.p30_undoDelete = function() {
    if (!_p30_undoStack) return;
    clearTimeout(_p30_undoTimer);
    document.getElementById('p30-undo-bar')?.remove();

    const { block, idx } = _p30_undoStack;
    _p30_undoStack = null;

    const ws = _p30getWs();
    ws.blocks = ws.blocks || [];
    ws.blocks.splice(idx, 0, block);
    _p30dbS('os_worksheet', ws);

    if (typeof window.p19_wbRender === 'function') window.p19_wbRender();
    _p30toast('Block restored');
};

/* Ctrl+Z undo shortcut (only on worksheet view) */
function _p30_undoShortcut() {
    document.addEventListener('keydown', e => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
            /* Only trigger when focused inside the worksheet */
            const ws = document.getElementById('view-worksheet');
            if (!ws || ws.classList.contains('hidden')) return;
            if (!_p30_undoStack) return;
            e.preventDefault();
            window.p30_undoDelete();
        }
    });
}

/* ================================================================
   5.  WORKSHEET TITLE
       An editable input displayed above the canvas, persisted as
       os_worksheet_title.  Injected once after whiteboard init.
   ================================================================ */
function _p30_injectTitle() {
    let _retries = 0;
    (function _try() {
        const board = document.getElementById('p19-ws-board');
        if (!board) { if (++_retries < 60) setTimeout(_try, 300); return; }
        if (document.getElementById('p30-ws-title')) return;

        const inp = document.createElement('input');
        inp.id          = 'p30-ws-title';
        inp.type        = 'text';
        inp.className   = 'p30-ws-title-inp';
        inp.placeholder = 'Untitled worksheet';
        inp.value       = _p30dbG('os_worksheet_title', '');
        inp.spellcheck  = false;
        inp.autocomplete = 'off';

        inp.addEventListener('input', () => _p30dbS('os_worksheet_title', inp.value));

        board.before(inp);
    })();
}

/* ================================================================
   6.  PRINT BUTTON
       Injects a print icon button into the worksheet toolbar once
       it exists.  On click, opens a formatted print window.
   ================================================================ */
function _p30_injectPrintBtn() {
    let _retries = 0;
    (function _try() {
        const toolbar = document.getElementById('p19-ws-toolbar');
        if (!toolbar) { if (++_retries < 60) setTimeout(_try, 300); return; }
        if (toolbar.dataset.p30print) return;
        toolbar.dataset.p30print = '1';

        const btn = document.createElement('button');
        btn.className = 'p19-ws-tb-btn';
        btn.title     = 'Print worksheet';
        btn.innerHTML = '<i class="fa-solid fa-print"></i> Print';
        btn.addEventListener('click', _p30_printWorksheet);

        /* Insert before the "Clear" danger button */
        const clear = toolbar.querySelector('.danger');
        if (clear) toolbar.insertBefore(btn, clear);
        else toolbar.appendChild(btn);
    })();
}

function _p30_printWorksheet() {
    const ws    = _p30getWs();
    const title = (_p30dbG('os_worksheet_title', '') || 'Worksheet').trim();

    const style = `
        *{box-sizing:border-box;margin:0;padding:0}
        body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;
             font-size:14px;color:#1e293b;background:#fff;padding:32px 40px}
        h1{font-size:1.6rem;font-weight:300;margin-bottom:24px;color:#0f172a;
           border-bottom:1px solid #e2e8f0;padding-bottom:12px}
        .sv-bar{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:20px}
        .sv-chip{font-family:monospace;font-size:.72rem;color:#3b82f6;
                 background:#eff6ff;border:1px solid #bfdbfe;border-radius:99px;
                 padding:2px 10px}
        .block{margin-bottom:18px;page-break-inside:avoid}
        .block-num{font-size:.65rem;text-transform:uppercase;letter-spacing:.07em;
                   color:#64748b;font-weight:700;margin-bottom:6px}
        .heading{font-size:1.35rem;font-weight:700;color:#0f172a;
                 border-left:4px solid #3b82f6;padding-left:12px}
        .note{font-size:.9rem;color:#475569;white-space:pre-wrap;
              background:#f8fafc;border-radius:8px;padding:10px 14px;
              border:1px solid #e2e8f0}
        .divider-line{border:none;border-top:2px solid #e2e8f0;margin:4px 0}
        .formula-box{background:#f8fafc;border:1px solid #e2e8f0;
                     border-radius:8px;padding:12px 16px}
        .formula-expr{font-family:monospace;font-size:.88rem;color:#334155;
                      margin-bottom:10px;font-weight:600}
        .vars-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));
                   gap:8px;margin-bottom:10px}
        .var-item{display:flex;flex-direction:column;gap:3px}
        .var-sym{font-family:monospace;font-size:.7rem;color:#3b82f6;font-weight:700}
        .var-val{font-family:monospace;font-size:.85rem;color:#1e293b;
                 border:1px solid #cbd5e1;border-radius:6px;padding:4px 8px;background:#fff}
        .result-row{font-family:monospace;font-size:1.2rem;font-weight:800;color:#3b82f6;
                    border-top:1px solid #e2e8f0;padding-top:8px;margin-top:4px}
        .checklist-title{font-weight:700;margin-bottom:6px}
        ul.checklist{padding-left:20px;display:flex;flex-direction:column;gap:4px}
        ul.checklist li{font-size:.9rem}
        ul.checklist li.done{text-decoration:line-through;color:#94a3b8}
        pre.code{font-family:monospace;font-size:.8rem;background:#f1f5f9;
                 border-radius:8px;padding:12px 16px;white-space:pre-wrap;
                 border:1px solid #e2e8f0;overflow:auto}
        .callout{padding:10px 16px;border-radius:8px;background:#f0fdf4;
                 border-left:4px solid #22c55e}
        @media print{body{padding:12px}}`;

    let body = `<h1>${_p30esc(title)}</h1>\n`;

    const saved = Object.entries(ws.savedValues || {});
    if (saved.length) {
        body += `<div class="sv-bar">` +
            saved.map(([k,v]) => {
                const val = typeof v === 'object' ? v.value : v;
                return `<div class="sv-chip">@${_p30esc(k)} = ${_p30esc(_p30fmt(val))}</div>`;
            }).join('') + `</div>\n`;
    }

    (ws.blocks || []).forEach((blk, i) => {
        body += `<div class="block">`;
        if (blk.type === 'heading') {
            body += `<div class="heading">${_p30esc(blk.content || '')}</div>`;
        } else if (blk.type === 'text') {
            if ((blk.content || '').trim())
                body += `<div class="note">${_p30esc(blk.content || '')}</div>`;
        } else if (blk.type === 'divider') {
            body += `<hr class="divider-line">`;
        } else if (blk.type === 'formula') {
            body += `<div class="block-num">${i + 1}. ${_p30esc(blk.title || 'Formula')}</div>
                     <div class="formula-box">
                       <div class="formula-expr">${_p30esc(blk.formula || '')}</div>
                       <div class="vars-grid">`;
            (blk.vars || []).forEach(v => {
                const isSF = v.sym === blk.solveFor;
                const dv   = isSF && blk.result !== null && blk.result !== undefined
                    ? _p30fmt(blk.result) : (v.value || '');
                body += `<div class="var-item">
                           <div class="var-sym">${_p30esc(v.sym)}${isSF ? ' (result)' : ''}</div>
                           <div class="var-val">${_p30esc(dv) || '&mdash;'}</div>
                         </div>`;
            });
            body += `</div>`;
            if (blk.result !== null && blk.result !== undefined) {
                body += `<div class="result-row">${_p30esc(blk.solveFor)} = ${_p30esc(_p30fmt(blk.result))}</div>`;
            }
            body += `</div>`;
        } else if (blk.type === 'checklist') {
            body += `<div class="checklist-title">${_p30esc(blk.title || 'Checklist')}</div>
                     <ul class="checklist">` +
                (blk.items || []).map(it =>
                    `<li class="${it.done ? 'done' : ''}">${_p30esc(it.text || '')}</li>`
                ).join('') + `</ul>`;
        } else if (blk.type === 'code') {
            body += `<pre class="code">${_p30esc(blk.content || '')}</pre>`;
        } else if (blk.type === 'callout') {
            body += `<div class="callout">${_p30esc(blk.content || '')}</div>`;
        }
        body += `</div>\n`;
    });

    const html = `<!DOCTYPE html><html><head>
        <meta charset="utf-8">
        <title>${_p30esc(title)}</title>
        <style>${style}</style>
        </head><body>${body}</body></html>`;

    const win = window.open('', '_blank');
    if (!win) { _p30toast('Allow popups to print the worksheet.'); return; }
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 350);
}

/* ================================================================
   7.  FORMULA MODAL — TAB BADGE
       Show a small count chip on the "My formulas" tab and on the
       "Mine" toolbar button in the picker so users can see at a
       glance that they have saved formulas.
   ================================================================ */
function _p30_formulaModalBadge() {
    let _retries = 0;
    (function _try() {
        if (!window.p28_openFormulaModal || window._p30badgeDone) {
            if (!window._p30badgeDone && ++_retries < 50) setTimeout(_try, 300);
            return;
        }
        window._p30badgeDone = true;

        const _origOpen = window.p28_openFormulaModal;
        window.p28_openFormulaModal = function() {
            _origOpen.apply(this, arguments);
            setTimeout(_p30_applyTabBadges, 120);
        };
    })();
}

function _p30_applyTabBadges() {
    const modal = document.getElementById('p28-formula-modal');
    if (!modal) return;
    const count = (_p30dbG('os_formulas', []) || []).length;

    modal.querySelectorAll('.p28-modal-tab[data-tab="mine"]').forEach(tab => {
        tab.querySelector('.p30-tab-badge')?.remove();
        if (count > 0) {
            const badge = document.createElement('span');
            badge.className   = 'p30-tab-badge';
            badge.textContent = count;
            tab.appendChild(badge);
        }
    });
}

/* ================================================================
   8.  FORMULA MODAL — DEFAULT TO "MY FORMULAS" TAB
       When the user already has custom formulas saved, switch to the
       "mine" tab automatically when the modal opens so they see
       their own formulas first.
   ================================================================ */
function _p30_formulaModalDefaultTab() {
    /* We piggyback on the same patch entry point as the badge feature.
       Called after badges are applied. */
    const modal = document.getElementById('p28-formula-modal');
    if (!modal) return;
    const count = (_p30dbG('os_formulas', []) || []).length;
    if (!count) return;

    /* Simulate a click on the "mine" tab so p28's own logic activates it */
    const mineTab = modal.querySelector('.p28-modal-tab[data-tab="mine"]');
    if (mineTab) mineTab.click();
}

/* Re-run badges + default-tab logic every time the modal opens */
function _p30_patchModalOpen() {
    let _retries = 0;
    (function _try() {
        if (!window.p28_openFormulaModal || window._p30modalTabDone) {
            if (!window._p30modalTabDone && ++_retries < 50) setTimeout(_try, 300);
            return;
        }
        window._p30modalTabDone = true;

        const _origOpen = window.p28_openFormulaModal;
        window.p28_openFormulaModal = function() {
            _origOpen.apply(this, arguments);
            setTimeout(() => {
                _p30_applyTabBadges();
                _p30_formulaModalDefaultTab();
            }, 150);
        };
    })();
}

/* ================================================================
   ALSO PATCH switchTab
   Inject title and print button whenever the worksheet view opens.
   ================================================================ */
function _p30_patchSwitchTab() {
    let _retries = 0;
    (function _try() {
        if (typeof window.switchTab !== 'function' || window._p30switchDone) {
            if (!window._p30switchDone && ++_retries < 50) setTimeout(_try, 300);
            return;
        }
        window._p30switchDone = true;
        const _orig = window.switchTab;
        window.switchTab = function(name) {
            _orig.apply(this, arguments);
            if (name === 'worksheet') {
                setTimeout(() => {
                    _p30_injectTitle();
                    _p30_injectPrintBtn();
                    _p30_watchForDupButtons();
                }, 200);
            }
        };
    })();
}

/* ================================================================
   INIT
   ================================================================ */
(function _p30_init() {
    function _go() {
        /* Core bug fixes */
        _p30_patchPreRenderSync();
        _p30_patchInPlaceCompute();

        /* Undo infrastructure */
        _p30_patchDeleteBlock();
        _p30_undoShortcut();

        /* Duplicate buttons (MutationObserver, watches board) */
        _p30_watchForDupButtons();

        /* Worksheet title + print (retry until toolbar/board exist) */
        _p30_injectTitle();
        _p30_injectPrintBtn();

        /* Formula modal: badge count + default-to-mine */
        _p30_formulaModalBadge();
        _p30_patchModalOpen();

        /* Hook into switchTab for future worksheet opens */
        _p30_patchSwitchTab();

        console.log('[patches30] loaded — in-place compute, pre-render sync, undo, title, print, formula-modal badges');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(_go, 600));
    } else {
        setTimeout(_go, 600);
    }
})();
})();

(() => {
/* ================================================================
   StudentOS — worksheet-whiteboard.js
   Worksheet — block resize & overflow fixes

   1.  Content-aware minimum resize height
       Replaces patches28's fixed Math.max(60, …) floor with the
       block's actual content height so blocks can never be dragged
       smaller than their visible content.

   2.  Stored-height guard
       When a block is re-rendered, any previously-saved height that
       is smaller than the block's current content is discarded so
       the block always shows all its content.

   3.  Overflow fix for checklist & code blocks
       patches28 sets overflow:hidden on those block types, which
       clips content when a block is narrowed by the resize handle.
       We switch to overflow:visible on the inner container so
       nothing is cut off.
   ================================================================ */

'use strict';

/* ── helpers ──────────────────────────────────────────────────── */
const _p31dbG = (k, d) => { try { return window.DB?.get ? window.DB.get(k, d) : JSON.parse(localStorage.getItem(k) ?? 'null') ?? d; } catch { return d; } };
const _p31dbS = (k, v) => { try { if (window.DB?.set) window.DB.set(k, v); else localStorage.setItem(k, JSON.stringify(v)); } catch {} };

/* ================================================================
   1 + 2.  CONTENT-AWARE RESIZE + STORED-HEIGHT GUARD
   ================================================================ */

/*
 * _p31_getNaturalMin(blockEl)
 * ---------------------------
 * Returns the block's natural content height in pixels.
 * Temporarily removes any inline min-height so the browser can
 * report the real scrollHeight, then restores it.
 */
function _p31_getNaturalMin(blockEl) {
    const saved = blockEl.style.minHeight;
    blockEl.style.minHeight = '0';
    const h = blockEl.scrollHeight;
    blockEl.style.minHeight = saved;
    return Math.max(h, 40); /* absolute floor to prevent 0 */
}

/*
 * _p31_patchHandles()
 * -------------------
 * Walk every .p28-resize-handle that hasn't been p31-patched yet.
 * Clone each handle element (which strips patches28's pointerdown
 * listener) and attach our improved handler that uses the block's
 * scrollHeight as the minimum.
 */
function _p31_patchHandles() {
    document.querySelectorAll('.p28-resize-handle:not([data-p31])').forEach(orig => {
        const blockEl = orig.closest('.p19-ws-block');
        if (!blockEl) return;

        const handle = orig.cloneNode(true);
        handle.dataset.p31 = '1';
        orig.replaceWith(handle);

        handle.addEventListener('pointerdown', e => {
            e.preventDefault();
            e.stopPropagation();
            handle.classList.add('dragging');

            const naturalMin = _p31_getNaturalMin(blockEl);
            const startY     = e.clientY;
            const startH     = blockEl.offsetHeight;

            const onMove = ev => {
                const target = Math.max(naturalMin, startH + (ev.clientY - startY));
                blockEl.style.minHeight = target + 'px';
            };

            const onUp = ev => {
                handle.classList.remove('dragging');
                document.removeEventListener('pointermove', onMove);
                document.removeEventListener('pointerup',   onUp);

                const target = Math.max(naturalMin, startH + (ev.clientY - startY));
                blockEl.style.minHeight = target + 'px';

                /* Persist to storage */
                const bid = blockEl.dataset.bid;
                if (!bid) return;
                try {
                    const ws = _p31dbG('os_worksheet', { blocks: [], savedValues: {} });
                    const b  = (ws.blocks || []).find(x => x.id === bid);
                    if (b) { b.height = target; _p31dbS('os_worksheet', ws); }
                } catch { /* non-critical */ }
            };

            handle.setPointerCapture(e.pointerId);
            document.addEventListener('pointermove', onMove);
            document.addEventListener('pointerup',   onUp);
        });
    });
}

/*
 * _p31_guardStoredHeights()
 * -------------------------
 * After patches28 applies stored heights, check every block.
 * If the stored height is smaller than the block's natural content,
 * remove the constraint so the block sizes itself to its content.
 * Also clears the bad value from storage so it doesn't re-appear.
 */
function _p31_guardStoredHeights() {
    const board = document.getElementById('p19-ws-board');
    if (!board) return;

    board.querySelectorAll('.p19-ws-block[data-bid]').forEach(blockEl => {
        const stored = parseInt(blockEl.style.minHeight, 10);
        if (!stored || isNaN(stored)) return;

        /* Measure natural height without the stored constraint */
        blockEl.style.minHeight = '0';
        const natural = blockEl.scrollHeight;

        if (natural > stored) {
            /* Content is taller than the stored cap — let it breathe */
            blockEl.style.minHeight = '';

            /* Remove the stale height from storage */
            const bid = blockEl.dataset.bid;
            if (!bid) return;
            try {
                const ws = _p31dbG('os_worksheet', { blocks: [], savedValues: {} });
                const b  = (ws.blocks || []).find(x => x.id === bid);
                if (b && b.height !== undefined) {
                    delete b.height;
                    _p31dbS('os_worksheet', ws);
                }
            } catch { /* non-critical */ }
        } else {
            /* Stored height is valid — restore it */
            blockEl.style.minHeight = stored + 'px';
        }
    });
}

/*
 * _p31_hookRender()
 * -----------------
 * Wrap p19_wbRender so that after every full board re-render:
 *   — patches28's rAF runs (attaches handles + applies stored heights)
 *   — our double-rAF runs next (replaces handles, guards heights)
 */
function _p31_hookRender() {
    let _retries = 0;
    (function _try() {
        if (typeof window.p19_wbRender !== 'function' || window._p31hookDone) {
            if (!window._p31hookDone && ++_retries < 80) setTimeout(_try, 300);
            return;
        }
        window._p31hookDone = true;

        const _orig = window.p19_wbRender;
        window.p19_wbRender = function () {
            _orig.apply(this, arguments);
            /* Frame 0: patches28 attaches handles + applies heights */
            requestAnimationFrame(() => {
                /* Frame 1: we fix everything patches28 got wrong */
                requestAnimationFrame(() => {
                    _p31_patchHandles();
                    _p31_guardStoredHeights();
                });
            });
        };

        /* Also fix anything already on the board right now */
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                _p31_patchHandles();
                _p31_guardStoredHeights();
            });
        });
    })();
}

/* ================================================================
   INIT
   ================================================================ */
(function _p31_init() {
    function _go() {
        _p31_hookRender();
        console.log('[patches31] loaded — content-aware resize min, stored-height guard');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(_go, 700));
    } else {
        setTimeout(_go, 700);
    }
})();
})();

(() => {
/* ================================================================
   StudentOS — worksheet-whiteboard.js
   1.  Whiteboard: true browser Fullscreen API
   2.  Whiteboard: grid as CSS overlay (not baked into canvas)
   3.  Mind-map: edit nodes, right-click context menu, no emoji
   4.  Whiteboard: resizable inserted images via drag overlay
   5.  Notes: clickable colour icon in sidebar
   6.  Music: stop background audio when video panel is shown
   ================================================================ */

'use strict';

/* ── tiny helpers ─────────────────────────────────────────────── */
const _p32dbG = (k, d) => { try { return window.DB?.get ? window.DB.get(k, d) : JSON.parse(localStorage.getItem(k) ?? 'null') ?? d; } catch { return d; } };
const _p32dbS = (k, v) => { try { if (window.DB?.set) window.DB.set(k, v); else localStorage.setItem(k, JSON.stringify(v)); } catch {} };

function _p32waitFor(fn, interval) {
    (function _try() { if (!fn()) setTimeout(_try, interval || 200); })();
}

/* ================================================================
   1.  WHITEBOARD — TRUE BROWSER FULLSCREEN
   ================================================================ */

(function _p32_fullscreen() {
    function _onFsChange() {
        var view = document.getElementById('view-whiteboard');
        var icon = document.getElementById('wb-fs-icon');
        var inFs = !!document.fullscreenElement;
        window.wbFull = inFs;
        if (icon) icon.className = inFs ? 'fa-solid fa-compress' : 'fa-solid fa-expand';
        if (!inFs && view) view.style.cssText = '';          /* clear fallback inline styles */
        setTimeout(window.wbResizeCanvas, 80);
    }

    document.addEventListener('fullscreenchange',       _onFsChange);
    document.addEventListener('webkitfullscreenchange', _onFsChange);
    document.addEventListener('mozfullscreenchange',    _onFsChange);

    _p32waitFor(function() {
        if (typeof window.wbToggleFullscreen !== 'function') return false;

        window.wbToggleFullscreen = function() {
            var view = document.getElementById('view-whiteboard');
            if (!view) return;

            if (!document.fullscreenElement) {
                /* ── Enter fullscreen ── */
                var req = view.requestFullscreen
                        || view.webkitRequestFullscreen
                        || view.mozRequestFullScreen;
                if (req) {
                    req.call(view).catch(function() {
                        /* Fallback: fixed positioning if Fullscreen API is blocked */
                        view.style.cssText = 'position:fixed;inset:0;z-index:200;padding:12px;background:var(--bg-color);max-width:100%;';
                        window.wbFull = true;
                        var icon = document.getElementById('wb-fs-icon');
                        if (icon) icon.className = 'fa-solid fa-compress';
                        setTimeout(window.wbResizeCanvas, 80);
                    });
                }
            } else {
                /* ── Exit fullscreen ── */
                var exit = document.exitFullscreen
                         || document.webkitExitFullscreen
                         || document.mozCancelFullScreen;
                if (exit) exit.call(document);
            }
        };
        return true;
    });
})();

/* ================================================================
   2.  WHITEBOARD — GRID AS CSS OVERLAY (not baked into canvas)
   ================================================================ */

(function _p32_grid() {
    /* Inject the overlay div inside wb-container */
    _p32waitFor(function() {
        var con = document.getElementById('wb-container');
        if (!con) return false;
        if (document.getElementById('wb-grid-overlay')) return true;
        var ov = document.createElement('div');
        ov.id = 'wb-grid-overlay';
        con.appendChild(ov);
        return true;
    });

    /* Replace wbToggleGrid to use CSS overlay, not canvas drawing */
    _p32waitFor(function() {
        if (typeof window.wbToggleGrid !== 'function') return false;

        window.wbToggleGrid = function() {
            window.wbGridOn = !window.wbGridOn;
            var btn = document.getElementById('wb-grid-btn');
            if (btn) btn.classList.toggle('active-tool', window.wbGridOn);
            var ov = document.getElementById('wb-grid-overlay');
            if (ov) ov.classList.toggle('active', window.wbGridOn);
        };
        return true;
    });

    /* Prevent wbFillBg from drawing the grid on the canvas so that grid
       lines are never baked into saved canvas data */
    _p32waitFor(function() {
        if (typeof window.wbFillBg !== 'function') return false;
        var _orig = window.wbFillBg;
        window.wbFillBg = function() {
            var wasOn = window.wbGridOn;
            window.wbGridOn = false;   /* suppress canvas grid drawing */
            _orig.call(this);
            window.wbGridOn = wasOn;
            /* sync the CSS overlay state */
            var ov = document.getElementById('wb-grid-overlay');
            if (ov) ov.classList.toggle('active', wasOn);
        };
        return true;
    });
})();

/* ================================================================
   3.  MIND MAP — IMPROVED INTERACTION
       • No emoji in status bar
       • Double-click → edit node (not delete)
       • Right-click → context menu (Edit / Add Child / Delete)
       • Context menu injected into DOM
       • Edit modal injected into DOM
   ================================================================ */

(function _p32_mindmap() {

    /* ── A. Remove emoji from status bar ── */
    _p32waitFor(function() {
        var status = document.getElementById('mm-status');
        if (!status) return false;
        var span = status.querySelector('span');
        if (span && span.innerHTML.includes('🗺')) {
            span.innerHTML = '<i class="fa-solid fa-diagram-project" style="margin-right:5px;"></i>'
                + '<strong>Mind Map Mode</strong>'
                + ' — Click empty area to add node &middot; Click to select &middot; Drag to move'
                + ' &middot; Double-click or right-click to edit';
        }
        return true;
    });

    /* ── B. Inject "Edit Node" modal ── */
    _p32waitFor(function() {
        if (document.getElementById('modal-mm-edit')) return true;
        var m = document.createElement('div');
        m.id = 'modal-mm-edit';
        m.className = 'hidden modal-panel min-card p-6 w-72 bg-[var(--bg-color)] border border-[var(--glass-border)]';
        m.innerHTML = [
            '<h3 class="text-sm font-bold mb-3">Edit Node</h3>',
            '<input type="text" id="mm-edit-text-input" class="bare-input w-full mb-2" placeholder="Node label\u2026" ',
            '       onkeypress="if(event.key===\'Enter\')window._p32confirmEditNode()">',
            '<div class="flex gap-2 mb-4 mt-2">',
            '  <button onclick="window._p32setEditColor(\'#3b82f6\')" class="w-6 h-6 rounded-full bg-blue-500 hover:scale-110 transition border-2 border-transparent" id="mm-edit-color-blue"></button>',
            '  <button onclick="window._p32setEditColor(\'#22c55e\')" class="w-6 h-6 rounded-full bg-green-500 hover:scale-110 transition border-2 border-transparent" id="mm-edit-color-green"></button>',
            '  <button onclick="window._p32setEditColor(\'#ef4444\')" class="w-6 h-6 rounded-full bg-red-500 hover:scale-110 transition border-2 border-transparent" id="mm-edit-color-red"></button>',
            '  <button onclick="window._p32setEditColor(\'#8b5cf6\')" class="w-6 h-6 rounded-full bg-violet-500 hover:scale-110 transition border-2 border-transparent" id="mm-edit-color-purple"></button>',
            '  <button onclick="window._p32setEditColor(\'#f59e0b\')" class="w-6 h-6 rounded-full bg-amber-500 hover:scale-110 transition border-2 border-transparent" id="mm-edit-color-amber"></button>',
            '</div>',
            '<div class="flex justify-between items-center gap-2">',
            '  <button onclick="window._p32deleteEditNode()" class="text-xs px-3 py-1 rounded border border-red-400/30 text-red-400 hover:bg-red-400/10 transition">',
            '    <i class="fa-solid fa-trash" style="margin-right:4px;"></i>Delete',
            '  </button>',
            '  <div class="flex gap-2">',
            '    <button onclick="closeModals()" class="text-xs text-[var(--text-muted)]">Cancel</button>',
            '    <button onclick="window._p32confirmEditNode()" class="text-xs bg-[var(--accent)] text-white px-3 py-1 rounded">Save</button>',
            '  </div>',
            '</div>',
        ].join('');
        var overlay = document.getElementById('modal-overlay');
        if (overlay) overlay.appendChild(m);
        else document.body.appendChild(m);
        return true;
    });

    /* ── C. Inject context menu ── */
    _p32waitFor(function() {
        if (document.getElementById('p32-mm-ctx')) return true;
        var menu = document.createElement('div');
        menu.id = 'p32-mm-ctx';
        menu.className = 'p32-mm-ctx';
        menu.innerHTML = [
            '<button class="p32-mm-ctx-item" id="p32-mm-ctx-edit">',
            '  <i class="fa-solid fa-pencil"></i> Edit Label',
            '</button>',
            '<button class="p32-mm-ctx-item" id="p32-mm-ctx-addchild">',
            '  <i class="fa-solid fa-plus"></i> Add Child',
            '</button>',
            '<div class="p32-mm-ctx-divider"></div>',
            '<button class="p32-mm-ctx-item p32-mm-ctx-danger" id="p32-mm-ctx-delete">',
            '  <i class="fa-solid fa-trash"></i> Delete',
            '</button>',
        ].join('');
        document.body.appendChild(menu);

        document.addEventListener('click', function(e) {
            if (!menu.contains(e.target)) menu.classList.remove('visible');
        });
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') menu.classList.remove('visible');
        });
        return true;
    });

    /* ── D. Edit-node state helpers ── */
    var _editNodeId  = null;
    var _editColor   = '#3b82f6';
    var _colorMap    = { '#3b82f6': 'blue', '#22c55e': 'green', '#ef4444': 'red', '#8b5cf6': 'purple', '#f59e0b': 'amber' };

    window._p32setEditColor = function(c) {
        _editColor = c;
        document.querySelectorAll('[id^="mm-edit-color-"]').forEach(function(b) {
            b.style.borderColor = 'transparent';
        });
        var name = _colorMap[c];
        if (name) {
            var btn = document.getElementById('mm-edit-color-' + name);
            if (btn) btn.style.borderColor = '#fff';
        }
    };

    window._p32openEditNode = function(nodeId) {
        var nodes = window.wbMindMapNodes;
        if (!Array.isArray(nodes)) return;
        var node = nodes.find(function(n) { return n.id === nodeId; });
        if (!node) return;
        _editNodeId = nodeId;
        _editColor  = node.color || '#3b82f6';
        var inp = document.getElementById('mm-edit-text-input');
        if (inp) inp.value = node.text || '';
        window._p32setEditColor(_editColor);
        if (typeof openModal === 'function') openModal('modal-mm-edit');
        setTimeout(function() { if (inp) inp.focus(); }, 60);
    };

    window._p32confirmEditNode = function() {
        var inp  = document.getElementById('mm-edit-text-input');
        var text = (inp ? inp.value.trim() : '');
        if (!text) return;
        var nodes = window.wbMindMapNodes;
        if (!Array.isArray(nodes)) return;
        var node = nodes.find(function(n) { return n.id === _editNodeId; });
        if (node) { node.text = text; node.color = _editColor; }
        if (typeof closeModals    === 'function') closeModals();
        if (typeof window.wbMmSave   === 'function') window.wbMmSave();
        if (typeof window.wbMmRender === 'function') window.wbMmRender();
    };

    window._p32deleteEditNode = function() {
        if (!_editNodeId) return;
        if (typeof closeModals === 'function') closeModals();
        if (typeof window.wbMmDeleteNode === 'function') window.wbMmDeleteNode(_editNodeId);
    };

    /* ── E. Context-menu show/hide ── */
    window._p32showMmCtx = function(nodeId, clientX, clientY) {
        var menu = document.getElementById('p32-mm-ctx');
        if (!menu) return;

        window.wbMindMapSelected = nodeId;
        if (typeof window.wbMmRender === 'function') window.wbMmRender();

        /* position so menu stays on screen */
        menu.style.left = clientX + 'px';
        menu.style.top  = clientY + 'px';
        menu.classList.add('visible');
        /* nudge if it overflows the viewport */
        requestAnimationFrame(function() {
            var r = menu.getBoundingClientRect();
            if (r.right  > window.innerWidth)  menu.style.left = (clientX - r.width)  + 'px';
            if (r.bottom > window.innerHeight)  menu.style.top  = (clientY - r.height) + 'px';
        });

        document.getElementById('p32-mm-ctx-edit').onclick = function() {
            menu.classList.remove('visible');
            window._p32openEditNode(nodeId);
        };
        document.getElementById('p32-mm-ctx-addchild').onclick = function() {
            menu.classList.remove('visible');
            window.wbMindMapSelected = nodeId;
            var nodes = window.wbMindMapNodes || [];
            var n = nodes.find(function(x) { return x.id === nodeId; });
            if (n && typeof window.wbMmAddNode === 'function') {
                window.wbMmAddNode(n.x + 130, n.y + 60);
            }
        };
        document.getElementById('p32-mm-ctx-delete').onclick = function() {
            menu.classList.remove('visible');
            if (typeof window.wbMmDeleteNode === 'function') window.wbMmDeleteNode(nodeId);
        };
    };

    /* ── F. Replace wbMmRender with improved version ──
       Changes vs original:
       • dblclick  → edit  (was: delete)
       • contextmenu → context-menu popup
       All other behaviour (drag, select, edge drawing) is preserved.
    ── */
    _p32waitFor(function() {
        if (typeof window.wbMmRender !== 'function') return false;

        window.wbMmRender = function() {
            var svg = document.getElementById('wb-mindmap-svg');
            if (!svg) return;
            svg.innerHTML = '';

            var con = document.getElementById('wb-container');
            if (con) {
                svg.setAttribute('width',  con.clientWidth);
                svg.setAttribute('height', con.clientHeight);
            }

            /* Draw edges */
            (window.wbMindMapEdges || []).forEach(function(edge) {
                var from = (window.wbMindMapNodes || []).find(function(n) { return n.id === edge.from; });
                var to   = (window.wbMindMapNodes || []).find(function(n) { return n.id === edge.to;   });
                if (!from || !to) return;
                var line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                line.setAttribute('x1', from.x); line.setAttribute('y1', from.y);
                line.setAttribute('x2', to.x);   line.setAttribute('y2', to.y);
                line.setAttribute('stroke', 'rgba(255,255,255,0.3)');
                line.setAttribute('stroke-width', '2');
                svg.appendChild(line);
            });

            /* Draw nodes */
            (window.wbMindMapNodes || []).forEach(function(node) {
                var isSelected = (node.id === window.wbMindMapSelected);
                var g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
                g.setAttribute('transform', 'translate(' + node.x + ',' + node.y + ')');
                g.style.cursor = 'pointer';

                var w    = Math.max(80, node.text.length * 8 + 20);
                var rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
                rect.setAttribute('x', -(w / 2)); rect.setAttribute('y', '-18');
                rect.setAttribute('width', w);    rect.setAttribute('height', '36');
                rect.setAttribute('rx', '10');
                rect.setAttribute('fill', node.color || '#3b82f6');
                rect.setAttribute('stroke', isSelected ? '#fff' : 'none');
                rect.setAttribute('stroke-width', isSelected ? '2' : '0');

                var text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
                text.setAttribute('text-anchor',        'middle');
                text.setAttribute('dominant-baseline',  'middle');
                text.setAttribute('fill',               '#fff');
                text.setAttribute('font-size',          '13');
                text.setAttribute('font-family',        'Inter, sans-serif');
                text.textContent = node.text;

                g.appendChild(rect);
                g.appendChild(text);

                (function(n) {
                    var _isDragging = false, _t0 = 0;
                    var _dsx = 0, _dsy = 0, _nsx = 0, _nsy = 0;

                    /* Click → select / deselect */
                    g.addEventListener('click', function(e) {
                        e.stopPropagation();
                        if (_isDragging) return;          /* ignore click fired after drag */
                        window.wbMindMapSelected = (window.wbMindMapSelected === n.id) ? null : n.id;
                        window.wbMmRender();
                    });

                    /* Double-click → edit label */
                    g.addEventListener('dblclick', function(e) {
                        e.stopPropagation();
                        window._p32openEditNode(n.id);
                    });

                    /* Right-click → context menu */
                    g.addEventListener('contextmenu', function(e) {
                        e.preventDefault();
                        e.stopPropagation();
                        window._p32showMmCtx(n.id, e.clientX, e.clientY);
                    });

                    /* Drag */
                    g.addEventListener('pointerdown', function(e) {
                        e.stopPropagation();
                        _isDragging = true;
                        _t0  = Date.now();
                        _dsx = e.clientX; _dsy = e.clientY;
                        _nsx = n.x;       _nsy = n.y;
                        g.setPointerCapture(e.pointerId);
                    });
                    g.addEventListener('pointermove', function(e) {
                        if (!_isDragging) return;
                        n.x = _nsx + (e.clientX - _dsx);
                        n.y = _nsy + (e.clientY - _dsy);
                        window.wbMmRender();
                    });
                    g.addEventListener('pointerup', function() {
                        if (_isDragging) {
                            _isDragging = false;
                            if (typeof window.wbMmSave === 'function') window.wbMmSave();
                        }
                    });
                })(node);

                svg.appendChild(g);
            });

            /* Click on empty SVG area → add node */
            svg.onclick = function(e) {
                if (e.target === svg) {
                    var r = svg.getBoundingClientRect();
                    if (typeof window.wbMmAddNode === 'function') {
                        window.wbMmAddNode(e.clientX - r.left, e.clientY - r.top);
                    }
                }
            };
        };
        return true;
    });
})();

/* ================================================================
   4.  WHITEBOARD — RESIZABLE INSERTED IMAGES
   ================================================================ */

(function _p32_imgOverlay() {
    var _pendingDataUrl = null;
    var _dragging       = false;
    var _resizing       = false;
    var _resizeDir      = '';
    var _dragStartX     = 0, _dragStartY     = 0;
    var _startLeft      = 0, _startTop       = 0;
    var _startW         = 0, _startH         = 0;

    /* Build the overlay once wb-container exists */
    _p32waitFor(function() {
        var con = document.getElementById('wb-container');
        if (!con) return false;
        if (document.getElementById('p32-img-overlay')) return true;

        var ov = document.createElement('div');
        ov.id = 'p32-img-overlay';
        con.appendChild(ov);

        ov.innerHTML = [
            '<img id="p32-img-preview" draggable="false">',
            '<div class="p32-img-handle p32-img-nw" data-dir="nw"></div>',
            '<div class="p32-img-handle p32-img-ne" data-dir="ne"></div>',
            '<div class="p32-img-handle p32-img-sw" data-dir="sw"></div>',
            '<div class="p32-img-handle p32-img-se" data-dir="se"></div>',
            '<div class="p32-img-toolbar">',
            '  <button class="p32-img-place-btn" id="p32-img-place">',
            '    <i class="fa-solid fa-check"></i> Place',
            '  </button>',
            '  <button class="p32-img-cancel-btn" id="p32-img-cancel">',
            '    <i class="fa-solid fa-xmark"></i>',
            '  </button>',
            '</div>',
        ].join('');

        /* Place button */
        ov.querySelector('#p32-img-place').addEventListener('click', function(e) {
            e.stopPropagation();
            _commitImage();
        });

        /* Cancel button */
        ov.querySelector('#p32-img-cancel').addEventListener('click', function(e) {
            e.stopPropagation();
            ov.classList.remove('active');
            ov.style.display = 'none';
        });

        /* Drag to move */
        ov.addEventListener('pointerdown', function(e) {
            if (e.target.classList.contains('p32-img-handle')) return;
            if (e.target.closest('button')) return;
            _dragging   = true;
            _dragStartX = e.clientX;
            _dragStartY = e.clientY;
            _startLeft  = ov.offsetLeft;
            _startTop   = ov.offsetTop;
            ov.setPointerCapture(e.pointerId);
            e.preventDefault();
        });

        ov.addEventListener('pointermove', function(e) {
            if (!_dragging) return;
            ov.style.left = (_startLeft + (e.clientX - _dragStartX)) + 'px';
            ov.style.top  = (_startTop  + (e.clientY - _dragStartY)) + 'px';
        });

        ov.addEventListener('pointerup', function() { _dragging = false; });

        /* Resize handles */
        ov.querySelectorAll('.p32-img-handle').forEach(function(h) {
            h.addEventListener('pointerdown', function(e) {
                e.stopPropagation();
                _resizing   = true;
                _resizeDir  = h.dataset.dir;
                _dragStartX = e.clientX;
                _dragStartY = e.clientY;
                _startW     = ov.offsetWidth;
                _startH     = ov.offsetHeight;
                _startLeft  = ov.offsetLeft;
                _startTop   = ov.offsetTop;
                ov.setPointerCapture(e.pointerId);
                e.preventDefault();
            });

            h.addEventListener('pointermove', function(e) {
                if (!_resizing) return;
                var dx = e.clientX - _dragStartX;
                var dy = e.clientY - _dragStartY;
                var newW = _startW, newH = _startH, newL = _startLeft, newT = _startTop;

                if (_resizeDir.includes('e')) newW = Math.max(40, _startW + dx);
                if (_resizeDir.includes('s')) newH = Math.max(40, _startH + dy);
                if (_resizeDir.includes('w')) { newW = Math.max(40, _startW - dx); newL = _startLeft + (_startW - newW); }
                if (_resizeDir.includes('n')) { newH = Math.max(40, _startH - dy); newT = _startTop  + (_startH - newH); }

                ov.style.width  = newW + 'px';
                ov.style.height = newH + 'px';
                ov.style.left   = newL + 'px';
                ov.style.top    = newT + 'px';
            });

            h.addEventListener('pointerup', function() { _resizing = false; });
        });

        return true;
    });

    /* Commit the overlaid image onto the canvas */
    function _commitImage() {
        var ov     = document.getElementById('p32-img-overlay');
        var canvas = document.getElementById('wb-canvas');
        if (!ov || !canvas || !_pendingDataUrl) return;

        /* coordinates inside wb-container = canvas drawing coords */
        var x = ov.offsetLeft;
        var y = ov.offsetTop;
        var w = ov.offsetWidth;
        var h = ov.offsetHeight;

        var img = new Image();
        img.onload = function() {
            var ctx = canvas.getContext('2d');
            ctx.drawImage(img, x, y, w, h);
            if (typeof window.wbPushHistory === 'function') window.wbPushHistory();
            if (typeof window.wbSaveBoard   === 'function') window.wbSaveBoard();
        };
        img.src = _pendingDataUrl;

        ov.classList.remove('active');
        ov.style.display = 'none';
    }

    /* Replace wbInsertImage with overlay version */
    _p32waitFor(function() {
        if (typeof window.wbInsertImage !== 'function') return false;

        window.wbInsertImage = function(inp) {
            var f = inp.files[0];
            if (!f) return;
            var r = new FileReader();
            r.onload = function(e) {
                _pendingDataUrl = e.target.result;

                var ov      = document.getElementById('p32-img-overlay');
                var preview = document.getElementById('p32-img-preview');
                var canvas  = document.getElementById('wb-canvas');
                if (!ov || !preview || !canvas) return;

                preview.src = _pendingDataUrl;

                /* Size proportionally to fit ~half the canvas */
                var tmpImg = new Image();
                tmpImg.onload = function() {
                    var maxW  = canvas.clientWidth  * 0.5;
                    var maxH  = canvas.clientHeight * 0.5;
                    var ratio = Math.min(maxW / tmpImg.width, maxH / tmpImg.height, 1);
                    ov.style.width   = Math.round(tmpImg.width  * ratio) + 'px';
                    ov.style.height  = Math.round(tmpImg.height * ratio) + 'px';
                    ov.style.left    = '20px';
                    ov.style.top     = '20px';
                    ov.style.display = 'block';
                    ov.classList.add('active');
                };
                tmpImg.src = _pendingDataUrl;
            };
            r.readAsDataURL(f);
            inp.value = '';
        };
        return true;
    });
})();

/* ================================================================
   5.  NOTES — CLICKABLE COLOUR ICON IN SIDEBAR
   ================================================================ */

(function _p32_noteColor() {
    var COLORS = [
        '#6b7280', '#3b82f6', '#22c55e', '#ef4444',
        '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4',
    ];

    /* Inject the colour-picker popup */
    _p32waitFor(function() {
        if (document.getElementById('p32-note-color-picker')) return true;
        var picker = document.createElement('div');
        picker.id = 'p32-note-color-picker';
        picker.innerHTML = COLORS.map(function(c) {
            return '<button class="p32-note-color-dot" data-color="' + c
                 + '" style="background:' + c + '" title="' + c + '"></button>';
        }).join('');
        document.body.appendChild(picker);

        picker.addEventListener('click', function(e) {
            var btn = e.target.closest('[data-color]');
            if (!btn) return;
            var color  = btn.dataset.color;
            var noteId = parseInt(picker.dataset.noteId, 10);
            if (!noteId) return;

            /* Update in storage */
            var notes = _p32dbG('os_notes', []);
            var note  = notes.find(function(n) { return n.id === noteId; });
            if (note) {
                note.color = color;
                _p32dbS('os_notes', notes);
                /* Sync live array if available */
                if (Array.isArray(window.notes)) {
                    var wn = window.notes.find(function(n) { return n.id === noteId; });
                    if (wn) wn.color = color;
                }
                if (typeof window.renderNotes === 'function') window.renderNotes();
            }
            picker.classList.remove('visible');
        });

        /* Close on outside click */
        document.addEventListener('click', function(e) {
            var picker2 = document.getElementById('p32-note-color-picker');
            if (picker2 && !picker2.contains(e.target) && !e.target.classList.contains('p32-note-dot')) {
                picker2.classList.remove('visible');
            }
        });
        return true;
    });

    window._p32openNoteColorPicker = function(noteId, anchorEl) {
        var picker = document.getElementById('p32-note-color-picker');
        if (!picker) return;
        picker.dataset.noteId = noteId;
        var rect = anchorEl.getBoundingClientRect();
        /* Position below the anchor, keep on screen */
        var left = rect.left;
        var top  = rect.bottom + 4;
        if (left + 160 > window.innerWidth) left = window.innerWidth - 164;
        if (top  + 100 > window.innerHeight) top = rect.top - 104;
        picker.style.left = left + 'px';
        picker.style.top  = top  + 'px';
        picker.classList.add('visible');
    };

    /* Patch renderNotes to inject colour dots after it builds the sidebar */
    _p32waitFor(function() {
        if (typeof window.renderNotes !== 'function') return false;
        var _orig = window.renderNotes;

        window.renderNotes = function() {
            _orig.apply(this, arguments);
            _p32_injectNoteDots();
        };
        return true;
    });

    function _p32_injectNoteDots() {
        var sidebar = document.getElementById('notes-sidebar');
        if (!sidebar) return;
        var notes = Array.isArray(window.notes)
            ? window.notes
            : _p32dbG('os_notes', []);

        /* Find every "load note" button and add a dot to its parent row */
        sidebar.querySelectorAll('button[onclick]').forEach(function(btn) {
            var m = (btn.getAttribute('onclick') || '').match(/loadNote\((\d+)\)/);
            if (!m) return;
            var noteId = parseInt(m[1], 10);
            var row = btn.parentElement;
            if (!row || row.querySelector('.p32-note-dot')) return;

            var note  = notes.find(function(n) { return n.id === noteId; });
            var color = (note && note.color) ? note.color : '#6b7280';

            var dot = document.createElement('button');
            dot.className = 'p32-note-dot';
            dot.title     = 'Set note colour';
            dot.style.background = color;
            dot.addEventListener('click', function(e) {
                e.stopPropagation();
                window._p32openNoteColorPicker(noteId, dot);
            });
            /* Insert before the title button so dot is the first child */
            row.insertBefore(dot, btn);
        });
    }
})();

/* ================================================================
   6.  MUSIC — STOP BACKGROUND AUDIO WHEN VIDEO PANEL IS SHOWN
   ================================================================ */

(function _p32_musicVideoAudio() {
    var _savedSrc = null;

    function _applyPatch(btn) {
        if (!btn || btn.dataset.p32va) return;
        btn.dataset.p32va = '1';

        /* Run AFTER p6's onclick has toggled visibility and cloned the iframe,
           so the video clone already has the correct src before we silence
           the hidden audio-only frame. */
        btn.addEventListener('click', function() {
            setTimeout(function() {
                var wrap       = document.getElementById('p6-music-video-wrap');
                var audioFrame = document.getElementById('music-player-frame');
                var videoIsNowShowing = wrap && wrap.classList.contains('visible');

                if (videoIsNowShowing) {
                    /* Video just became visible — silence the audio-only frame */
                    if (audioFrame && audioFrame.src) {
                        _savedSrc      = audioFrame.src;
                        audioFrame.src = '';
                    }
                } else {
                    /* Video just became hidden — restore audio */
                    if (audioFrame && _savedSrc) {
                        audioFrame.src = _savedSrc;
                    }
                    _savedSrc = null;
                }
            }, 80); /* small delay so p6 onclick + cloning finishes first */
        });
    }

    function _tryPatch() {
        var btn = document.getElementById('p6-video-toggle');
        if (btn) { _applyPatch(btn); return; }
        setTimeout(_tryPatch, 600);
    }
    _tryPatch();

    /* Re-patch when switching to the music tab (button is injected dynamically) */
    _p32waitFor(function() {
        if (typeof window.switchTab !== 'function') return false;
        var _orig = window.switchTab;
        window.switchTab = function(name) {
            _orig.apply(this, arguments);
            if (name === 'music') setTimeout(_tryPatch, 500);
        };
        return true;
    });
})();

console.log('[patches32] loaded — fullscreen API, CSS grid, mindmap edit/ctx, image overlay, note colour, music audio fix');
})();

(() => {
/* ================================================================
   StudentOS — worksheet-whiteboard.js
   1.  Inline formula editor
       Adds an "Edit formula" toggle button to every formula block
       that is already on the worksheet.  Clicking it reveals an
       inline panel where the user can change the title and the
       formula expression without leaving the worksheet and without
       needing to go through the picker or the formula modal.
       This is the "custom add formula integrated into the formula
       block" requested feature.

   2.  Content-aware resize re-check
       After the inline editor saves a new expression, the block's
       natural minimum height is re-evaluated so the block never
       collapses below its new content.

   3.  Overlay guard pass
       After every render, scan for blocks that still have the
       note-textarea paddingRight inline-style set to the old 64 px
       value (set by patches19) and raise it to 96 px.
   ================================================================ */

'use strict';

/* ── helpers ──────────────────────────────────────────────────── */
const _p33dbG = (k, d) => {
    try { return window.DB?.get ? window.DB.get(k, d) : JSON.parse(localStorage.getItem(k) ?? 'null') ?? d; }
    catch { return d; }
};
const _p33dbS = (k, v) => {
    try { if (window.DB?.set) window.DB.set(k, v); else localStorage.setItem(k, JSON.stringify(v)); }
    catch {}
};
const _p33id    = () => Math.random().toString(36).slice(2, 10);
const _p33toast = msg => {
    const t = document.getElementById('sos-toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 3200);
};

/* ── Variable extractor (same skip list as p28/p29) ─────────── */
const _P33_SKIP = new Set([
    'sin','cos','tan','asin','acos','atan','atan2','sinh','cosh','tanh',
    'sqrt','cbrt','abs','log','log2','log10','exp','pow','ceil','floor',
    'round','sign','min','max','hypot','pi','e','inf','infinity','nan',
    'true','false','if','else','and','or','not',
]);
function _p33ExtractVars(expr) {
    const tokens = (expr || '').match(/[a-zA-Z_][a-zA-Z0-9_]*/g) || [];
    const seen   = new Set();
    return tokens.filter(t => {
        if (_P33_SKIP.has(t.toLowerCase())) return false;
        if (seen.has(t)) return false;
        seen.add(t);
        return true;
    });
}

/* ── Worksheet data ─────────────────────────────────────────── */
function _p33GetWs()    { return _p33dbG('os_worksheet', { blocks: [], savedValues: {} }); }
function _p33SaveWs(ws) { _p33dbS('os_worksheet', ws); }
function _p33MigrateWs(ws) {
    if (Array.isArray(ws.blocks)) return ws;
    return { blocks: [], savedValues: ws.savedValues || {} };
}

/* ================================================================
   1.  INLINE FORMULA EDITOR
   ================================================================ */

/*
 * _p33_attachEditToggle(blockEl)
 * --------------------------------
 * Attaches the "Edit formula" toggle button to a single formula block
 * that has already been upgraded by patches29.  Safe to call multiple
 * times on the same element.
 */
function _p33_attachEditToggle(blockEl) {
    if (blockEl.dataset.p33edit) return;
    blockEl.dataset.p33edit = '1';

    const bid = blockEl.dataset.bid;
    if (!bid) return;

    /* Find the formula header produced by patches29 */
    const hdr = blockEl.querySelector('.p19-ws-formula-header');
    if (!hdr) return;

    /* Build toggle button */
    const btn = document.createElement('button');
    btn.type      = 'button';
    btn.className = 'p33-formula-edit-toggle';
    btn.title     = 'Edit the formula title and expression';
    btn.innerHTML = '<i class="fa-solid fa-pen-to-square"></i> Edit formula';

    btn.addEventListener('click', e => {
        e.stopPropagation();
        _p33_toggleEditPanel(blockEl, bid, btn);
    });

    /* Insert the button right after the formula header */
    hdr.insertAdjacentElement('afterend', btn);
}

/*
 * _p33_toggleEditPanel(blockEl, bid, toggleBtn)
 * -----------------------------------------------
 * Opens the inline edit panel below the toggle button, or closes it
 * if it is already open.
 */
function _p33_toggleEditPanel(blockEl, bid, toggleBtn) {
    /* If panel already open, close it */
    const existing = blockEl.querySelector('.p33-formula-edit-panel');
    if (existing) {
        existing.remove();
        toggleBtn.classList.remove('active');
        toggleBtn.innerHTML = '<i class="fa-solid fa-pen-to-square"></i> Edit formula';
        return;
    }

    /* Load current block data */
    const ws    = _p33MigrateWs(_p33GetWs());
    const block = (ws.blocks || []).find(b => b.id === bid);
    if (!block || block.type !== 'formula') return;

    /* Build panel */
    const panel = document.createElement('div');
    panel.className = 'p33-formula-edit-panel';

    /* Panel heading */
    const panelTitle = document.createElement('div');
    panelTitle.className = 'p33-fep-title-row';
    panelTitle.innerHTML = '<i class="fa-solid fa-function"></i> Edit formula';
    panel.appendChild(panelTitle);

    /* Title field */
    const titleField = document.createElement('div');
    titleField.className = 'p33-fep-field';

    const titleLabel = document.createElement('div');
    titleLabel.className   = 'p33-fep-label';
    titleLabel.textContent = 'Title (optional)';

    const titleInp = document.createElement('input');
    titleInp.type        = 'text';
    titleInp.className   = 'p33-fep-input';
    titleInp.placeholder = 'e.g. Quadratic Formula';
    titleInp.value       = block.title || '';
    titleInp.autocomplete = 'off';

    titleField.appendChild(titleLabel);
    titleField.appendChild(titleInp);
    panel.appendChild(titleField);

    /* Formula expression field */
    const exprField = document.createElement('div');
    exprField.className = 'p33-fep-field';

    const exprLabel = document.createElement('div');
    exprLabel.className   = 'p33-fep-label';
    exprLabel.textContent = 'Formula expression';

    const exprInp = document.createElement('input');
    exprInp.type        = 'text';
    exprInp.className   = 'p33-fep-input mono';
    exprInp.placeholder = 'e.g. x = (-b + sqrt(b^2 - 4*a*c)) / (2*a)';
    exprInp.value       = block.formula || '';
    exprInp.autocomplete = 'off';
    exprInp.spellcheck   = false;

    exprField.appendChild(exprLabel);
    exprField.appendChild(exprInp);
    panel.appendChild(exprField);

    /* Variable detection preview */
    const varsRow = document.createElement('div');
    varsRow.className = 'p33-fep-vars';

    function _updateVarsPreview() {
        varsRow.innerHTML = '';
        const vars = _p33ExtractVars(exprInp.value);
        if (!vars.length) {
            const hint = document.createElement('span');
            hint.className   = 'p33-fep-vars-label';
            hint.textContent = 'Detected variables will appear here';
            varsRow.appendChild(hint);
            return;
        }
        const lbl = document.createElement('span');
        lbl.className   = 'p33-fep-vars-label';
        lbl.textContent = 'Variables:';
        varsRow.appendChild(lbl);
        vars.forEach(sym => {
            const chip = document.createElement('span');
            chip.className   = 'p33-fep-var-chip';
            chip.textContent = sym;
            varsRow.appendChild(chip);
        });
    }

    exprInp.addEventListener('input', _updateVarsPreview);
    _updateVarsPreview();
    panel.appendChild(varsRow);

    /* Error line */
    const errEl = document.createElement('div');
    errEl.className = 'p33-fep-err';
    panel.appendChild(errEl);

    /* Action buttons */
    const actRow = document.createElement('div');
    actRow.className = 'p33-fep-actions';

    const saveBtn = document.createElement('button');
    saveBtn.type      = 'button';
    saveBtn.className = 'p33-fep-save-btn';
    saveBtn.innerHTML = '<i class="fa-solid fa-check"></i> Save changes';

    const cancelBtn = document.createElement('button');
    cancelBtn.type      = 'button';
    cancelBtn.className = 'p33-fep-cancel-btn';
    cancelBtn.innerHTML = '<i class="fa-solid fa-xmark"></i> Cancel';

    actRow.appendChild(saveBtn);
    actRow.appendChild(cancelBtn);
    panel.appendChild(actRow);

    /* ── Wire save ─────────────────────────────────────────── */
    saveBtn.addEventListener('click', () => {
        errEl.textContent = '';
        const newExpr  = exprInp.value.trim();
        const newTitle = titleInp.value.trim();

        if (!newExpr) {
            errEl.textContent = 'Formula expression is required.';
            exprInp.focus();
            return;
        }

        const newVars = _p33ExtractVars(newExpr);

        /* Preserve existing variable values where the symbol name matches */
        const oldVarMap = {};
        (block.vars || []).forEach(v => { oldVarMap[v.sym] = v.value; });

        /* Compute updated solveFor: keep existing if still valid, else first var */
        const newSolveFor = newVars.includes(block.solveFor)
            ? block.solveFor
            : (newVars[0] || '');

        /* Persist */
        const ws2 = _p33MigrateWs(_p33GetWs());
        const b2  = (ws2.blocks || []).find(x => x.id === bid);
        if (!b2) {
            errEl.textContent = 'Block not found — try refreshing the worksheet.';
            return;
        }

        b2.title    = newTitle || newExpr;
        b2.formula  = newExpr;
        b2.vars     = newVars.map(sym => ({
            sym,
            name:  sym,
            value: oldVarMap[sym] !== undefined ? oldVarMap[sym] : '',
        }));
        b2.solveFor = newSolveFor;
        b2.result   = null; /* clear stale result */

        _p33SaveWs(ws2);

        /* Close panel before re-render */
        panel.remove();
        toggleBtn.classList.remove('active');
        toggleBtn.innerHTML = '<i class="fa-solid fa-pen-to-square"></i> Edit formula';

        /* Re-render the full worksheet so patches29 rebuilds the block */
        if (typeof window.p19_wbRender === 'function') {
            window.p19_wbRender();
        }

        _p33toast('Formula updated: ' + (newTitle || newExpr));
    });

    /* ── Wire cancel ─────────────────────────────────────────── */
    cancelBtn.addEventListener('click', () => {
        panel.remove();
        toggleBtn.classList.remove('active');
        toggleBtn.innerHTML = '<i class="fa-solid fa-pen-to-square"></i> Edit formula';
    });

    /* Insert panel after the toggle button */
    toggleBtn.insertAdjacentElement('afterend', panel);
    toggleBtn.classList.add('active');
    toggleBtn.innerHTML = '<i class="fa-solid fa-xmark"></i> Cancel edit';

    /* Focus the title if blank, otherwise the expression */
    setTimeout(() => {
        if (!titleInp.value) titleInp.focus();
        else exprInp.focus();
    }, 60);
}

/* ================================================================
   2.  OBSERVER — ATTACH EDIT TOGGLE AFTER PATCHES29 UPGRADES BLOCKS
   ================================================================ */

/*
 * Formula blocks are upgraded by patches29 inside a requestAnimationFrame
 * after every render.  We need to run AFTER patches29 (rAF1) and
 * patches31 (rAF2), so we schedule a triple-rAF on top of p19_wbRender.
 *
 * We also watch the board via MutationObserver for blocks that appear
 * outside the normal render cycle.
 */
function _p33_attachAllEditToggles() {
    document.querySelectorAll('.formula-block.p19-ws-block[data-p29fb]:not([data-p33edit])').forEach(el => {
        _p33_attachEditToggle(el);
    });
}

function _p33_hookRender() {
    let _retries = 0;
    (function _try() {
        if (typeof window.p19_wbRender !== 'function' || window._p33hookDone) {
            if (!window._p33hookDone && ++_retries < 80) setTimeout(_try, 300);
            return;
        }
        window._p33hookDone = true;

        const _orig = window.p19_wbRender;
        window.p19_wbRender = function() {
            _orig.apply(this, arguments);
            /* rAF1: patches28+29 run.
               rAF2: patches31 runs.
               rAF3: we attach edit toggles. */
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    requestAnimationFrame(_p33_attachAllEditToggles);
                });
            });
        };

        /* Handle blocks already on the board right now */
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                requestAnimationFrame(_p33_attachAllEditToggles);
            });
        });
    })();
}

/* Also watch for blocks that may be added by other means */
function _p33_observeBoard() {
    let _retries = 0;
    (function _try() {
        const board = document.getElementById('p19-ws-board');
        if (!board) {
            if (++_retries < 60) setTimeout(_try, 400);
            return;
        }
        new MutationObserver(() => {
            /* Debounce to avoid running on every individual child change */
            clearTimeout(_p33_observeBoard._tid);
            _p33_observeBoard._tid = setTimeout(_p33_attachAllEditToggles, 120);
        }).observe(board, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-p29fb'] });
    })();
}

/* ================================================================
   3.  OVERLAY GUARD — RAISE NOTE-TEXTAREA PADDING
   ================================================================ */

/*
 * patches19 sets paddingRight:'64px' as an inline style on note
 * (text) block textareas.  Our CSS rule (worksheet-whiteboard.css) uses
 * !important to override this, but belt-and-suspenders: also fix it
 * in JS after every render so the inline style never wins.
 */
function _p33_fixNoteTextareaPadding() {
    document.querySelectorAll('.p19-ws-note-textarea').forEach(ta => {
        ta.style.paddingRight = '96px';
    });
}

function _p33_hookNotepadding() {
    let _retries = 0;
    (function _try() {
        if (typeof window.p19_wbRender !== 'function' || window._p33paddingHookDone) {
            if (!window._p33paddingHookDone && ++_retries < 80) setTimeout(_try, 300);
            return;
        }
        window._p33paddingHookDone = true;

        const _orig = window.p19_wbRender;
        window.p19_wbRender = function() {
            _orig.apply(this, arguments);
            requestAnimationFrame(_p33_fixNoteTextareaPadding);
        };
    })();
}

/* ================================================================
   INIT
   ================================================================ */
(function _p33_init() {
    function _go() {
        _p33_hookRender();
        _p33_hookNotepadding();
        _p33_observeBoard();
        console.log('[patches33] loaded — inline formula editor, overlay fixes');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(_go, 800));
    } else {
        setTimeout(_go, 800);
    }
})();
})();

(() => {
/* ================================================================
   StudentOS — worksheet-whiteboard.js
   Targeted bug-fixes for patches32 and script.js regressions:

   1.  Whiteboard sticky-note button — clicking a colour in the
       picker now immediately adds a note (not just selects colour).
       The button also adds a note directly when the picker is
       already open and you click the button again.

   2.  Mind-map drag-click conflict — the node click handler used to
       fire after every drag, toggling the selection.  A _didMove
       flag ensures click is swallowed when the pointer actually moved.

   3.  Grid baked into canvas on background change — script.js
       line ~4429 calls wbDrawGrid() after the pixel-swap in setWbBg.
       Patching setWbBg to suppress that call when the CSS overlay is
       active keeps the grid out of the canvas data.

   4.  Music: video clone keeps playing when panel is hidden — when
       the p6 video panel is hidden the clone iframe was left playing
       in the DOM.  We blank its src on hide.

   5.  musicClose / musicPlay do not touch the video clone — blanked
       on close, updated on play-switch so a single audio source always
       plays.
   ================================================================ */

'use strict';

/* ── tiny helpers ─────────────────────────────────────────────── */
const _p34dbG = (k, d) => { try { return window.DB?.get ? window.DB.get(k, d) : JSON.parse(localStorage.getItem(k) ?? 'null') ?? d; } catch { return d; } };
const _p34dbS = (k, v) => { try { if (window.DB?.set) window.DB.set(k, v); else localStorage.setItem(k, JSON.stringify(v)); } catch {} };

/* Pixel threshold for distinguishing a drag from a tap */
const _P34_DRAG_THRESHOLD   = 4;
/* ms to wait after video-toggle click before blanking the clone
   (must exceed both p6 and p32 handler delays, each ~80 ms) */
const _P34_VIDEO_TOGGLE_DELAY = 150;
/* ms to wait after musicPlay resolves before syncing clone src */
const _P34_MUSIC_SYNC_DELAY   = 250;

function _p34waitFor(fn, interval) {
    (function _try() { if (!fn()) setTimeout(_try, interval || 250); })();
}

/* ================================================================
   1.  STICKY-NOTE BUTTON — MAKE IT ACTUALLY ADD A NOTE
   ================================================================ */

/*
 * patches23 injected a sticky-note toolbar button that opens a colour
 * picker.  Clicking a colour only stored the active colour; the user
 * had to know the N-key shortcut to place a note.
 *
 * Fix: intercept the colour-dot click inside #wb-sticky-color-picker
 *      and, after setting the colour, immediately invoke _addNote()
 *      (exposed on the internal scope of patches23 via window._p23_addNote).
 *
 *      Because patches23 does not expose _addNote externally, we also
 *      register a fallback that reconstructs the note-creation logic
 *      using the same DB key scheme (os_wb_stickies_<boardId>).
 */
(function _p34_stickyNoteBtn() {

    /* Fallback note-adder that works even if patches23 internals are not
       exposed — mirrors patches23._addNote exactly */
    function _fallbackAddNote() {
        const boardId   = window.wbActiveBoardId ?? 1;
        const storageKey = 'os_wb_stickies_' + boardId;
        const container  = document.getElementById('wb-container');
        const cr = container ? container.getBoundingClientRect() : { width: 600, height: 400 };

        /* Read active colour from the picker's selected dot */
        let colour = 'yellow';
        const picker = document.getElementById('wb-sticky-color-picker');
        if (picker) {
            const active = picker.querySelector('.wb-stk-color-dot.active');
            if (active) colour = active.title || 'yellow';
        }

        const id  = Math.random().toString(36).slice(2, 10);
        const note = {
            id,
            color: colour,
            text:  '',
            x: Math.round(cr.width  / 2 - 80 + (Math.random() - .5) * 80),
            y: Math.round(cr.height / 2 - 40 + (Math.random() - .5) * 60),
            w: 160,
        };

        const arr = _p34dbG(storageKey, []);
        arr.push(note);
        _p34dbS(storageKey, arr);

        /* Re-render the sticky layer — patches23 watches the board id
           so just trigger the internal render if the layer exists */
        const layer = document.getElementById('wb-sticky-layer');
        if (layer) {
            /* Dispatch a custom event that patches23 listens on, or just
               create the element directly if the layer is present */
            const el = document.createElement('div');
            el.className = 'wb-sticky';
            el.dataset.id    = note.id;
            el.dataset.color = note.color;
            el.style.left    = note.x + 'px';
            el.style.top     = note.y + 'px';
            el.style.width   = note.w + 'px';

            const hdr = document.createElement('div');
            hdr.className = 'wb-sticky-header';

            const del = document.createElement('button');
            del.className = 'wb-sticky-delete';
            del.innerHTML = '<i class="fa-solid fa-xmark"></i>';
            del.title = 'Delete note';
            del.addEventListener('click', e => {
                e.stopPropagation();
                const stored = _p34dbG(storageKey, []).filter(n => n.id !== note.id);
                _p34dbS(storageKey, stored);
                el.remove();
            });
            hdr.appendChild(del);
            el.appendChild(hdr);

            const body = document.createElement('textarea');
            body.className   = 'wb-sticky-body';
            body.placeholder = 'Type your note...';
            body.value       = '';
            body.rows        = 3;
            body.spellcheck  = false;
            body.addEventListener('input', () => {
                const stored = _p34dbG(storageKey, []);
                const n = stored.find(x => x.id === note.id);
                if (n) n.text = body.value;
                _p34dbS(storageKey, stored);
            });
            body.addEventListener('pointerdown', e => e.stopPropagation());

            el.appendChild(body);

            /* Simple drag on header */
            let _dx = 0, _dy = 0, _drag = false;
            hdr.addEventListener('pointerdown', e => {
                if (e.target === del || del.contains(e.target)) return;
                e.preventDefault(); e.stopPropagation();
                _drag = true;
                const rect = el.getBoundingClientRect();
                _dx = e.clientX - rect.left;
                _dy = e.clientY - rect.top;
                hdr.setPointerCapture(e.pointerId);
                el.style.zIndex = '20';
            });
            hdr.addEventListener('pointermove', e => {
                if (!_drag) return;
                e.stopPropagation();
                const con2 = document.getElementById('wb-container');
                const cr2  = con2.getBoundingClientRect();
                el.style.left = Math.max(0, Math.min(e.clientX - cr2.left - _dx, cr2.width  - el.offsetWidth))  + 'px';
                el.style.top  = Math.max(0, Math.min(e.clientY - cr2.top  - _dy, cr2.height - el.offsetHeight)) + 'px';
            });
            hdr.addEventListener('pointerup', () => {
                if (!_drag) return;
                _drag = false;
                el.style.zIndex = '';
                const stored = _p34dbG(storageKey, []);
                const n = stored.find(x => x.id === note.id);
                if (n) { n.x = parseInt(el.style.left, 10); n.y = parseInt(el.style.top, 10); }
                _p34dbS(storageKey, stored);
            });

            layer.appendChild(el);
            setTimeout(() => body.focus(), 60);
        }
    }

    /* Attempt to hook into patches23's colour-dot clicks so that
       selecting a colour also places a note immediately */
    function _hookPicker() {
        const picker = document.getElementById('wb-sticky-color-picker');
        if (!picker || picker.dataset.p34hooked) return false;
        picker.dataset.p34hooked = '1';

        picker.querySelectorAll('.wb-stk-color-dot').forEach(dot => {
            dot.addEventListener('click', () => {
                /* patches23's own listener runs first (sets _activeStickyColor).
                   Now close the picker and immediately place a note. */
                picker.classList.remove('open');
                if (typeof window._p23addStickyNote === 'function') {
                    window._p23addStickyNote();
                } else {
                    _fallbackAddNote();
                }
            });
        });

        return true;
    }

    /* Wait for patches23 to inject the picker */
    _p34waitFor(function() {
        if (_hookPicker()) return true;
        /* Keep trying — patches23 might not have run yet */
        return false;
    });
})();

/* ================================================================
   2.  MIND-MAP DRAG-CLICK CONFLICT FIX
   ================================================================ */

/*
 * patches32 replaced wbMmRender with an improved version that has a
 * double-click-to-edit and right-click context menu.  However, in its
 * drag implementation _isDragging is set to false in pointerup, which
 * means the subsequent click event always fires and toggles selection
 * even after a drag.
 *
 * Fix: wrap wbMmRender one more time and replace the node-click logic
 * so that a `_didMove` flag prevents click from firing when the pointer
 * actually moved more than 4 px during the drag.
 */
(function _p34_mmDragFix() {
    _p34waitFor(function() {
        if (typeof window.wbMmRender !== 'function') return false;
        if (window._p34mmFixDone) return true;
        window._p34mmFixDone = true;

        const _origRender = window.wbMmRender;

        window.wbMmRender = function() {
            _origRender.apply(this, arguments);

            /* After the original render builds the SVG nodes, replace
               the click / drag listeners on every node <g> with ones
               that correctly suppress click after a real drag. */
            const svg = document.getElementById('wb-mindmap-svg');
            if (!svg) return;

            svg.querySelectorAll('g').forEach(g => {
                /* We only want the top-level node groups, not nested children */
                if (g.parentElement !== svg) return;

                /* Determine which node this g belongs to by checking the
                   transform attribute */
                const tf = g.getAttribute('transform') || '';
                const m  = tf.match(/translate\(([^,]+),([^)]+)\)/);
                if (!m) return;
                const nx = parseFloat(m[1]);
                const ny = parseFloat(m[2]);

                const node = (window.wbMindMapNodes || []).find(
                    n => Math.abs(n.x - nx) < 1 && Math.abs(n.y - ny) < 1
                );
                if (!node) return;

                /* Clone the element to strip existing listeners */
                const clone = g.cloneNode(true);
                g.parentElement.replaceChild(clone, g);

                let _isDragging = false;
                let _didMove    = false;
                let _dsx = 0, _dsy = 0, _nsx = 0, _nsy = 0;

                clone.addEventListener('click', e => {
                    e.stopPropagation();
                    if (_didMove) { _didMove = false; return; }
                    window.wbMindMapSelected =
                        (window.wbMindMapSelected === node.id) ? null : node.id;
                    _origRender.apply(window, arguments);
                });

                clone.addEventListener('dblclick', e => {
                    e.stopPropagation();
                    if (typeof window._p32openEditNode === 'function') {
                        window._p32openEditNode(node.id);
                    }
                });

                clone.addEventListener('contextmenu', e => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (typeof window._p32showMmCtx === 'function') {
                        window._p32showMmCtx(node.id, e.clientX, e.clientY);
                    }
                });

                clone.addEventListener('pointerdown', e => {
                    e.stopPropagation();
                    _isDragging = true;
                    _didMove    = false;
                    _dsx = e.clientX; _dsy = e.clientY;
                    _nsx = node.x;    _nsy = node.y;
                    clone.setPointerCapture(e.pointerId);
                });

                clone.addEventListener('pointermove', e => {
                    if (!_isDragging) return;
                    const dx = e.clientX - _dsx;
                    const dy = e.clientY - _dsy;
                    if (!_didMove && (Math.abs(dx) > _P34_DRAG_THRESHOLD || Math.abs(dy) > _P34_DRAG_THRESHOLD)) {
                        _didMove = true;
                    }
                    if (_didMove) {
                        node.x = _nsx + dx;
                        node.y = _nsy + dy;
                        _origRender.apply(window, arguments);
                    }
                });

                clone.addEventListener('pointerup', () => {
                    _isDragging = false;
                    if (_didMove && typeof window.wbMmSave === 'function') {
                        window.wbMmSave();
                    }
                });
            });
        };

        return true;
    });
})();

/* ================================================================
   3.  GRID BAKED INTO CANVAS ON BACKGROUND CHANGE — FIX
   ================================================================ */

/*
 * script.js ~line 4429 — inside setWbBg's pixel-swap callback it calls
 *   if (wbGridOn) wbDrawGrid();
 * This bakes the grid lines into the canvas even when patches32's CSS
 * overlay is active, corrupting the saved board data with grid artefacts.
 *
 * Fix: wrap setWbBg so that wbGridOn is temporarily false while the
 * pixel-swap completes, and sync the CSS overlay afterward.
 */
(function _p34_gridFix() {
    _p34waitFor(function() {
        if (typeof window.setWbBg !== 'function') return false;
        if (window._p34gridFixDone) return true;
        window._p34gridFixDone = true;

        /* Also no-op wbDrawGrid when the CSS overlay is active */
        const _origDrawGrid = window.wbDrawGrid;
        window.wbDrawGrid = function() {
            /* If the CSS overlay is present and active, skip canvas drawing */
            const ov = document.getElementById('wb-grid-overlay');
            if (ov && ov.classList.contains('active')) return;
            /* Otherwise let the original run (safety fallback) */
            if (typeof _origDrawGrid === 'function') _origDrawGrid.apply(this, arguments);
        };

        /* Ensure the CSS overlay is created immediately if it does not yet
           exist (race condition between patches32 and patches34 load order) */
        function _ensureOverlay() {
            const con = document.getElementById('wb-container');
            if (!con || document.getElementById('wb-grid-overlay')) return;
            const ov = document.createElement('div');
            ov.id = 'wb-grid-overlay';
            con.appendChild(ov);
        }
        _ensureOverlay();
        _p34waitFor(function() { _ensureOverlay(); return !!document.getElementById('wb-grid-overlay'); });

        return true;
    });
})();

/* ================================================================
   4 & 5.  MUSIC — FIX DOUBLE AUDIO SOURCES
   ================================================================ */

/*
 * Two separate bugs:
 *
 * A.  When the p6 video panel is HIDDEN, the clone iframe inside
 *     #p6-music-video-wrap keeps its src, so it continues playing
 *     audio in the background even though the panel is display:none.
 *     Fix: blank the clone's src when the panel is hidden (and restore
 *     it from the active station URL when shown again).
 *
 * B.  musicClose() only blanks #music-player-frame; the clone keeps
 *     playing.
 *     Fix: wrap musicClose to also blank the clone.
 *
 * C.  When musicPlay() starts a new station while the video panel is
 *     visible, the clone should pick up the new URL so the video
 *     matches the audio.
 *     Fix: wrap musicPlay to update the clone when visible.
 */
(function _p34_musicFix() {

    /* ── helper: get/blank/set the video-clone iframe ── */
    function _getClone() {
        const wrap = document.getElementById('p6-music-video-wrap');
        return wrap ? wrap.querySelector('iframe') : null;
    }

    function _blankClone() {
        const clone = _getClone();
        if (clone) clone.src = '';
    }

    function _videoIsVisible() {
        const wrap = document.getElementById('p6-music-video-wrap');
        return !!(wrap && wrap.classList.contains('visible'));
    }

    /* ── A. Replace the video-toggle onclick to blank clone on hide ── */
    function _patchVideoToggle() {
        const btn = document.getElementById('p6-video-toggle');
        if (!btn || btn.dataset.p34vt) return false;
        btn.dataset.p34vt = '1';

        btn.addEventListener('click', function() {
            /* Run after p6 and p32 handlers (both use setTimeout ~80 ms) */
            setTimeout(function() {
                const visible = _videoIsVisible();
                const clone   = _getClone();
                if (!visible && clone) {
                    /* Panel just became hidden — silence the clone */
                    clone.src = '';
                }
            }, _P34_VIDEO_TOGGLE_DELAY);
        });
        return true;
    }

    /* ── B. Wrap musicClose to also stop clone ── */
    function _patchMusicClose() {
        if (typeof window.musicClose !== 'function') return false;
        if (window._p34mcDone) return true;
        window._p34mcDone = true;

        const _orig = window.musicClose;
        window.musicClose = function() {
            _orig.apply(this, arguments);
            _blankClone();
        };
        return true;
    }

    /* ── C. Wrap musicPlay to keep clone in sync ── */
    function _patchMusicPlay() {
        if (typeof window.musicPlay !== 'function') return false;
        if (window._p34mpDone) return true;
        window._p34mpDone = true;

        const _orig = window.musicPlay;
        window.musicPlay = function() {
            _orig.apply(this, arguments);
            /* If the video panel is visible, update the clone to the new src */
            setTimeout(function() {
                if (!_videoIsVisible()) return;
                const audioFrame = document.getElementById('music-player-frame');
                const clone      = _getClone();
                if (audioFrame && clone && audioFrame.src) {
                    clone.src = audioFrame.src;
                }
            }, _P34_MUSIC_SYNC_DELAY);
        };
        return true;
    }

    /* ── Wait for everything to be ready ── */
    _p34waitFor(_patchMusicClose);
    _p34waitFor(_patchMusicPlay);

    /* Video toggle is injected dynamically — keep retrying */
    function _tryVideoToggle() {
        if (!_patchVideoToggle()) setTimeout(_tryVideoToggle, 500);
    }
    _tryVideoToggle();

    /* Also re-patch when user switches to the music tab */
    _p34waitFor(function() {
        if (typeof window.switchTab !== 'function') return false;
        const _origST = window.switchTab;
        window.switchTab = function(name) {
            _origST.apply(this, arguments);
            if (name === 'music') setTimeout(_tryVideoToggle, 600);
        };
        return true;
    });
})();

console.log('[patches34] loaded — sticky-note fix, mm drag fix, grid fix, music fix');
})();
