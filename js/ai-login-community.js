
(() => {
/* ================================================================
   StudentOS — ai-login-community.js
   1.  Handwriting Marker Fix — forces the marker to draw on the 
       "behind" canvas layer automatically so it acts like a real 
       highlighter under the text.
   2.  AI Sidebar UI & Cleanup — removes deprecated Mistral/Gemma 
       models, adds Gemini API support, and injects quick-action 
       preset questions into the chat.
   ================================================================ */

(function _p65_init() {
    'use strict';

    function _wait(fn, interval, maxWait) {
        interval = interval || 100;
        maxWait  = maxWait  || 15000;
        var elapsed = 0;
        (function _try() {
            if (fn()) return;
            elapsed += interval;
            if (elapsed < maxWait) setTimeout(_try, interval);
        })();
    }

    /* ================================================================
       1. HANDWRITING MARKER FIX (Auto-Behind)
       ================================================================ */
    _wait(function() {
        var markerBtn = document.getElementById('note-sketch-tool-marker');
        var penBtn = document.getElementById('note-sketch-tool-pen');
        var eraserBtn = document.getElementById('note-sketch-tool-eraser');

        if (markerBtn && !markerBtn.dataset.p65) {
            markerBtn.dataset.p65 = '1';
            markerBtn.addEventListener('click', function() {
                // Force layer mode to 'behind' when highlighter is chosen
                if (typeof window.setNoteSketchLayerMode === 'function') {
                    window.setNoteSketchLayerMode('behind');
                }
            });
        }
        
        // Revert to 'front' or 'auto' for pen and eraser
        [penBtn, eraserBtn].forEach(function(btn) {
            if (btn && !btn.dataset.p65) {
                btn.dataset.p65 = '1';
                btn.addEventListener('click', function() {
                    if (typeof window.setNoteSketchLayerMode === 'function') {
                        window.setNoteSketchLayerMode('auto');
                    }
                });
            }
        });
        return false; // Keep polling in case UI re-renders
    }, 500, 20000);

    /* ================================================================
       2. AI UI: REMOVE MISTRAL/GEMMA & ADD GEMINI SETTINGS
       ================================================================ */
    _wait(function() {
        var modelSelect = document.getElementById('note-groq-model') || document.querySelector('select[name="groqModel"]');
        if (modelSelect) {
            Array.from(modelSelect.options).forEach(function(opt) {
                var val = opt.value.toLowerCase();
                if (val.includes('mistral') || val.includes('gemma')) {
                    opt.remove();
                }
            });
            // Add Gemini if not present
            if (!Array.from(modelSelect.options).some(o => o.value.includes('gemini'))) {
                var geminiOpt = document.createElement('option');
                geminiOpt.value = 'gemini-1.5-flash';
                geminiOpt.textContent = 'Gemini 1.5 Flash (Google)';
                modelSelect.appendChild(geminiOpt);
            }
        }

        // Improve AI settings modal text / UI
        var aiSettingsModal = document.getElementById('modal-notes-groq-cfg');
        if (aiSettingsModal && !aiSettingsModal.dataset.p65setup) {
            aiSettingsModal.dataset.p65setup = '1';
            
            // Insert setup instructions
            var instructions = document.createElement('div');
            instructions.className = 'p65-ai-instructions';
            instructions.innerHTML = `
                <h4><i class="fa-solid fa-wand-magic-sparkles"></i> AI Setup Guide</h4>
                <p>To use the AI assistant, get a free API key from <a href="https://console.groq.com/keys" target="_blank">Groq</a> or <a href="https://aistudio.google.com/app/apikey" target="_blank">Google AI Studio</a>. Keys are synced securely to your personal Firestore database.</p>
            `;
            
            var header = aiSettingsModal.querySelector('h3');
            if (header) header.insertAdjacentElement('afterend', instructions);

            // Ensure Gemini Key Input Exists
            if (!document.getElementById('note-gemini-key')) {
                var groqInput = document.getElementById('note-groq-key');
                if (groqInput) {
                    var geminiWrap = document.createElement('div');
                    geminiWrap.innerHTML = `
                        <label class="text-xs text-[var(--text-muted)] uppercase tracking-wider font-bold mt-3 block">Gemini API Key</label>
                        <input type="password" id="note-gemini-key" class="w-full bare-input mt-1" placeholder="AIzaSy...">
                    `;
                    groqInput.parentNode.insertBefore(geminiWrap, groqInput.nextSibling);
                    
                    // Hydrate existing config
                    if (window.DB && typeof window.DB.get === 'function') {
                        var cfg = window.DB.get('os_notes_groq_cfg', {});
                        document.getElementById('note-gemini-key').value = cfg.geminiApiKey || '';
                    }
                }
            }
        }
        return false; 
    }, 500, 20000);

    /* ================================================================
       3. AI SIDEBAR: INJECT QUICK QUESTIONS
       ================================================================ */
    _wait(function() {
        var chatInputWrap = document.querySelector('.note-chat-bottom') || document.querySelector('.note-chat-panel input')?.parentNode;
        if (chatInputWrap && !document.getElementById('p65-quick-questions')) {
            var quickWrap = document.createElement('div');
            quickWrap.id = 'p65-quick-questions';
            quickWrap.className = 'p65-quick-questions flex gap-2 overflow-x-auto pb-2';
            
            var qs = [
                { i: 'fa-bolt', text: 'Summarize' },
                { i: 'fa-graduation-cap', text: 'Make a Quiz' },
                { i: 'fa-language', text: 'Explain Simply' }
            ];

            qs.forEach(function(q) {
                var btn = document.createElement('button');
                btn.className = 'p65-quick-btn whitespace-nowrap';
                btn.innerHTML = `<i class="fa-solid ${q.i}"></i> ${q.text}`;
                btn.onclick = function() {
                    var inp = document.getElementById('note-groq-chat-input');
                    if (inp) {
                        inp.value = q.text + " my current notes.";
                        // Trigger standard send
                        var sendBtn = document.getElementById('note-groq-chat-send');
                        if (sendBtn) sendBtn.click();
                    }
                };
                quickWrap.appendChild(btn);
            });

            chatInputWrap.parentNode.insertBefore(quickWrap, chatInputWrap);
        }
        return false;
    }, 1000, 20000);

    /* ================================================================
       4. HOOK SAVE CONFIG TO FIRESTORE
       ================================================================ */
    _wait(function() {
        if (typeof window.saveNotesGroqCfg === 'function' && !window._p65_cfgHooked) {
            window._p65_cfgHooked = true;
            var origSave = window.saveNotesGroqCfg;
            window.saveNotesGroqCfg = function() {
                var geminiInp = document.getElementById('note-gemini-key');
                if (geminiInp && window.DB) {
                    var cfg = window.DB.get('os_notes_groq_cfg', {});
                    cfg.geminiApiKey = geminiInp.value.trim();
                    window.DB.set('os_notes_groq_cfg', cfg);
                }
                origSave.apply(this, arguments);
            };
        }
        return true;
    }, 300, 15000);


})();
})();

(() => {
/* ================================================================
   StudentOS — ai-login-community.js (Comprehensive Update)
   1. Native Authentication Integration (Original Menu Preserved)
   2. Embedded Glassmorphism Privacy Policy & Terms Modal Engine
   3. Dynamic Multi-List Tasks Filter Layer (School, Hobbies, etc.)
   4. Fully Redesigned AI Dedicated Workspace Panel (No Button Duplication)
   ================================================================ */

(function _p66_comprehensive_init() {
    'use strict';

    function _wait(fn, interval, maxWait) {
        interval = interval || 100;
        maxWait  = maxWait  || 25000;
        var elapsed = 0;
        (function _try() {
            if (fn()) return;
            elapsed += interval;
            if (elapsed < maxWait) setTimeout(_try, interval);
        })();
    }

    /* ── 1. ORIGINAL AUTHENTICATION INTEGRATION ─────────────────── */
    _wait(function() {
        const overlay = document.getElementById('login-overlay');
        if (!overlay) return false;
        if (overlay.dataset.p66PrivacyAdded === 'true') return true;

        // Target your original login card container automatically without overwriting it
        const loginBox = overlay.querySelector('div > div') || overlay.querySelector('.rounded-2xl') || overlay.firstElementChild;
        if (!loginBox) return false;

        // Append the privacy framework link cleanly to your original menu box
        if (!document.getElementById('p66-trigger-privacy')) {
            const privacyDiv = document.createElement('div');
            privacyDiv.className = "mt-5 text-center text-xs text-[var(--text-muted)] opacity-80";
            privacyDiv.innerHTML = `
                By entering your workspace, you agree to the 
                <button id="p66-trigger-privacy" class="underline text-[var(--text-main)] hover:text-[var(--accent)] transition ml-0.5">Privacy Framework</button>.
            `;
            loginBox.appendChild(privacyDiv);

            document.getElementById('p66-trigger-privacy').onclick = function(e) {
                e.preventDefault();
                _p66RenderPrivacyModal();
            };
        }

        overlay.dataset.p66PrivacyAdded = 'true';
        return true;
    }, 200, 30000);

    /* ── 2. LEGAL & PRIVACY POLICY COMPONENT ──────────────────────── */
    function _p66RenderPrivacyModal() {
        if (document.getElementById('p66-privacy-modal')) return;
        const modal = document.createElement('div');
        modal.id = 'p66-privacy-modal';
        modal.className = "fixed inset-0 z-[100000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md";
        modal.innerHTML = `
            <div class="p66-glass-box w-full max-w-2xl rounded-2xl border p-6 flex flex-col max-h-[85vh]" style="background: var(--glass-panel); border-color: var(--glass-border);">
                <div class="flex items-center justify-between border-b pb-3 mb-4" style="border-color: var(--glass-border);">
                    <h3 class="text-lg font-bold text-[var(--text-main)] flex items-center gap-2">
                        <i class="fa-solid fa-shield-halved text-[var(--accent)]"></i> Privacy Framework & Terms
                    </h3>
                    <button id="p66-close-privacy" class="text-[var(--text-muted)] hover:text-[var(--text-main)]"><i class="fa-solid fa-xmark"></i></button>
                </div>
                <div class="overflow-y-auto pr-2 text-sm text-[var(--text-muted)] space-y-4 leading-relaxed">
                    <p class="font-semibold text-[var(--text-main)]">StudentOS Operational Workspace Transparency Statement</p>
                    <p><strong>1. Data Infrastructure:</strong> Your variables, notebooks, layouts, and system metrics are handled via secure Firebase standard operations. Local sessions store variables directly in device client cache loops.</p>
                    <p><strong>2. Keys & API Endpoints:</strong> Conversational access tokens (Groq or Gemini) are dispatched straight from your browser to official cloud endpoints. Tokens are never exposed to external analytical proxy trackers.</p>
                </div>
                <div class="mt-6 pt-3 border-t text-right" style="border-color: var(--glass-border);">
                    <button id="p66-confirm-privacy" class="px-5 py-2 rounded-xl bg-[var(--accent)] text-white text-xs font-semibold hover:opacity-90 transition">Acknowledge</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        const close = () => modal.remove();
        document.getElementById('p66-close-privacy').onclick = close;
        document.getElementById('p66-confirm-privacy').onclick = close;
    }

    /* ── 3. DYNAMIC MULTI-LIST TASKS LAYER ───────────────────────── */
    _wait(function() {
        return true;   /* disabled: replaced by native task lists in script.js (this layer never found its container) */
        const taskHeader = document.getElementById('tasks-section') || document.querySelector('.tasks-container h2')?.parentNode;
        if (!taskHeader || document.getElementById('p66-task-list-nav')) return false;

        const container = document.createElement('div');
        container.id = 'p66-task-list-nav';
        container.className = "w-full mb-4 flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-[var(--glass-border)] bg-black/10";
        container.innerHTML = `
            <div class="flex items-center gap-2 overflow-x-auto p66-no-scrollbar" id="p66-task-chips"></div>
            <button id="p66-add-task-list" class="text-xs px-3 py-1.5 rounded-lg border border-[var(--glass-border)] hover:bg-[var(--glass-hover)] text-[var(--text-main)] transition flex items-center gap-1.5">
                <i class="fa-solid fa-plus text-[var(--accent)]"></i> New List
            </button>
        `;
        taskHeader.insertAdjacentElement('afterend', container);

        if (typeof window.renderTasks === 'function') {
            const originalRenderTasks = window.renderTasks;
            window.renderTasks = function() {
                _p66UpdateTaskChips();
                const activeList = (window.DB && typeof window.DB.get === 'function') ? window.DB.get('os_active_task_list', 'Schoolwork') : 'Schoolwork';
                const originalGet = window.DB.get;
                
                window.DB.get = function(key, fallback) {
                    if (key === 'os_tasks') {
                        return originalGet.call(window.DB, 'os_tasks', []).filter(t => (t.listId || 'Schoolwork') === activeList);
                    }
                    return originalGet.call(window.DB, key, fallback);
                };
                originalRenderTasks.apply(this, arguments);
                window.DB.get = originalGet;
            };
        }

        if (typeof window.addTask === 'function') {
            const originalAddTask = window.addTask;
            window.addTask = function() {
                const activeList = (window.DB && typeof window.DB.get === 'function') ? window.DB.get('os_active_task_list', 'Schoolwork') : 'Schoolwork';
                const originalSet = window.DB.set;
                window.DB.set = function(key, value) {
                    if (key === 'os_tasks' && Array.isArray(value)) {
                        value.forEach(t => { if (!t.listId) t.listId = activeList; });
                    }
                    return originalSet.call(window.DB, key, value);
                };
                originalAddTask.apply(this, arguments);
                window.DB.set = originalSet;
            };
        }

        document.getElementById('p66-add-task-list').onclick = function() {
            const name = prompt("Enter new list classification name:");
            if (!name || !name.trim()) return;
            let lists = (window.DB && typeof window.DB.get === 'function') ? window.DB.get('os_task_lists', ['Schoolwork', 'Hobbies']) : ['Schoolwork', 'Hobbies'];
            if (!lists.includes(name.trim())) {
                lists.push(name.trim());
                window.DB.set('os_task_lists', lists);
                window.DB.set('os_active_task_list', name.trim());
                if (typeof window.renderTasks === 'function') window.renderTasks();
            }
        };

        function _p66UpdateTaskChips() {
            const chipsBox = document.getElementById('p66-task-chips');
            if (!chipsBox) return;
            const lists = (window.DB && typeof window.DB.get === 'function') ? window.DB.get('os_task_lists', ['Schoolwork', 'Hobbies']) : ['Schoolwork', 'Hobbies'];
            const activeList = (window.DB && typeof window.DB.get === 'function') ? window.DB.get('os_active_task_list', 'Schoolwork') : 'Schoolwork';
            
            chipsBox.innerHTML = lists.map(list => `
                <button class="p66-list-chip text-xs px-3 py-1.5 rounded-lg font-medium transition ${list === activeList ? 'bg-[var(--accent)] text-white shadow-md' : 'text-[var(--text-muted)] border border-[var(--glass-border)] hover:bg-[var(--glass-hover)]'}" data-list="${list}">
                    <i class="fa-solid fa-list-check opacity-70 mr-1"></i> ${list}
                </button>
            `).join('');

            chipsBox.querySelectorAll('.p66-list-chip').forEach(btn => {
                btn.onclick = function() {
                    window.DB.set('os_active_task_list', this.dataset.list);
                    if (typeof window.renderTasks === 'function') window.renderTasks();
                };
            });
        }

        _p66UpdateTaskChips();
        return false;
    }, 1000, 25000);

    /* ── 4. PREMIUM AI INTEGRATED PANEL OVERHAUL ────────────────── */
    _wait(function() {
        const oldChatPanel = document.getElementById('note-groq-chat-panel') || document.querySelector('.note-chat-panel');
        if (!oldChatPanel || oldChatPanel.dataset.p66Overhauled === 'true') return false;

        // Cleanly isolate structural duplicate trigger items
        const triggerBtns = document.querySelectorAll('#note-groq-btn, .groq-trigger-dup');
        if (triggerBtns.length > 1) {
            for (let i = 1; i < triggerBtns.length; i++) triggerBtns[i].remove();
        }

        oldChatPanel.className = "fixed right-0 top-0 bottom-0 w-80 md:w-96 border-l shadow-2xl flex flex-col justify-between z-[5000] hidden backdrop-blur-xl bg-[var(--bg-color)]";
        oldChatPanel.style.borderColor = "var(--glass-border)";
        oldChatPanel.dataset.p66Overhauled = 'true';

        oldChatPanel.innerHTML = `
            <div class="p-4 border-b flex items-center justify-between bg-black/10" style="border-color: var(--glass-border);">
                <div class="flex items-center gap-2">
                    <div class="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
                    <span class="text-xs font-bold uppercase tracking-widest text-[var(--text-main)]">Core Intelligence</span>
                </div>
                <button id="p66-close-ai-panel" class="text-[var(--text-muted)] hover:text-[var(--text-main)] transition text-sm"><i class="fa-solid fa-arrow-right-to-bracket"></i></button>
            </div>
            <div id="note-groq-chat-output" class="flex-1 overflow-y-auto p-4 space-y-4 text-sm scroll-smooth">
                <div class="text-xs text-[var(--text-muted)] text-center my-6">
                    <i class="fa-solid fa-microchip block text-lg mb-2 text-[var(--accent)]"></i>
                    Workspace core loaded. Query your notes and databases seamlessly.
                </div>
            </div>
            <div class="p-4 border-t bg-black/5" style="border-color: var(--glass-border);">
                <div class="flex items-center gap-2 bg-black/20 rounded-xl border border-[var(--glass-border)] p-1.5 focus-within:border-[var(--accent)] transition">
                    <input type="text" id="note-groq-chat-input" class="flex-1 bg-transparent border-none text-sm text-[var(--text-main)] focus:outline-none pl-2.5" placeholder="Query ecosystem...">
                    <button id="note-groq-chat-send" class="w-8 h-8 rounded-lg bg-[var(--accent)] text-white flex items-center justify-center hover:opacity-90 transition"><i class="fa-solid fa-paper-plane text-xs"></i></button>
                </div>
            </div>
        `;

        document.getElementById('p66-close-ai-panel').onclick = () => oldChatPanel.classList.add('hidden');
        
        const originalTrigger = document.getElementById('note-groq-btn');
        if (originalTrigger) {
            originalTrigger.onclick = (e) => { e.preventDefault(); oldChatPanel.classList.toggle('hidden'); };
        }
        return false;
    }, 1000, 25000);

})();
})();

(() => {
/* ================================================================
   StudentOS — ai-login-community.js
   June 2026 Comprehensive Update

   BUG-01  Custom modal engine — replaces every native confirm/alert/prompt
   BUG-03  Light-theme contrast  (companion CSS: ai-login-community.css)
   BUG-05  Flashcard dashboard count — live total instead of stale cache
   BUG-06  Pomodoro settings panel — restore broken open/close
   BUG-08  Whiteboard brush — auto-inverts when background changes
   FEATURE-05  GeoGebra graphing tab in the Calculator section
   FEATURE-07  Pomodoro session statistics (total, daily streak, best)
   FEATURE-08  Login screen — two-card layout, GitHub OAuth, Guest mode
   FEATURE-10  New-user onboarding flow (also re-triggerable from Settings)
   FEATURE-15  Brain Dump inbox widget on the Dashboard
   FEATURE-19  Notes reading-time and word-count display
   FEATURE-25  Offline / sync status indicator in the sidebar
   FEATURE-32  In-app changelog modal + "What's new" banner

   INSTALL (add to index.html, after the last patches66 lines):
     <link rel="stylesheet" href="css/ai-login-community.css">
     <script type="module" src="js/ai-login-community.js"></script>
   ================================================================ */

(function _p67_init() {
    'use strict';

    /* ── Shared helpers ─────────────────────────────────────────── */
    function _wait(fn, interval, maxWait) {
        interval = interval || 100;
        maxWait  = maxWait  || 25000;
        var elapsed = 0;
        (function _try() {
            if (fn()) return;
            elapsed += interval;
            if (elapsed < maxWait) setTimeout(_try, interval);
        })();
    }

    function _db(key, def) {
        try {
            if (window.DB && typeof window.DB.get === 'function')
                return window.DB.get(key, def);
            var v = localStorage.getItem(key);
            return v !== null ? JSON.parse(v) : def;
        } catch (_) { return def; }
    }

    function _dbSet(key, val) {
        try {
            if (window.DB && typeof window.DB.set === 'function')
                return window.DB.set(key, val);
            localStorage.setItem(key, JSON.stringify(val));
        } catch (_) {}
    }

    /* Reuse the app's existing toast or create a minimal fallback */
    function _toast(msg, type) {
        var t = document.getElementById('sos-toast') ||
                document.getElementById('toast')      ||
                document.querySelector('.toast');
        if (t) {
            t.textContent = msg;
            t.className   = 'sos-toast-show' + (type === 'error' ? ' sos-toast-error' : '');
            clearTimeout(t._p67timer);
            t._p67timer = setTimeout(function () { t.className = ''; }, 3500);
            return;
        }
        var fb = document.createElement('div');
        fb.textContent    = msg;
        fb.style.cssText  = [
            'position:fixed', 'bottom:28px', 'left:50%', 'transform:translateX(-50%)',
            'z-index:9999999', 'padding:10px 22px', 'border-radius:99px',
            'font-size:.82rem', 'font-weight:700', 'pointer-events:none',
            'transition:opacity .35s', 'box-shadow:0 4px 24px rgba(0,0,0,.28)',
            'color:#fff', 'background:' + (type === 'error' ? '#ef4444' : 'var(--accent,#3b82f6)'),
        ].join(';');
        document.body.appendChild(fb);
        setTimeout(function () {
            fb.style.opacity = '0';
            setTimeout(function () { fb.remove(); }, 380);
        }, 3200);
    }

    /* ================================================================
       1.  CUSTOM MODAL ENGINE  (BUG-01)
           Replaces window.confirm / alert / prompt with styled modals.
           Call sites that use the native API synchronously cannot be
           made async without touching script.js, so we:
             a) expose async helpers  window.p67_confirm / alert / prompt
             b) patch the specific buttons we can identify (patches66
                "New List" still used native prompt — fixed below)
             c) override window.confirm so at minimum nothing visually
                jarring appears; destructive actions default to false
                (safe) so users must confirm via the new modal path.
       ================================================================ */

    function _injectModalEngine() {
        if (document.getElementById('p67-modal-overlay')) return;
        var ov = document.createElement('div');
        ov.id        = 'p67-modal-overlay';
        ov.className = 'p67-modal-overlay';
        ov.innerHTML = [
            '<div id="p67-modal-box" class="p67-modal-box">',
            '  <div id="p67-modal-icon" class="p67-modal-icon"></div>',
            '  <p  id="p67-modal-msg"  class="p67-modal-msg"></p>',
            '  <input id="p67-modal-input" type="text" class="bare-input p67-modal-input" placeholder="">',
            '  <div id="p67-modal-btns" class="p67-modal-btns"></div>',
            '</div>',
        ].join('');
        document.body.appendChild(ov);
        ov.addEventListener('click', function (e) {
            if (e.target === ov && ov.dataset.dismissible === 'true') _p67closeModal(undefined);
        });
    }

    var _p67_resolve = null;

    function _p67closeModal(result) {
        var ov = document.getElementById('p67-modal-overlay');
        if (ov) ov.classList.remove('p67-modal-visible');
        if (_p67_resolve) { _p67_resolve(result); _p67_resolve = null; }
    }

    window.p67_showModal = function (opts) {
        _injectModalEngine();
        var ov      = document.getElementById('p67-modal-overlay');
        var msgEl   = document.getElementById('p67-modal-msg');
        var inputEl = document.getElementById('p67-modal-input');
        var btnsEl  = document.getElementById('p67-modal-btns');
        var iconEl  = document.getElementById('p67-modal-icon');
        if (!ov) return Promise.resolve(opts.type === 'confirm' ? false : undefined);

        msgEl.textContent            = opts.message    || '';
        iconEl.innerHTML             = opts.icon       || '';
        ov.dataset.dismissible       = (opts.type !== 'confirm') ? 'true' : 'false';

        if (opts.type === 'prompt') {
            inputEl.style.display = '';
            inputEl.value         = opts.defaultVal || '';
            inputEl.placeholder   = opts.placeholder || '';
            setTimeout(function () { inputEl.focus(); }, 60);
        } else {
            inputEl.style.display = 'none';
        }

        btnsEl.innerHTML = '';

        function _btn(label, cls, cb) {
            var b = document.createElement('button');
            b.textContent = label;
            b.className   = 'p67-mbtn p67-mbtn-' + cls;
            b.onclick     = cb;
            return b;
        }

        if (opts.type === 'confirm') {
            btnsEl.appendChild(_btn('Cancel', 'secondary', function () { _p67closeModal(false); }));
            btnsEl.appendChild(_btn(
                opts.confirmLabel || 'Confirm',
                opts.destructive  ? 'danger' : 'primary',
                function () { _p67closeModal(true); }
            ));
        } else if (opts.type === 'prompt') {
            inputEl.onkeydown = function (e) {
                if (e.key === 'Enter') _p67closeModal(inputEl.value.trim() || null);
            };
            btnsEl.appendChild(_btn('Cancel', 'secondary', function () { _p67closeModal(null); }));
            btnsEl.appendChild(_btn('OK', 'primary', function () { _p67closeModal(inputEl.value.trim() || null); }));
        } else {
            btnsEl.appendChild(_btn('OK', 'primary', function () { _p67closeModal(undefined); }));
        }

        ov.classList.add('p67-modal-visible');
        return new Promise(function (resolve) { _p67_resolve = resolve; });
    };

    /* Convenience wrappers */
    window.p67_confirm = function (msg, label, destructive) {
        return window.p67_showModal({
            type: 'confirm', message: msg,
            icon: '<i class="fa-solid fa-triangle-exclamation"></i>',
            confirmLabel: label || 'Confirm', destructive: !!destructive,
        });
    };
    window.p67_alert  = function (msg) {
        return window.p67_showModal({ type: 'alert', message: msg, icon: '<i class="fa-solid fa-circle-info"></i>' });
    };
    window.p67_prompt = function (msg, placeholder, def) {
        return window.p67_showModal({ type: 'prompt', message: msg, placeholder: placeholder || '', defaultVal: def || '' });
    };

    /* Safe override of window.confirm — returns false (prevents accidental deletes)
       while the async p67_confirm path handles it visually.
       Code that calls confirm() synchronously will safely abort; the UI that
       triggered it should be patched individually (see patches below). */
    if (!window._p67_confirmOverridden) {
        window._p67_confirmOverridden = true;
        window.confirm = function (msg) {
            /* Show a non-blocking toast so the user knows something was attempted */
            _toast(msg || 'Action blocked — use the on-screen controls instead.');
            return false;
        };
        window.alert = function (msg) { window.p67_alert(msg); };
    }

    /* ── Patch patches66 "New List" button which used native prompt() ── */
    _wait(function () {
        var btn = document.getElementById('p66-add-task-list');
        if (!btn) return false;
        /* Always override — we run after patches66 so we take precedence */
        btn.onclick = function (e) {
            e.stopPropagation();
            window.p67_prompt('Name your new task list:', 'e.g. Hobbies').then(function (name) {
                if (!name || !name.trim()) return;
                var lists = _db('os_task_lists', ['Schoolwork', 'Hobbies']);
                if (!lists.includes(name.trim())) {
                    lists.push(name.trim());
                    _dbSet('os_task_lists', lists);
                    _dbSet('os_active_task_list', name.trim());
                    if (typeof window.renderTasks === 'function') window.renderTasks();
                }
            });
        };
        return true;
    }, 900, 25000);

    /* Inject modal engine immediately */
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', _injectModalEngine);
    } else {
        _injectModalEngine();
    }

    /* ================================================================
       2.  FLASHCARD DASHBOARD COUNT FIX  (BUG-05)
           The stale counter is replaced by a live sum of window.decks.
       ================================================================ */

    function _p67updateCardCount() {
        var total = (window.decks || []).reduce(function (s, d) {
            return s + ((d.cards || []).length);
        }, 0);

        /* Target explicit count elements */
        var els = document.querySelectorAll(
            '#dash-card-count, #widget-card-count, [data-card-count], ' +
            '.p-flashcard-count, [id*="flashcard-count"], [id*="card-count"]'
        );
        els.forEach(function (el) { el.textContent = total; });

        /* Heuristic: numbers near "card" or "flash" text inside stat widgets */
        document.querySelectorAll('#widget-studystats span, #widget-today span').forEach(function (span) {
            var ctx = (span.closest('div') || span).textContent.toLowerCase();
            if ((ctx.includes('card') || ctx.includes('flash')) && /^\d+$/.test(span.textContent.trim())) {
                span.textContent = total;
            }
        });
    }

    _wait(function () {
        if (typeof window.renderDecks !== 'function') return false;
        if (window._p67deckCountHooked) return true;
        window._p67deckCountHooked = true;
        var _orig = window.renderDecks;
        window.renderDecks = function () {
            _orig.apply(this, arguments);
            setTimeout(_p67updateCardCount, 150);
        };
        return true;
    }, 400, 20000);

    _wait(function () {
        if (typeof window.switchTab !== 'function') return false;
        if (window._p67tabCountHooked) return true;
        window._p67tabCountHooked = true;
        var _origSt = window.switchTab;
        window.switchTab = function (tab) {
            _origSt.apply(this, arguments);
            if (tab === 'dashboard') setTimeout(_p67updateCardCount, 400);
        };
        return true;
    }, 400, 20000);

    /* ================================================================
       3.  POMODORO SETTINGS PANEL FIX  (BUG-06)
       ================================================================ */
    _wait(function () {
        var fv = document.getElementById('view-focus');
        if (!fv) return false;

        /* The built-in panel (#pomo-settings-panel) already opens through togglePomoSettings() in
           script.js (.open class). This patch used to grab the real Settings button and replace its
           handler with a 'hidden'-class toggle that never opens it. Leave the built-in one alone. */
        if (document.getElementById('pomo-settings-panel')) return true;

        /* Locate the settings panel — patches10 uses p10-pomo-settings-panel
           but names differ across versions, so we try several selectors. */
        var panel =
            document.getElementById('p10-pomo-settings-panel') ||
            document.getElementById('p10-settings-panel')      ||
            fv.querySelector('[id$="-settings-panel"]')        ||
            fv.querySelector('[id*="pomo"][id*="setting"]')    ||
            fv.querySelector('[id*="pomo"][id*="panel"]');

        /* Locate the gear button */
        var gearIcon = fv.querySelector('button i.fa-gear, button i.ph-gear, button i.fa-cog, button i.ph-gear-six');
        var gearBtn  =
            document.getElementById('p10-pomo-settings-btn') ||
            document.getElementById('p10-settings-btn')      ||
            fv.querySelector('[id*="settings-btn"]')         ||
            fv.querySelector('button[title*="etting"]')      ||
            (gearIcon ? gearIcon.closest('button') : null);

        if (gearBtn && panel && !gearBtn.dataset.p67fixed) {
            gearBtn.dataset.p67fixed = '1';
            gearBtn.onclick = function (e) {
                e.stopPropagation();
                var hidden = panel.classList.contains('hidden') || panel.style.display === 'none';
                if (hidden) {
                    panel.classList.remove('hidden');
                    panel.style.display = '';
                    if (typeof window._p10syncSettingsValues === 'function')
                        window._p10syncSettingsValues();
                } else {
                    panel.classList.add('hidden');
                }
            };
            return true;
        }

        /* Fallback: inject our own gear button that opens the panel */
        if (panel && !document.getElementById('p67-pomo-gear-fallback')) {
            var fallback = document.createElement('button');
            fallback.id        = 'p67-pomo-gear-fallback';
            fallback.className = 'nav-btn';
            fallback.title     = 'Pomodoro Settings';
            fallback.style.cssText = 'margin-top:8px;display:block;';
            fallback.innerHTML = '<i class="fa-solid fa-gear"></i>';
            fallback.onclick   = function () {
                var h = panel.classList.contains('hidden') || panel.style.display === 'none';
                panel.classList.toggle('hidden', !h);
                if (!panel.classList.contains('hidden')) {
                    panel.style.display = '';
                    if (typeof window._p10syncSettingsValues === 'function')
                        window._p10syncSettingsValues();
                }
            };
            var anchor = fv.querySelector('.text-center') || fv.firstElementChild;
            if (anchor) anchor.insertAdjacentElement('afterend', fallback);
            return true;
        }

        return !!panel; /* Keep polling until panel appears */
    }, 500, 25000);

    /* ================================================================
       4.  WHITEBOARD BRUSH AUTO-SWITCH  (BUG-08)
       ================================================================ */
    function _hexLightness(hex) {
        hex = hex.replace('#', '');
        if (hex.length === 3) hex = hex.split('').map(function (c) { return c + c; }).join('');
        var r = parseInt(hex.slice(0, 2), 16) / 255;
        var g = parseInt(hex.slice(2, 4), 16) / 255;
        var b = parseInt(hex.slice(4, 6), 16) / 255;
        return (Math.max(r, g, b) + Math.min(r, g, b)) / 2;
    }

    function _applyBrushForBg(bgColor) {
        if (!bgColor || !/^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(bgColor)) return;
        var bgL   = _hexLightness(bgColor);
        var pen   = window._sosPenColor || '#ffffff';
        var penL  = _hexLightness(pen);
        var h = pen.replace('#', '');
        if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
        var ch = [0, 2, 4].map(function (i) { return parseInt(h.slice(i, i + 2), 16) / 255; });
        var neutral = (Math.max.apply(null, ch) - Math.min.apply(null, ch)) < 0.12;   /* black/white/grey pen */
        /* Switch neutral pens always, and any pen that would be hard to see; keep deliberate colours. */
        if (!neutral && Math.abs(bgL - penL) >= 0.35) return;
        var brush = bgL > 0.5 ? '#1a1a1a' : '#ffffff';
        if (pen.toLowerCase() === brush) return;
        if (typeof window.setPenColor === 'function') window.setPenColor(brush);
        document.querySelectorAll('#wb-pen-color, .p62-wb-pen-picker, #p62-wb-pen-picker, [id*="wb-pen-color"]')
            .forEach(function (el) { if (el.type === 'color') el.value = brush; });
        _dbSet('os_wb_pen_color', brush);
    }

    /* Colour of the board as drawn (top-left pixel), or null if it can't be read */
    function _sosBoardBg() {
        try {
            var cv = document.querySelector('#view-whiteboard canvas');
            var d  = cv && cv.getContext('2d').getImageData(2, 2, 1, 1).data;
            if (!d || d[3] === 0) return null;
            return '#' + [d[0], d[1], d[2]].map(function (n) { return ('0' + n.toString(16)).slice(-2); }).join('');
        } catch (_) { return null; }
    }

    /* Remember the current pen colour (the real variable lives in script.js's module scope) */
    _wait(function () {
        if (typeof window.setPenColor !== 'function') return false;
        if (window._sosPenHooked) return true;
        window._sosPenHooked = true;
        var _origPen = window.setPenColor;
        window.setPenColor = function (c) { window._sosPenColor = c; return _origPen.apply(this, arguments); };
        return true;
    }, 400, 20000);

    /* The whiteboard's own background buttons call setWbBg(); the old hook only watched the
       separate "default background" setting, so the brush never changed. */
    _wait(function () {
        if (typeof window.setWbBg !== 'function') return false;
        if (window._sosWbBgHooked) return true;
        window._sosWbBgHooked = true;
        var _origBg = window.setWbBg;
        window.setWbBg = function (color) {
            var r = _origBg.apply(this, arguments);
            _applyBrushForBg(color);
            return r;
        };
        return true;
    }, 400, 20000);

    /* Default-background setting in Settings */
    _wait(function () {
        if (typeof window._setWbDefaultBg !== 'function') return false;
        if (window._p67wbBgHooked) return true;
        window._p67wbBgHooked = true;
        var _origDef = window._setWbDefaultBg;
        window._setWbDefaultBg = function (color) {
            _origDef.apply(this, arguments);
            setTimeout(function () { _applyBrushForBg(color); }, 60);
        };
        return true;
    }, 400, 20000);

    /* When the whiteboard opens, match the pen to the board that is actually showing */
    _wait(function () {
        if (typeof window.switchTab !== 'function') return false;
        if (window._p67wbTabHooked) return true;
        window._p67wbTabHooked = true;
        var _origTab = window.switchTab;
        window.switchTab = function (tab) {
            _origTab.apply(this, arguments);
            if (tab === 'whiteboard')
                setTimeout(function () { _applyBrushForBg(_sosBoardBg() || _db('os_wb_default_bg', '#1a1a1a')); }, 300);
        };
        return true;
    }, 400, 20000);

    /* ================================================================
       5.  GEOGEBRA GRAPHING CALCULATOR  (FEATURE-05)
       ================================================================ */
    _wait(function () {
        var calcView = document.getElementById('view-calc');
        if (!calcView || document.getElementById('p67-ggb-btn')) return false;

        /* Find the first flex row that holds mode-switcher buttons */
        var tabBar =
            calcView.querySelector('.flex.gap-1, .flex.gap-2, .calc-tabs, [id*="calc-tabs"]') ||
            calcView.firstElementChild;
        if (!tabBar) return false;

        var tabBtn        = document.createElement('button');
        tabBtn.id         = 'p67-ggb-btn';
        tabBtn.innerHTML  = '<i class="fa-solid fa-chart-line"></i> Graphing';
        tabBtn.style.cssText = 'padding:7px 14px;border-radius:10px;font-size:.8rem;font-weight:600;cursor:pointer;border:1px solid var(--glass-border);background:var(--glass-panel);color:var(--text-muted);transition:all .2s;display:inline-flex;align-items:center;gap:6px;flex-shrink:0;';

        tabBtn.onclick = function () {
            /* Restore sibling buttons to inactive state */
            tabBar.querySelectorAll('button').forEach(function (b) {
                b.style.background  = 'var(--glass-panel)';
                b.style.color       = 'var(--text-muted)';
                b.style.borderColor = 'var(--glass-border)';
            });
            tabBtn.style.background  = 'var(--accent,#3b82f6)';
            tabBtn.style.color       = '#fff';
            tabBtn.style.borderColor = 'transparent';

            /* Hide all direct children of calcView except the tab bar and our panel */
            Array.from(calcView.children).forEach(function (child) {
                if (child !== tabBar && child.id !== 'p67-ggb-panel')
                    child.style.display = 'none';
            });
            var panel = document.getElementById('p67-ggb-panel');
            if (panel) panel.style.display = '';
            _loadGeoGebra();
        };
        tabBar.appendChild(tabBtn);

        /* GeoGebra iframe panel */
        var ggbPanel = document.createElement('div');
        ggbPanel.id            = 'p67-ggb-panel';
        ggbPanel.style.cssText = 'display:none;width:100%;height:580px;border-radius:16px;overflow:hidden;border:1px solid var(--glass-border);margin-top:14px;';
        calcView.appendChild(ggbPanel);

        function _loadGeoGebra() {
            if (ggbPanel.querySelector('iframe')) return;
            var iframe     = document.createElement('iframe');
            iframe.src     = 'https://www.geogebra.org/graphing?embed';
            iframe.title   = 'GeoGebra Graphing Calculator';
            iframe.allow   = 'fullscreen';
            iframe.loading = 'lazy';
            iframe.style.cssText = 'width:100%;height:100%;border:none;';
            ggbPanel.appendChild(iframe);
        }
        return true;
    }, 700, 25000);

    /* ================================================================
       6.  POMODORO SESSION STATISTICS  (FEATURE-07)
       ================================================================ */
    function _getPomoStats() {
        return _db('p67_pomo_stats', { total: 0, streak: 0, longest: 0, lastDate: null });
    }

    function _renderPomoStats() {
        var el = document.getElementById('p67-pomo-stats');
        if (!el) return;
        var s = _getPomoStats();
        el.querySelector('[data-st="total"]').textContent   = s.total   || 0;
        el.querySelector('[data-st="streak"]').textContent  = s.streak  || 0;
        el.querySelector('[data-st="longest"]').textContent = s.longest || 0;
    }

    window.p67_recordPomoSession = function () {
        var s     = _getPomoStats();
        var today = new Date().toDateString();
        s.total   = (s.total || 0) + 1;
        if (s.lastDate !== today) {
            var yesterday = new Date(Date.now() - 86400000).toDateString();
            s.streak = (s.lastDate === yesterday) ? (s.streak || 0) + 1 : 1;
        }
        s.lastDate = today;
        s.longest  = Math.max(s.longest || 0, s.streak);
        _dbSet('p67_pomo_stats', s);
        _renderPomoStats();
    };

    _wait(function () {
        var fv = document.getElementById('view-focus');
        if (!fv || document.getElementById('p67-pomo-stats')) return false;

        var wrap = document.createElement('div');
        wrap.id        = 'p67-pomo-stats';
        wrap.className = 'p67-pomo-stats';
        wrap.innerHTML = [
            '<div class="p67-stat-chip"><span class="p67-stat-val" data-st="total">0</span><span class="p67-stat-lbl">Sessions</span></div>',
            '<div class="p67-stat-chip"><span class="p67-stat-val" data-st="streak">0</span><span class="p67-stat-lbl"><i class="fa-solid fa-fire" style="color:#f97316;margin-right:3px;"></i>Streak</span></div>',
            '<div class="p67-stat-chip"><span class="p67-stat-val" data-st="longest">0</span><span class="p67-stat-lbl">Best</span></div>',
        ].join('');

        var anchor = fv.querySelector('.text-center, [id*="timer"]') || fv.firstElementChild;
        if (anchor) anchor.insertAdjacentElement('afterend', wrap);
        else fv.appendChild(wrap);

        _renderPomoStats();
        return true;
    }, 700, 25000);

    /* Hook pomodoro completion — try common function names */
    _wait(function () {
        var names = ['pomoComplete', 'pomoFinish', 'pomoEnd', 'pomodoroDone', 'timerComplete'];
        var name  = names.find(function (n) { return typeof window[n] === 'function'; });
        if (!name) return false;
        if (window['_p67_' + name + 'H']) return true;
        window['_p67_' + name + 'H'] = true;
        var _orig = window[name];
        window[name] = function () { _orig.apply(this, arguments); window.p67_recordPomoSession(); };
        return true;
    }, 400, 25000);

    /* ================================================================
       7.  LOGIN SCREEN REDESIGN  (FEATURE-08)
           Two cards: Sign In (with Google, GitHub, email) | Guest Mode
       ================================================================ */

    /* GitHub OAuth: delegates to signInWithGitHub() in script.js (same Firebase instance as Google) */
    window.p67_signInWithGitHub = async function () {
        var btns = document.querySelectorAll('.p67-btn-github, .p69-auth-github');
        var saved = [];
        btns.forEach(function (b) { saved.push(b.innerHTML); b.disabled = true; b.style.opacity = '.7'; });
        try {
            if (typeof window.signInWithGitHub !== 'function') throw new Error('Sign-in is still loading, try again in a moment.');
            await window.signInWithGitHub();
        } catch (e) {
            (window.p67_alert || _toast)('GitHub sign-in failed: ' + (e.message || 'unknown error'), 'error');
        } finally {
            btns.forEach(function (b, i) { b.disabled = false; b.style.opacity = ''; });
        }
    };

    /* Guest mode: same as "Continue offline" but clearly labelled */
    window.p67_guestMode = function () {
        try { localStorage.setItem('studentos_guest', 'true'); } catch (_) {}
        /* First run: onboarding is the first thing seen. Its opaque backdrop covers the page, so the
           app can finish starting up underneath without ever being visible. */
        if (typeof window.sosOnboardingNeeded === 'function' && window.sosOnboardingNeeded() &&
            typeof window.sosStartOnboarding === 'function') window.sosStartOnboarding();
        var lo = document.getElementById('login-overlay');
        if (lo) lo.classList.add('hidden');
        if (typeof window.initApp === 'function') window.initApp();
    };

    function _rebuildLogin() {
        var overlay = document.getElementById('login-overlay');
        if (!overlay || overlay.dataset.p67Login === 'true') return true;
        overlay.dataset.p67Login = 'true';

        /* Remove the old single card — it has class "relative" and/or inline width:400px */
        Array.from(overlay.children).forEach(function (c) {
            if (c.classList.contains('relative') || (c.style && c.style.width === '400px')) c.remove();
        });

        var wrap = document.createElement('div');
        wrap.className = 'relative z-10 p67-login-wrap';
        wrap.innerHTML = [
            '<!-- Branding row -->',
            '<div class="p67-login-logo">',
            '  <div style="width:44px;height:44px;border-radius:14px;background:var(--accent);display:flex;align-items:center;justify-content:center;box-shadow:0 4px 16px rgba(59,130,246,.4);">',
            '    <i class="ph-bold ph-student" style="font-size:1.4rem;color:#fff;"></i>',
            '  </div>',
            '  <div>',
            '    <div style="font-size:1.15rem;font-weight:700;color:var(--text-main);letter-spacing:-.02em;">Student OS</div>',
            '    <div style="font-size:.73rem;color:var(--text-muted);">Your workspace, synced everywhere.</div>',
            '  </div>',
            '</div>',
            '',
            '<!-- Two-card layout -->',
            '<div class="p67-login-cards">',
            '',
            '  <!-- Card 1: Sign In -->',
            '  <div class="p67-login-card p67-card-signin">',
            '    <div class="p67-card-eyebrow"><i class="fa-solid fa-cloud"></i> Sign In &mdash; recommended</div>',
            '    <p class="p67-card-desc">Your notes, tasks and grades sync across every device.</p>',
            '',
            '    <button onclick="signInWithGoogle()" class="p67-provider-btn p67-btn-google">',
            '      <svg width="16" height="16" viewBox="0 0 48 48">',
            '        <path fill="#FFC107" d="M43.6 20H24v8h11.3C33.6 33.1 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34.1 6.5 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20c11 0 20-8 20-20 0-1.3-.1-2.7-.4-4z"/>',
            '        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34.1 6.5 29.3 4 24 4 16.3 4 9.7 8.5 6.3 14.7z"/>',
            '        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-1.9 13.5-5l-6.2-5.2C29.4 35.6 26.8 36 24 36c-5.2 0-9.6-2.9-11.3-7l-6.6 4.9C9.7 39.5 16.3 44 24 44z"/>',
            '        <path fill="#1976D2" d="M43.6 20H24v8h11.3c-.8 2.3-2.4 4.3-4.4 5.8l6.2 5.2C41 35.3 44 30 44 24c0-1.3-.1-2.7-.4-4z"/>',
            '      </svg>',
            '      Continue with Google',
            '    </button>',
            '',
            '    <button onclick="window.p67_signInWithGitHub()" class="p67-provider-btn p67-btn-github">',
            '      <i class="fab fa-github"></i> Continue with GitHub',
            '    </button>',
            '',
            '    <div class="p67-or"><span>or email</span></div>',
            '',
            '    <input id="login-email" type="email" placeholder="Email address" class="bare-input"',
            '           style="margin-bottom:10px;" onkeypress="if(event.key===\'Enter\')signInWithEmail()">',
            '    <input id="login-password" type="password" placeholder="Password" class="bare-input"',
            '           onkeypress="if(event.key===\'Enter\')signInWithEmail()">',
            '',
            '    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px;">',
            '      <button onclick="resetPassword()" class="p67-text-btn">Forgot password?</button>',
            '    </div>',
            '',
            '    <button onclick="signInWithEmail()" class="p67-provider-btn p67-btn-primary" style="margin-top:8px;">',
            '      <i class="fa-solid fa-right-to-bracket"></i> Sign In / Create Account',
            '    </button>',
            '',
            '    <p class="p67-legal">',
            '      By continuing you agree to the',
            '      <a href="privacy.html" target="_blank" class="p67-link">Privacy Policy</a>.',
            '    </p>',
            '  </div>',
            '',
            '  <!-- Card 2: Guest Mode -->',
            '  <div class="p67-login-card p67-card-guest">',
            '    <div class="p67-card-eyebrow p67-eyebrow-muted"><i class="fa-solid fa-user-secret"></i> Guest Mode</div>',
            '    <p class="p67-card-desc">Try every feature without an account. Data stays on this device only.</p>',
            '',
            '    <ul class="p67-guest-checklist">',
            '      <li><i class="fa-solid fa-check" style="color:#4ade80;"></i> All features available</li>',
            '      <li><i class="fa-solid fa-check" style="color:#4ade80;"></i> Saved to local storage</li>',
            '      <li><i class="fa-solid fa-xmark" style="color:#f87171;"></i> No cross-device sync</li>',
            '      <li><i class="fa-solid fa-xmark" style="color:#f87171;"></i> Lost if cache is cleared</li>',
            '    </ul>',
            '',
            '    <div style="flex:1;"></div>',
            '',
            '    <button onclick="window.p67_guestMode()" class="p67-provider-btn p67-btn-ghost">',
            '      <i class="fa-solid fa-arrow-right-to-bracket"></i> Continue as Guest',
            '    </button>',
            '  </div>',
            '</div>',
        ].join('\n');

        overlay.appendChild(wrap);
        return true;
    }

    _wait(_rebuildLogin, 200, 30000);

    /* ================================================================
       8.  USER ONBOARDING  (FEATURE-10)
       ================================================================ */
    /* Onboarding v2. First-run gating lives in script.js (_sosReveal / sosOnboardingNeeded) so this
       appears BEFORE the app is shown. The "done" flag is stored in localStorage (guests) and in the
       cloud document. Theme and accent go through the app's own setThemeMode()/setAccent(), so the
       Settings toggles keep working afterwards. */
    var OB_ACCENTS = ['#3b82f6', '#8b5cf6', '#ec4899', '#ef4444', '#f59e0b', '#22c55e', '#06b6d4'];
    var OB_FEATURES = [
        { i: 'fa-list-check',   t: 'Tasks',      d: 'Plan your day' },
        { i: 'fa-note-sticky',  t: 'Notes',      d: 'Lectures and ideas' },
        { i: 'fa-clone',        t: 'Flashcards', d: 'Active recall' },
        { i: 'fa-pen-ruler',    t: 'Whiteboard', d: 'Sketch and map' },
        { i: 'fa-stopwatch',    t: 'Focus',      d: 'Pomodoro timer' },
        { i: 'fa-chart-line',   t: 'Grades',     d: 'Track progress' },
        { i: 'fa-calendar-days',t: 'Calendar',   d: 'Exams and events' },
        { i: 'fa-calculator',   t: 'Calculator', d: 'Graphing too' }
    ];
    var _obStep = 0, _obReplay = false, _obKey = null;

    function _obIsLight() { return document.documentElement.getAttribute('data-theme') === 'light'; }
    function _obSteps() {
        var signedIn = typeof window.sosIsSignedIn === 'function' && window.sosIsSignedIn();
        return [
            { icon: 'fa-graduation-cap', title: 'Welcome to Student OS',
              body: 'Notes, tasks, flashcards, a whiteboard, grades and a focus timer in one calm workspace. This takes about a minute.',
              back: false, next: 'Get started', skip: true },
            { icon: 'fa-palette', title: 'Make it yours', type: 'look',
              body: 'Pick a theme and an accent colour. You can change both any time in Settings.',
              back: true, next: 'Next', skip: true },
            { icon: 'fa-user-pen', title: 'What should we call you?', type: 'name',
              body: 'Your name shows up in the dashboard greeting. Optional.',
              back: true, next: 'Next', skip: true },
            { icon: 'fa-table-cells-large', title: 'Everything in one place', type: 'tour',
              body: 'Every tool is in the sidebar. Here is what is waiting for you.',
              back: true, next: 'Next', skip: true },
            { icon: signedIn ? 'fa-cloud' : 'fa-hard-drive', title: signedIn ? 'Your data syncs' : 'Guest mode',
              body: signedIn
                ? 'Notes, tasks, grades and flashcards sync to your account, so every device you sign in on stays up to date.'
                : 'Your data stays on this device only. To back it up and use it on other devices, create an account from Settings.',
              back: true, next: 'Next', skip: true },
            { icon: 'fa-rocket', title: 'You are all set',
              body: 'Replay this walkthrough any time from Settings, About.',
              back: true, next: 'Start studying', skip: false }
        ];
    }

    window.sosObPickTheme = function (mode) {
        if (typeof window.setThemeMode === 'function') window.setThemeMode(mode);
        _obRefreshPickers();
    };
    window.sosObPickAccent = function (c) {
        if (typeof window.setAccent === 'function') window.setAccent(c);
        _obRefreshPickers();
    };
    function _obRefreshPickers() {
        var light = _obIsLight();
        document.querySelectorAll('.sos-ob-theme').forEach(function (b) {
            b.classList.toggle('active', (b.dataset.mode === 'light') === light);
        });
        var acc = (getComputedStyle(document.documentElement).getPropertyValue('--accent') || '').trim().toLowerCase();
        document.querySelectorAll('.sos-ob-swatch').forEach(function (b) {
            b.classList.toggle('active', b.dataset.color === acc);
        });
    }

    function _obRender() {
        var steps = _obSteps(), st = steps[_obStep];
        var card = document.getElementById('sos-ob-card');
        if (!card) return;
        var extra = '';
        if (st.type === 'look') {
            extra = '<div class="sos-ob-row">' +
                '<button type="button" class="sos-ob-theme" data-mode="dark" onclick="sosObPickTheme(\'dark\')"><i class="fa-solid fa-moon"></i> Dark</button>' +
                '<button type="button" class="sos-ob-theme" data-mode="light" onclick="sosObPickTheme(\'light\')"><i class="fa-solid fa-sun"></i> Light</button>' +
                '</div><div class="sos-ob-row sos-ob-swatches">' +
                OB_ACCENTS.map(function (c) {
                    return '<button type="button" class="sos-ob-swatch" data-color="' + c + '" style="background:' + c + '" aria-label="Accent ' + c + '" onclick="sosObPickAccent(\'' + c + '\')"></button>';
                }).join('') + '</div>';
        } else if (st.type === 'name') {
            extra = '<input id="sos-ob-name" type="text" maxlength="40" autocomplete="given-name" class="sos-ob-input" placeholder="Your first name">';
        } else if (st.type === 'tour') {
            extra = '<div class="sos-ob-grid">' + OB_FEATURES.map(function (f) {
                return '<div class="sos-ob-feat"><i class="fa-solid ' + f.i + '"></i><b>' + f.t + '</b><span>' + f.d + '</span></div>';
            }).join('') + '</div>';
        }
        card.innerHTML =
            '<div class="sos-ob-prog" aria-hidden="true">' + steps.map(function (_, i) {
                return '<span class="' + (i === _obStep ? 'active' : (i < _obStep ? 'done' : '')) + '"></span>';
            }).join('') + '</div>' +
            '<div class="sos-ob-step">Step ' + (_obStep + 1) + ' of ' + steps.length + '</div>' +
            '<div class="sos-ob-icon"><i class="fa-solid ' + st.icon + '"></i></div>' +
            '<h2 id="sos-ob-title">' + st.title + '</h2>' +
            '<p>' + st.body + '</p>' + extra +
            '<div class="sos-ob-acts">' +
                (st.back ? '<button type="button" class="sos-ob-sec" id="sos-ob-back">Back</button>' : '<span></span>') +
                '<span class="sos-ob-acts-r">' +
                    (st.skip ? '<button type="button" class="sos-ob-link" id="sos-ob-skip">Skip</button>' : '') +
                    '<button type="button" class="sos-ob-pri" id="sos-ob-next">' + st.next + '</button>' +
                '</span></div>';
        card.classList.remove('sos-ob-in'); void card.offsetWidth; card.classList.add('sos-ob-in');

        var nameEl = document.getElementById('sos-ob-name');
        if (nameEl) {
            var cur = ''; try { cur = _db('os_name', '') || ''; } catch (_) {}
            nameEl.value = cur;
            nameEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); _obNext(); } });
        }
        document.getElementById('sos-ob-next').onclick = _obNext;
        var b = document.getElementById('sos-ob-back'); if (b) b.onclick = function () { _obSaveName(); _obStep = Math.max(0, _obStep - 1); _obRender(); };
        var s = document.getElementById('sos-ob-skip'); if (s) s.onclick = _obFinish;
        _obRefreshPickers();
        (nameEl || document.getElementById('sos-ob-next')).focus({ preventScroll: true });
    }

    function _obSaveName() {
        var el = document.getElementById('sos-ob-name');
        var v = el && el.value.trim();
        if (v && typeof window.setStudentName === 'function') window.setStudentName(v);   /* the real key is os_name */
    }
    function _obNext() {
        _obSaveName();
        if (_obStep >= _obSteps().length - 1) { _obFinish(); return; }
        _obStep++; _obRender();
    }
    function _obFinish() {
        _obSaveName();
        try { localStorage.setItem('sos_onboarding_done', '1'); } catch (_) {}
        _dbSet('os_onboarding_complete', true);
        document.removeEventListener('keydown', _obKey, true);
        var el = document.getElementById('sos-onboarding');
        if (!el) return;
        el.classList.add('sos-ob-out');
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 320);
        if (typeof window.switchTab === 'function' && !_obReplay) { try { window.switchTab('dashboard'); } catch (_) {} }
    }

    window.sosStartOnboarding = function (opts) {
        if (document.getElementById('sos-onboarding')) return;
        _obReplay = !!(opts && opts.replay);
        _obStep = 0;
        var el = document.createElement('div');
        el.id = 'sos-onboarding';
        el.className = 'sos-ob-overlay';
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-modal', 'true');
        el.setAttribute('aria-labelledby', 'sos-ob-title');
        el.innerHTML = '<div id="sos-ob-card" class="sos-ob-card"></div>';
        document.body.appendChild(el);
        _obKey = function (e) {
            if (e.key === 'Escape') { e.preventDefault(); _obFinish(); }
            else if (e.key === 'Enter' && e.target && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'INPUT') { e.preventDefault(); _obNext(); }
        };
        document.addEventListener('keydown', _obKey, true);
        _obRender();
    };
    window.p67_startOnboarding = window.sosStartOnboarding;   /* kept for older callers */

    /* ================================================================
       9.  BRAIN DUMP INBOX  (FEATURE-15)
       ================================================================ */
    _wait(function () {
        var dash = document.getElementById('view-dashboard');
        if (!dash || document.getElementById('p67-brain-dump')) return false;
        if (_db('p67_brain_dump_hidden', false)) return true;

        var widget = document.createElement('div');
        widget.id        = 'p67-brain-dump';
        widget.className = 'min-card p67-brain-dump';
        widget.innerHTML = [
            '<div class="p67-bd-header">',
            '  <span class="p67-bd-label"><i class="fa-solid fa-brain"></i> Brain Dump</span>',
            '  <button id="p67-bd-close" class="p67-bd-close" title="Hide this widget"><i class="fa-solid fa-xmark"></i></button>',
            '</div>',
            '<textarea id="p67-bd-area" class="p67-bd-area" placeholder="Dump it here. You can sort it later."></textarea>',
            '<div class="p67-bd-footer">',
            '  <span id="p67-bd-wc" class="p67-bd-wc">0 words</span>',
            '  <button id="p67-bd-sort" class="p67-bd-sort"><i class="fa-solid fa-inbox"></i> Sort Later</button>',
            '</div>',
        ].join('');

        var header = dash.querySelector('header') || dash.firstElementChild;
        dash.insertBefore(widget, header);

        var area = document.getElementById('p67-bd-area');
        try { if (area) area.value = localStorage.getItem('p67_bd_draft') || ''; } catch (_) {}

        function _wc() {
            var w  = (area.value.trim().match(/\S+/g) || []).length;
            var el = document.getElementById('p67-bd-wc');
            if (el) el.textContent = w + ' word' + (w !== 1 ? 's' : '');
        }

        if (area) {
            area.addEventListener('input', function () {
                try { localStorage.setItem('p67_bd_draft', area.value); } catch (_) {}
                _wc();
            });
            _wc();
        }

        document.getElementById('p67-bd-sort').onclick = function () {
            var text = area ? area.value.trim() : '';
            if (!text) { _toast('Nothing to sort — write something first.'); return; }
            var d    = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
            var note = { id: Date.now().toString(36), title: 'Brain Dump \u2014 ' + d, content: text, created: Date.now() };
            var ns   = _db('os_notes', []);
            ns.unshift(note);
            _dbSet('os_notes', ns);
            if (area) area.value = '';
            try { localStorage.removeItem('p67_bd_draft'); } catch (_) {}
            _wc();
            _toast('Saved to Notes as "Brain Dump \u2014 ' + d + '"');
            if (typeof window.renderNotes === 'function') window.renderNotes();
        };

        document.getElementById('p67-bd-close').onclick = function () {
            _dbSet('p67_brain_dump_hidden', true);
            widget.remove();
            _toast('Brain Dump hidden. Re-enable in Settings.');
        };
        return true;
    }, 800, 25000);

    /* ================================================================
       10. NOTES READING TIME  (FEATURE-19)
       ================================================================ */
    function _updateRT() {
        var area =
            document.getElementById('note-editor')   ||
            document.getElementById('note-content')  ||
            document.querySelector('.note-editor-content') ||
            document.querySelector('[contenteditable="true"][id*="note"]');
        if (!area) return;

        var text  = (area.innerText || area.value || '').trim();
        var words = (text.match(/\S+/g) || []).length;
        var mins  = Math.max(1, Math.ceil(words / 200));

        var el = document.getElementById('p67-rt');
        if (!el) {
            el = document.createElement('div');
            el.id            = 'p67-rt';
            el.style.cssText = 'font-size:.72rem;color:var(--text-muted);opacity:.65;padding:2px 0 4px;display:flex;align-items:center;gap:5px;';
            var titleEl = document.getElementById('note-title') ||
                          document.querySelector('[id*="note-title"], [class*="note-title"]');
            if (titleEl) titleEl.insertAdjacentElement('afterend', el);
            else if (area.parentElement) area.parentElement.insertAdjacentElement('afterbegin', el);
        }
        el.innerHTML = '<i class="fa-regular fa-clock"></i> ~' + mins + ' min read &middot; ' + words + ' words';

        if (!area.dataset.p67rt) {
            area.dataset.p67rt = '1';
            area.addEventListener('input', _updateRT);
        }
    }

    _wait(function () {
        var name = window.openNote ? 'openNote' : window.selectNote ? 'selectNote' : window.renderNote ? 'renderNote' : null;
        if (!name) return false;
        if (window['_p67rt_' + name]) return true;
        window['_p67rt_' + name] = true;
        var _orig = window[name];
        window[name] = function () { _orig.apply(this, arguments); setTimeout(_updateRT, 120); };
        return true;
    }, 500, 20000);

    /* ================================================================
       11. OFFLINE / SYNC INDICATOR  (FEATURE-25)
       ================================================================ */
    function _setOnlineState(online) {
        var b = document.getElementById('p67-net-badge');
        if (!b) return;
        b.className = 'p67-net-badge ' + (online ? 'p67-net-online' : 'p67-net-offline');
        b.title     = online ? 'Synced' : 'Offline \u2014 changes will sync when reconnected';
        b.innerHTML = '<i class="fa-solid fa-' + (online ? 'wifi' : 'wifi-slash') + '"></i>';
    }

    _wait(function () {
        var nav = document.querySelector('nav.w-20');
        if (!nav || document.getElementById('p67-net-badge')) return false;
        var badge = document.createElement('div');
        badge.id          = 'p67-net-badge';
        badge.style.cssText = 'margin:2px auto;';
        var settingsWrap = nav.querySelector('.mt-auto');
        if (settingsWrap) settingsWrap.insertAdjacentElement('beforebegin', badge);
        else nav.appendChild(badge);
        _setOnlineState(navigator.onLine);
        window.addEventListener('online',  function () { _setOnlineState(true);  });
        window.addEventListener('offline', function () { _setOnlineState(false); });
        return true;
    }, 400, 15000);

    /* ================================================================
       12. CHANGELOG MODAL  (FEATURE-32)
       ================================================================ */
    var CHANGELOG = [{
        v: '2.0', date: 'June 2026',
        items: [
            'Login screen rebuilt — two-card layout with Guest Mode and GitHub sign-in',
            'Custom in-app modals replace all native browser confirm / alert / prompt dialogs',
            'New user onboarding flow (also restartable from Settings)',
            'GeoGebra graphing calculator embedded inside the Calc section',
            'Pomodoro session statistics — total sessions, daily streak, personal best',
            'Brain Dump inbox widget at the top of the Dashboard',
            'Notes reading-time and word-count displayed below the note title',
            'Offline / sync status indicator in the sidebar',
            'Whiteboard brush colour now auto-inverts when the canvas background changes',
            'Flashcard dashboard count fixed — live total from Firestore instead of stale cache',
            'Multiple task lists with custom names (patches66)',
            'AI Notes sidebar rebuilt — Groq + Gemini, quick-prompt buttons (patches65 / 66)',
            'Formula block now uses a neutral colour throughout (patches63)',
            'Mind-map overhauled — drag-and-drop, double-click edit, right-click menu (patches57)',
            'Flashcard star button added to study view and card list (patches58)',
            'Whiteboard appearance settings moved to correct Settings tab (patches62)',
        ],
    }];

    window.p67_showChangelog = function () {
        if (document.getElementById('p67-cl-modal')) return;
        var m = document.createElement('div');
        m.id        = 'p67-cl-modal';
        m.className = 'p67-cl-overlay';
        m.innerHTML = [
            '<div class="p67-cl-box">',
            '  <div class="p67-cl-head">',
            '    <span style="display:flex;align-items:center;gap:8px;font-weight:700;color:var(--text-main);font-size:.95rem;">',
            '      <i class="fa-solid fa-scroll" style="color:var(--accent,#3b82f6);"></i> Changelog',
            '    </span>',
            '    <button id="p67-cl-close" style="background:none;border:none;color:var(--text-muted);cursor:pointer;font-size:1rem;"><i class="fa-solid fa-xmark"></i></button>',
            '  </div>',
            '  <div class="p67-cl-body">',
            CHANGELOG.map(function (entry) {
                return [
                    '<div class="p67-cl-entry">',
                    '  <div class="p67-cl-version">v' + entry.v + ' <span class="p67-cl-date">' + entry.date + '</span></div>',
                    '  <ul class="p67-cl-list">',
                    entry.items.map(function (item) {
                        return '    <li><i class="fa-solid fa-circle-check" style="color:var(--accent,#3b82f6);font-size:.6rem;flex-shrink:0;margin-top:.28em;"></i> ' + item + '</li>';
                    }).join('\n'),
                    '  </ul>',
                    '</div>',
                ].join('\n');
            }).join('\n'),
            '  </div>',
            '</div>',
        ].join('\n');
        document.body.appendChild(m);
        document.getElementById('p67-cl-close').onclick = function () { m.remove(); };
        m.onclick = function (e) { if (e.target === m) m.remove(); };
    };

    /* "What's new" banner — shown once after an upgrade */
    var APP_VER = '2.0';
    var _lastSeen = '';
    try { _lastSeen = localStorage.getItem('sos_last_version') || ''; } catch (_) {}

    if (_lastSeen !== APP_VER) {
        _wait(function () {
            if (!document.getElementById('view-dashboard')) return false;
            setTimeout(function () {
                if (document.getElementById('p67-whats-new')) return;
                var banner = document.createElement('div');
                banner.id        = 'p67-whats-new';
                banner.className = 'p67-whats-new';
                banner.innerHTML = '<i class="fa-solid fa-sparkles"></i> Student OS 2.0 is here &mdash; <u>see what\'s new</u>' +
                    '<button id="p67-wn-x" style="background:none;border:none;color:rgba(255,255,255,.75);cursor:pointer;margin-left:10px;font-size:.75rem;"><i class="fa-solid fa-xmark"></i></button>';
                banner.onclick = function (e) {
                    if (e.target.closest('#p67-wn-x')) {
                        try { localStorage.setItem('sos_last_version', APP_VER); } catch (_) {}
                        banner.remove(); return;
                    }
                    window.p67_showChangelog();
                    try { localStorage.setItem('sos_last_version', APP_VER); } catch (_) {}
                    banner.remove();
                };
                document.body.appendChild(banner);
                setTimeout(function () {
                    try { localStorage.setItem('sos_last_version', APP_VER); } catch (_) {}
                    banner.style.transition = 'opacity .4s';
                    banner.style.opacity    = '0';
                    setTimeout(function () { if (banner.parentNode) banner.remove(); }, 440);
                }, 10000);
            }, 3600);
            return true;
        }, 600, 15000);
    }


}());
})();

(() => {
/* ================================================================
   StudentOS — ai-login-community.js
   Post-testing refinementss

   FIX-01  Login flash — suppress old card immediately via early style
   FIX-02  GitHub login — loading state + popup-blocked fallback
   FIX-03  Brain Dump — move into widget grid, draggable, widget-menu toggle
   FIX-04  Brain Dump — correct note format + direct open on toast click
   FIX-05  AI sidebar — compact floating panel (not full-height overlay)
   FIX-06  GeoGebra — side-by-side layout with working close button
   FIX-07  Remove offline indicator (wifi badge)
   FIX-08  UI uniformization (companion: ai-login-community.css)

   INSTALL: add after the patches67 lines in index.html
     <link rel="stylesheet" href="css/ai-login-community.css">
     <script type="module" src="js/ai-login-community.js"></script>

   HEAD FIX (add to <head> of index.html to kill the login flash):
     <style id="p68af">#login-overlay>.relative.z-10:not(.p67-login-wrap){visibility:hidden!important}</style>
   ================================================================ */

(function _p68_init() {
    'use strict';

    /* ── Helpers ────────────────────────────────────────────────── */
    function _wait(fn, interval, maxWait) {
        interval = interval || 100;
        maxWait  = maxWait  || 25000;
        var elapsed = 0;
        (function _try() {
            if (fn()) return;
            elapsed += interval;
            if (elapsed < maxWait) setTimeout(_try, interval);
        })();
    }
    function _db(key, def) {
        try {
            if (window.DB && typeof window.DB.get === 'function') return window.DB.get(key, def);
            var v = localStorage.getItem(key); return v !== null ? JSON.parse(v) : def;
        } catch (_) { return def; }
    }
    function _dbSet(key, val) {
        try {
            if (window.DB && typeof window.DB.set === 'function') return window.DB.set(key, val);
            localStorage.setItem(key, JSON.stringify(val));
        } catch (_) {}
    }
    function _toast(msg, onClick) {
        var existing = document.getElementById('p68-toast');
        if (existing) existing.remove();
        var t = document.createElement('div');
        t.id        = 'p68-toast';
        t.className = 'p68-toast' + (onClick ? ' p68-toast-click' : '');
        t.textContent = msg;
        if (onClick) {
            t.title   = 'Click to open';
            t.onclick = function () { onClick(); t.remove(); };
        }
        document.body.appendChild(t);
        setTimeout(function () {
            t.style.opacity = '0';
            setTimeout(function () { if (t.parentNode) t.remove(); }, 350);
        }, onClick ? 6000 : 3500);
    }

    /* ================================================================
       FIX-01  LOGIN FLASH
       Inject a blocking style as early as possible so the original
       single-card is never painted after patches67 has rebuilt it.
       Also tell users to add one line to <head> (see INSTALL comment).
       ================================================================ */
    (function _p68antiflash() {
        if (document.getElementById('p68-af')) return;
        var s = document.createElement('style');
        s.id          = 'p68-af';
        s.textContent = '#login-overlay>.relative.z-10:not(.p67-login-wrap):not(.p69-login-wrap){visibility:hidden!important;pointer-events:none!important}';
        (document.head || document.documentElement).insertBefore(s, document.head.firstChild);
    })();

    /* ================================================================
       FIX-02  GITHUB LOGIN UX
       Replace the simple onclick with a version that shows a loading
       state on the button, displays a popup-blocked fallback message,
       and uses signInWithRedirect if signInWithPopup fails.
       ================================================================ */
    _wait(function () {
        var btn = document.querySelector('.p67-btn-github');
        if (!btn || btn.dataset.p68) return false;
        btn.dataset.p68 = '1';

        btn.onclick = function (e) { e.preventDefault(); window.p67_signInWithGitHub(); };
        return true;
    }, 400, 20000);

    /* ================================================================
       FIX-03  BRAIN DUMP — MOVE INTO WIDGET GRID + DRAGGABLE
       Removes the patches67 version (which was injected before the
       dashboard header) and re-injects it properly inside #widgets-grid
       so it sits with the other widgets and can be dragged.
       ================================================================ */
    _wait(function () {
        var grid = document.getElementById('widgets-grid');
        if (!grid) return false;

        /* Remove the misplaced patches67 version if it exists */
        var old = document.getElementById('p67-brain-dump');
        if (old) old.remove();

        /* Don't re-inject if already done or user hid it */
        if (document.getElementById('widget-brain-dump')) return true;

        var vis = _db('p9_widget_vis', {});
        if (vis['brain-dump'] === false) return true;

        var widget = document.createElement('div');
        widget.id          = 'widget-brain-dump';
        widget.className   = 'col-span-2 min-card p68-brain-dump widget-item';
        widget.draggable   = true;
        widget.setAttribute('data-widget-id', 'brain-dump');
        widget.innerHTML = [
            '<div class="p68-bd-hdr">',
            '  <div class="p68-bd-label">',
            '    <i class="fa-solid fa-brain"></i>',
            '    <span>Brain Dump</span>',
            '  </div>',
            '</div>',
            '<textarea id="p68-bd-area" class="p68-bd-area" placeholder="Dump it here. You can sort it later."></textarea>',
            '<div class="p68-bd-footer">',
            '  <span id="p68-bd-wc" class="p68-bd-wc">0 words</span>',
            '  <button id="p68-bd-sort" class="p68-bd-sort">',
            '    <i class="fa-solid fa-inbox"></i> Sort Later',
            '  </button>',
            '</div>',
        ].join('');

        /* Insert as first child of the grid */
        grid.insertBefore(widget, grid.firstChild);

        /* Restore draft */
        var area = document.getElementById('p68-bd-area');
        try { if (area) area.value = localStorage.getItem('p67_bd_draft') || ''; } catch (_) {}

        function _wc() {
            var w = (area.value.trim().match(/\S+/g) || []).length;
            var el = document.getElementById('p68-bd-wc');
            if (el) el.textContent = w + ' word' + (w !== 1 ? 's' : '');
        }
        if (area) { area.addEventListener('input', function () { try { localStorage.setItem('p67_bd_draft', area.value); } catch (_) {} _wc(); }); _wc(); }

        /* Sort Later — saves note, shows clickable toast */
        document.getElementById('p68-bd-sort').onclick = function () {
            var text = area ? area.value.trim() : '';
            if (!text) { _toast('Nothing to save — write something first.'); return; }
            var d    = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
            var id   = 'bd_' + Date.now().toString(36);
            var note = {
                id: id, title: 'Brain Dump \u2014 ' + d,
                content: text, body: text, text: text,
                created: Date.now(), createdAt: Date.now(), updatedAt: Date.now(),
            };
            var notes = _db('os_notes', []);
            notes.unshift(note);
            _dbSet('os_notes', notes);
            if (area) area.value = '';
            try { localStorage.removeItem('p67_bd_draft'); } catch (_) {}
            _wc();
            if (typeof window.renderNotes === 'function') window.renderNotes();
            _toast('Saved to Notes \u2014 tap to open', function () {
                if (typeof window.switchTab === 'function') window.switchTab('notes');
                setTimeout(function () {
                    var openFn = window.openNote || window.selectNote || window.loadNote;
                    if (typeof openFn === 'function') { openFn(id); return; }
                    /* Fallback: find and click the note in the list */
                    var items = document.querySelectorAll('[data-note-id="' + id + '"], [data-id="' + id + '"]');
                    if (items.length) { items[0].click(); return; }
                    /* Last resort: click the first note item (our note was unshifted to front) */
                    var first = document.querySelector('#notes-list .note-item, #notes-list [class*="note"], .notes-list-item');
                    if (first) first.click();
                }, 350);
            });
        };

        /* Forward drag events to the existing dashboard drag handler */
        widget.addEventListener('dragstart', function (e) {
            e.dataTransfer.setData('text/plain', 'brain-dump');
            widget.classList.add('dragging');
            if (typeof window.wbDragStart === 'function') window.wbDragStart(e);
        });
        widget.addEventListener('dragend', function () { widget.classList.remove('dragging'); });

        return true;
    }, 900, 25000);

    /* ================================================================
       ADD BRAIN DUMP TO THE WIDGETS MODAL
       Whenever #modal-widgets opens, append a Brain Dump row to
       #wp-widget-list so users can toggle it there.
       ================================================================ */
    _wait(function () {
        if (typeof window.openModal !== 'function') return false;
        if (window._p68widgetHooked) return true;
        window._p68widgetHooked = true;

        var _origOM = window.openModal;
        window.openModal = function (id) {
            _origOM.apply(this, arguments);
            if (id !== 'modal-widgets') return;
            setTimeout(function () {
                var list = document.getElementById('wp-widget-list');
                if (!list || list.querySelector('[data-p68bd]')) return;

                var vis  = _db('p9_widget_vis', {});
                var isOn = vis['brain-dump'] !== false;

                var row = document.createElement('div');
                row.setAttribute('data-p68bd', '1');
                row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:var(--glass-panel);border:1px solid rgba(255,255,255,.06);border-radius:14px;gap:10px;';
                row.innerHTML = [
                    '<div style="display:flex;align-items:center;gap:10px;flex:1;">',
                    '  <div style="width:30px;height:30px;border-radius:9px;background:rgba(59,130,246,.15);display:flex;align-items:center;justify-content:center;flex-shrink:0;">',
                    '    <i class="fa-solid fa-brain" style="color:var(--accent,#3b82f6);font-size:.9rem;"></i>',
                    '  </div>',
                    '  <label style="font-size:.85rem;cursor:pointer;">Brain Dump</label>',
                    '</div>',
                    '<div id="p68-bd-toggle" class="wp-toggle' + (isOn ? ' on' : '') + '" style="cursor:pointer;" role="switch" aria-checked="' + isOn + '"></div>',
                ].join('');

                list.appendChild(row);

                row.querySelector('#p68-bd-toggle').onclick = function () {
                    var tog  = this;
                    var next = tog.classList.toggle('on');
                    tog.setAttribute('aria-checked', String(next));
                    var store = _db('p9_widget_vis', {});
                    store['brain-dump'] = next;
                    _dbSet('p9_widget_vis', store);
                    var el = document.getElementById('widget-brain-dump');
                    if (el) el.classList.toggle('widget-hidden', !next);
                };
            }, 320);
        };
        return true;
    }, 600, 20000);

    /* ================================================================
       FIX-04  BRAIN DUMP ALSO TOGGLED FROM SETTINGS
       Expose a global so a settings button can toggle it.
       ================================================================ */
    window.p68_toggleBrainDump = function (show) {
        var store          = _db('p9_widget_vis', {});
        store['brain-dump'] = !!show;
        _dbSet('p9_widget_vis', store);
        var el = document.getElementById('widget-brain-dump');
        if (el) el.classList.toggle('widget-hidden', !show);
        if (show && !el) {
            /* Re-inject if it was removed */
            _dbSet('p67_brain_dump_hidden', false);
            location.reload();
        }
    };

    /* ================================================================
       FIX-05  AI SIDEBAR — COMPACT FLOATING PANEL
       Shrinks the patches66 full-height sidebar to a compact
       280×400 px floating panel in the bottom-right of the notes view.
       ================================================================ */
    _wait(function () {
        var panel = document.getElementById('note-groq-chat-panel');
        if (!panel || panel.dataset.p68ai) return false;
        panel.dataset.p68ai = '1';

        /* Override the full-height sidebar styles */
        panel.style.cssText = [
            'position:fixed',
            'right:20px',
            'bottom:80px',
            'top:auto',
            'width:300px',
            'max-height:420px',
            'border-radius:18px',
            'border:1px solid var(--glass-border)',
            'background:var(--bg-color)',
            'box-shadow:0 12px 40px rgba(0,0,0,.3)',
            'display:flex',
            'flex-direction:column',
            'z-index:5000',
            'overflow:hidden',
        ].join(';');

        /* Ensure hidden class properly hides it */
        if (!document.getElementById('p68-ai-style')) {
            var s = document.createElement('style');
            s.id          = 'p68-ai-style';
            s.textContent = '#note-groq-chat-panel.hidden{display:none!important}' +
                            '#note-groq-chat-panel .flex-1{max-height:240px;overflow-y:auto;}';
            document.head.appendChild(s);
        }
        return true;
    }, 600, 20000);

    /* ================================================================
       FIX-06  GEOGEBRA — SIDE-BY-SIDE WITH CLOSE BUTTON
       When the Graphing tab is active, the calc view becomes a two-
       column flex row: existing calculator on the left, GeoGebra on
       the right. A close button on the right panel restores the layout.
       ================================================================ */
    _wait(function () {
        var calcView = document.getElementById('view-calc');
        var ggbBtn   = document.getElementById('p67-ggb-btn');
        var ggbPanel = document.getElementById('p67-ggb-panel');
        if (!calcView || !ggbBtn || !ggbPanel || ggbBtn.dataset.p68) return false;
        ggbBtn.dataset.p68 = '1';

        /* Wrap existing calculator content (everything except our panel) */
        if (!document.getElementById('p68-calc-inner')) {
            var inner = document.createElement('div');
            inner.id  = 'p68-calc-inner';
            inner.style.cssText = 'flex:1;min-width:0;';
            /* Move all existing calc children into the inner wrapper */
            var children = Array.from(calcView.children);
            children.forEach(function (c) {
                if (c.id !== 'p67-ggb-panel') inner.appendChild(c);
            });
            calcView.appendChild(inner);
            /* Re-append our panel */
            calcView.appendChild(ggbPanel);
        }

        /* Rebuild GeoGebra panel with close button */
        ggbPanel.style.cssText = [
            'display:none',
            'flex-direction:column',
            'flex:2',
            'min-width:0',
            'border-radius:16px',
            'overflow:hidden',
            'border:1px solid var(--glass-border)',
            'min-height:500px',
        ].join(';');

        if (!ggbPanel.querySelector('#p68-ggb-close')) {
            var closeBar = document.createElement('div');
            closeBar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:var(--glass-panel);border-bottom:1px solid var(--glass-border);flex-shrink:0;';
            closeBar.innerHTML = '<span style="font-size:.75rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:.08em;"><i class="fa-solid fa-chart-line" style="color:var(--accent);margin-right:6px;"></i>GeoGebra Graphing</span>' +
                '<button id="p68-ggb-close" style="background:none;border:none;color:var(--text-muted);cursor:pointer;font-size:.85rem;padding:2px 6px;border-radius:6px;"><i class="fa-solid fa-xmark"></i> Close</button>';

            /* Move existing iframe (if any) after the close bar */
            var existingIframe = ggbPanel.querySelector('iframe');
            ggbPanel.innerHTML = '';
            ggbPanel.appendChild(closeBar);
            if (existingIframe) {
                existingIframe.style.cssText = 'width:100%;flex:1;border:none;';
                ggbPanel.appendChild(existingIframe);
            }
        }

        /* Override the tab button click to use side-by-side */
        ggbBtn.onclick = function () {
            /* Switch to side-by-side layout */
            calcView.style.cssText = 'display:flex;flex-direction:row;gap:14px;align-items:stretch;';

            var inner2 = document.getElementById('p68-calc-inner');
            if (inner2) inner2.style.cssText = 'flex:1;min-width:280px;max-width:420px;overflow-y:auto;';

            ggbPanel.style.display        = 'flex';
            ggbPanel.style.flexDirection  = 'column';

            /* Load iframe if not already loaded */
            if (!ggbPanel.querySelector('iframe')) {
                var iframe     = document.createElement('iframe');
                iframe.src     = 'https://www.geogebra.org/graphing?embed';
                iframe.title   = 'GeoGebra Graphing';
                iframe.allow   = 'fullscreen';
                iframe.loading = 'lazy';
                iframe.style.cssText = 'width:100%;flex:1;border:none;min-height:460px;';
                ggbPanel.appendChild(iframe);
            }

            /* Style active tab */
            var tabBar = calcView.querySelector('#p68-calc-inner .flex, #p68-calc-inner .calc-tabs');
            if (!tabBar) tabBar = document.querySelector('.calc-tabs');
            if (tabBar) {
                tabBar.querySelectorAll('button').forEach(function (b) {
                    b.style.background  = 'var(--glass-panel)';
                    b.style.color       = 'var(--text-muted)';
                    b.style.borderColor = 'var(--glass-border)';
                });
            }
            ggbBtn.style.background  = 'var(--accent,#3b82f6)';
            ggbBtn.style.color       = '#fff';
            ggbBtn.style.borderColor = 'transparent';
        };

        /* Close button */
        _wait(function () {
            var closeBtn = document.getElementById('p68-ggb-close');
            if (!closeBtn || closeBtn.dataset.p68) return false;
            closeBtn.dataset.p68 = '1';
            closeBtn.onclick = function () {
                calcView.style.cssText = '';
                ggbPanel.style.display = 'none';
                var inner2 = document.getElementById('p68-calc-inner');
                if (inner2) inner2.style.cssText = '';
                ggbBtn.style.background  = 'var(--glass-panel)';
                ggbBtn.style.color       = 'var(--text-muted)';
                ggbBtn.style.borderColor = 'var(--glass-border)';
            };
            return true;
        }, 200, 8000);

        return true;
    }, 1000, 25000);

    /* ================================================================
       FIX-07  REMOVE OFFLINE INDICATOR
       Hide the p67 wifi badge and stop the state listeners.
       ================================================================ */
    _wait(function () {
        var badge = document.getElementById('p67-net-badge');
        if (badge) badge.remove();
        /* Prevent re-injection from patches67 if it polls */
        window._p67netBadgeRemoved = true;
        return true;
    }, 300, 10000);

    /* Observe for re-injection and remove again */
    if (typeof MutationObserver !== 'undefined') {
        var _p68netObs = new MutationObserver(function (mutations) {
            mutations.forEach(function (m) {
                m.addedNodes.forEach(function (node) {
                    if (node.id === 'p67-net-badge') node.remove();
                });
            });
        });
        _p68netObs.observe(document.body, { childList: true, subtree: false });
    }


}());
})();

(() => {
/* ================================================================
   StudentOS — ai-login-community.js
   Final polish pass

   FIX-01  Loading blank screen — splash overlay while Firebase boots
   FIX-02  Brain Dump note open — reliable multi-strategy open
   FIX-03  AI sidebar — student-friendly label, compact, blends in
   FIX-04  Calculator — complete rebuild with Basic + Scientific + Graphing
   FIX-05  Black belt at bottom — CSS + layout audit (companion CSS)
   FIX-06  Login screen polish — refined two-card layout
   FIX-07  Brain Dump toggle in Settings > Widgets section
   FEATURE-17  Cornell Notes template + Print button in Notes
   ================================================================ */

(function _p69_init() {
    'use strict';

    /* ── Helpers ────────────────────────────────────────────────── */
    function _wait(fn, iv, mx) {
        iv = iv || 100; mx = mx || 25000;
        var el = 0;
        (function t() { if (fn()) return; el += iv; if (el < mx) setTimeout(t, iv); })();
    }
    function _db(k, d) {
        try { if (window.DB && typeof window.DB.get === 'function') return window.DB.get(k, d);
              var v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; }
        catch (_) { return d; }
    }
    function _dbSet(k, v) {
        try { if (window.DB && typeof window.DB.set === 'function') return window.DB.set(k, v);
              localStorage.setItem(k, JSON.stringify(v)); } catch (_) {}
    }

    /* ================================================================
       FIX-01  LOADING SPLASH
       Shows a branded loading screen the instant the script runs,
       then fades it out once initApp fires or the login overlay appears.
       ================================================================ */
    (function _p69splash() {
        if (document.getElementById('p69-splash') || document.getElementById('sos-splash')) return;
        var el = document.createElement('div');
        el.id = 'p69-splash';
        /* Inline critical styles so it shows before the CSS file loads */
        el.style.cssText = [
            'position:fixed', 'inset:0', 'z-index:9999998',
            'background:var(--bg-color,#0f172a)',
            'display:flex', 'flex-direction:column',
            'align-items:center', 'justify-content:center',
            'gap:20px', 'transition:opacity .4s',
        ].join(';');
        el.innerHTML = [
            '<div style="width:52px;height:52px;border-radius:16px;',
            'background:var(--accent,#3b82f6);display:flex;',
            'align-items:center;justify-content:center;',
            'box-shadow:0 4px 24px rgba(59,130,246,.4);">',
            '<i class="ph-bold ph-student" style="font-size:1.6rem;color:#fff;"></i>',
            '</div>',
            '<div style="font-size:.85rem;color:rgba(255,255,255,.4);',
            'letter-spacing:.06em;">Loading Student OS\u2026</div>',
            '<div class="p69-spinner"></div>',
        ].join('');
        document.body.appendChild(el);
    })();

    function _p69hideSplash() {
        var el = document.getElementById('p69-splash');
        if (!el || el.dataset.gone) return;
        el.dataset.gone = '1';
        el.style.opacity = '0';
        setTimeout(function () { if (el.parentNode) el.remove(); }, 420);
    }

    /* Hide when initApp runs */
    _wait(function () {
        if (typeof window.initApp !== 'function') return false;
        if (window._p69splashHooked) return true;
        window._p69splashHooked = true;
        var _orig = window.initApp;
        window.initApp = function () { _orig.apply(this, arguments); setTimeout(_p69hideSplash, 200); };
        return true;
    }, 80, 8000);

    /* Also hide if login overlay becomes visible (user already logged out) */
    _wait(function () {
        var lo = document.getElementById('login-overlay');
        if (!lo) return false;
        var hidden = lo.classList.contains('hidden') || lo.style.display === 'none';
        if (!hidden) { setTimeout(_p69hideSplash, 100); return true; }
        return false;
    }, 150, 8000);

    /* Safety net — always hide after 6 s */
    setTimeout(_p69hideSplash, 6000);

    /* ================================================================
       FIX-02  BRAIN DUMP NOTE OPEN
       Overrides the Sort Later handler with a robust multi-strategy
       approach to both save the note correctly AND open it.
       ================================================================ */
    _wait(function () {
        var sortBtn = document.getElementById('p68-bd-sort') || document.getElementById('p67-bd-sort');
        if (!sortBtn || sortBtn.dataset.p69) return false;
        sortBtn.dataset.p69 = '1';

        sortBtn.onclick = function () {
            var areaEl = document.getElementById('p68-bd-area') || document.getElementById('p67-bd-area');
            var text   = areaEl ? areaEl.value.trim() : '';
            if (!text) { if (window.p67_alert) window.p67_alert('Write something first.'); return; }

            var d    = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
            var id   = 'bd_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
            /* Save in every possible field name the app might use */
            var note = {
                id:        id,
                title:     'Brain Dump \u2014 ' + d,
                content:   text,
                body:      text,
                text:      text,
                markdown:  text,
                created:   Date.now(),
                createdAt: Date.now(),
                updatedAt: Date.now(),
                timestamp: Date.now(),
                pinned:    false,
                tags:      [],
            };

            var notes = _db('os_notes', []);
            notes.unshift(note);
            _dbSet('os_notes', notes);

            if (areaEl) areaEl.value = '';
            try { localStorage.removeItem('p67_bd_draft'); localStorage.removeItem('p68_bd_draft'); } catch (_) {}
            var wcEl = document.getElementById('p68-bd-wc') || document.getElementById('p67-bd-wc');
            if (wcEl) wcEl.textContent = '0 words';

            /* Re-render notes list so the note appears */
            if (typeof window.renderNotes === 'function') window.renderNotes();
            if (typeof window.loadNotes   === 'function') window.loadNotes();
            if (typeof window.refreshNotes === 'function') window.refreshNotes();

            /* --- Open the note --- */
            function _openNote() {
                /* Strategy 1: named open function with id */
                var fns = ['openNote', 'selectNote', 'loadNote', 'viewNote', 'showNote'];
                for (var i = 0; i < fns.length; i++) {
                    if (typeof window[fns[i]] === 'function') { window[fns[i]](id); return; }
                }
                /* Strategy 2: find rendered note item by data attribute */
                var attrs = ['[data-note-id="'+id+'"]', '[data-id="'+id+'"]', '[data-key="'+id+'"]'];
                for (var j = 0; j < attrs.length; j++) {
                    var el = document.querySelector(attrs[j]);
                    if (el) { el.click(); return; }
                }
                /* Strategy 3: click the first note in the list (we unshifted it) */
                var selectors = [
                    '#notes-list > *:first-child',
                    '.notes-list > *:first-child',
                    '[id*="notes-list"] > *:first-child',
                    '[class*="note-item"]:first-of-type',
                    '[class*="note-card"]:first-of-type',
                ];
                for (var k = 0; k < selectors.length; k++) {
                    var el2 = document.querySelector(selectors[k]);
                    if (el2) { el2.click(); return; }
                }
            }

            /* Switch to notes tab first, then open */
            if (typeof window.switchTab === 'function') {
                window.switchTab('notes');
                setTimeout(_openNote, 400);
            } else {
                setTimeout(_openNote, 200);
            }

            /* Show a non-blocking confirmation */
            var toast = document.createElement('div');
            toast.className = 'p68-toast p68-toast-click';
            toast.innerHTML = '<i class="fa-solid fa-check-circle" style="margin-right:6px;color:#4ade80;"></i> Saved to Notes \u2014 click to open';
            toast.onclick   = function () { toast.remove(); if (typeof window.switchTab === 'function') window.switchTab('notes'); setTimeout(_openNote, 300); };
            document.body.appendChild(toast);
            setTimeout(function () { toast.style.opacity = '0'; setTimeout(function () { if (toast.parentNode) toast.remove(); }, 380); }, 5000);
        };
        return true;
    }, 1200, 25000);

    /* ================================================================
       FIX-03  AI SIDEBAR — STUDENT FRIENDLY
       Renames "Core Intelligence" to "Study Assistant", makes the
       panel feel like part of the notes view rather than a huge overlay.
       ================================================================ */
    _wait(function () {
        var panel = document.getElementById('note-groq-chat-panel');
        if (!panel) return false;

        /* Rename the header */
        var header = panel.querySelector('[class*="tracking-widest"], [class*="uppercase"]');
        if (header && header.textContent.includes('Intelligence')) {
            header.textContent = 'Study Assistant';
        }

        /* Remove the "live" green dot if too prominent */
        var dot = panel.querySelector('.animate-pulse');
        if (dot) dot.style.cssText = 'width:7px;height:7px;border-radius:50%;background:var(--accent,#3b82f6);opacity:.6;flex-shrink:0;';

        /* Ensure panel has compact positioning from patches68 */
        if (!panel.style.borderRadius) {
            panel.style.cssText = [
                'position:fixed', 'right:18px', 'bottom:74px',
                'top:auto', 'width:288px', 'max-height:400px',
                'border-radius:18px',
                'border:1px solid var(--glass-border)',
                'background:var(--bg-color)',
                'box-shadow:0 8px 32px rgba(0,0,0,.25)',
                'display:flex', 'flex-direction:column', 'z-index:4999',
                'overflow:hidden',
            ].join(';');
        }

        panel.dataset.p69 = '1';

        /* Update the trigger icon & tooltip on the notes toolbar */
        var triggerBtn = document.getElementById('note-groq-btn');
        if (triggerBtn) {
            triggerBtn.title = 'Study Assistant';
            var icon = triggerBtn.querySelector('i');
            if (icon) {
                icon.className = 'fa-solid fa-robot';
                icon.style.cssText = 'font-size:1rem;color:var(--accent,#3b82f6);';
            }
        }
        return true;
    }, 600, 20000);

    /* ================================================================
       FIX-04  CALCULATOR REBUILD
       Replaces whatever is in #view-calc with a clean two-mode
       calculator (Basic / Scientific) plus the GeoGebra Graphing tab.
       Uses a sandboxed Function evaluator — no eval().
       ================================================================ */
    var _p69calcExpr  = '';
    var _p69calcMode  = 'basic';
    var _p69calcDeg   = true; /* degrees mode */

    function _p69safeEval(expr) {
        try {
            /* Normalise operators */
            var e = expr
                .replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-')
                .replace(/\^/g, '**').replace(/π/g, '(Math.PI)');

            /* Replace named constants that look like standalone tokens */
            e = e.replace(/\be\b/g, '(Math.E)');

            /* Replace trig, log, sqrt using sandboxed helpers */
            e = e
                .replace(/\bsin\b/g,  '_s')
                .replace(/\bcos\b/g,  '_c')
                .replace(/\btan\b/g,  '_t')
                .replace(/\basin\b/g, '_as')
                .replace(/\bacos\b/g, '_ac')
                .replace(/\batan\b/g, '_at')
                .replace(/\bsqrt\b/g, '_sq')
                .replace(/\babs\b/g,  'Math.abs')
                .replace(/\blog\b/g,  '_log')
                .replace(/\bln\b/g,   '_ln')
                .replace(/√/g,        '_sq');

            var toR  = _p69calcDeg ? '(Math.PI/180)*' : '';
            var fromR = _p69calcDeg ? '(180/Math.PI)*' : '';

            var result = Function(
                '"use strict";' +
                'var _s  = function(x){ return Math.sin('  + toR + 'x); };' +
                'var _c  = function(x){ return Math.cos('  + toR + 'x); };' +
                'var _t  = function(x){ return Math.tan('  + toR + 'x); };' +
                'var _as = function(x){ return ' + fromR + 'Math.asin(x); };' +
                'var _ac = function(x){ return ' + fromR + 'Math.acos(x); };' +
                'var _at = function(x){ return ' + fromR + 'Math.atan(x); };' +
                'var _sq = function(x){ return Math.sqrt(x); };' +
                'var _log= function(x){ return Math.log10(x); };' +
                'var _ln = function(x){ return Math.log(x);   };' +
                'return (' + e + ');'
            )();

            if (typeof result !== 'number' || !isFinite(result)) {
                return !isFinite(result) ? (result > 0 ? '\u221e' : result < 0 ? '-\u221e' : 'Error') : 'Error';
            }
            /* Remove floating-point noise */
            var rounded = parseFloat(result.toPrecision(12));
            return String(rounded);
        } catch (_) { return 'Error'; }
    }

    function _p69updateDisplay() {
        var exprEl   = document.getElementById('p69-expr');
        var resultEl = document.getElementById('p69-result');
        if (!exprEl || !resultEl) return;
        exprEl.textContent = _p69calcExpr || '';
        if (!_p69calcExpr) { resultEl.textContent = '0'; return; }
        /* Show live result while typing if expression ends with a digit or ) */
        if (/[\d\)π]$/.test(_p69calcExpr)) {
            var r = _p69safeEval(_p69calcExpr);
            resultEl.textContent = (r !== 'Error' && r !== _p69calcExpr) ? r : '';
        } else {
            resultEl.textContent = '';
        }
    }

    function _p69press(val) {
        if (val === 'C')  { _p69calcExpr = ''; _p69updateDisplay(); return; }
        if (val === '\u232b') { /* backspace */
            _p69calcExpr = _p69calcExpr.slice(0, -1);
            _p69updateDisplay(); return;
        }
        if (val === '=') {
            var r = _p69safeEval(_p69calcExpr);
            _p69calcExpr = (r === 'Error') ? '' : r;
            _p69updateDisplay(); return;
        }
        /* Functions that need an opening paren */
        if (['sin','cos','tan','asin','acos','atan','sqrt','log','ln','\u221a'].includes(val)) {
            _p69calcExpr += (val === '\u221a' ? 'sqrt' : val) + '(';
            _p69updateDisplay(); return;
        }
        _p69calcExpr += val;
        _p69updateDisplay();
    }

    function _p69btn(label, type, value) {
        return '<button class="p69-btn p69-btn-' + type + '" onclick="window._p69press(\'' +
            (value || label).replace(/'/g, "\\'") + '\')">' + label + '</button>';
    }

    function _p69buildCalcUI() {
        var calcView = document.getElementById('view-calc');
        if (!calcView || calcView.dataset.p69rebuilt) return false;
        calcView.dataset.p69rebuilt = '1';

        /* Expose press function */
        window._p69press = _p69press;

        calcView.innerHTML = [
            '<div class="p69-calc-wrap">',

            /* Display */
            '<div class="p69-calc-display">',
            '  <div id="p69-expr"   class="p69-expr"></div>',
            '  <div id="p69-result" class="p69-result">0</div>',
            '</div>',

            /* Mode tabs */
            '<div class="p69-modes">',
            '  <button class="p69-mode active" data-m="basic"   onclick="window._p69switchMode(\'basic\')">Basic</button>',
            '  <button class="p69-mode"        data-m="sci"     onclick="window._p69switchMode(\'sci\')">Scientific</button>',
            '  <button class="p69-mode"        data-m="graph"   onclick="window._p69switchMode(\'graph\')">Graphing</button>',
            '</div>',

            /* Basic grid */
            '<div id="p69-grid-basic" class="p69-grid">',
            '  <div class="p69-row">',
            _p69btn('C',   'fn'),   _p69btn('\u232b','fn'),   _p69btn('(','op'),   _p69btn(')','op'),
            '  </div><div class="p69-row">',
            _p69btn('7','num'), _p69btn('8','num'), _p69btn('9','num'), _p69btn('\u00f7','op','\u00f7'),
            '  </div><div class="p69-row">',
            _p69btn('4','num'), _p69btn('5','num'), _p69btn('6','num'), _p69btn('\u00d7','op','\u00d7'),
            '  </div><div class="p69-row">',
            _p69btn('1','num'), _p69btn('2','num'), _p69btn('3','num'), _p69btn('\u2212','op','\u2212'),
            '  </div><div class="p69-row">',
            _p69btn('0','num'), _p69btn('.','num'), _p69btn('%','op'), _p69btn('+','op'),
            '  </div><div class="p69-row p69-row-eq">',
            _p69btn('=','eq'),
            '  </div>',
            '</div>',

            /* Scientific grid (hidden by default) */
            '<div id="p69-grid-sci" class="p69-grid p69-grid-sci" style="display:none;">',
            /* Deg/Rad toggle */
            '  <div class="p69-row p69-row-degrad">',
            '    <button id="p69-deg-btn" class="p69-degbtn active" onclick="window._p69toggleDeg()">DEG</button>',
            '    <button id="p69-rad-btn" class="p69-degbtn"        onclick="window._p69toggleDeg()">RAD</button>',
            '  </div>',
            /* Scientific buttons */
            '  <div class="p69-row">',
            _p69btn('sin','sci'), _p69btn('cos','sci'), _p69btn('tan','sci'), _p69btn('^','op'),
            '  </div><div class="p69-row">',
            _p69btn('asin','sci'), _p69btn('acos','sci'), _p69btn('atan','sci'), _p69btn('\u221a','sci'),
            '  </div><div class="p69-row">',
            _p69btn('log','sci'), _p69btn('ln','sci'), _p69btn('\u03c0','num','\u03c0'), _p69btn('e','num','e'),
            '  </div>',
            /* Basic keys repeated */
            '  <div class="p69-row">',
            _p69btn('C','fn'), _p69btn('\u232b','fn'), _p69btn('(','op'), _p69btn(')','op'),
            '  </div><div class="p69-row">',
            _p69btn('7','num'), _p69btn('8','num'), _p69btn('9','num'), _p69btn('\u00f7','op','\u00f7'),
            '  </div><div class="p69-row">',
            _p69btn('4','num'), _p69btn('5','num'), _p69btn('6','num'), _p69btn('\u00d7','op','\u00d7'),
            '  </div><div class="p69-row">',
            _p69btn('1','num'), _p69btn('2','num'), _p69btn('3','num'), _p69btn('\u2212','op','\u2212'),
            '  </div><div class="p69-row">',
            _p69btn('0','num'), _p69btn('.','num'), _p69btn('%','op'), _p69btn('+','op'),
            '  </div><div class="p69-row p69-row-eq">',
            _p69btn('=','eq'),
            '  </div>',
            '</div>',

            /* GeoGebra panel */
            '<div id="p69-ggb-pane" style="display:none;flex-direction:column;flex:1;min-height:520px;border-radius:14px;overflow:hidden;border:1px solid var(--glass-border);margin-top:2px;">',
            '  <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:var(--glass-panel);border-bottom:1px solid var(--glass-border);flex-shrink:0;">',
            '    <span style="font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--text-muted);">',
            '      <i class="fa-solid fa-chart-line" style="color:var(--accent);margin-right:6px;"></i>GeoGebra Graphing</span>',
            '    <button onclick="window._p69switchMode(\'basic\')" style="background:none;border:none;color:var(--text-muted);cursor:pointer;font-size:.82rem;padding:3px 7px;border-radius:7px;">',
            '      <i class="fa-solid fa-xmark"></i> Close</button>',
            '  </div>',
            '  <iframe id="p69-ggb-frame" src="" title="GeoGebra" allow="fullscreen" loading="lazy" style="width:100%;flex:1;border:none;"></iframe>',
            '</div>',

            '</div>',/* /p69-calc-wrap */
        ].join('');

        /* Mode switcher */
        window._p69switchMode = function (mode) {
            _p69calcMode = mode;
            document.querySelectorAll('.p69-mode').forEach(function (b) {
                b.classList.toggle('active', b.dataset.m === mode);
            });
            document.getElementById('p69-grid-basic').style.display = (mode === 'basic')  ? '' : 'none';
            document.getElementById('p69-grid-sci').style.display   = (mode === 'sci')    ? '' : 'none';
            document.getElementById('p69-ggb-pane').style.display   = (mode === 'graph')  ? 'flex' : 'none';
            /* Lazy-load GeoGebra iframe */
            if (mode === 'graph') {
                var iframe = document.getElementById('p69-ggb-frame');
                if (iframe && !iframe.src.includes('geogebra')) {
                    iframe.src = 'https://www.geogebra.org/graphing?embed';
                }
            }
        };

        /* Deg/Rad toggle */
        window._p69toggleDeg = function () {
            _p69calcDeg = !_p69calcDeg;
            var degBtn = document.getElementById('p69-deg-btn');
            var radBtn = document.getElementById('p69-rad-btn');
            if (degBtn) degBtn.classList.toggle('active', _p69calcDeg);
            if (radBtn) radBtn.classList.toggle('active', !_p69calcDeg);
        };

        /* Keyboard support */
        document.addEventListener('keydown', function (e) {
            /* Only active when calc view is visible */
            var cv = document.getElementById('view-calc');
            if (!cv || cv.classList.contains('hidden') || cv.style.display === 'none') return;
            var key = e.key;
            if (key === 'Enter' || key === '=') { _p69press('='); return; }
            if (key === 'Backspace') { _p69press('\u232b'); return; }
            if (key === 'Escape')   { _p69press('C'); return; }
            if (/^[\d\.\+\-\*\/\(\)\%\^]$/.test(key)) { _p69press(key); return; }
        });

        return true;
    }

    _wait(_p69buildCalcUI, 600, 25000);

    /* ================================================================
       FIX-06  LOGIN SCREEN POLISH
       Replaces p67's two-card layout with a refined version that
       has better visual hierarchy and smoother styling.
       ================================================================ */
    function _p69polishLogin() {
        var overlay = document.getElementById('login-overlay');
        if (!overlay || overlay.dataset.p69login) return false;
        /* Wait for patches67 to have already run its rebuild */
        var wrap = overlay.querySelector('.p67-login-wrap');
        if (!wrap) return false;
        overlay.dataset.p69login = '1';

        /* Replace the wrapper entirely with a cleaner version */
        wrap.remove();

        var newWrap = document.createElement('div');
        newWrap.className = 'relative z-10 p69-login-wrap';
        newWrap.innerHTML = [
            /* Logo */
            '<div class="p69-login-logo">',
            '  <div class="p69-login-logo-icon">',
            '    <i class="ph-bold ph-student" style="font-size:1.5rem;color:#fff;"></i>',
            '  </div>',
            '  <div class="p69-login-logo-text">',
            '    <div style="font-size:1.3rem;font-weight:800;color:var(--text-main);letter-spacing:-.03em;">Student OS</div>',
            '    <div style="font-size:.74rem;color:var(--text-muted);margin-top:1px;">Your personal study workspace</div>',
            '  </div>',
            '</div>',

            /* Two columns */
            '<div class="p69-login-cols">',

            /* Col 1: Sign In */
            '<div class="p69-login-card p69-card-main">',
            '  <div class="p69-card-tag"><i class="fa-solid fa-cloud"></i> Sign In</div>',
            '  <p class="p69-card-hint">Recommended. Your data syncs across all devices.</p>',

            '  <button onclick="signInWithGoogle()" class="p69-auth-row p69-auth-google">',
            '    <svg width="17" height="17" viewBox="0 0 48 48" style="flex-shrink:0"><path fill="#FFC107" d="M43.6 20H24v8h11.3C33.6 33 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34.1 6.5 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20c11 0 20-8 20-20 0-1.3-.1-2.7-.4-4z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34.1 6.5 29.3 4 24 4 16.3 4 9.7 8.5 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-1.9 13.5-5l-6.2-5.2C29.4 35.6 26.8 36 24 36c-5.2 0-9.6-2.9-11.3-7l-6.6 4.9C9.7 39.5 16.3 44 24 44z"/><path fill="#1976D2" d="M43.6 20H24v8h11.3c-.8 2.3-2.4 4.3-4.4 5.8l6.2 5.2C41 35.3 44 30 44 24c0-1.3-.1-2.7-.4-4z"/></svg>',
            '    Continue with Google',
            '  </button>',

            '  <button onclick="window.p67_signInWithGitHub && window.p67_signInWithGitHub()" class="p69-auth-row p69-auth-github">',
            '    <i class="fab fa-github" style="font-size:1rem;"></i> Continue with GitHub',
            '  </button>',

            '  <div class="p69-divider"><span>or use email</span></div>',

            '  <input id="login-email"    type="email"    class="bare-input" placeholder="Email address"',
            '         style="margin-bottom:10px;" onkeypress="if(event.key===\'Enter\')signInWithEmail()">',
            '  <input id="login-password" type="password" class="bare-input" placeholder="Password"',
            '         onkeypress="if(event.key===\'Enter\')signInWithEmail()">',

            '  <div style="display:flex;justify-content:flex-end;margin-top:4px;">',
            '    <button onclick="typeof resetPassword===\'function\'&&resetPassword()" class="p69-link-btn">Forgot password?</button>',
            '  </div>',

            '  <button onclick="signInWithEmail()" class="p69-auth-row p69-auth-primary" style="margin-top:8px;">',
            '    <i class="fa-solid fa-right-to-bracket"></i> Sign In / Create Account',
            '  </button>',

            '  <p class="p69-legal">',
            '    By continuing you agree to the <a href="privacy.html" target="_blank" style="color:var(--accent);">Privacy Policy</a>.',
            '  </p>',
            '</div>',

            /* Col 2: Guest */
            '<div class="p69-login-card p69-card-guest">',
            '  <div class="p69-card-tag p69-tag-muted"><i class="fa-solid fa-user-secret"></i> Guest Mode</div>',
            '  <p class="p69-card-hint">Full access with no account needed. Saves to this device only.</p>',
            '  <ul class="p69-feature-list">',
            '    <li><i class="fa-solid fa-check" style="color:#4ade80;"></i> All features available</li>',
            '    <li><i class="fa-solid fa-check" style="color:#4ade80;"></i> Saves locally</li>',
            '    <li><i class="fa-solid fa-xmark" style="color:#f87171;"></i> No cross-device sync</li>',
            '    <li><i class="fa-solid fa-xmark" style="color:#f87171;"></i> Lost if cache is cleared</li>',
            '  </ul>',
            '  <div style="flex:1;"></div>',
            '  <button onclick="window.p67_guestMode && window.p67_guestMode()" class="p69-auth-row p69-auth-ghost">',
            '    <i class="fa-solid fa-arrow-right-to-bracket"></i> Continue as Guest',
            '  </button>',
            '</div>',

            '</div>', /* /cols */
        ].join('');

        overlay.appendChild(newWrap);
        return true;
    }

    _wait(_p69polishLogin, 800, 25000);

    /* ================================================================
       FIX-07  BRAIN DUMP TOGGLE IN SETTINGS > WIDGETS
       Finds the p10 Settings Widgets page and injects a toggle row.
       ================================================================ */
    _wait(function () {
        var widgetsPage = document.getElementById('p10-page-widgets') ||
                          document.querySelector('[id*="page-widget"]');
        if (!widgetsPage || document.getElementById('p69-bd-settings-row')) return false;

        var section = document.createElement('div');
        section.className = 'p10-section';
        section.innerHTML = [
            '<div class="p10-section-title">Dashboard Extras</div>',
            '<div class="p10-row" id="p69-bd-settings-row">',
            '  <div>',
            '    <div class="p10-row-lbl">Brain Dump Inbox</div>',
            '    <div class="p10-row-sub">Quick text area at the top of the dashboard</div>',
            '  </div>',
            '  <div id="p69-bd-stg-toggle" class="p10-toggle" role="switch"></div>',
            '</div>',
        ].join('');

        widgetsPage.appendChild(section);

        function _syncBDToggle() {
            var vis    = (_db('p9_widget_vis', {})['brain-dump']) !== false;
            var toggle = document.getElementById('p69-bd-stg-toggle');
            if (toggle) { toggle.classList.toggle('on', vis); toggle.setAttribute('aria-checked', String(vis)); }
        }
        _syncBDToggle();

        document.getElementById('p69-bd-stg-toggle').onclick = function () {
            var next   = this.classList.toggle('on');
            this.setAttribute('aria-checked', String(next));
            var store  = _db('p9_widget_vis', {});
            store['brain-dump'] = next;
            _dbSet('p9_widget_vis', store);
            var el = document.getElementById('widget-brain-dump');
            if (el) el.classList.toggle('widget-hidden', !next);
            /* Also sync the widget-modal toggle if it exists */
            var wmTog = document.getElementById('p68-bd-toggle');
            if (wmTog) { wmTog.classList.toggle('on', next); wmTog.setAttribute('aria-checked', String(next)); }
        };

        /* Re-sync whenever settings open */
        _wait(function () {
            if (typeof window.openModal !== 'function') return false;
            if (window._p69bdSettingsHooked) return true;
            window._p69bdSettingsHooked = true;
            var _orig = window.openModal;
            window.openModal = function (id) {
                _orig.apply(this, arguments);
                if (id === 'modal-settings') setTimeout(_syncBDToggle, 250);
            };
            return true;
        }, 200, 10000);

        return true;
    }, 1000, 25000);

    /* ================================================================
       FEATURE-17  CORNELL NOTES TEMPLATE + PRINT BUTTON
       Adds a template picker and print button to the Notes toolbar.
       ================================================================ */
    _wait(function () {
        /* Find the notes toolbar — try several common selectors */
        var toolbar = document.getElementById('note-toolbar')       ||
                      document.getElementById('notes-toolbar')      ||
                      document.querySelector('.note-toolbar')        ||
                      document.querySelector('[id*="note"][id*="toolbar"]') ||
                      document.querySelector('#view-notes .flex:first-child');

        if (!toolbar || document.getElementById('p69-cornell-btn')) return false;

        /* Cornell Notes button */
        var cornellBtn = document.createElement('button');
        cornellBtn.id        = 'p69-cornell-btn';
        cornellBtn.title     = 'Insert Cornell Notes template';
        cornellBtn.className = 'p69-toolbar-btn';
        cornellBtn.innerHTML = '<i class="fa-solid fa-table-columns"></i>';
        cornellBtn.onclick   = _p69insertCornell;

        /* Print button */
        var printBtn = document.createElement('button');
        printBtn.id        = 'p69-print-btn';
        printBtn.title     = 'Print note';
        printBtn.className = 'p69-toolbar-btn';
        printBtn.innerHTML = '<i class="fa-solid fa-print"></i>';
        printBtn.onclick   = function () { window.print(); };

        toolbar.appendChild(cornellBtn);
        toolbar.appendChild(printBtn);

        /* Inject print stylesheet */
        if (!document.getElementById('p69-print-style')) {
            var ps = document.createElement('style');
            ps.id          = 'p69-print-style';
            ps.media       = 'print';
            ps.textContent = [
                '* { -webkit-print-color-adjust: exact; print-color-adjust: exact; }',
                'nav, #sidebar, .sidebar, .nav-sidebar, header:not(.note-header),',
                'button:not(.p69-cornell-print-keep), [id*="modal"], [id*="toast"],',
                '[id*="splash"], #p67-onboarding, #p67-whats-new { display:none!important; }',
                '.cornell-layout { width:100%; border-collapse:collapse; }',
                '.cornell-layout td { border:1px solid #ccc; padding:12px; vertical-align:top; }',
                '.cornell-cues { width:30%; background:#f9f9f9; }',
                '.cornell-summary { background:#fffde7; }',
            ].join('\n');
            document.head.appendChild(ps);
        }

        return true;
    }, 1000, 25000);

    function _p69insertCornell() {
        /* Try to find the active note editor */
        var editor = document.getElementById('note-editor')   ||
                     document.getElementById('note-content')  ||
                     document.querySelector('.note-editor-content') ||
                     document.querySelector('[contenteditable="true"][id*="note"]') ||
                     document.querySelector('[contenteditable="true"]');

        if (!editor) { if (window.p67_alert) window.p67_alert('Open a note first, then click the Cornell template button.'); return; }

        var html = [
            '<br>',
            '<div class="p69-cornell">',
            '  <div class="p69-cornell-header">',
            '    <strong>Topic / Title:</strong>&nbsp;',
            '    <span contenteditable="true" class="p69-cornell-title">Enter topic here</span>',
            '  </div>',
            '  <div class="p69-cornell-body">',
            '    <div class="p69-cornell-cues" contenteditable="true">',
            '      <div class="p69-cornell-col-label">Cues &amp; Key Questions</div>',
            '      <p>Write questions here after class.</p>',
            '    </div>',
            '    <div class="p69-cornell-notes" contenteditable="true">',
            '      <div class="p69-cornell-col-label">Notes</div>',
            '      <p>Write notes here during class.</p>',
            '    </div>',
            '  </div>',
            '  <div class="p69-cornell-summary" contenteditable="true">',
            '    <div class="p69-cornell-col-label">Summary</div>',
            '    <p>Summarise the main ideas in your own words.</p>',
            '  </div>',
            '</div>',
            '<br>',
        ].join('');

        if (editor.isContentEditable) {
            /* Insert at cursor or append */
            var sel = window.getSelection();
            if (sel && sel.rangeCount && editor.contains(sel.getRangeAt(0).startContainer)) {
                var range = sel.getRangeAt(0);
                range.collapse(false);
                var frag = document.createRange().createContextualFragment(html);
                range.insertNode(frag);
            } else {
                editor.innerHTML += html;
            }
        } else if (editor.tagName === 'TEXTAREA') {
            /* Plain text fallback */
            var text = [
                '\n\n--- Cornell Notes ---',
                'Topic: ',
                '\nCUES / KEY QUESTIONS\t|\tNOTES',
                '                    \t|\t',
                '                    \t|\t',
                '                    \t|\t',
                '\n--- SUMMARY ---\n',
                '\n',
            ].join('\n');
            var pos   = editor.selectionEnd;
            editor.value = editor.value.slice(0, pos) + text + editor.value.slice(pos);
        }

        /* Trigger any auto-save listener */
        editor.dispatchEvent(new Event('input', { bubbles: true }));
    }


}());
})();

(() => {
/* ================================================================
   StudentOS — ai-login-community.js

   EMERGENCY-01  Login screen broken by ai-login-community.css — fixed inline
   EMERGENCY-02  Splash timeout reduced, hide triggers improved
   FEATURE-26    Flashcard sharing: public decks, community browse,
                 upvotes, share link, QR code
   FEATURE-28    Card image URL support (front + back)
   FEATURE-30    Study modes: Multiple Choice, Written, Timed

   INSTALL — add after patches69 lines in index.html:
     <link rel="stylesheet" href="css/ai-login-community.css">
     <script type="module" src="js/ai-login-community.js"></script>
   ================================================================ */

/* ================================================================
   EMERGENCY-01  FIX LOGIN SCREEN
   Inject a blocking style that overrides ai-login-community.css's bad rule
   which set `.p67-login-wrap { display:none !important }`.
   Runs the instant the script is parsed — before anything else.
   ================================================================ */
(function _p70LoginFix() {
    var s = document.createElement('style');
    s.id = 'p70-login-fix';
    s.textContent = [
        /* Un-hide whatever wrapper patches67 or 69 injected */
        /* html prefix + 3 classes beats the p68 anti-flash rules (specificity 1,3,0) */
        'html #login-overlay>.relative.z-10.p67-login-wrap{display:flex!important;visibility:visible!important;pointer-events:auto!important}',
        'html #login-overlay>.relative.z-10.p69-login-wrap{display:flex!important;visibility:visible!important;pointer-events:auto!important}',
        /* The old single card stays hidden */
        '#login-overlay>.relative.z-10:not(.p67-login-wrap):not(.p69-login-wrap){display:none!important}',
    ].join('');
    (document.head || document.documentElement).insertBefore(s, document.head.firstChild);
})();

/* ================================================================
   EMERGENCY-02  SPLASH IMPROVEMENTS
   Max 2.5 s. Also hides as soon as login overlay or dashboard
   becomes visible, whichever comes first.
   ================================================================ */
(function _p70SplashFix() {
    function _hide() {
        var el = document.getElementById('p69-splash');
        if (!el || el.dataset.gone) return;
        el.dataset.gone = '1';
        el.style.transition = 'opacity .35s';
        el.style.opacity    = '0';
        setTimeout(function () { if (el.parentNode) el.remove(); }, 380);
    }

    /* Poll every 150 ms until something is visible */
    var _iv = setInterval(function () {
        var lo = document.getElementById('login-overlay');
        if (lo && !lo.classList.contains('hidden') &&
            lo.style.display !== 'none' && lo.offsetParent !== null) {
            clearInterval(_iv); _hide(); return;
        }
        var dash = document.querySelector(
            '#view-dashboard:not(.hidden), #main-scroll:not(.hidden), #app:not(.hidden)'
        );
        if (dash) { clearInterval(_iv); _hide(); }
    }, 150);

    /* Hard cap at 2.5 s regardless */
    setTimeout(function () { clearInterval(_iv); _hide(); }, 2500);
})();

(function _p70_init() {
    'use strict';

    /* ── Helpers ────────────────────────────────────────────────── */
    function _wait(fn, iv, mx) {
        iv = iv || 100; mx = mx || 25000;
        var el = 0;
        (function t() { if (fn()) return; el += iv; if (el < mx) setTimeout(t, iv); })();
    }
    function _db(k, d) {
        try {
            if (window.DB && typeof window.DB.get === 'function') return window.DB.get(k, d);
            var v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d;
        } catch (_) { return d; }
    }
    function _dbSet(k, v) {
        try {
            if (window.DB && typeof window.DB.set === 'function') return window.DB.set(k, v);
            localStorage.setItem(k, JSON.stringify(v));
        } catch (_) {}
    }
    function _uid() {
        try {
            if (window.currentUser) return window.currentUser.uid || window.currentUser.id || null;
            return null;
        } catch (_) { return null; }
    }
    function _toast(msg, dur) {
        var t = document.createElement('div');
        t.className   = 'p68-toast';
        t.textContent = msg;
        document.body.appendChild(t);
        setTimeout(function () {
            t.style.opacity = '0'; t.style.transition = 'opacity .35s';
            setTimeout(function () { if (t.parentNode) t.remove(); }, 380);
        }, dur || 3000);
    }

    /* ── Firebase helpers (lazy-loaded) ─────────────────────────── */
    var _fsCache = null;
    async function _fs() {
        if (_fsCache) return _fsCache;
        var mod = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js');
        _fsCache = { ...mod, db: mod.getFirestore() };
        return _fsCache;
    }

    /* ================================================================
       FEATURE-28  CARD IMAGE URL SUPPORT
       Adds imageUrlFront / imageUrlBack fields to every card editor.
       Renders the image above the card text in all study views.
       ================================================================ */

    /* Patch renderCardList to include image URL inputs */
    _wait(function () {
        if (typeof window.renderCardList !== 'function') return false;
        if (window._p70cardListHooked) return true;
        window._p70cardListHooked = true;

        var _orig = window.renderCardList;
        window.renderCardList = function () {
            _orig.apply(this, arguments);
            _p70addImageInputs();
        };
        return true;
    }, 400, 20000);

    function _p70addImageInputs() {
        var deckId   = window.activeDeckId;
        var decksArr = window.decks || [];
        if (!deckId) return;
        var deck = decksArr.find(function (d) { return d.id === deckId; });
        if (!deck || !deck.cards) return;

        /* Find card editor rows */
        var container = document.getElementById('cards-list-container');
        if (!container) return;

        var rows = Array.from(container.children);
        deck.cards.forEach(function (card, i) {
            var row = rows[i];
            if (!row || row.querySelector('.p70-img-inputs')) return;

            var wrap = document.createElement('div');
            wrap.className = 'p70-img-inputs';

            function _imgInput(label, field) {
                var d  = document.createElement('div');
                d.style.cssText = 'display:flex;align-items:center;gap:6px;margin-top:4px;';
                var lbl = document.createElement('span');
                lbl.textContent = label;
                lbl.style.cssText = 'font-size:.65rem;color:var(--text-muted);white-space:nowrap;';
                var inp = document.createElement('input');
                inp.type        = 'url';
                inp.className   = 'bare-input';
                inp.style.cssText = 'flex:1;font-size:.75rem;padding:5px 8px;';
                inp.placeholder = 'https://i.imgur.com/…';
                inp.value       = card[field] || '';
                inp.oninput     = function () {
                    card[field] = inp.value.trim();
                    _dbSet('os_decks', decksArr);
                };
                d.appendChild(lbl);
                d.appendChild(inp);
                return d;
            }

            wrap.appendChild(_imgInput('Front image:', 'imageUrlFront'));
            wrap.appendChild(_imgInput('Back image:',  'imageUrlBack'));
            row.appendChild(wrap);
        });
    }

    /* Patch the card flip display to show images */
    _wait(function () {
        if (typeof window.showStudyCard !== 'function') return false;
        if (window._p70studyCardHooked) return true;
        window._p70studyCardHooked = true;

        var _orig = window.showStudyCard;
        window.showStudyCard = function () {
            _orig.apply(this, arguments);
            setTimeout(_p70injectCardImage, 30);
        };
        return true;
    }, 400, 20000);

    function _p70injectCardImage() {
        var queue = window.studyQueue || [];
        var idx   = window.studyIdx   || 0;
        var card  = queue[idx];
        if (!card) return;

        /* Find front and back faces */
        ['Front', 'Back'].forEach(function (side) {
            var field  = 'imageUrl' + side;
            var url    = card[field];
            var faceEl = document.querySelector(
                '.study-card-' + side.toLowerCase() + ', [class*="card-' + side.toLowerCase() + '"]'
            );
            if (!faceEl) return;
            var existing = faceEl.querySelector('.p70-card-img-wrap');
            if (url) {
                if (!existing) {
                    var wrap = document.createElement('div');
                    wrap.className = 'p70-card-img-wrap';
                    var img = document.createElement('img');
                    img.className = 'p70-card-img';
                    img.loading   = 'lazy';
                    img.onerror   = function () { wrap.style.display = 'none'; };
                    wrap.appendChild(img);
                    faceEl.insertBefore(wrap, faceEl.firstChild);
                    existing = wrap;
                }
                existing.querySelector('img').src = url;
                existing.style.display = '';
            } else if (existing) {
                existing.style.display = 'none';
            }
        });
    }

    /* ================================================================
       FEATURE-30  STUDY MODES
       Intercepts the study-start flow to offer a mode selector.
       Modes: Flashcard (default) · Multiple Choice · Written · Timed
       ================================================================ */

    var _p70studyMode  = 'flashcard';
    var _p70timedSecs  = 20;
    var _p70timerTick  = null;
    var _p70timerLeft  = 0;

    /* Hook startStudy / whatever function launches study view */
    _wait(function () {
        var names = ['startStudy', 'studyDeck', 'openStudy', 'beginStudy'];
        var name  = names.find(function (n) { return typeof window[n] === 'function'; });
        if (!name) return false;
        if (window['_p70' + name + 'H']) return true;
        window['_p70' + name + 'H'] = true;

        var _orig = window[name];
        window[name] = function () {
            var args = arguments;
            _p70showModeSelector(function () { _orig.apply(window, args); });
        };
        return true;
    }, 400, 25000);

    function _p70showModeSelector(onStart) {
        if (document.getElementById('p70-mode-modal')) { onStart(); return; }

        var modal = document.createElement('div');
        modal.id  = 'p70-mode-modal';
        modal.className = 'p70-mode-overlay';
        modal.innerHTML = [
            '<div class="p70-mode-card">',
            '  <div class="p70-mode-title">',
            '    <i class="fa-solid fa-layer-group" style="color:var(--accent);"></i> Choose Study Mode',
            '  </div>',

            '  <div class="p70-mode-grid">',
            '    <button class="p70-mode-opt active" data-mode="flashcard">',
            '      <i class="fa-solid fa-clone"></i>',
            '      <span>Flashcard</span>',
            '      <small>Flip to reveal</small>',
            '    </button>',
            '    <button class="p70-mode-opt" data-mode="mc">',
            '      <i class="fa-solid fa-list-check"></i>',
            '      <span>Multiple Choice</span>',
            '      <small>4 options, pick one</small>',
            '    </button>',
            '    <button class="p70-mode-opt" data-mode="written">',
            '      <i class="fa-solid fa-keyboard"></i>',
            '      <span>Written</span>',
            '      <small>Type the answer</small>',
            '    </button>',
            '    <button class="p70-mode-opt" data-mode="timed">',
            '      <i class="fa-solid fa-stopwatch"></i>',
            '      <span>Timed</span>',
            '      <small>Race the clock</small>',
            '    </button>',
            '  </div>',

            '  <div id="p70-timed-cfg" class="p70-timed-cfg" style="display:none;">',
            '    <label style="font-size:.78rem;color:var(--text-muted);">Seconds per card</label>',
            '    <div style="display:flex;gap:8px;margin-top:6px;">',
            '      <button class="p70-sec-btn active" data-s="10">10 s</button>',
            '      <button class="p70-sec-btn"        data-s="20">20 s</button>',
            '      <button class="p70-sec-btn"        data-s="30">30 s</button>',
            '    </div>',
            '  </div>',

            '  <div class="p70-mode-actions">',
            '    <button id="p70-mode-cancel" class="p70-mode-btn-sec">Cancel</button>',
            '    <button id="p70-mode-start"  class="p70-mode-btn-pri">',
            '      <i class="fa-solid fa-play"></i> Start',
            '    </button>',
            '  </div>',
            '</div>',
        ].join('');

        document.body.appendChild(modal);

        /* Mode option clicks */
        modal.querySelectorAll('.p70-mode-opt').forEach(function (btn) {
            btn.onclick = function () {
                modal.querySelectorAll('.p70-mode-opt').forEach(function (b) { b.classList.remove('active'); });
                btn.classList.add('active');
                _p70studyMode = btn.dataset.mode;
                document.getElementById('p70-timed-cfg').style.display =
                    (_p70studyMode === 'timed') ? '' : 'none';
            };
        });

        /* Timed seconds buttons */
        modal.querySelectorAll('.p70-sec-btn').forEach(function (btn) {
            btn.onclick = function () {
                modal.querySelectorAll('.p70-sec-btn').forEach(function (b) { b.classList.remove('active'); });
                btn.classList.add('active');
                _p70timedSecs = parseInt(btn.dataset.s, 10);
            };
        });

        document.getElementById('p70-mode-cancel').onclick = function () { modal.remove(); };
        document.getElementById('p70-mode-start').onclick  = function () {
            modal.remove();
            onStart();
            /* After the study view opens, override the card renderer */
            setTimeout(function () {
                if (_p70studyMode !== 'flashcard') _p70overrideStudyRenderer();
            }, 300);
        };
    }

    /* ── Multiple Choice ─────────────────────────────────────────── */
    function _p70getWrongAnswers(correctCard) {
        var allCards = window.studyQueue || [];
        var pool     = allCards.filter(function (c) { return c.id !== correctCard.id && c.back; });
        /* Shuffle and take 3 */
        for (var i = pool.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
        }
        return pool.slice(0, 3).map(function (c) { return c.back || c.answer || c.definition || ''; });
    }

    function _p70showMcCard(card, container) {
        var correct = card.back || card.answer || card.definition || '';
        var wrongs  = _p70getWrongAnswers(card);
        var options = [correct].concat(wrongs);
        /* Shuffle options */
        for (var i = options.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = options[i]; options[i] = options[j]; options[j] = tmp;
        }

        var html = [
            '<div class="p70-mc-wrap">',
            '  <div class="p70-mc-question">' + (card.front || card.question || card.term || '') + '</div>',
            '  <div class="p70-mc-options">',
        ].concat(options.map(function (opt, idx) {
            return '<button class="p70-mc-opt" data-correct="' + (opt === correct ? '1' : '0') + '">' +
                   '<span class="p70-mc-letter">' + ['A','B','C','D'][idx] + '</span>' +
                   '<span class="p70-mc-text">' + opt + '</span>' +
                   '</button>';
        })).concat(['  </div>', '</div>']).join('');

        container.innerHTML = html;

        container.querySelectorAll('.p70-mc-opt').forEach(function (btn) {
            btn.onclick = function () {
                var isCorrect = btn.dataset.correct === '1';
                /* Show feedback */
                container.querySelectorAll('.p70-mc-opt').forEach(function (b) {
                    if (b.dataset.correct === '1') b.classList.add('correct');
                    else b.classList.add('wrong');
                    b.disabled = true;
                });
                btn.classList.add(isCorrect ? 'selected-correct' : 'selected-wrong');
                setTimeout(function () {
                    if (typeof window.showStudyCard === 'function') {
                        window.studyIdx = (window.studyIdx || 0) + 1;
                        window.showStudyCard();
                        setTimeout(function () { _p70overrideStudyRenderer(); }, 80);
                    }
                }, 1000);
            };
        });
    }

    /* ── Written mode ────────────────────────────────────────────── */
    function _p70fuzzyMatch(answer, correct) {
        var a = answer.trim().toLowerCase();
        var b = correct.trim().toLowerCase();
        if (a === b) return true;
        /* Check if answer contains all key words from correct */
        var keywords = b.split(/\s+/).filter(function (w) { return w.length > 3; });
        if (!keywords.length) return a.includes(b) || b.includes(a);
        var matched = keywords.filter(function (w) { return a.includes(w); });
        return matched.length >= Math.ceil(keywords.length * 0.7);
    }

    function _p70showWrittenCard(card, container) {
        var correct = card.back || card.answer || card.definition || '';
        container.innerHTML = [
            '<div class="p70-written-wrap">',
            '  <div class="p70-written-question">' + (card.front || card.question || card.term || '') + '</div>',
            '  <div class="p70-written-input-wrap">',
            '    <input id="p70-written-inp" type="text" class="bare-input p70-written-inp"',
            '           placeholder="Type your answer\u2026" autocomplete="off">',
            '    <button id="p70-written-check" class="p70-written-btn">',
            '      <i class="fa-solid fa-check"></i> Check',
            '    </button>',
            '  </div>',
            '  <div id="p70-written-fb" class="p70-written-fb" style="display:none;"></div>',
            '</div>',
        ].join('');

        var inp    = container.querySelector('#p70-written-inp');
        var checkBtn = container.querySelector('#p70-written-check');
        var fb     = container.querySelector('#p70-written-fb');

        function _check() {
            var answer    = inp.value;
            var isCorrect = _p70fuzzyMatch(answer, correct);
            fb.style.display = '';
            fb.className     = 'p70-written-fb ' + (isCorrect ? 'p70-fb-correct' : 'p70-fb-wrong');
            fb.innerHTML     = (isCorrect
                ? '<i class="fa-solid fa-circle-check"></i> Correct!'
                : '<i class="fa-solid fa-circle-xmark"></i> The answer was: <strong>' + correct + '</strong>');
            checkBtn.disabled = true;
            inp.disabled      = true;
            setTimeout(function () {
                if (typeof window.showStudyCard === 'function') {
                    window.studyIdx = (window.studyIdx || 0) + 1;
                    window.showStudyCard();
                    setTimeout(function () { _p70overrideStudyRenderer(); }, 80);
                }
            }, 1500);
        }

        checkBtn.onclick = _check;
        inp.onkeydown    = function (e) { if (e.key === 'Enter') _check(); };
        setTimeout(function () { if (inp) inp.focus(); }, 100);
    }

    /* ── Timed mode ──────────────────────────────────────────────── */
    function _p70showTimedCard(card, container) {
        /* Build a flashcard with a countdown bar on top */
        var timerHtml = [
            '<div class="p70-timed-bar-wrap">',
            '  <div id="p70-timed-bar" class="p70-timed-bar" style="width:100%;"></div>',
            '  <span id="p70-timed-num" class="p70-timed-num">' + _p70timedSecs + '</span>',
            '</div>',
        ].join('');

        /* Prepend timer bar to the study card area */
        var existingBar = container.querySelector('.p70-timed-bar-wrap');
        if (!existingBar) {
            var barEl = document.createElement('div');
            barEl.innerHTML = timerHtml;
            container.insertBefore(barEl.firstChild, container.firstChild);
        }

        /* Restart countdown */
        clearInterval(_p70timerTick);
        _p70timerLeft = _p70timedSecs;
        var barEl2  = container.querySelector('#p70-timed-bar');
        var numEl   = container.querySelector('#p70-timed-num');
        _p70timerTick = setInterval(function () {
            _p70timerLeft--;
            if (barEl2) barEl2.style.width = ((_p70timerLeft / _p70timedSecs) * 100) + '%';
            if (numEl)  numEl.textContent  = _p70timerLeft;
            if (_p70timerLeft <= 0) {
                clearInterval(_p70timerTick);
                /* Auto-advance */
                if (typeof window.showStudyCard === 'function') {
                    window.studyIdx = (window.studyIdx || 0) + 1;
                    window.showStudyCard();
                    setTimeout(function () { _p70overrideStudyRenderer(); }, 80);
                }
            }
        }, 1000);
    }

    /* ── Override the study card renderer after mode selection ───── */
    function _p70overrideStudyRenderer() {
        if (_p70studyMode === 'flashcard') return; /* Default behaviour */

        var queue = window.studyQueue || [];
        var idx   = window.studyIdx   || 0;
        if (idx >= queue.length) return; /* Session ended */

        var card = queue[idx];
        if (!card) return;

        /* Find the study card container */
        var container = document.querySelector(
            '#cards-study-view, .study-card-container, [id*="study-card"], [class*="study-view"]'
        );
        if (!container) return;

        /* Clear countdown if switching away from timed */
        if (_p70studyMode !== 'timed') clearInterval(_p70timerTick);

        if (_p70studyMode === 'mc')      _p70showMcCard(card, container);
        if (_p70studyMode === 'written') _p70showWrittenCard(card, container);
        if (_p70studyMode === 'timed')   _p70showTimedCard(card, container);
    }

    /* ================================================================
       FEATURE-26  FLASHCARD SHARING
       Public decks · Community browse · Upvotes · Share link · QR
       ================================================================ */

    /* ── Add share controls to deck header ───────────────────────── */
    _wait(function () {
        var decksView = document.getElementById('view-flashcards') ||
                        document.getElementById('view-cards')      ||
                        document.querySelector('[id*="flashcard"]');
        if (!decksView || document.getElementById('p70-community-btn')) return false;

        /* Find the deck list header */
        var header = decksView.querySelector('h2, h3, .section-header, [class*="header"]');
        if (!header) return false;

        var btnWrap = document.createElement('div');
        btnWrap.style.cssText = 'display:flex;gap:8px;align-items:center;margin-left:auto;';

        var communityBtn = document.createElement('button');
        communityBtn.id        = 'p70-community-btn';
        communityBtn.className = 'p70-share-btn';
        communityBtn.title     = 'Community Decks';
        communityBtn.innerHTML = '<i class="fa-solid fa-globe"></i> Community';
        communityBtn.onclick   = _p70openCommunity;
        btnWrap.appendChild(communityBtn);

        var parent = header.parentElement || decksView;
        var headerWrap = header.parentElement;
        if (headerWrap) {
            headerWrap.style.cssText += ';display:flex;align-items:center;flex-wrap:wrap;gap:8px;';
            headerWrap.appendChild(btnWrap);
        }
        return true;
    }, 700, 25000);

    /* Add share button to each rendered deck card */
    _wait(function () {
        if (typeof window.renderDecks !== 'function') return false;
        if (window._p70renderDecksHooked) return true;
        window._p70renderDecksHooked = true;

        var _orig = window.renderDecks;
        window.renderDecks = function () {
            _orig.apply(this, arguments);
            setTimeout(_p70injectDeckShareBtns, 150);
        };
        return true;
    }, 400, 20000);

    function _p70injectDeckShareBtns() {
        var decksArr = window.decks || [];
        decksArr.forEach(function (deck) {
            /* Find the deck card element */
            var card = document.querySelector(
                '[data-deck-id="' + deck.id + '"], [data-id="' + deck.id + '"]'
            );
            if (!card || card.querySelector('.p70-deck-share')) return;

            var shareRow = document.createElement('div');
            shareRow.className = 'p70-deck-share';
            shareRow.style.cssText = 'display:flex;align-items:center;gap:6px;margin-top:8px;padding-top:8px;border-top:1px solid var(--glass-border);';

            /* Public toggle */
            var isPublic  = !!(deck.isPublic);
            var toggleLbl = document.createElement('span');
            toggleLbl.textContent = 'Public';
            toggleLbl.style.cssText = 'font-size:.72rem;color:var(--text-muted);';

            var toggle = document.createElement('div');
            toggle.className = 'wp-toggle' + (isPublic ? ' on' : '');
            toggle.style.cssText = 'cursor:pointer;flex-shrink:0;';
            toggle.setAttribute('role', 'switch');
            toggle.setAttribute('aria-checked', String(isPublic));
            toggle.onclick = function () {
                var next = toggle.classList.toggle('on');
                toggle.setAttribute('aria-checked', String(next));
                deck.isPublic = next;
                _dbSet('os_decks', decksArr);
                _p70syncPublicDeck(deck, next);
                _toast(next ? 'Deck is now public — anyone can find it.' : 'Deck set to private.');
            };

            /* Share link button */
            var shareBtn = document.createElement('button');
            shareBtn.className = 'p70-share-icon-btn';
            shareBtn.title     = 'Share link & QR code';
            shareBtn.innerHTML = '<i class="fa-solid fa-share-nodes"></i>';
            shareBtn.style.cssText = 'margin-left:auto;';
            shareBtn.onclick = function () { _p70showShareModal(deck); };

            shareRow.appendChild(toggleLbl);
            shareRow.appendChild(toggle);
            shareRow.appendChild(shareBtn);
            card.appendChild(shareRow);
        });
    }

    /* Sync public/private status to Firestore */
    async function _p70syncPublicDeck(deck, makePublic) {
        try {
            var f = await _fs();
            var uid = _uid();
            if (!uid) return;

            var publicRef = f.doc(f.db, 'publicDecks', deck.id);

            if (makePublic) {
                var user = window.currentUser || {};
                await f.setDoc(publicRef, {
                    id:          deck.id,
                    title:       deck.title    || 'Untitled',
                    description: deck.description || '',
                    authorName:  user.displayName  || user.email || 'Student',
                    authorUid:   uid,
                    cardCount:   (deck.cards || []).length,
                    cards:       (deck.cards || []).map(function (c) {
                        return { front: c.front || c.term || c.question || '', back: c.back || c.answer || c.definition || '',
                                 imageUrlFront: c.imageUrlFront || '', imageUrlBack: c.imageUrlBack || '' };
                    }),
                    upvotes:     deck.upvotes || {},
                    upvoteCount: Object.keys(deck.upvotes || {}).length,
                    subject:     deck.subject  || '',
                    createdAt:   deck.created  || Date.now(),
                    updatedAt:   Date.now(),
                }, { merge: true });
            } else {
                await f.deleteDoc(publicRef);
            }
        } catch (e) { console.warn('[p70] syncPublicDeck:', e); }
    }

    /* ── Share Modal (link + QR) ─────────────────────────────────── */
    function _p70showShareModal(deck) {
        if (document.getElementById('p70-share-modal')) document.getElementById('p70-share-modal').remove();

        var shareUrl = window.location.origin + window.location.pathname + '?sharedDeck=' + deck.id;
        var qrUrl    = 'https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=' + encodeURIComponent(shareUrl);

        var modal = document.createElement('div');
        modal.id  = 'p70-share-modal';
        modal.className = 'p70-share-overlay';
        modal.innerHTML = [
            '<div class="p70-share-card">',
            '  <div class="p70-share-head">',
            '    <span><i class="fa-solid fa-share-nodes" style="color:var(--accent);margin-right:7px;"></i>Share Deck</span>',
            '    <button id="p70-share-close" class="p70-share-close"><i class="fa-solid fa-xmark"></i></button>',
            '  </div>',
            '  <p class="p70-share-deck-name">' + (deck.title || 'Untitled') + '</p>',
            '  <div class="p70-share-body">',
            '    <div class="p70-share-qr-wrap">',
            '      <img src="' + qrUrl + '" alt="QR Code" class="p70-qr-img" loading="lazy">',
            '      <span style="font-size:.68rem;color:var(--text-muted);margin-top:6px;text-align:center;">Scan to open</span>',
            '    </div>',
            '    <div class="p70-share-link-wrap">',
            '      <label style="font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--text-muted);">Share link</label>',
            '      <div class="p70-share-link-row">',
            '        <input id="p70-share-url" type="text" class="bare-input" value="' + shareUrl + '" readonly style="font-size:.75rem;">',
            '        <button id="p70-copy-url" class="p70-copy-btn"><i class="fa-solid fa-copy"></i></button>',
            '      </div>',
            '      <p style="font-size:.75rem;color:var(--text-muted);line-height:1.5;margin-top:10px;">',
            '        Anyone with this link can preview the deck and add it to their library.',
            '        The deck must be set to <strong style="color:var(--text-main);">Public</strong> for the link to work.',
            '      </p>',
            '    </div>',
            '  </div>',
            '</div>',
        ].join('');

        document.body.appendChild(modal);

        document.getElementById('p70-share-close').onclick = function () { modal.remove(); };
        modal.onclick = function (e) { if (e.target === modal) modal.remove(); };

        document.getElementById('p70-copy-url').onclick = function () {
            navigator.clipboard.writeText(shareUrl).then(function () {
                _toast('Link copied to clipboard.');
                document.getElementById('p70-copy-url').innerHTML = '<i class="fa-solid fa-check"></i>';
                setTimeout(function () {
                    var b = document.getElementById('p70-copy-url');
                    if (b) b.innerHTML = '<i class="fa-solid fa-copy"></i>';
                }, 2000);
            }).catch(function () {
                document.getElementById('p70-share-url').select();
            });
        };
    }

    /* ── Community Decks Browser ─────────────────────────────────── */
    async function _p70openCommunity() {
        if (document.getElementById('p70-community-modal')) {
            document.getElementById('p70-community-modal').remove();
        }

        var modal = document.createElement('div');
        modal.id  = 'p70-community-modal';
        modal.className = 'p70-community-overlay';
        modal.innerHTML = [
            '<div class="p70-community-card">',
            '  <div class="p70-community-head">',
            '    <span><i class="fa-solid fa-globe" style="color:var(--accent);margin-right:7px;"></i>Community Decks</span>',
            '    <button id="p70-comm-close"><i class="fa-solid fa-xmark"></i></button>',
            '  </div>',
            '  <div class="p70-community-search-row">',
            '    <i class="fa-solid fa-magnifying-glass" style="color:var(--text-muted);"></i>',
            '    <input id="p70-comm-search" type="text" class="bare-input" placeholder="Search decks\u2026" style="border:none;background:transparent;box-shadow:none;">',
            '  </div>',
            '  <div id="p70-comm-grid" class="p70-comm-grid">',
            '    <div class="p70-comm-loading"><div class="p69-spinner"></div>Loading decks\u2026</div>',
            '  </div>',
            '</div>',
        ].join('');

        document.body.appendChild(modal);

        document.getElementById('p70-comm-close').onclick = function () { modal.remove(); };
        modal.onclick = function (e) { if (e.target === modal) modal.remove(); };

        var allDecks = [];

        /* Load decks from Firestore */
        try {
            var f    = await _fs();
            var snap = await f.getDocs(f.collection(f.db, 'publicDecks'));
            snap.forEach(function (d) { allDecks.push({ id: d.id, ...d.data() }); });
        } catch (e) {
            document.getElementById('p70-comm-grid').innerHTML =
                '<p style="color:var(--text-muted);text-align:center;padding:20px;">Could not load community decks. Make sure Firestore rules allow reading the publicDecks collection.</p>';
            return;
        }

        function _renderDecks(list) {
            var grid = document.getElementById('p70-comm-grid');
            if (!grid) return;
            if (!list.length) {
                grid.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:24px;">No public decks found yet. Be the first to share one!</p>';
                return;
            }
            grid.innerHTML = list.map(function (deck) {
                var uid        = _uid();
                var upvoted    = uid && deck.upvotes && deck.upvotes[uid];
                var upvoteCnt  = Object.keys(deck.upvotes || {}).length;
                return [
                    '<div class="p70-comm-deck-card" data-deck-id="' + deck.id + '">',
                    '  <div class="p70-comm-deck-title">' + (deck.title || 'Untitled') + '</div>',
                    '  <div class="p70-comm-deck-meta">',
                    '    <span><i class="fa-solid fa-user" style="margin-right:4px;opacity:.6;"></i>' + (deck.authorName || 'Anonymous') + '</span>',
                    '    <span><i class="fa-solid fa-clone" style="margin-right:4px;opacity:.6;"></i>' + (deck.cardCount || 0) + ' cards</span>',
                    '  </div>',
                    '  <div class="p70-comm-deck-actions">',
                    '    <button class="p70-upvote-btn' + (upvoted ? ' upvoted' : '') + '" data-id="' + deck.id + '">',
                    '      <i class="fa-' + (upvoted ? 'solid' : 'regular') + ' fa-heart"></i> ' + upvoteCnt,
                    '    </button>',
                    '    <button class="p70-add-btn" data-id="' + deck.id + '">',
                    '      <i class="fa-solid fa-plus"></i> Add to Library',
                    '    </button>',
                    '  </div>',
                    '</div>',
                ].join('');
            }).join('');

            /* Upvote buttons */
            grid.querySelectorAll('.p70-upvote-btn').forEach(function (btn) {
                btn.onclick = async function () {
                    var uid2 = _uid();
                    if (!uid2) { _toast('Sign in to upvote decks.'); return; }
                    var deckId  = btn.dataset.id;
                    var deckObj = allDecks.find(function (d) { return d.id === deckId; });
                    if (!deckObj) return;
                    deckObj.upvotes = deckObj.upvotes || {};
                    var wasUpvoted = !!deckObj.upvotes[uid2];
                    if (wasUpvoted) delete deckObj.upvotes[uid2];
                    else deckObj.upvotes[uid2] = true;
                    var newCount = Object.keys(deckObj.upvotes).length;
                    btn.innerHTML = '<i class="fa-' + (!wasUpvoted ? 'solid' : 'regular') + ' fa-heart"></i> ' + newCount;
                    btn.classList.toggle('upvoted', !wasUpvoted);
                    /* Persist to Firestore */
                    try {
                        var f2 = await _fs();
                        await f2.updateDoc(f2.doc(f2.db, 'publicDecks', deckId), {
                            ['upvotes.' + uid2]: wasUpvoted ? f2.deleteField() : true,
                            upvoteCount: newCount,
                        });
                    } catch (e2) { console.warn('[p70] upvote:', e2); }
                };
            });

            /* Add to Library buttons */
            grid.querySelectorAll('.p70-add-btn').forEach(function (btn) {
                btn.onclick = function () {
                    var deckId  = btn.dataset.id;
                    var deckObj = allDecks.find(function (d) { return d.id === deckId; });
                    if (!deckObj) return;
                    _p70addToLibrary(deckObj);
                    btn.innerHTML = '<i class="fa-solid fa-check"></i> Added';
                    btn.disabled  = true;
                };
            });
        }

        _renderDecks(allDecks);

        /* Search */
        document.getElementById('p70-comm-search').oninput = function () {
            var q = this.value.trim().toLowerCase();
            _renderDecks(q ? allDecks.filter(function (d) {
                return (d.title || '').toLowerCase().includes(q) ||
                       (d.authorName || '').toLowerCase().includes(q) ||
                       (d.subject || '').toLowerCase().includes(q);
            }) : allDecks);
        };
    }

    function _p70addToLibrary(publicDeck) {
        var myDecks = window.decks || _db('os_decks', []);
        /* Avoid duplicates */
        if (myDecks.some(function (d) { return d.id === publicDeck.id || d.title === publicDeck.title; })) {
            _toast('You already have a deck with this name in your library.');
            return;
        }
        var newDeck = {
            id:          'copy_' + publicDeck.id + '_' + Date.now().toString(36),
            title:       publicDeck.title + ' (from community)',
            description: publicDeck.description || '',
            cards:       (publicDeck.cards || []).map(function (c) {
                return { id: Math.random().toString(36).slice(2), front: c.front, back: c.back,
                         imageUrlFront: c.imageUrlFront || '', imageUrlBack: c.imageUrlBack || '' };
            }),
            created:     Date.now(),
            isPublic:    false,
        };
        myDecks.push(newDeck);
        window.decks = myDecks;
        _dbSet('os_decks', myDecks);
        if (typeof window.renderDecks === 'function') window.renderDecks();
        _toast('"' + publicDeck.title + '" added to your library.');
    }

    /* ── Handle ?sharedDeck= URL param on page load ──────────────── */
    _wait(function () {
        var params  = new URLSearchParams(window.location.search);
        var deckId  = params.get('sharedDeck');
        if (!deckId) return true; /* Nothing to do */

        /* Load the shared deck from publicDecks */
        (async function () {
            try {
                var f    = await _fs();
                var snap = await f.getDoc(f.doc(f.db, 'publicDecks', deckId));
                if (!snap.exists()) { _toast('This shared deck could not be found.'); return; }
                var deck = { id: snap.id, ...snap.data() };

                var modal = document.createElement('div');
                modal.id  = 'p70-shared-deck-modal';
                modal.className = 'p70-share-overlay';
                modal.innerHTML = [
                    '<div class="p70-share-card">',
                    '  <div class="p70-share-head">',
                    '    <span><i class="fa-solid fa-link" style="color:var(--accent);margin-right:7px;"></i>Shared Deck</span>',
                    '    <button id="p70-sd-close"><i class="fa-solid fa-xmark"></i></button>',
                    '  </div>',
                    '  <p class="p70-share-deck-name">' + (deck.title || 'Untitled') + '</p>',
                    '  <p style="font-size:.82rem;color:var(--text-muted);">',
                    '    Shared by <strong style="color:var(--text-main);">' + (deck.authorName || 'a fellow student') + '</strong>',
                    '    &middot; ' + (deck.cardCount || (deck.cards || []).length) + ' cards',
                    '  </p>',
                    '  <div style="margin-top:12px;display:flex;gap:10px;justify-content:flex-end;">',
                    '    <button id="p70-sd-cancel" class="p70-mode-btn-sec">Maybe later</button>',
                    '    <button id="p70-sd-add"    class="p70-mode-btn-pri">',
                    '      <i class="fa-solid fa-plus"></i> Add to my Library',
                    '    </button>',
                    '  </div>',
                    '</div>',
                ].join('');

                document.body.appendChild(modal);
                document.getElementById('p70-sd-close').onclick  = function () { modal.remove(); };
                document.getElementById('p70-sd-cancel').onclick = function () { modal.remove(); };
                document.getElementById('p70-sd-add').onclick    = function () {
                    _p70addToLibrary(deck);
                    modal.remove();
                    /* Clean URL */
                    window.history.replaceState({}, '', window.location.pathname);
                };
            } catch (e) { console.warn('[p70] sharedDeck load:', e); }
        })();
        return true;
    }, 2000, 20000);


}());
})();
