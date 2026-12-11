import { getApps } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore, collection, doc, addDoc, updateDoc, serverTimestamp, increment } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

(() => {
/* ================================================================
   StudentOS — profile-tasks-attendance.js (Final Unified Version)
   ================================================================ */




let _db = null, _uid = null;
(function _boot() {
    const apps = getApps();
    if (!apps.length) { setTimeout(_boot, 200); return; }
    _db = getFirestore(apps[0]);
    onAuthStateChanged(getAuth(apps[0]), u => { _uid = u ? u.uid : null; });
})();

/* ── helpers ── */
const _lsG = (k, d) => { try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; } catch { return d; } };
const _lsS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const _dbG = (k, d) => { try { return window.DB?.get ? window.DB.get(k, d) : _lsG(k, d); } catch { return d; } };
const _dbS = (k, v) => { window.DB?.set ? window.DB.set(k, v) : _lsS(k, v); };
const _toast = msg => { const t=document.getElementById('sos-toast'); if(!t)return; t.textContent=msg; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),3000); };
const _localDate = (d = new Date()) => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');

/* ================================================================
   1. SIDEBAR SEARCH
   ================================================================ */
function _fixSearch() {
    document.getElementById('p12-nav-search')?.remove();
    if (document.getElementById('p14-nav-search')) return;
    const col = document.querySelector('nav .flex.flex-col');
    if (!col) return;
    const btn = document.createElement('button');
    btn.id = 'p14-nav-search';
    btn.setAttribute('data-tooltip','Search');
    btn.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i>';
    btn.onclick = () => typeof window._p11openSearch==='function' ? window._p11openSearch() : document.dispatchEvent(new KeyboardEvent('keydown',{key:'k',ctrlKey:true,bubbles:true}));
    col.insertBefore(btn, col.firstChild);
}



/* ================================================================
   3. AVATAR
   ================================================================ */
function _fixAvatarSize(el) {
    if (!el) return;
    el.style.setProperty('width',  '96px','important');
    el.style.setProperty('height', '96px','important');
    el.style.setProperty('border-radius','22px','important');
    el.style.setProperty('overflow','hidden','important');
    el.style.setProperty('flex-shrink','0','important');
    if (!el.querySelector('img')) el.style.setProperty('font-size','2.8rem','important');
}
function _patchAvatarSync() {
    function _try() {
        if (typeof window._p10syncAvatar !== 'function' || window._p14_avPatch) { setTimeout(_try,400); return; }
        window._p14_avPatch = true;
        const _orig = window._p10syncAvatar;
        window._p10syncAvatar = function() { _orig(); _fixAvatarSize(document.getElementById('avatar-preview')); _fixAvatarSize(document.getElementById('p10-avatar-preview-tab')); };
    }
    _try();
    function _tryRPD() {
        if (typeof window.renderProfileDisplay !== 'function' || window._p14_rpdPatch) { setTimeout(_tryRPD,400); return; }
        window._p14_rpdPatch = true;
        const _orig = window.renderProfileDisplay;
        window.renderProfileDisplay = function() {
            _orig(); _fixAvatarSize(document.getElementById('avatar-preview'));
            const src=document.getElementById('avatar-preview'), dest=document.getElementById('p10-avatar-preview-tab');
            if (src && dest) { dest.innerHTML=src.innerHTML; dest.style.background=src.style.background||''; _fixAvatarSize(dest); }
        };
        window.renderProfileDisplay();
    }
    _tryRPD();
}

/* ================================================================
   4. FORUM DISPLAY NAME
   ================================================================ */
function _getDisplayName() { return _dbG('os_name','').trim() || document.querySelector('#profile-name-input')?.value?.trim() || 'Student'; }
function _replaceForumSubmitPost() {
    function _try() {
        if (typeof window.forumSubmitPost!=='function'||window._p14_fspDone){ setTimeout(_try,500); return; }
        window._p14_fspDone = true;
        window.forumSubmitPost = async function() {
            if (!_db||!_uid) { _toast('Not logged in'); return; }
            const tEl=document.getElementById('forum-new-title'), bEl=document.getElementById('forum-new-body'), sEl=document.getElementById('forum-new-subject'), errEl=document.getElementById('forum-new-error'), btn=document.getElementById('forum-submit-btn');
            const title=(tEl?.value||'').trim(), body=(bEl?.value||'').trim();
            if(!title){if(errEl)errEl.textContent='Add a title'; tEl?.focus(); return;}
            if(!body) {if(errEl)errEl.textContent='Describe your question'; bEl?.focus(); return;}
            if(errEl) errEl.textContent='';
            if(btn){btn.disabled=true; btn.innerHTML='<i class="fa-solid fa-spinner fa-spin"></i> Posting…';}
            try {
                await addDoc(collection(_db,'forum_posts'),{ uid:_uid, displayName:_getDisplayName(), title, body, subject:sEl?.value||'other', upvotes:[], upvoteCount:0, replyCount:0, solved:false, createdAt:serverTimestamp() });
                if(tEl) tEl.value=''; if(bEl) bEl.value='';
                document.getElementById('forum-new-panel')?.classList.add('hidden');
                document.getElementById('forum-fab')?.classList.remove('hidden');
                _toast('Question posted ✓');
            } catch(e) { if(errEl) errEl.textContent='Post failed.'; }
            if(btn){btn.disabled=false; btn.innerHTML='<i class="fa-solid fa-paper-plane"></i> Place a question';}
        };
    }
    _try();
}
function _replaceForumSubmitReply() {
    function _try() {
        if (typeof window.forumSubmitReply!=='function'||window._p14_fsrDone){ setTimeout(_try,500); return; }
        window._p14_fsrDone = true;
        window.forumSubmitReply = async function() {
            if (!_db||!_uid) { _toast('Not logged in'); return; }
            const postId = window._p14_activePost; if (!postId) return;
            const bEl=document.getElementById('forum-reply-input'), errEl=document.getElementById('forum-reply-error'), btn=document.getElementById('forum-reply-btn');
            const body=(bEl?.value||'').trim();
            if(!body){if(errEl)errEl.textContent='Write something first.'; bEl?.focus(); return;}
            if(errEl)errEl.textContent='';
            if(btn){btn.disabled=true; btn.innerHTML='<i class="fa-solid fa-spinner fa-spin"></i>';}
            try {
                await addDoc(collection(_db,'forum_posts',postId,'replies'),{ uid:_uid, displayName:_getDisplayName(), body, isAnswer:false, createdAt:serverTimestamp() });
                updateDoc(doc(_db,'forum_posts',postId),{replyCount:increment(1)}).catch(()=>{});
                if(bEl) bEl.value=''; _toast('Reply posted ✓');
            } catch(e) { if(errEl) errEl.textContent='Reply failed.'; }
            if(btn){btn.disabled=false; btn.innerHTML='<i class="fa-solid fa-reply"></i> Reply';}
        };
    }
    _try();
}
function _trackActivePost() {
    function _try() {
        if (typeof window.forumOpenPost!=='function'||window._p14_fopDone){ setTimeout(_try,500); return; }
        window._p14_fopDone = true;
        const _orig = window.forumOpenPost;
        window.forumOpenPost = function(postId) { window._p14_activePost = postId; return _orig(postId); };
    }
    _try();
}
function _replaceSrSubmit() {
    function _try() {
        if (typeof window._srSubmit!=='function'||window._p14_srDone){ setTimeout(_try,600); return; }
        window._p14_srDone = true;
        window._srSubmit = async function(postId, parentReplyId) {
            if (!_db||!_uid) { alert('Please log in.'); return; }
            const ta=document.getElementById('srta-'+parentReplyId), btn=document.getElementById('srbtn-'+parentReplyId);
            if (!ta) return; const body = ta.value.trim(); if (!body) { ta.focus(); return; }
            if (btn) { btn.disabled=true; btn.innerHTML='<i class="fa-solid fa-spinner fa-spin"></i>'; }
            try {
                await addDoc(collection(_db,'forum_posts',postId,'replies'),{ uid:_uid, displayName:_getDisplayName(), body, parentReplyId, isAnswer:false, createdAt:serverTimestamp() });
                updateDoc(doc(_db,'forum_posts',postId),{replyCount:increment(1)}).catch(()=>{});
                ta.value=''; document.querySelectorAll('[id^="srbox-"]').forEach(b=>b.style.display='none');
            } catch(e) { alert('Reply failed.'); }
            if (btn) { btn.disabled=false; btn.innerHTML='<i class="fa-solid fa-paper-plane"></i> Reply'; }
        };
    }
    _try();
}
function _forumNameHint() {
    function _try() {
        const panel=document.getElementById('forum-new-panel');
        if(!panel||document.getElementById('p14-fhint')){ setTimeout(_try,800); return; }
        const h=document.createElement('div'); h.id='p14-fhint';
        h.style.cssText='font-size:.72rem;color:var(--text-muted);margin-bottom:8px;display:flex;align-items:center;gap:6px;';
        h.innerHTML=`<i class="fa-solid fa-user" style="color:var(--accent);font-size:.7rem;"></i> Posting as <strong id="p14-fhint-name" style="color:var(--text-main);margin-left:2px;">${_getDisplayName()}</strong>`;
        document.getElementById('forum-new-title')?.insertAdjacentElement('beforebegin',h);
    }
    setTimeout(_try,1500);
    document.addEventListener('click',e=>{ if(e.target?.closest?.('#forum-fab')) setTimeout(_forumNameHint,200); });
}

/* ================================================================
   5. TASK DRAG & DROP
   ================================================================ */
let _dragSrc = null;
function _addHandles() {
    document.querySelectorAll('#full-task-list .task-row').forEach(row => {
        if (row.dataset.p14h) return;
        row.dataset.p14h = '1'; row.draggable = true;
        const inner = row.querySelector('.flex.items-center.gap-3');
        if (inner && !inner.querySelector('.task-drag-handle')) {
            const h=document.createElement('span'); h.className='task-drag-handle'; h.innerHTML='<i class="fa-solid fa-grip-vertical"></i>'; inner.insertBefore(h,inner.firstChild);
        }
        row.addEventListener('dragstart',e=>{_dragSrc=row; row.classList.add('p14-dragging'); e.dataTransfer.effectAllowed='move';});
        row.addEventListener('dragend',()=>{ row.classList.remove('p14-dragging'); document.querySelectorAll('.task-row').forEach(r=>r.classList.remove('p14-drag-over')); _dragSrc=null; _saveOrder(); });
        row.addEventListener('dragover',e=>{ e.preventDefault(); if(_dragSrc&&_dragSrc!==row) row.classList.add('p14-drag-over'); });
        row.addEventListener('dragleave',()=>row.classList.remove('p14-drag-over'));
        row.addEventListener('drop',e=>{ e.preventDefault(); row.classList.remove('p14-drag-over'); if(!_dragSrc||_dragSrc===row)return; const p=row.parentNode,kids=[...p.children]; if(kids.indexOf(_dragSrc)<kids.indexOf(row)) p.insertBefore(_dragSrc,row.nextSibling); else p.insertBefore(_dragSrc,row); });
    });
}
function _saveOrder() {
    const list=document.getElementById('full-task-list'); if(!list)return;
    const order=[...list.querySelectorAll('.task-row')].map(r=>parseInt(r.id.replace('task-row-',''))).filter(n=>!isNaN(n));
    if(order.length) _dbS('os_task_order',order);
}
function _patchRenderTasks() {
    function _try() {
        if(typeof window.renderTasks!=='function'||window._p14_rtDone){ setTimeout(_try,400); return; }
        window._p14_rtDone = true;
        const _orig=window.renderTasks;
        window.renderTasks = function() {
            const order=_dbG('os_task_order',null);
            if(order?.length && typeof tasks!=='undefined'){
                const m={}; tasks.forEach(t=>m[t.id]=t);
                const s=[]; order.forEach(id=>{if(m[id])s.push(m[id]);}); tasks.forEach(t=>{if(!order.includes(t.id))s.push(t);});
                tasks.length=0; s.forEach(t=>tasks.push(t));
            }
            _orig(); setTimeout(_addHandles,40);
        };
    }
    setTimeout(_try,900);
}

/* ================================================================
   6. STUDY HABITS (Restored logic + CSS injection)
   ================================================================ */
function _getHabits() { return _dbG('os_habit_log',null) || _lsG('p9_habits',[]); }
function _streak(data) {
    if(!data.length) return 0;
    let s=0, check=_localDate();
    for(const d of [...data].sort().reverse()){
        if(d===check){ s++; const dt=new Date(check+'T12:00:00'); dt.setDate(dt.getDate()-1); check=_localDate(dt); }
        else if(d<check) break;
    }
    return s;
}
function _renderHabits(el) {
    if(!el) return;
    const data=_getHabits(), today=_localDate(), done=data.includes(today), s=_streak(data);
    const ws=_lsG('p9_week_start','mon'), sdow=ws==='sun'?0:1;
    const labels=ws==='sun'?['Su','Mo','Tu','We','Th','Fr','Sa']:['Mo','Tu','We','Th','Fr','Sa','Su'];
    const now=new Date(), dayOfWeek=now.getDay(), back=(dayOfWeek-sdow+7)%7;
    const start=new Date(now); start.setDate(now.getDate()-back);
    const week=Array.from({length:7},(_,i)=>{ const d=new Date(start); d.setDate(start.getDate()+i); const ds=_localDate(d); return{ds,done:data.includes(ds),isToday:ds===today,lbl:labels[i]}; });
    const wDone=week.filter(d=>d.done).length;
    let mx=0,cur=0;
    [...data].sort().forEach((d,i,a)=>{ cur = i&&Math.round((new Date(d+'T12:00:00')-new Date(a[i-1]+'T12:00:00'))/86400000)===1?cur+1:1; mx=Math.max(mx,cur); });
    el.innerHTML=`
        <div class="p14-hstats">
            <div class="p14-hstat"><span class="p14-hnum">${s}</span><span class="p14-hlbl">streak</span></div>
            <div class="p14-hstat"><span class="p14-hnum">${mx}</span><span class="p14-hlbl">best</span></div>
            <div class="p14-hstat"><span class="p14-hnum">${data.length}</span><span class="p14-hlbl">total</span></div>
        </div>
        <div class="p14-hweek">${week.map(d=>`<div class="p14-hwcol"><div class="p14-hwdot${d.done?' done':''}${d.isToday?' today':''}" title="${d.ds}"></div><span class="p14-hwlbl">${d.lbl}</span></div>`).join('')}</div>
        <div class="p14-hprog"><div class="p14-htrack"><div class="p14-hfill" style="width:${Math.round(wDone/7*100)}%"></div></div><span class="p14-hplbl">${wDone}/7 this week</span></div>
        <button class="p14-hbtn${done?' done':''}" onclick="_p14hcheck(this)" ${done?'disabled':''}>
            ${done?'<i class="fa-solid fa-circle-check"></i> Studied today':'<i class="fa-solid fa-circle-plus"></i> Log today as studied'}
        </button>`;
}
window._p14hcheck = function(btn) {
    const today=_localDate(), data=_getHabits();
    if(data.includes(today)) return;
    data.push(today); _lsS('p9_habits',data); _dbS('os_habit_log',data);
    const inner=btn.closest('#widget-habits')?.querySelector('.habit-inner');
    if(inner) _renderHabits(inner);
    _toast(`Day ${_streak(data)} — keep it up!`);
};
window._p9HabitCheck = window._p14hcheck;

function _upgradeHabits() {
    // Force habit CSS to load to prevent widget glitch
    if (!document.getElementById('p14-habits-style')) {
        const style = document.createElement('style');
        style.id = 'p14-habits-style';
        style.innerHTML = `
            .p14-hstats { display:flex; gap:6px; }
            .p14-hstat  { flex:1; padding:9px 10px; border-radius:10px; display:flex; flex-direction:column; gap:2px; background:color-mix(in srgb,var(--accent) 8%,transparent); border:1px solid color-mix(in srgb,var(--accent) 16%,transparent); }
            .p14-hnum   { font-size:1.3rem; font-weight:800; color:var(--accent); line-height:1; }
            .p14-hlbl   { font-size:.58rem; color:var(--text-muted); font-weight:600; }
            .p14-hweek  { display:grid; grid-template-columns:repeat(7,1fr); gap:3px; }
            .p14-hwcol  { display:flex; flex-direction:column; align-items:center; gap:3px; }
            .p14-hwlbl  { font-size:.55rem; font-weight:700; color:var(--text-muted); text-transform:uppercase; }
            .p14-hwdot  { width:100%; aspect-ratio:1; border-radius:5px; background:var(--glass-hover); border:1px solid rgba(255,255,255,.06); transition:all .2s; }
            .p14-hwdot.done   { background:var(--accent); border-color:transparent; }
            .p14-hwdot.today  { border:2px solid var(--accent) !important; }
            .p14-hprog { display:flex; align-items:center; gap:8px; }
            .p14-htrack{ flex:1; height:4px; border-radius:99px; background:var(--glass-hover); overflow:hidden; }
            .p14-hfill { height:100%; border-radius:99px; background:var(--accent); transition:width .4s; }
            .p14-hplbl { font-size:.62rem; font-weight:700; color:var(--text-muted); white-space:nowrap; }
            .p14-hbtn  { width:100%; padding:9px; border-radius:10px; background:color-mix(in srgb,var(--accent) 10%,transparent); border:1px solid color-mix(in srgb,var(--accent) 20%,transparent); color:var(--accent); font-size:.78rem; font-weight:700; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:6px; }
            .p14-hbtn.done { background:rgba(34,197,94,.09); border-color:rgba(34,197,94,.2); color:#22c55e; cursor:default; }
        `;
        document.head.appendChild(style);
    }

    function _try(){ const w=document.getElementById('widget-habits'); if(!w){setTimeout(_try,900);return;} let inner=w.querySelector('.habit-inner'); if(!inner){inner=w.querySelector('[style*="flex:1"]'); if(inner){inner.className='habit-inner';inner.removeAttribute('style');}} if(inner)_renderHabits(inner); }
    setTimeout(_try,1200);
    function _pDash(){ if(typeof window.updateDashWidgets!=='function'||window._p14_ddp){setTimeout(_pDash,500);return;} window._p14_ddp=true; const o=window.updateDashWidgets; window.updateDashWidgets=function(){o();const i=document.querySelector('#widget-habits .habit-inner');if(i)(window._renderHabits||_renderHabits)(i);}; }
    _pDash();
}

/* ================================================================
   7. RE-RENDERS
   ================================================================ */
function _patchRerenders() {
    function _tryName(){ if(typeof window.setStudentName!=='function'||window._p14_snDone){setTimeout(_tryName,400);return;} window._p14_snDone=true; const o=window.setStudentName; window.setStudentName=function(v){o(v);if(typeof window.updateGreeting==='function')window.updateGreeting();const s=document.getElementById('p14-fhint-name');if(s)s.textContent=v||'Student';}; }
    _tryName();
    function _trySwitch(){ if(typeof window.switchTab!=='function'||window._p14_stDone){setTimeout(_trySwitch,400);return;} window._p14_stDone=true; const o=window.switchTab; window.switchTab=function(n){o(n);document.body.className=document.body.className.replace(/\bp11-tab-\S+/g,'').trim();document.body.classList.add('p11-tab-'+n);if(n==='dashboard'){setTimeout(()=>{const i=document.querySelector('#widget-habits .habit-inner');if(i)(window._renderHabits||_renderHabits)(i);},80);}if(n==='settings')setTimeout(()=>{_fixAvatarSize(document.getElementById('avatar-preview'));_fixAvatarSize(document.getElementById('p10-avatar-preview-tab'));},300);}; }
    _trySwitch();
}

/* ================================================================
   8. SETTINGS & CONFETTI
   ================================================================ */
let _syncT=null;
function _qSync(){clearTimeout(_syncT);_syncT=setTimeout(()=>{if(!window.DB?.set)return;const b={};['p12_confetti_task','p12_confirm_task','p12_greeting_name','p12_clock_fmt','p12_hide_clock','p12_hide_streak','p12_radius','p12_sidebar_pos','p12_nav_size','p12_widget_gap','p12_status_msg','p12_custom_css','p13_font','p13_line_height','p13_bg_image','p13_bg_opacity','p13_widget_border','p13_task_style','p13_blur','p13_shadow','p13_confetti_style'].forEach(k=>{try{const v=localStorage.getItem(k);if(v!==null)b[k]=JSON.parse(v);}catch{}});if(Object.keys(b).length)window.DB.set('os_personalise',b);},1500);}
function _restorePersonalise(){function _t(){if(!window.DB?.get){setTimeout(_t,800);return;}const b=window.DB.get('os_personalise',null);if(!b)return;let n=0;Object.entries(b).forEach(([k,v])=>{if(localStorage.getItem(k)===null){try{localStorage.setItem(k,JSON.stringify(v));n++;}catch{}}});}_setTimeout(_t,1800);}
function _wrapLS(){if(window._p14_lsw)return;window._p14_lsw=true;const o=localStorage.setItem.bind(localStorage);localStorage.setItem=function(k,v){o(k,v);if(typeof k==='string'&&(k.startsWith('p12_')||k.startsWith('p13_')||k.startsWith('wp_')))_qSync();};}
function _patchConfetti(){function _t(){if(typeof window._p11fireConfetti!=='function'||window._p14_cfDone){setTimeout(_t,600);return;}window._p14_cfDone=true;window._p11fireConfetti=function(){let c=document.getElementById('p11-confetti-canvas');if(!c){c=document.createElement('canvas');c.id='p11-confetti-canvas';document.body.appendChild(c);}const ctx=c.getContext('2d');c.width=window.innerWidth;c.height=window.innerHeight;const acc=getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()||'#3b82f6';const cols=[acc,'#22c55e','#f59e0b','#ec4899','#8b5cf6','#fff'];const style=_lsG('p13_confetti_style','circles');const n=style==='emoji'?50:140;const ps=Array.from({length:n},()=>({x:Math.random()*c.width,y:-(Math.random()*200+20),r:Math.random()*7+3,sp:Math.random()*3+1.5,col:cols[Math.floor(Math.random()*cols.length)],ta:0,ts:Math.random()*.12+.04,vx:(Math.random()-.5)*3,em:['🎉','✨','🌟','🥳'][Math.floor(Math.random()*4)]}));let f=0;function draw(){ctx.clearRect(0,0,c.width,c.height);ps.forEach(p=>{ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.ta);if(style==='stars'){ctx.fillStyle=p.col;ctx.beginPath();for(let i=0;i<5;i++){const a1=i*4*Math.PI/5-Math.PI/2,a2=(i*4+2)*Math.PI/5-Math.PI/2;if(i===0)ctx.moveTo(Math.cos(a1)*p.r*1.4,Math.sin(a1)*p.r*1.4);else ctx.lineTo(Math.cos(a1)*p.r*1.4,Math.sin(a1)*p.r*1.4);ctx.lineTo(Math.cos(a2)*p.r*.55,Math.sin(a2)*p.r*.55);}ctx.closePath();ctx.fill();}else if(style==='emoji'){ctx.font=`${Math.floor(p.r*3.2)}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p.em,0,0);}else if(style==='bubbles'){ctx.strokeStyle=p.col;ctx.lineWidth=1.8;ctx.globalAlpha=.75;ctx.beginPath();ctx.arc(0,0,p.r*1.2,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;}else{ctx.fillStyle=p.col;ctx.beginPath();ctx.ellipse(0,0,p.r,p.r*.5,0,0,Math.PI*2);ctx.fill();}ctx.restore();p.y+=p.sp;p.x+=p.vx;p.ta+=p.ts;if(p.y>c.height+30){p.y=-30;p.x=Math.random()*c.width;}});f++;if(f<200)requestAnimationFrame(draw);else ctx.clearRect(0,0,c.width,c.height);}draw();};}_t();}

function _setTimeout(fn, ms) { setTimeout(fn, ms); }

/* ================================================================
   INIT
   ================================================================ */
(function init() {
    const go = () => {
        _fixSearch();
        setTimeout(_fixSearch, 800);
        _patchAvatarSync();
        _replaceForumSubmitPost();
        _replaceForumSubmitReply();
        _trackActivePost();
        _replaceSrSubmit();
        _forumNameHint();
        _patchRenderTasks();
        _upgradeHabits();
        _patchRerenders();
        _patchConfetti();
        _wrapLS();
        _restorePersonalise();
        setTimeout(()=>{ if(window.DB?.get&&!window.DB.get('os_habit_log',null)){const d=_lsG('p9_habits',[]); if(d.length)window.DB.set('os_habit_log',d);}},2500);
    };
    document.readyState==='loading' ? document.addEventListener('DOMContentLoaded',()=>setTimeout(go,700)) : setTimeout(go,700);
})();
})();

(() => {
/* ================================================================
   StudentOS — profile-tasks-attendance.js  v4  (surgical)

   ROOT CAUSE FIXES:
   1. Widget modal emojis  → MutationObserver wins over ALL openModal
      patches regardless of load order
   2. Avatar too small     → patch _p10syncAvatar() directly with
      element.style.setProperty('width','96px','important')
   3. Forum name           → FULLY REPLACE forumSubmitPost,
      forumSubmitReply, window._srSubmit using our own addDoc import
   4. Task drag & drop     → always-visible handles, robust patch
   5. Re-renders           → specific fixes

   ADD LAST in index.html:
     <link rel="stylesheet" href="early-ui.css">
     <script type="module" src="profile-tasks-attendance.js"></script>
   ================================================================ */




let _db = null, _uid = null;
(function _boot() {
    const apps = getApps();
    if (!apps.length) { setTimeout(_boot, 200); return; }
    _db = getFirestore(apps[0]);
    onAuthStateChanged(getAuth(apps[0]), u => { _uid = u ? u.uid : null; });
})();

/* ── helpers ── */
const _lsG = (k, d) => { try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; } catch { return d; } };
const _lsS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const _dbG = (k, d) => { try { return window.DB?.get ? window.DB.get(k, d) : _lsG(k, d); } catch { return d; } };
const _dbS = (k, v) => { window.DB?.set ? window.DB.set(k, v) : _lsS(k, v); };
const _toast = msg => { const t=document.getElementById('sos-toast'); if(!t)return; t.textContent=msg; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),3000); };

/* local date — no UTC shift (fixes Belgium UTC+1 showing wrong day) */
const _localDate = (d = new Date()) =>
    d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');

/* ================================================================
   1. SIDEBAR SEARCH
   ================================================================ */
function _fixSearch() {
    document.getElementById('p12-nav-search')?.remove();
    if (document.getElementById('p14-nav-search')) return;
    const col = document.querySelector('nav .flex.flex-col');
    if (!col) return;
    const btn = document.createElement('button');
    btn.id = 'p14-nav-search';
    btn.setAttribute('data-tooltip','Search');
    btn.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i>';
    btn.onclick = () => typeof window._p11openSearch==='function'
        ? window._p11openSearch()
        : document.dispatchEvent(new KeyboardEvent('keydown',{key:'k',ctrlKey:true,bubbles:true}));
    col.insertBefore(btn, col.firstChild);
}



/* ================================================================
   3. AVATAR — patch _p10syncAvatar to force large size via JS
      (beats CSS, beats inline styles, always wins)
   ================================================================ */
function _fixAvatarSize(el) {
    if (!el) return;
    el.style.setProperty('width',  '96px','important');
    el.style.setProperty('height', '96px','important');
    el.style.setProperty('border-radius','22px','important');
    el.style.setProperty('overflow','hidden','important');
    el.style.setProperty('flex-shrink','0','important');
    if (!el.querySelector('img'))
        el.style.setProperty('font-size','2.8rem','important');
}

function _patchAvatarSync() {
    function _try() {
        if (typeof window._p10syncAvatar !== 'function' || window._p14_avPatch) { setTimeout(_try,400); return; }
        window._p14_avPatch = true;
        const _orig = window._p10syncAvatar;
        window._p10syncAvatar = function() {
            _orig();
            _fixAvatarSize(document.getElementById('avatar-preview'));
            _fixAvatarSize(document.getElementById('p10-avatar-preview-tab'));
        };
    }
    _try();

    // Also patch renderProfileDisplay to fix size after every call
    function _tryRPD() {
        if (typeof window.renderProfileDisplay !== 'function' || window._p14_rpdPatch) { setTimeout(_tryRPD,400); return; }
        window._p14_rpdPatch = true;
        const _orig = window.renderProfileDisplay;
        window.renderProfileDisplay = function() {
            _orig();
            _fixAvatarSize(document.getElementById('avatar-preview'));
            // Mirror into settings tab
            const src  = document.getElementById('avatar-preview');
            const dest = document.getElementById('p10-avatar-preview-tab');
            if (src && dest) {
                dest.innerHTML   = src.innerHTML;
                dest.style.background = src.style.background||'';
                _fixAvatarSize(dest);
            }
        };
        // Apply immediately to current state
        window.renderProfileDisplay();
    }
    _tryRPD();
}

/* ================================================================
   4. FORUM DISPLAY NAME — fully replace submit functions
      using our own Firebase imports so the closure var
      _displayName in grades-forum-core.js is never used.
   ================================================================ */
function _getDisplayName() {
    return _dbG('os_name','').trim()
        || document.querySelector('#profile-name-input')?.value?.trim()
        || 'Student';
}

function _replaceForumSubmitPost() {
    function _try() {
        if (typeof window.forumSubmitPost!=='function'||window._p14_fspDone){ setTimeout(_try,500); return; }
        window._p14_fspDone = true;
        window.forumSubmitPost = async function() {
            if (!_db||!_uid) { _toast('Not logged in'); return; }
            const tEl=document.getElementById('forum-new-title');
            const bEl=document.getElementById('forum-new-body');
            const sEl=document.getElementById('forum-new-subject');
            const errEl=document.getElementById('forum-new-error');
            const btn=document.getElementById('forum-submit-btn');
            const title=(tEl?.value||'').trim();
            const body=(bEl?.value||'').trim();
            if(!title){if(errEl)errEl.textContent='Add a title'; tEl?.focus(); return;}
            if(!body) {if(errEl)errEl.textContent='Describe your question'; bEl?.focus(); return;}
            if(errEl) errEl.textContent='';
            if(btn){btn.disabled=true; btn.innerHTML='<i class="fa-solid fa-spinner fa-spin"></i> Posting…';}
            try {
                await addDoc(collection(_db,'forum_posts'),{
                    uid:_uid, displayName:_getDisplayName(),
                    title, body, subject:sEl?.value||'other',
                    upvotes:[], upvoteCount:0, replyCount:0, solved:false,
                    createdAt:serverTimestamp()
                });
                if(tEl) tEl.value='';
                if(bEl) bEl.value='';
                // Close new post panel
                const panel=document.getElementById('forum-new-panel');
                if(panel) panel.classList.add('hidden');
                const fab=document.getElementById('forum-fab');
                if(fab) fab.classList.remove('hidden');
                _toast('Question posted ✓');
            } catch(e) {
                if(errEl) errEl.textContent='Post failed — check your connection.';
                console.error('[p14] post error:',e);
            }
            if(btn){btn.disabled=false; btn.innerHTML='<i class="fa-solid fa-paper-plane"></i> Place a question';}
        };
    }
    _try();
}

function _replaceForumSubmitReply() {
    function _try() {
        if (typeof window.forumSubmitReply!=='function'||window._p14_fsrDone){ setTimeout(_try,500); return; }
        window._p14_fsrDone = true;
        window.forumSubmitReply = async function() {
            if (!_db||!_uid) { _toast('Not logged in'); return; }
            // Get active post id — stored by forumOpenPost patch below
            const postId = window._p14_activePost;
            if (!postId) return;
            const bEl=document.getElementById('forum-reply-input');
            const errEl=document.getElementById('forum-reply-error');
            const btn=document.getElementById('forum-reply-btn');
            const body=(bEl?.value||'').trim();
            if(!body){if(errEl)errEl.textContent='Write something first.'; bEl?.focus(); return;}
            if(errEl)errEl.textContent='';
            if(btn){btn.disabled=true; btn.innerHTML='<i class="fa-solid fa-spinner fa-spin"></i>';}
            try {
                await addDoc(collection(_db,'forum_posts',postId,'replies'),{
                    uid:_uid, displayName:_getDisplayName(),
                    body, isAnswer:false, createdAt:serverTimestamp()
                });
                updateDoc(doc(_db,'forum_posts',postId),{replyCount:increment(1)}).catch(()=>{});
                if(bEl) bEl.value='';
                _toast('Reply posted ✓');
            } catch(e) {
                if(errEl) errEl.textContent='Reply failed — check connection.';
                console.error('[p14] reply error:',e);
            }
            if(btn){btn.disabled=false; btn.innerHTML='<i class="fa-solid fa-reply"></i> Reply';}
        };
    }
    _try();
}

// Track active post so forumSubmitReply can use it
function _trackActivePost() {
    function _try() {
        if (typeof window.forumOpenPost!=='function'||window._p14_fopDone){ setTimeout(_try,500); return; }
        window._p14_fopDone = true;
        const _orig = window.forumOpenPost;
        window.forumOpenPost = function(postId) {
            window._p14_activePost = postId;
            return _orig(postId);
        };
    }
    _try();
}

// Replace _srSubmit (fix_subthreads sub-replies) using our own addDoc
function _replaceSrSubmit() {
    function _try() {
        if (typeof window._srSubmit!=='function'||window._p14_srDone){ setTimeout(_try,600); return; }
        window._p14_srDone = true;
        window._srSubmit = async function(postId, parentReplyId) {
            if (!_db||!_uid) { alert('Please log in.'); return; }
            const ta  = document.getElementById('srta-'+parentReplyId);
            const btn = document.getElementById('srbtn-'+parentReplyId);
            if (!ta) return;
            const body = ta.value.trim();
            if (!body) { ta.focus(); return; }
            if (btn) { btn.disabled=true; btn.innerHTML='<i class="fa-solid fa-spinner fa-spin"></i>'; }
            try {
                await addDoc(collection(_db,'forum_posts',postId,'replies'),{
                    uid:_uid, displayName:_getDisplayName(),
                    body, parentReplyId, isAnswer:false, createdAt:serverTimestamp()
                });
                updateDoc(doc(_db,'forum_posts',postId),{replyCount:increment(1)}).catch(()=>{});
                ta.value='';
                // Close this inline box and all others
                document.querySelectorAll('[id^="srbox-"]').forEach(b=>b.style.display='none');
            } catch(e) {
                console.error('[p14] srSubmit error:',e);
                alert('Reply failed — check your connection.');
            }
            if (btn) { btn.disabled=false; btn.innerHTML='<i class="fa-solid fa-paper-plane"></i> Reply'; }
        };
    }
    _try();
}

// "Posting as" hint above new post form
function _forumNameHint() {
    function _try() {
        const panel=document.getElementById('forum-new-panel');
        if(!panel||document.getElementById('p14-fhint')){ setTimeout(_try,800); return; }
        const h=document.createElement('div');
        h.id='p14-fhint';
        h.style.cssText='font-size:.72rem;color:var(--text-muted);margin-bottom:8px;display:flex;align-items:center;gap:6px;';
        h.innerHTML=`<i class="fa-solid fa-user" style="color:var(--accent);font-size:.7rem;"></i>
            Posting as <strong id="p14-fhint-name" style="color:var(--text-main);margin-left:2px;">${_getDisplayName()}</strong>`;
        document.getElementById('forum-new-title')?.insertAdjacentElement('beforebegin',h);
    }
    setTimeout(_try,1500);
    document.addEventListener('click',e=>{ if(e.target?.closest?.('#forum-fab')) setTimeout(_forumNameHint,200); });
}

/* ================================================================
   5. TASK DRAG & DROP
   ================================================================ */
let _dragSrc = null;
function _addHandles() {
    document.querySelectorAll('#full-task-list .task-row').forEach(row => {
        if (row.dataset.p14h) return;
        row.dataset.p14h = '1';
        row.draggable = true;
        const inner = row.querySelector('.flex.items-center.gap-3');
        if (inner && !inner.querySelector('.task-drag-handle')) {
            const h=document.createElement('span');
            h.className='task-drag-handle';
            h.innerHTML='<i class="fa-solid fa-grip-vertical"></i>';
            inner.insertBefore(h,inner.firstChild);
        }
        row.addEventListener('dragstart',e=>{_dragSrc=row; row.classList.add('p14-dragging'); e.dataTransfer.effectAllowed='move';});
        row.addEventListener('dragend',()=>{ row.classList.remove('p14-dragging'); document.querySelectorAll('.task-row').forEach(r=>r.classList.remove('p14-drag-over')); _dragSrc=null; _saveOrder(); });
        row.addEventListener('dragover',e=>{ e.preventDefault(); if(_dragSrc&&_dragSrc!==row) row.classList.add('p14-drag-over'); });
        row.addEventListener('dragleave',()=>row.classList.remove('p14-drag-over'));
        row.addEventListener('drop',e=>{ e.preventDefault(); row.classList.remove('p14-drag-over'); if(!_dragSrc||_dragSrc===row)return; const p=row.parentNode,kids=[...p.children]; if(kids.indexOf(_dragSrc)<kids.indexOf(row)) p.insertBefore(_dragSrc,row.nextSibling); else p.insertBefore(_dragSrc,row); });
    });
}
function _saveOrder() {
    const list=document.getElementById('full-task-list'); if(!list)return;
    const order=[...list.querySelectorAll('.task-row')].map(r=>parseInt(r.id.replace('task-row-',''))).filter(n=>!isNaN(n));
    if(order.length) _dbS('os_task_order',order);
}
function _patchRenderTasks() {
    function _try() {
        if(typeof window.renderTasks!=='function'||window._p14_rtDone){ setTimeout(_try,400); return; }
        window._p14_rtDone = true;
        const _orig=window.renderTasks;
        window.renderTasks = function() {
            const order=_dbG('os_task_order',null);
            if(order?.length && typeof tasks!=='undefined'){
                const m={}; tasks.forEach(t=>m[t.id]=t);
                const s=[]; order.forEach(id=>{if(m[id])s.push(m[id]);}); tasks.forEach(t=>{if(!order.includes(t.id))s.push(t);});
                tasks.length=0; s.forEach(t=>tasks.push(t));
            }
            _orig();
            setTimeout(_addHandles,40);
        };
    }
    setTimeout(_try,900);
}

/* ================================================================
   6. STUDY HABITS — local dates, week-start setting
   ================================================================ */
function _getHabits() { return _dbG('os_habit_log',null) || _lsG('p9_habits',[]); }
function _streak(data) {
    if(!data.length) return 0;
    let s=0, check=_localDate();
    for(const d of [...data].sort().reverse()){
        if(d===check){ s++; const dt=new Date(check+'T12:00:00'); dt.setDate(dt.getDate()-1); check=_localDate(dt); }
        else if(d<check) break;
    }
    return s;
}
function _renderHabits(el) {
    if(!el) return;
    const data=_getHabits(), today=_localDate(), done=data.includes(today), s=_streak(data);
    const ws=_lsG('p9_week_start','mon');
    const sdow=ws==='sun'?0:1;
    const labels=ws==='sun'?['Su','Mo','Tu','We','Th','Fr','Sa']:['Mo','Tu','We','Th','Fr','Sa','Su'];
    const now=new Date(), dayOfWeek=now.getDay(), back=(dayOfWeek-sdow+7)%7;
    const start=new Date(now); start.setDate(now.getDate()-back);
    const week=Array.from({length:7},(_,i)=>{ const d=new Date(start); d.setDate(start.getDate()+i); const ds=_localDate(d); return{ds,done:data.includes(ds),isToday:ds===today,lbl:labels[i]}; });
    const wDone=week.filter(d=>d.done).length;
    let mx=0,cur=0;
    [...data].sort().forEach((d,i,a)=>{ cur = i&&Math.round((new Date(d+'T12:00:00')-new Date(a[i-1]+'T12:00:00'))/86400000)===1?cur+1:1; mx=Math.max(mx,cur); });
    el.innerHTML=`
        <div class="p14-hstats">
            <div class="p14-hstat"><span class="p14-hnum">${s}</span><span class="p14-hlbl">streak</span></div>
            <div class="p14-hstat"><span class="p14-hnum">${mx}</span><span class="p14-hlbl">best</span></div>
            <div class="p14-hstat"><span class="p14-hnum">${data.length}</span><span class="p14-hlbl">total</span></div>
        </div>
        <div class="p14-hweek">${week.map(d=>`<div class="p14-hwcol"><div class="p14-hwdot${d.done?' done':''}${d.isToday?' today':''}" title="${d.ds}"></div><span class="p14-hwlbl">${d.lbl}</span></div>`).join('')}</div>
        <div class="p14-hprog"><div class="p14-htrack"><div class="p14-hfill" style="width:${Math.round(wDone/7*100)}%"></div></div><span class="p14-hplbl">${wDone}/7 this week</span></div>
        <button class="p14-hbtn${done?' done':''}" onclick="_p14hcheck(this)" ${done?'disabled':''}>
            ${done?'<i class="fa-solid fa-circle-check"></i> Studied today':'<i class="fa-solid fa-circle-plus"></i> Log today as studied'}
        </button>`;
}
window._p14hcheck = function(btn) {
    const today=_localDate(), data=_getHabits();
    if(data.includes(today)) return;
    data.push(today); _lsS('p9_habits',data); _dbS('os_habit_log',data);
    const inner=btn.closest('#widget-habits')?.querySelector('.habit-inner');
    if(inner) _renderHabits(inner);
    _toast(`Day ${_streak(data)} — keep it up!`);
};
window._p9HabitCheck = window._p14hcheck;

function _upgradeHabits() {
    // Force CSS injection to prevent the glitch
    if (!document.getElementById('p14-habits-style')) {
        const style = document.createElement('style');
        style.id = 'p14-habits-style';
        style.innerHTML = `
            .p14-wrow { background: rgba(255,255,255,0.05) !important; backdrop-filter: blur(10px); }
            .p14-wtog { width: 34px; height: 18px; border-radius: 20px; position: relative; }
            .p14-wtog.on { background: var(--accent) !important; }
        `;
        document.head.appendChild(style);
    }
}

/* ================================================================
   7. RE-RENDERS — name change, tab switch
   ================================================================ */
function _patchRerenders() {
    // Name change → greeting + forum hint
    function _tryName(){ if(typeof window.setStudentName!=='function'||window._p14_snDone){setTimeout(_tryName,400);return;} window._p14_snDone=true; const o=window.setStudentName; window.setStudentName=function(v){o(v);if(typeof window.updateGreeting==='function')window.updateGreeting();const s=document.getElementById('p14-fhint-name');if(s)s.textContent=v||'Student';}; }
    _tryName();
    // switchTab → body class
    function _trySwitch(){ if(typeof window.switchTab!=='function'||window._p14_stDone){setTimeout(_trySwitch,400);return;} window._p14_stDone=true; const o=window.switchTab; window.switchTab=function(n){o(n);document.body.className=document.body.className.replace(/\bp11-tab-\S+/g,'').trim();document.body.classList.add('p11-tab-'+n);if(n==='dashboard'){setTimeout(()=>{const i=document.querySelector('#widget-habits .habit-inner');if(i)(window._renderHabits||_renderHabits)(i);},80);}if(n==='settings')setTimeout(()=>{_fixAvatarSize(document.getElementById('avatar-preview'));_fixAvatarSize(document.getElementById('p10-avatar-preview-tab'));},300);}; }
    _trySwitch();
}

/* ================================================================
   8. SETTINGS → FIREBASE (personalise keys)
   ================================================================ */
let _syncT=null;
function _qSync(){clearTimeout(_syncT);_syncT=setTimeout(()=>{if(!window.DB?.set)return;const b={};['p12_confetti_task','p12_confirm_task','p12_greeting_name','p12_clock_fmt','p12_hide_clock','p12_hide_streak','p12_radius','p12_sidebar_pos','p12_nav_size','p12_widget_gap','p12_status_msg','p12_custom_css','p13_font','p13_line_height','p13_bg_image','p13_bg_opacity','p13_widget_border','p13_task_style','p13_blur','p13_shadow','p13_confetti_style'].forEach(k=>{try{const v=localStorage.getItem(k);if(v!==null)b[k]=JSON.parse(v);}catch{}});if(Object.keys(b).length)window.DB.set('os_personalise',b);},1500);}
function _restorePersonalise(){function _t(){if(!window.DB?.get){setTimeout(_t,800);return;}const b=window.DB.get('os_personalise',null);if(!b)return;let n=0;Object.entries(b).forEach(([k,v])=>{if(localStorage.getItem(k)===null){try{localStorage.setItem(k,JSON.stringify(v));n++;}catch{}}});if(n)console.log('[p14] Restored',n,'personalise keys');}_setTimeout(_t,1800);}
function _wrapLS(){if(window._p14_lsw)return;window._p14_lsw=true;const o=localStorage.setItem.bind(localStorage);localStorage.setItem=function(k,v){o(k,v);if(typeof k==='string'&&(k.startsWith('p12_')||k.startsWith('p13_')||k.startsWith('wp_')))_qSync();};}

/* ================================================================
   9. CONFETTI STYLES
   ================================================================ */
function _patchConfetti(){function _t(){if(typeof window._p11fireConfetti!=='function'||window._p14_cfDone){setTimeout(_t,600);return;}window._p14_cfDone=true;window._p11fireConfetti=function(){let c=document.getElementById('p11-confetti-canvas');if(!c){c=document.createElement('canvas');c.id='p11-confetti-canvas';document.body.appendChild(c);}const ctx=c.getContext('2d');c.width=window.innerWidth;c.height=window.innerHeight;const acc=getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()||'#3b82f6';const cols=[acc,'#22c55e','#f59e0b','#ec4899','#8b5cf6','#fff'];const style=_lsG('p13_confetti_style','circles');const n=style==='emoji'?50:140;const ps=Array.from({length:n},()=>({x:Math.random()*c.width,y:-(Math.random()*200+20),r:Math.random()*7+3,sp:Math.random()*3+1.5,col:cols[Math.floor(Math.random()*cols.length)],ta:0,ts:Math.random()*.12+.04,vx:(Math.random()-.5)*3,em:['🎉','✨','🌟','🥳'][Math.floor(Math.random()*4)]}));let f=0;function draw(){ctx.clearRect(0,0,c.width,c.height);ps.forEach(p=>{ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.ta);if(style==='stars'){ctx.fillStyle=p.col;ctx.beginPath();for(let i=0;i<5;i++){const a1=i*4*Math.PI/5-Math.PI/2,a2=(i*4+2)*Math.PI/5-Math.PI/2;if(i===0)ctx.moveTo(Math.cos(a1)*p.r*1.4,Math.sin(a1)*p.r*1.4);else ctx.lineTo(Math.cos(a1)*p.r*1.4,Math.sin(a1)*p.r*1.4);ctx.lineTo(Math.cos(a2)*p.r*.55,Math.sin(a2)*p.r*.55);}ctx.closePath();ctx.fill();}else if(style==='emoji'){ctx.font=`${Math.floor(p.r*3.2)}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p.em,0,0);}else if(style==='bubbles'){ctx.strokeStyle=p.col;ctx.lineWidth=1.8;ctx.globalAlpha=.75;ctx.beginPath();ctx.arc(0,0,p.r*1.2,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;}else{ctx.fillStyle=p.col;ctx.beginPath();ctx.ellipse(0,0,p.r,p.r*.5,0,0,Math.PI*2);ctx.fill();}ctx.restore();p.y+=p.sp;p.x+=p.vx;p.ta+=p.ts;if(p.y>c.height+30){p.y=-30;p.x=Math.random()*c.width;}});f++;if(f<200)requestAnimationFrame(draw);else ctx.clearRect(0,0,c.width,c.height);}draw();};}_t();}

// small helper (typo fix)
function _setTimeout(fn, ms) { setTimeout(fn, ms); }

/* ================================================================
   INIT
   ================================================================ */
(function init() {
    const go = () => {
        _fixSearch();
        setTimeout(_fixSearch, 800);

        _patchAvatarSync();

        _replaceForumSubmitPost();
        _replaceForumSubmitReply();
        _trackActivePost();
        _replaceSrSubmit();
        _forumNameHint();

        _patchRenderTasks();
        _upgradeHabits();
        _patchRerenders();
        _patchConfetti();
        _wrapLS();
        _restorePersonalise();

        // Migrate old habit log to Firebase
        setTimeout(()=>{ if(window.DB?.get&&!window.DB.get('os_habit_log',null)){const d=_lsG('p9_habits',[]); if(d.length)window.DB.set('os_habit_log',d);}},2500);

        console.log('[patches14 v4] loaded');
    };
    document.readyState==='loading' ? document.addEventListener('DOMContentLoaded',()=>setTimeout(go,700)) : setTimeout(go,700);
})();
})();

(() => {
/* ================================================================
   StudentOS — profile-tasks-attendance.js
   NEW FEATURES:
   1. Background gradient — more visible (CSS only, features-forum.css)
   2. Formula solver — calculate missing variable, units, constants
   3. Formula variable metadata (extends formula add/edit modal)
   4. Sidebar navigation item hiding (settings section)
   5. Routine planner tab (weekly schedule builder)
   6. Attendance tracker tab (class attendance)
   7. Worksheet tab (chained formula workflow)
   8. Small avatar preview in Settings modal
   ================================================================ */

/* ── helpers ── */
const _p16lsG = (k, d) => { try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; } catch { return d; } };
const _p16lsS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const _p16dbG = (k, d) => { try { return window.DB?.get ? window.DB.get(k, d) : _p16lsG(k, d); } catch { return d; } };
const _p16dbS = (k, v) => { window.DB?.set ? window.DB.set(k, v) : _p16lsS(k, v); };
const _p16esc = s => { const d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML; };
const _p16id  = () => Math.random().toString(36).slice(2, 10);
const _p16toast = msg => { const t = document.getElementById('sos-toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3000); };
const _p16date = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');

/* ================================================================
   PHYSICS CONSTANTS
   ================================================================ */
const P16_CONSTANTS = {
    G:        { value: 6.674e-11,       label: 'Gravitational Constant', sym: 'G',    unit: 'm\u00b3/(kg\u00b7s\u00b2)' },
    k_B:      { value: 1.380649e-23,    label: 'Boltzmann Constant',     sym: 'k_B',  unit: 'J/K' },
    h_P:      { value: 6.62607015e-34,  label: 'Planck Constant',        sym: 'h',    unit: 'J\u00b7s' },
    hbar:     { value: 1.054571817e-34, label: 'Reduced Planck (\u210f)', sym: '\u210f', unit: 'J\u00b7s' },
    c_light:  { value: 299792458,       label: 'Speed of Light',         sym: 'c',    unit: 'm/s' },
    N_A:      { value: 6.02214076e23,   label: 'Avogadro Number',        sym: 'N_A',  unit: 'mol\u207b\u00b9' },
    R_gas:    { value: 8.314462,        label: 'Gas Constant',           sym: 'R',    unit: 'J/(mol\u00b7K)' },
    e_charge: { value: 1.602176634e-19, label: 'Elementary Charge',      sym: 'e',    unit: 'C' },
    eps0:     { value: 8.8541878128e-12,label: 'Vacuum Permittivity',    sym: '\u03b50', unit: 'F/m' },
    mu0:      { value: 1.25663706212e-6,label: 'Vacuum Permeability',    sym: '\u03bc0', unit: 'H/m' },
    g_acc:    { value: 9.80665,         label: 'Standard Gravity',       sym: 'g',    unit: 'm/s\u00b2' },
    sigma_sb: { value: 5.670374419e-8,  label: 'Stefan-Boltzmann',       sym: '\u03c3', unit: 'W/(m\u00b2\u00b7K\u2074)' },
    m_e:      { value: 9.1093837015e-31,label: 'Electron Mass',          sym: 'm_e',  unit: 'kg' },
    m_p:      { value: 1.67262192369e-27,label:'Proton Mass',            sym: 'm_p',  unit: 'kg' },
    u_amu:    { value: 1.66053906660e-27,label:'Atomic Mass Unit',       sym: 'u',    unit: 'kg' },
};

/* ================================================================
   UNIT CATEGORIES — conversion factors to SI base unit
   Special strings 'T_C' and 'T_F' trigger offset conversion.
   ================================================================ */
const P16_UNIT_CATS = {
    mass:         { base: 'kg',    label: 'Mass',         units: { kg:1, g:1e-3, mg:1e-6, lb:0.453592, oz:0.028349, t:1000 } },
    length:       { base: 'm',     label: 'Length',       units: { m:1, km:1e3, cm:1e-2, mm:1e-3, ft:0.3048, inch:0.0254, mi:1609.34, nm:1e-9 } },
    time:         { base: 's',     label: 'Time',         units: { s:1, ms:1e-3, min:60, h:3600, day:86400 } },
    force:        { base: 'N',     label: 'Force',        units: { N:1, kN:1e3, MN:1e6, lbf:4.44822 } },
    energy:       { base: 'J',     label: 'Energy',       units: { J:1, kJ:1e3, MJ:1e6, cal:4.184, kcal:4184, eV:1.602e-19, Wh:3600 } },
    power:        { base: 'W',     label: 'Power',        units: { W:1, kW:1e3, MW:1e6, hp:745.7, mW:1e-3 } },
    pressure:     { base: 'Pa',    label: 'Pressure',     units: { Pa:1, kPa:1e3, MPa:1e6, atm:101325, bar:1e5, mmHg:133.322, psi:6894.76 } },
    temperature:  { base: 'K',     label: 'Temperature',  units: { K:1, C:'T_C', F:'T_F' } },
    velocity:     { base: 'm/s',   label: 'Velocity',     units: { 'm/s':1, 'km/h':1/3.6, 'mph':0.44704, 'ft/s':0.3048 } },
    acceleration: { base: 'm/s\u00b2', label: 'Accel.',  units: { 'm/s\u00b2':1, 'g':9.80665, 'ft/s\u00b2':0.3048 } },
    frequency:    { base: 'Hz',    label: 'Frequency',    units: { Hz:1, kHz:1e3, MHz:1e6, GHz:1e9 } },
    voltage:      { base: 'V',     label: 'Voltage',      units: { V:1, mV:1e-3, kV:1e3 } },
    current:      { base: 'A',     label: 'Current',      units: { A:1, mA:1e-3, uA:1e-6 } },
    resistance:   { base: '\u03a9',label: 'Resistance',   units: { '\u03a9':1, 'k\u03a9':1e3, 'M\u03a9':1e6 } },
    charge:       { base: 'C',     label: 'Charge',       units: { C:1, mC:1e-3, uC:1e-6, nC:1e-9 } },
    angle:        { base: 'rad',   label: 'Angle',        units: { rad:1, deg:Math.PI/180 } },
    area:         { base: 'm\u00b2',label:'Area',          units: { 'm\u00b2':1, 'cm\u00b2':1e-4, 'mm\u00b2':1e-6, 'ft\u00b2':0.0929 } },
    volume:       { base: 'm\u00b3',label:'Volume',        units: { 'm\u00b3':1, L:1e-3, mL:1e-6, 'cm\u00b3':1e-6 } },
    dimensionless:{ base: '',      label: 'Dimensionless', units: { '\u2014':1 } },
};

function p16_toSI(value, cat, unit) {
    const c = P16_UNIT_CATS[cat]; if (!c) return +value;
    const f = c.units[unit];      if (f === undefined) return +value;
    if (f === 'T_C') return +value + 273.15;
    if (f === 'T_F') return (+value - 32) * 5/9 + 273.15;
    return +value * f;
}
function p16_fromSI(si, cat, unit) {
    const c = P16_UNIT_CATS[cat]; if (!c) return si;
    const f = c.units[unit];      if (f === undefined) return si;
    if (f === 'T_C') return si - 273.15;
    if (f === 'T_F') return (si - 273.15) * 9/5 + 32;
    return si / f;
}
function p16_fmt(n) {
    if (!isFinite(n)) return String(n);
    const a = Math.abs(n);
    if (a === 0) return '0';
    if (a >= 1e6 || (a < 1e-3 && a > 0)) return n.toExponential(4);
    return parseFloat(n.toPrecision(6)).toString();
}
/* Validate a colour is a safe CSS hex literal before embedding in style attributes */
function _p16safeColor(c) {
    return typeof c === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(c) ? c : '#3b82f6';
}

/* ================================================================
   MATH PREPROCESSOR & NUMERICAL SOLVER
   ================================================================ */
const P16_MATHFNS = new Set(['sin','cos','tan','asin','acos','atan','atan2','sqrt','abs',
    'log','ln','log10','exp','ceil','floor','round','min','max','PI','pi','Math','pow']);

function p16_prep(expr) {
    return expr
        .replace(/\^/g,      '**')
        .replace(/√\(([^)]+)\)/g, 'Math.sqrt($1)')
        .replace(/√([a-zA-Z0-9_.]+)/g, 'Math.sqrt($1)')
        .replace(/\bsqrt\s*\(/g,  'Math.sqrt(')
        .replace(/\babs\s*\(/g,   'Math.abs(')
        .replace(/\bsin\s*\(/g,   'Math.sin(')
        .replace(/\bcos\s*\(/g,   'Math.cos(')
        .replace(/\btan\s*\(/g,   'Math.tan(')
        .replace(/\basin\s*\(/g,  'Math.asin(')
        .replace(/\bacos\s*\(/g,  'Math.acos(')
        .replace(/\batan2\s*\(/g, 'Math.atan2(')
        .replace(/\batan\s*\(/g,  'Math.atan(')
        .replace(/\bln\s*\(/g,    'Math.log(')
        .replace(/\blog10\s*\(/g, 'Math.log10(')
        .replace(/\blog\s*\(/g,   'Math.log10(')
        .replace(/\bexp\s*\(/g,   'Math.exp(')
        .replace(/\bPI\b/g,       'Math.PI')
        .replace(/\bpi\b/g,       'Math.PI');
}

function p16_detectVars(formula) {
    const constKeys = new Set(Object.keys(P16_CONSTANTS));
    const tokens = (formula.match(/[a-zA-Z_][a-zA-Z0-9_]*/g) || []);
    const seen = new Set(), result = [];
    for (const t of tokens) {
        if (seen.has(t) || P16_MATHFNS.has(t) || constKeys.has(t)) continue;
        seen.add(t); result.push(t);
    }
    return result;
}

function p16_buildPreamble(knownVals, skip) {
    const constLines = Object.entries(P16_CONSTANTS)
        .map(([k, c]) => `const ${k} = ${c.value};`).join('\n');
    const knownLines = Object.entries(knownVals)
        .filter(([k]) => k !== skip)
        .map(([k, v]) => `const ${k} = ${Number(v)};`).join('\n');
    return constLines + '\n' + knownLines;
}

function p16_newton(fnSrc, targetVar, x0) {
    const f = new Function(targetVar, fnSrc);
    let x = x0, H = 1e-8;
    for (let i = 0; i < 3000; i++) {
        let fx; try { fx = f(x); } catch { x = (Math.random()-.5)*100; continue; }
        if (!isFinite(fx)) { x = (Math.random()-.5)*100; continue; }
        if (Math.abs(fx) < 1e-9) return x;
        const h = Math.max(Math.abs(x)*H, H);
        let df; try { df = (f(x+h)-f(x-h))/(2*h); } catch { df = 0; }
        if (!isFinite(df) || Math.abs(df)<1e-20) { x += (Math.random()-.5)*10; continue; }
        const step = fx/df;
        x -= Math.max(Math.min(step,1e8),-1e8);
        if (!isFinite(x)) x = (Math.random()-.5)*100;
    }
    throw new Error('Solver did not converge. Check values or formula.');
}

function p16_solveFor(formula, knownVals, targetVar) {
    const eq = formula.indexOf('=');
    if (eq < 0) throw new Error('Formula must contain "=" (e.g. F = m * a)');
    const lhsP = p16_prep(formula.slice(0, eq).trim());
    const rhsP = p16_prep(formula.slice(eq+1).trim());
    const pre  = p16_buildPreamble(knownVals, targetVar);
    if (lhsP === targetVar) { const fn = new Function(`${pre}\nreturn (${rhsP});`); const r = fn(); if (!isFinite(r)) throw new Error('Result not finite — check values'); return r; }
    if (rhsP === targetVar) { const fn = new Function(`${pre}\nreturn (${lhsP});`); const r = fn(); if (!isFinite(r)) throw new Error('Result not finite — check values'); return r; }
    const src = `${pre}\nreturn (${lhsP})-(${rhsP});`;
    const guesses = [1,-1,10,-10,100,-100,0.1,1e4,-1e4,0.001];
    let lastErr;
    for (const g of guesses) { try { return p16_newton(src, targetVar, g); } catch(e) { lastErr = e; } }
    throw lastErr || new Error('Could not solve');
}

/* ================================================================
   FORMULA SOLVER MODAL
   ================================================================ */
let _p16_slvFid    = null;
let _p16_slvTarget = null;
let _p16_slvVars   = [];

function _p16_injectSolverModal() {
    if (document.getElementById('modal-formula-solve')) return;
    const ov = document.getElementById('modal-overlay'); if (!ov) return;
    const m = document.createElement('div');
    m.id        = 'modal-formula-solve';
    m.className = 'hidden modal-panel min-card p-0 bg-[var(--bg-color)] border border-[var(--glass-border)] max-h-[90vh] overflow-hidden flex flex-col';
    m.style.width = '520px';
    m.innerHTML = `
        <div class="px-7 py-5 border-b border-[var(--glass-border)] flex justify-between items-center flex-shrink-0">
            <div>
                <h3 class="text-lg font-medium" id="p16-slv-title">Solve Formula</h3>
                <div id="p16-slv-expr" style="font-size:.72rem;color:var(--text-muted);font-family:'JetBrains Mono',monospace;margin-top:2px;"></div>
            </div>
            <button onclick="closeModals()" style="background:none;border:none;cursor:pointer;color:var(--text-muted);font-size:1.1rem;" class="hover:opacity-70 transition"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="overflow-y-auto flex-1 px-7 py-5">
            <div class="text-xs uppercase tracking-widest font-bold mb-3" style="color:var(--text-muted);">
                Variables — click <i class="fa-solid fa-question" style="font-size:.6rem;"></i> to mark the unknown
            </div>
            <div id="p16-slv-vars"></div>
            <div class="mt-5">
                <button class="p16-const-toggle" onclick="p16_toggleConst()">
                    <i class="fa-solid fa-atom" style="color:var(--accent);font-size:.75rem;"></i>
                    Physics Constants Reference
                    <i class="fa-solid fa-chevron-down" id="p16-const-chev" style="font-size:.58rem;margin-left:auto;transition:transform .2s;"></i>
                </button>
                <div id="p16-const-list" class="p16-const-list" style="display:none;"></div>
            </div>
            <div id="p16-slv-err" class="mt-3 text-xs p-3 rounded-xl hidden" style="background:rgba(239,68,68,.1);color:#f87171;border:1px solid rgba(239,68,68,.2);"></div>
            <div id="p16-slv-result" class="mt-4 hidden"></div>
        </div>
        <div class="px-7 py-4 border-t border-[var(--glass-border)] flex gap-3 flex-shrink-0">
            <button onclick="p16_solve()" class="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition" style="background:var(--accent);">
                <i class="fa-solid fa-calculator" style="margin-right:6px;"></i>Solve
            </button>
            <button onclick="closeModals()" class="px-5 py-2.5 rounded-xl text-sm" style="background:var(--glass-hover);color:var(--text-muted);">
                Close
            </button>
        </div>`;
    ov.appendChild(m);
    // populate constants
    const cl = m.querySelector('#p16-const-list');
    if (cl) cl.innerHTML = Object.entries(P16_CONSTANTS).map(([, c]) =>
        `<div class="p16-const-item" title="${c.label}: ${c.value} ${c.unit}">
            <span class="ci-sym">${_p16esc(c.sym)}</span>
            <span class="ci-lbl">${_p16esc(c.label)}</span>
            <span class="ci-val">${c.value < 1e-4 || c.value > 1e6 ? c.value.toExponential(3) : c.value} ${_p16esc(c.unit)}</span>
        </div>`
    ).join('');
}

window.p16_toggleConst = function() {
    const l = document.getElementById('p16-const-list');
    const ch = document.getElementById('p16-const-chev');
    if (!l) return;
    const open = l.style.display !== 'none';
    l.style.display = open ? 'none' : 'grid';
    if (ch) ch.style.transform = open ? '' : 'rotate(180deg)';
};

window.p16_openSolver = function(fid) {
    _p16_injectSolverModal();
    const formulas = _p16dbG('os_formulas', []);
    const f = formulas.find(x => x.id === fid);
    if (!f) { _p16toast('Formula not found'); return; }
    _p16_slvFid = fid;
    document.getElementById('p16-slv-title').textContent = f.title || 'Solve';
    document.getElementById('p16-slv-expr').textContent  = f.formula || '';
    const detected  = p16_detectVars(f.formula || '');
    const savedVars = f.vars || [];
    _p16_slvVars = detected.map(sym => {
        const meta = savedVars.find(v => v.sym === sym) || {};
        return { sym, name: meta.name || sym, cat: meta.cat || 'dimensionless', unit: meta.unit || '' };
    });
    _p16_slvTarget = _p16_slvVars[0]?.sym || null;
    _p16_renderSolverVars();
    const err = document.getElementById('p16-slv-err'); if (err) err.classList.add('hidden');
    const res = document.getElementById('p16-slv-result'); if (res) res.classList.add('hidden');
    if (typeof openModal === 'function') openModal('modal-formula-solve');
};

function _p16_renderSolverVars() {
    const el = document.getElementById('p16-slv-vars'); if (!el) return;
    el.innerHTML = _p16_slvVars.map(v => {
        const catDef = P16_UNIT_CATS[v.cat] || P16_UNIT_CATS.dimensionless;
        const uOpts  = Object.keys(catDef.units).map(u =>
            `<option value="${_p16esc(u)}" ${u === v.unit ? 'selected' : ''}>${_p16esc(u)}</option>`).join('');
        const isSolve = v.sym === _p16_slvTarget;
        return `<div class="p16-var-row">
            <div>
                <div class="p16-var-sym">${_p16esc(v.sym)}</div>
                <div class="p16-var-name">${_p16esc(v.name)}</div>
            </div>
            <input type="number" step="any" class="p16-var-input" id="p16-vi-${_p16esc(v.sym)}"
                placeholder="${isSolve ? 'will be solved\u2026' : 'enter value\u2026'}"
                ${isSolve ? 'disabled style="opacity:.45;"' : ''}>
            <select class="p16-var-unit" id="p16-vu-${_p16esc(v.sym)}">${uOpts}</select>
            <button class="p16-var-solve-btn${isSolve ? ' active' : ''}"
                onclick="p16_setTarget('${_p16esc(v.sym)}')" title="Solve for ${_p16esc(v.sym)}">
                <i class="fa-solid fa-question"></i>
            </button>
        </div>`;
    }).join('');
}

window.p16_setTarget = function(sym) {
    _p16_slvTarget = sym;
    _p16_renderSolverVars();
    const res = document.getElementById('p16-slv-result'); if (res) res.classList.add('hidden');
};

window.p16_solve = function() {
    const errEl = document.getElementById('p16-slv-err');
    const resEl = document.getElementById('p16-slv-result');
    errEl.classList.add('hidden'); resEl.classList.add('hidden');
    if (!_p16_slvTarget) { errEl.textContent='Select the unknown variable first (click ?)'; errEl.classList.remove('hidden'); return; }
    const formulas = _p16dbG('os_formulas', []);
    const f = formulas.find(x => x.id === _p16_slvFid);
    if (!f) return;
    const knownVals = {};
    for (const v of _p16_slvVars) {
        if (v.sym === _p16_slvTarget) continue;
        const inp = document.getElementById('p16-vi-' + v.sym);
        const raw = inp ? inp.value.trim() : '';
        if (raw === '') continue;
        const us  = document.getElementById('p16-vu-' + v.sym);
        const unit = us ? us.value : (P16_UNIT_CATS[v.cat]?.base ?? '');
        knownVals[v.sym] = p16_toSI(parseFloat(raw), v.cat, unit);
    }
    try {
        const siResult = p16_solveFor(f.formula, knownVals, _p16_slvTarget);
        const tMeta    = _p16_slvVars.find(v => v.sym === _p16_slvTarget) || {};
        const outUnitSel = document.getElementById('p16-vu-' + _p16_slvTarget);
        const outUnit    = outUnitSel ? outUnitSel.value : (P16_UNIT_CATS[tMeta.cat]?.base ?? '');
        const displayed  = p16_fromSI(siResult, tMeta.cat, outUnit);
        const siBase     = P16_UNIT_CATS[tMeta.cat]?.base ?? '';
        window._p16LastResult = { sym: _p16_slvTarget, value: siResult, unit: siBase };
        resEl.innerHTML = `<div class="p16-result-box">
            <div class="p16-result-lbl">Result</div>
            <div><span class="p16-result-val">${p16_fmt(displayed)}</span><span class="p16-result-unit">${_p16esc(outUnit)}</span></div>
            ${siBase && siBase !== outUnit ? `<div style="font-size:.68rem;color:var(--text-muted);margin-top:2px;">${_p16esc(_p16_slvTarget)} = ${p16_fmt(siResult)} ${_p16esc(siBase)} (SI)</div>` : ''}
            <div class="p16-result-saverow">
                <input type="text" id="p16-save-name" class="p16-var-input" style="flex:1;"
                    placeholder="Save as name (for worksheet)\u2026" value="${_p16esc(_p16_slvTarget)}">
                <button onclick="p16_saveToWS()" class="p16-fv-btn" style="padding:5px 11px;height:auto;">
                    <i class="fa-solid fa-bookmark" style="margin-right:4px;"></i>Save
                </button>
            </div>
        </div>`;
        resEl.classList.remove('hidden');
    } catch(e) {
        errEl.textContent = e.message || 'Solve failed';
        errEl.classList.remove('hidden');
    }
};

window.p16_saveToWS = function() {
    const nameEl = document.getElementById('p16-save-name');
    const name   = nameEl ? nameEl.value.trim() : (_p16_slvTarget || '');
    if (!name || !window._p16LastResult) return;
    const ws = _p16dbG('os_worksheet', { steps:[], savedValues:{} });
    ws.savedValues[name] = { value: window._p16LastResult.value, unit: window._p16LastResult.unit };
    _p16dbS('os_worksheet', ws);
    _p16toast(`"${name}" = ${p16_fmt(window._p16LastResult.value)} saved to worksheet`);
};

/* ── Add Solve button to every formula card (MutationObserver) ── */
function _p16_watchFormulaList() {
    function _attach(list) {
        list.querySelectorAll('.formula-card:not([data-p16s])').forEach(card => {
            card.dataset.p16s = '1';
            const acts = card.querySelector('.formula-card-actions'); if (!acts) return;
            const editBtn = acts.querySelector('[onclick*="formulaEdit"]'); if (!editBtn) return;
            const m = editBtn.getAttribute('onclick').match(/formulaEdit\(['"]([^'"]+)['"]\)/); if (!m) return;
            const btn = document.createElement('button');
            btn.title   = 'Solve for variable';
            btn.innerHTML = '<i class="fa-solid fa-calculator"></i>';
            btn.onclick = () => p16_openSolver(m[1]);
            acts.insertBefore(btn, acts.firstChild);
        });
    }
    function _try() {
        const l = document.getElementById('formula-list');
        if (!l) { setTimeout(_try, 1000); return; }
        _attach(l);
        new MutationObserver(() => _attach(l)).observe(l, { childList: true });
    }
    _try();
}

/* ================================================================
   FORMULA MODAL — VARIABLE METADATA SECTION
   ================================================================ */
function _p16_enhanceFormulaModal() {
    function _try() {
        const modal = document.getElementById('modal-formula');
        if (!modal || window._p16_fmDone) { setTimeout(_try, 700); return; }
        window._p16_fmDone = true;

        // Observe modal becoming visible
        new MutationObserver(() => {
            if (!modal.classList.contains('hidden') && !modal.querySelector('.p16-formula-vars')) {
                _p16_injectVarSection(modal, []);
            }
        }).observe(modal, { attributes: true, attributeFilter: ['class'] });

        // Patch formulaOpenModal to pre-fill saved vars
        const origOpen = window.formulaOpenModal;
        if (origOpen && !window._p16_foP) {
            window._p16_foP = true;
            window.formulaOpenModal = function(id) {
                origOpen(id);
                setTimeout(() => {
                    let vars = [];
                    if (id) {
                        const f = _p16dbG('os_formulas', []).find(x => x.id === id);
                        if (f) vars = f.vars || [];
                    }
                    let section = modal.querySelector('.p16-formula-vars');
                    if (!section) { _p16_injectVarSection(modal, vars); }
                    else { _p16_populateVars(section, vars); }
                    if (!vars.length) p16_autoDetectVars();
                }, 60);
            };
        }

        // Patch formulaSave to persist var metadata
        const origSave = window.formulaSave;
        if (origSave && !window._p16_fsP) {
            window._p16_fsP = true;
            window.formulaSave = function() {
                const vars  = _p16_collectModalVars();
                const rawId = document.getElementById('formula-modal-id')?.value;
                origSave();
                setTimeout(() => {
                    const title = document.getElementById('formula-modal-title')?.value?.trim();
                    const items = _p16dbG('os_formulas', []);
                    const f = rawId ? items.find(x => x.id === rawId) : items.find(x => x.title === title);
                    if (f && vars.length) { f.vars = vars; _p16dbS('os_formulas', items); }
                }, 120);
            };
        }
    }
    _try();
}

function _p16_injectVarSection(modal, vars) {
    const ta = modal.querySelector('#formula-modal-formula'); if (!ta) return;
    const sec = document.createElement('div');
    sec.className = 'p16-formula-vars';
    sec.innerHTML = `
        <div class="p16-fv-header">
            <div class="p16-fv-title"><i class="fa-solid fa-tags" style="margin-right:5px;color:var(--accent);"></i>Variables & Units</div>
            <button class="p16-fv-btn" onclick="p16_autoDetectVars()">
                <i class="fa-solid fa-wand-magic-sparkles" style="margin-right:3px;"></i>Detect
            </button>
        </div>
        <div id="p16-fv-rows"></div>`;
    ta.parentElement.insertBefore(sec, ta.nextSibling);
    _p16_populateVars(sec, vars);
}

window.p16_autoDetectVars = function() {
    const ta  = document.getElementById('formula-modal-formula'); if (!ta) return;
    const modal = document.getElementById('modal-formula'); if (!modal) return;
    const detected = p16_detectVars(ta.value || '');
    let sec = modal.querySelector('.p16-formula-vars');
    if (!sec) { _p16_injectVarSection(modal, []); sec = modal.querySelector('.p16-formula-vars'); }
    if (!sec) return;
    const existing = _p16_collectModalVars();
    const existMap = {}; existing.forEach(v => { existMap[v.sym] = v; });
    const merged   = detected.map(sym => existMap[sym] || { sym, name: sym, cat: 'dimensionless', unit: '' });
    _p16_populateVars(sec, merged);
};

function _p16_populateVars(section, vars) {
    const rows = section.querySelector('#p16-fv-rows'); if (!rows) return;
    const catOpts = Object.entries(P16_UNIT_CATS)
        .map(([k, c]) => `<option value="${k}">${c.label}</option>`).join('');
    rows.innerHTML = (vars || []).map(v => {
        const catDef = P16_UNIT_CATS[v.cat || 'dimensionless'] || P16_UNIT_CATS.dimensionless;
        const uOpts  = Object.keys(catDef.units).map(u =>
            `<option value="${_p16esc(u)}" ${v.unit === u ? 'selected' : ''}>${_p16esc(u)}</option>`).join('');
        const catOptsSelected = Object.entries(P16_UNIT_CATS)
            .map(([k, c]) => `<option value="${k}" ${v.cat === k ? 'selected' : ''}>${c.label}</option>`).join('');
        return `<div class="p16-fv-row" data-sym="${_p16esc(v.sym)}">
            <div class="p16-fv-sym-lbl">${_p16esc(v.sym)}</div>
            <input type="text" class="bare-input p16-fv-ni" value="${_p16esc(v.name||v.sym)}" placeholder="Name" style="font-size:.78rem;">
            <select class="p16-var-unit p16-fv-ci" onchange="p16_refreshUnits(this)">${catOptsSelected}</select>
            <select class="p16-var-unit p16-fv-ui">${uOpts}</select>
            <button class="p16-fv-del" onclick="this.closest('.p16-fv-row').remove()" title="Remove">
                <i class="fa-solid fa-xmark"></i>
            </button>
        </div>`;
    }).join('');
}

window.p16_refreshUnits = function(catSel) {
    const row = catSel.closest('.p16-fv-row'); if (!row) return;
    const uSel   = row.querySelector('.p16-fv-ui'); if (!uSel) return;
    const catDef = P16_UNIT_CATS[catSel.value] || P16_UNIT_CATS.dimensionless;
    uSel.innerHTML = Object.keys(catDef.units).map(u => `<option value="${u}">${u}</option>`).join('');
};

function _p16_collectModalVars() {
    return [...document.querySelectorAll('#modal-formula .p16-fv-row')].map(r => ({
        sym:  r.dataset.sym || '',
        name: (r.querySelector('.p16-fv-ni')?.value || '').trim(),
        cat:  r.querySelector('.p16-fv-ci')?.value || 'dimensionless',
        unit: r.querySelector('.p16-fv-ui')?.value || '',
    })).filter(v => v.sym);
}

/* ================================================================
   SIDEBAR NAVIGATION HIDING
   ================================================================ */
const P16_NAV_ITEMS = [
    { id:'tasks',      label:'Tasks',        icon:'fa-check-circle'   },
    { id:'calendar',   label:'Calendar',     icon:'fa-calendar-alt'   },
    { id:'notes',      label:'Notes',        icon:'fa-book'           },
    { id:'whiteboard', label:'Whiteboard',   icon:'fa-pencil'         },
    { id:'cards',      label:'Flashcards',   icon:'fa-clone'          },
    { id:'grades',     label:'Grades',       icon:'fa-chart-bar'      },
    { id:'calc',       label:'Calculator',   icon:'fa-calculator'     },
    { id:'focus',      label:'Focus Timer',  icon:'fa-hourglass-half' },
    { id:'music',      label:'Music',        icon:'fa-music'          },
    { id:'formulas',   label:'Formulas',     icon:'fa-square-root-alt'},
    { id:'forum',      label:'Forum',        icon:'fa-comments'       },
    { id:'routine',    label:'Routine',      icon:'fa-calendar-week'  },
    { id:'attendance', label:'Attendance',   icon:'fa-user-check'     },
    { id:'worksheet',  label:'Worksheet',    icon:'fa-layer-group'    },
];

function _p16_applyNavHide() {
    const hidden = _p16lsG('p16_nav_hidden', []);
    P16_NAV_ITEMS.forEach(item => {
        const btn = document.getElementById('btn-' + item.id);
        if (btn) btn.style.display = hidden.includes(item.id) ? 'none' : '';
    });
}

function _p16_injectNavSettings() {
    function _try() {
        const modal = document.getElementById('modal-settings');
        if (!modal || document.getElementById('p16-nav-settings-section')) { setTimeout(_try, 900); return; }
        const hidden  = _p16lsG('p16_nav_hidden', []);
        const content = modal.querySelector('.overflow-y-auto'); if (!content) return;
        const sec = document.createElement('div');
        sec.id        = 'p16-nav-settings-section';
        sec.className = 'settings-section';
        sec.innerHTML = `
            <div class="text-xs text-[var(--text-muted)] uppercase tracking-widest font-bold mb-2">Navigation Items</div>
            <p class="text-xs mb-3" style="color:var(--text-muted);">Toggle to show or hide tabs. Dashboard is always visible.</p>
            <div class="space-y-2" id="p16-nav-list">
                ${P16_NAV_ITEMS.map(item => {
                    const vis = !hidden.includes(item.id);
                    return `<div class="p16-nav-toggle-row">
                        <div class="p16-nav-toggle-info">
                            <div class="p16-nav-icon">
                                <i class="fa-solid ${item.icon}" style="color:var(--accent);"></i>
                            </div>
                            <span class="text-sm">${_p16esc(item.label)}</span>
                        </div>
                        <button id="p16-ntog-${item.id}" onclick="p16_toggleNav('${item.id}')"
                            class="w-12 h-6 rounded-full relative transition border"
                            style="${vis ? 'background:var(--accent);border-color:transparent;' : 'background:var(--glass-hover);border-color:var(--glass-border);'}">
                            <div class="w-4 h-4 bg-white rounded-full absolute top-1 transition-transform"
                                style="${vis ? 'left:calc(100% - 18px);' : 'left:2px;'}"></div>
                        </button>
                    </div>`;
                }).join('')}
            </div>`;
        content.appendChild(sec);
        _p16_applyNavHide();
    }
    _try();
}

window.p16_toggleNav = function(id) {
    const hidden = _p16lsG('p16_nav_hidden', []);
    const idx    = hidden.indexOf(id);
    if (idx >= 0) hidden.splice(idx, 1); else hidden.push(id);
    _p16lsS('p16_nav_hidden', hidden);
    const btn   = document.getElementById('p16-ntog-' + id);
    const nowVis = !hidden.includes(id);
    if (btn) {
        btn.style.background    = nowVis ? 'var(--accent)' : 'var(--glass-hover)';
        btn.style.borderColor   = nowVis ? 'transparent' : 'var(--glass-border)';
        const dot = btn.querySelector('div');
        if (dot) dot.style.left = nowVis ? 'calc(100% - 18px)' : '2px';
    }
    _p16_applyNavHide();
};

/* ================================================================
   PATCH switchTab — support new tabs
   ================================================================ */
const P16_NEW_TABS = ['routine','attendance','worksheet'];

function _p16_patchSwitchTab() {
    function _try() {
        if (typeof window.switchTab !== 'function' || window._p16_stDone) { setTimeout(_try, 400); return; }
        window._p16_stDone = true;
        const orig = window.switchTab;
        window.switchTab = function(name) {
            orig(name);
            P16_NEW_TABS.forEach(t => {
                const v = document.getElementById('view-' + t);
                const b = document.getElementById('btn-' + t);
                if (v) v.classList.toggle('hidden', t !== name);
                if (b) b.classList.toggle('active', t === name);
            });
            if (name === 'routine')    { p16_renderRoutine();    }
            if (name === 'attendance') { p16_renderAttendance(); }
            if (name === 'worksheet')  { p16_wsRender(); p16_wsRenderLibrary(); }
        };
    }
    _try();
}

/* ── Inject sidebar nav buttons for new tabs ── */
function _p16_injectNavButtons() {
    function _try() {
        const col = document.querySelector('nav .flex.flex-col');
        if (!col) { setTimeout(_try, 500); return; }
        const NEW_BTNS = [
            { id:'routine',    icon:'fa-calendar-week', tip:'Routine'    },
            { id:'attendance', icon:'fa-user-check',    tip:'Attendance' },
            { id:'worksheet',  icon:'fa-layer-group',   tip:'Worksheet'  },
        ];
        NEW_BTNS.forEach(b => {
            if (document.getElementById('btn-' + b.id)) return;
            const btn = document.createElement('button');
            btn.id          = 'btn-' + b.id;
            btn.className   = 'nav-btn';
            btn.setAttribute('data-tooltip', b.tip);
            btn.innerHTML   = `<i class="fa-solid ${b.icon} text-xl"></i>`;
            btn.onclick     = () => typeof window.switchTab === 'function' && window.switchTab(b.id);
            col.appendChild(btn);
        });
        _p16_applyNavHide();
    }
    _try();
}

/* ================================================================
   ROUTINE PLANNER TAB
   ================================================================ */
const P16_DAYS = [
    { key:'mon', label:'Mon' }, { key:'tue', label:'Tue' },
    { key:'wed', label:'Wed' }, { key:'thu', label:'Thu' },
    { key:'fri', label:'Fri' }, { key:'sat', label:'Sat' },
    { key:'sun', label:'Sun' },
];
let _p16_editRid = null;

function _p16_injectRoutineTab() {
    if (document.getElementById('view-routine')) return;
    const main = document.getElementById('main-scroll'); if (!main) return;

    const v = document.createElement('div');
    v.id        = 'view-routine';
    v.className = 'hidden fade-in h-full flex flex-col';
    v.innerHTML = `
        <div class="flex items-center justify-between mb-5 flex-shrink-0">
            <h1 class="text-3xl font-light">Weekly Routine</h1>
            <button onclick="p16_openRoutineAdd(null)"
                class="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition"
                style="background:var(--accent);">
                <i class="fa-solid fa-plus"></i>Add Block
            </button>
        </div>
        <div class="p16-routine-grid">
            ${P16_DAYS.map(d => `
                <div class="p16-day-col">
                    <div class="p16-day-hdr" id="p16-dhdr-${d.key}">${d.label}</div>
                    <div id="p16-dblk-${d.key}"></div>
                    <button class="p16-day-add" onclick="p16_openRoutineAdd('${d.key}')">
                        <i class="fa-solid fa-plus"></i>
                    </button>
                </div>`).join('')}
        </div>`;
    main.appendChild(v);

    // Routine edit modal
    if (!document.getElementById('modal-routine-edit')) {
        const ov = document.getElementById('modal-overlay'); if (!ov) return;
        const m = document.createElement('div');
        m.id        = 'modal-routine-edit';
        m.className = 'hidden modal-panel min-card p-7 bg-[var(--bg-color)] border border-[var(--glass-border)]';
        m.style.width = '380px';
        m.innerHTML = `
            <h3 class="text-lg font-medium mb-5" id="p16-re-hd">Add Routine Block</h3>
            <input type="hidden" id="p16-re-id">
            <div class="space-y-3">
                <div>
                    <label class="text-xs text-[var(--text-muted)] uppercase tracking-widest font-bold mb-1 block">Activity</label>
                    <input type="text" id="p16-re-label" placeholder="e.g. Study Physics" class="bare-input w-full text-sm">
                </div>
                <div class="flex gap-3">
                    <div class="flex-1">
                        <label class="text-xs text-[var(--text-muted)] uppercase tracking-widest font-bold mb-1 block">Day</label>
                        <select id="p16-re-day" class="bare-input w-full text-sm bg-transparent">
                            ${P16_DAYS.map(d=>`<option value="${d.key}">${d.label}</option>`).join('')}
                        </select>
                    </div>
                    <div class="flex-1">
                        <label class="text-xs text-[var(--text-muted)] uppercase tracking-widest font-bold mb-1 block">Start Time</label>
                        <input type="time" id="p16-re-time" class="bare-input w-full text-sm" value="09:00">
                    </div>
                </div>
                <div>
                    <label class="text-xs text-[var(--text-muted)] uppercase tracking-widest font-bold mb-1 block">Duration (min)</label>
                    <input type="number" id="p16-re-dur" class="bare-input w-full text-sm" value="60" min="5" step="5">
                </div>
                <div>
                    <label class="text-xs text-[var(--text-muted)] uppercase tracking-widest font-bold mb-1 block">Color</label>
                    <div class="flex gap-2 flex-wrap" id="p16-re-colors">
                        ${['#3b82f6','#22c55e','#f59e0b','#ef4444','#8b5cf6','#ec4899','#14b8a6','#f97316'].map(c =>
                            `<button onclick="p16_rCol('${c}')" id="p16-rc-${c.slice(1)}"
                                style="width:28px;height:28px;border-radius:50%;background:${c};border:2px solid transparent;cursor:pointer;transition:all .15s;"
                                class="hover:scale-110"></button>`).join('')}
                    </div>
                    <input type="hidden" id="p16-re-color" value="#3b82f6">
                </div>
            </div>
            <div id="p16-re-err" class="text-red-400 text-xs mt-3 min-h-[16px]"></div>
            <div class="flex gap-3 mt-5">
                <button onclick="p16_saveRoutine()"
                    class="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold hover:opacity-90 transition"
                    style="background:var(--accent);">Save</button>
                <button onclick="closeModals()"
                    class="px-4 py-2.5 rounded-xl text-sm hover:opacity-80 transition"
                    style="background:var(--glass-hover);color:var(--text-muted);">Cancel</button>
                <button id="p16-re-del" onclick="p16_delRoutine()"
                    class="px-4 py-2.5 rounded-xl text-sm hidden"
                    style="background:rgba(239,68,68,.1);color:#f87171;">Delete</button>
            </div>`;
        ov.appendChild(m);
    }
}

window.p16_rCol = function(c) {
    document.getElementById('p16-re-color').value = c;
    document.querySelectorAll('[id^="p16-rc-"]').forEach(b => b.style.borderColor='transparent');
    const b = document.getElementById('p16-rc-' + c.slice(1));
    if (b) b.style.borderColor='rgba(255,255,255,.75)';
};

window.p16_openRoutineAdd = function(day) {
    _p16_editRid = null;
    document.getElementById('p16-re-hd').textContent = 'Add Routine Block';
    document.getElementById('p16-re-id').value       = '';
    document.getElementById('p16-re-label').value    = '';
    document.getElementById('p16-re-time').value     = '09:00';
    document.getElementById('p16-re-dur').value      = '60';
    document.getElementById('p16-re-err').textContent= '';
    document.getElementById('p16-re-del')?.classList.add('hidden');
    p16_rCol('#3b82f6');
    if (day) { const s=document.getElementById('p16-re-day'); if(s) s.value=day; }
    if (typeof openModal==='function') openModal('modal-routine-edit');
};

window.p16_openRoutineEdit = function(id) {
    const items = _p16dbG('os_routine', []);
    const item  = items.find(x => x.id === id); if (!item) return;
    _p16_editRid = id;
    document.getElementById('p16-re-hd').textContent  = 'Edit Routine Block';
    document.getElementById('p16-re-id').value        = id;
    document.getElementById('p16-re-label').value     = item.label  || '';
    document.getElementById('p16-re-time').value      = item.time   || '09:00';
    document.getElementById('p16-re-dur').value       = item.duration || 60;
    document.getElementById('p16-re-err').textContent = '';
    document.getElementById('p16-re-del')?.classList.remove('hidden');
    p16_rCol(item.color || '#3b82f6');
    const s = document.getElementById('p16-re-day'); if(s) s.value = item.day || 'mon';
    if (typeof openModal==='function') openModal('modal-routine-edit');
};

window.p16_saveRoutine = function() {
    const label    = document.getElementById('p16-re-label')?.value.trim();
    const day      = document.getElementById('p16-re-day')?.value;
    const time     = document.getElementById('p16-re-time')?.value   || '09:00';
    const duration = parseInt(document.getElementById('p16-re-dur')?.value || '60');
    const color    = document.getElementById('p16-re-color')?.value  || '#3b82f6';
    const errEl    = document.getElementById('p16-re-err');
    if (!label) { if(errEl) errEl.textContent='Activity name is required'; return; }
    if (errEl) errEl.textContent = '';
    let items = _p16dbG('os_routine', []);
    if (_p16_editRid) items = items.map(x => x.id===_p16_editRid ? {...x,label,day,time,duration,color} : x);
    else              items.push({ id:_p16id(), label, day, time, duration, color });
    _p16dbS('os_routine', items);
    if (typeof closeModals==='function') closeModals();
    p16_renderRoutine();
};

window.p16_delRoutine = function() {
    if (!_p16_editRid) return;
    let items = _p16dbG('os_routine', []).filter(x => x.id !== _p16_editRid);
    _p16dbS('os_routine', items);
    if (typeof closeModals==='function') closeModals();
    p16_renderRoutine();
};

window.p16_renderRoutine = function() {
    const items   = _p16dbG('os_routine', []);
    const dow     = new Date().getDay(); // 0=Sun
    const todayKey = ['sun','mon','tue','wed','thu','fri','sat'][dow];
    P16_DAYS.forEach(d => {
        const col = document.getElementById('p16-dblk-' + d.key); if (!col) return;
        const hdr = document.getElementById('p16-dhdr-' + d.key);
        if (hdr) hdr.classList.toggle('today', d.key === todayKey);
        const dayItems = items.filter(x => x.day === d.key).sort((a,b) => a.time.localeCompare(b.time));
        col.innerHTML = dayItems.map(item => {
            const safeColor = _p16safeColor(item.color);
            const safeTime  = _p16esc(item.time || '');
            const safeDur   = parseInt(item.duration, 10) || 0;
            return `<div class="p16-routine-block" style="--bcolor:${safeColor}" onclick="p16_openRoutineEdit('${_p16esc(item.id)}')">
                <div class="p16-rb-time"><i class="fa-regular fa-clock" style="margin-right:3px;font-size:.55rem;"></i>${safeTime}</div>
                <div class="p16-rb-label">${_p16esc(item.label)}</div>
                <div class="p16-rb-dur">${safeDur} min</div>
            </div>`;
        }).join('');
    });
};

/* ================================================================
   ATTENDANCE TRACKER TAB
   ================================================================ */
let _p16_editCid = null;

function _p16_injectAttendanceTab() {
    if (document.getElementById('view-attendance')) return;
    const main = document.getElementById('main-scroll'); if (!main) return;

    const v = document.createElement('div');
    v.id        = 'view-attendance';
    v.className = 'hidden fade-in max-w-4xl mx-auto h-full flex flex-col';
    v.innerHTML = `
        <div class="flex items-center justify-between mb-5 flex-shrink-0">
            <h1 class="text-3xl font-light">Attendance</h1>
            <button onclick="p16_openCourseEdit(null)"
                class="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition"
                style="background:var(--accent);">
                <i class="fa-solid fa-plus"></i>Add Course
            </button>
        </div>
        <div class="flex-1 overflow-y-auto">
            <div id="p16-att-courses" class="space-y-3"></div>
        </div>`;
    main.appendChild(v);

    if (!document.getElementById('modal-attend-course')) {
        const ov = document.getElementById('modal-overlay'); if (!ov) return;
        const m = document.createElement('div');
        m.id        = 'modal-attend-course';
        m.className = 'hidden modal-panel min-card p-7 bg-[var(--bg-color)] border border-[var(--glass-border)]';
        m.style.width = '380px';
        m.innerHTML = `
            <h3 class="text-lg font-medium mb-5" id="p16-ac-hd">Add Course</h3>
            <input type="hidden" id="p16-ac-id">
            <div class="space-y-3">
                <div>
                    <label class="text-xs text-[var(--text-muted)] uppercase tracking-widest font-bold mb-1 block">Course Name</label>
                    <input type="text" id="p16-ac-name" placeholder="e.g. Mathematics" class="bare-input w-full text-sm">
                </div>
                <div>
                    <label class="text-xs text-[var(--text-muted)] uppercase tracking-widest font-bold mb-1 block">Schedule (optional)</label>
                    <input type="text" id="p16-ac-sched" placeholder="e.g. Mon/Wed 09:00" class="bare-input w-full text-sm">
                </div>
                <div>
                    <label class="text-xs text-[var(--text-muted)] uppercase tracking-widest font-bold mb-1 block">Attendance Goal (%)</label>
                    <input type="number" id="p16-ac-goal" class="bare-input w-full text-sm" value="80" min="1" max="100" step="5">
                </div>
                <div>
                    <label class="text-xs text-[var(--text-muted)] uppercase tracking-widest font-bold mb-1 block">Color</label>
                    <div class="flex gap-2 flex-wrap">
                        ${['#3b82f6','#22c55e','#f59e0b','#ef4444','#8b5cf6','#ec4899','#14b8a6','#f97316'].map(c =>
                            `<button onclick="p16_cCol('${c}')" id="p16-cc-${c.slice(1)}"
                                style="width:28px;height:28px;border-radius:50%;background:${c};border:2px solid transparent;cursor:pointer;transition:all .15s;"
                                class="hover:scale-110"></button>`).join('')}
                    </div>
                    <input type="hidden" id="p16-ac-color" value="#3b82f6">
                </div>
            </div>
            <div id="p16-ac-err" class="text-red-400 text-xs mt-3 min-h-[16px]"></div>
            <div class="flex gap-3 mt-5">
                <button onclick="p16_saveCourse()"
                    class="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold hover:opacity-90 transition"
                    style="background:var(--accent);">Save</button>
                <button onclick="closeModals()"
                    class="px-4 py-2.5 rounded-xl text-sm hover:opacity-80 transition"
                    style="background:var(--glass-hover);color:var(--text-muted);">Cancel</button>
                <button id="p16-ac-del" onclick="p16_delCourse()"
                    class="px-4 py-2.5 rounded-xl text-sm hidden"
                    style="background:rgba(239,68,68,.1);color:#f87171;">Delete</button>
            </div>`;
        ov.appendChild(m);
    }
}

window.p16_cCol = function(c) {
    document.getElementById('p16-ac-color').value = c;
    document.querySelectorAll('[id^="p16-cc-"]').forEach(b => b.style.borderColor='transparent');
    const b = document.getElementById('p16-cc-' + c.slice(1));
    if (b) b.style.borderColor='rgba(255,255,255,.75)';
};

window.p16_openCourseEdit = function(id) {
    _p16_editCid = id;
    const course = id ? _p16dbG('os_attend_courses', []).find(c => c.id === id) : null;
    document.getElementById('p16-ac-hd').textContent   = course ? 'Edit Course' : 'Add Course';
    document.getElementById('p16-ac-id').value         = id || '';
    document.getElementById('p16-ac-name').value       = course?.name   || '';
    document.getElementById('p16-ac-sched').value      = course?.schedule || '';
    document.getElementById('p16-ac-goal').value       = course?.goal   || 80;
    document.getElementById('p16-ac-err').textContent  = '';
    document.getElementById('p16-ac-del')?.classList.toggle('hidden', !id);
    p16_cCol(course?.color || '#3b82f6');
    if (typeof openModal==='function') openModal('modal-attend-course');
};

window.p16_saveCourse = function() {
    const name     = document.getElementById('p16-ac-name')?.value.trim();
    const schedule = document.getElementById('p16-ac-sched')?.value.trim();
    const color    = document.getElementById('p16-ac-color')?.value  || '#3b82f6';
    const goal     = parseInt(document.getElementById('p16-ac-goal')?.value || '80');
    const errEl    = document.getElementById('p16-ac-err');
    if (!name) { if(errEl) errEl.textContent='Course name is required'; return; }
    if (errEl) errEl.textContent = '';
    let courses = _p16dbG('os_attend_courses', []);
    if (_p16_editCid) courses = courses.map(c => c.id===_p16_editCid ? {...c,name,schedule,color,goal} : c);
    else              courses.push({ id:_p16id(), name, schedule, color, goal });
    _p16dbS('os_attend_courses', courses);
    if (typeof closeModals==='function') closeModals();
    p16_renderAttendance();
};

window.p16_delCourse = function() {
    if (!_p16_editCid) return;
    _p16dbS('os_attend_courses', _p16dbG('os_attend_courses',[]).filter(c=>c.id!==_p16_editCid));
    _p16dbS('os_attend_log',     _p16dbG('os_attend_log',    []).filter(l=>l.courseId!==_p16_editCid));
    if (typeof closeModals==='function') closeModals();
    p16_renderAttendance();
};

window.p16_logAttend = function(courseId, status) {
    const today = _p16date();
    let log = _p16dbG('os_attend_log', []).filter(l => !(l.courseId===courseId && l.date===today));
    if (status !== 'remove') log.push({ courseId, date: today, status });
    _p16dbS('os_attend_log', log);
    p16_renderAttendance();
};

window.p16_renderAttendance = function() {
    const courses = _p16dbG('os_attend_courses', []);
    const log     = _p16dbG('os_attend_log', []);
    const today   = _p16date();
    const el = document.getElementById('p16-att-courses'); if (!el) return;

    if (!courses.length) {
        el.innerHTML = `<div style="text-align:center;padding:48px 20px;color:var(--text-muted);">
            <i class="fa-solid fa-user-check" style="font-size:2rem;display:block;margin-bottom:12px;opacity:.3;"></i>
            <div style="font-size:.88rem;">No courses yet. Add a course to start tracking attendance.</div>
        </div>`; return;
    }

    el.innerHTML = courses.map(course => {
        const cLog      = log.filter(l => l.courseId === course.id);
        const total     = cLog.length;
        const attended  = cLog.filter(l => l.status==='attended').length;
        const pct       = total > 0 ? Math.round(attended/total*100) : 0;
        const goal      = Math.max(1, Math.min(100, parseInt(course.goal, 10) || 80));
        const pctColor  = pct >= goal ? '#22c55e' : pct >= goal-10 ? '#f59e0b' : '#ef4444';
        const safeColor = _p16safeColor(course.color);
        const todaySt   = cLog.find(l => l.date===today)?.status;
        const recent    = [...cLog].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,24);
        return `<div class="p16-course-card">
            <div class="p16-course-hdr">
                <div class="p16-course-dot" style="background:${safeColor}"></div>
                <div class="p16-course-name">${_p16esc(course.name)}</div>
                ${course.schedule ? `<span style="font-size:.63rem;color:var(--text-muted);"><i class="fa-solid fa-clock" style="margin-right:3px;"></i>${_p16esc(course.schedule)}</span>` : ''}
                <button onclick="p16_openCourseEdit('${_p16esc(course.id)}')" style="background:none;border:none;color:var(--text-muted);cursor:pointer;font-size:.72rem;padding:2px 6px;" class="hover:opacity-70"><i class="fa-solid fa-pencil"></i></button>
            </div>
            <div class="p16-attend-bar"><div class="p16-attend-fill" style="width:${pct}%;background:${pctColor}"></div></div>
            <div class="p16-attend-stat">
                <span>${attended}/${total} sessions attended</span>
                <span style="color:${pctColor};font-weight:800;">${pct}%<span style="font-weight:500;color:var(--text-muted);"> / goal ${goal}%</span></span>
            </div>
            <div class="p16-attend-actions">
                <button class="p16-att-btn attend${todaySt==='attended' ? ' active-attend' : ''}"
                    onclick="p16_logAttend('${_p16esc(course.id)}','${todaySt==='attended' ? 'remove' : 'attended'}')">
                    <i class="fa-solid fa-circle-check"></i>${todaySt==='attended' ? 'Attended Today' : 'Mark Attended'}
                </button>
                <button class="p16-att-btn miss${todaySt==='missed' ? ' active-miss' : ''}"
                    onclick="p16_logAttend('${_p16esc(course.id)}','${todaySt==='missed' ? 'remove' : 'missed'}')">
                    <i class="fa-solid fa-circle-xmark"></i>${todaySt==='missed' ? 'Marked Missed' : 'Mark Missed'}
                </button>
            </div>
            ${recent.length ? `<div class="p16-session-log">${recent.map(l =>
                `<div class="p16-session-dot" style="background:${l.status==='attended'?'#22c55e':'#ef4444'};opacity:.75;" title="${_p16esc(l.date)}: ${_p16esc(l.status)}"></div>`
            ).join('')}</div>` : ''}
        </div>`;
    }).join('');
};

/* ================================================================
   WORKSHEET TAB
   ================================================================ */
function _p16_injectWorksheetTab() {
    if (document.getElementById('view-worksheet')) return;
    const main = document.getElementById('main-scroll'); if (!main) return;

    const v = document.createElement('div');
    v.id        = 'view-worksheet';
    v.className = 'hidden fade-in h-full flex flex-col';
    v.innerHTML = `
        <div class="flex items-center justify-between mb-3 flex-shrink-0">
            <h1 class="text-3xl font-light">Worksheet</h1>
            <div class="flex gap-2">
                <button onclick="p16_wsAddNote()" class="p16-ws-tb-btn">
                    <i class="fa-solid fa-sticky-note"></i>Note
                </button>
                <button onclick="p16_wsComputeAll()"
                    class="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition"
                    style="background:var(--accent);">
                    <i class="fa-solid fa-bolt"></i>Compute All
                </button>
            </div>
        </div>
        <div class="p16-ws-layout flex-1 min-h-0">
            <div style="overflow:hidden;display:flex;flex-direction:column;gap:6px;">
                <div class="text-xs uppercase tracking-widest font-bold" style="color:var(--text-muted);flex-shrink:0;">Formula Library</div>
                <div class="p16-ws-library" id="p16-ws-lib"></div>
            </div>
            <div style="overflow:hidden;display:flex;flex-direction:column;gap:6px;">
                <div class="text-xs uppercase tracking-widest font-bold" style="color:var(--text-muted);flex-shrink:0;">Steps</div>
                <div id="p16-ws-canvas" class="p16-ws-canvas flex-1 min-h-0"
                     ondragover="event.preventDefault();this.querySelector('#p16-ws-ph')?.classList.add('drag-over')"
                     ondragleave="this.querySelector('#p16-ws-ph')?.classList.remove('drag-over')"
                     ondrop="p16_wsDrop(event)">
                    <div class="p16-ws-placeholder" id="p16-ws-ph">
                        <i class="fa-solid fa-arrow-left" style="font-size:1.3rem;opacity:.35;"></i>
                        <span>Drag a formula from the library to start your worksheet</span>
                    </div>
                </div>
                <div style="background:var(--glass-panel);border:1px solid var(--glass-border);border-radius:12px;padding:10px 14px;flex-shrink:0;">
                    <div class="text-xs uppercase tracking-widest font-bold mb-2" style="color:var(--text-muted);">Saved Values</div>
                    <div id="p16-ws-sv" style="display:flex;gap:6px;flex-wrap:wrap;"></div>
                </div>
            </div>
        </div>`;
    main.appendChild(v);
}

window.p16_wsRenderLibrary = function() {
    const lib = document.getElementById('p16-ws-lib'); if (!lib) return;
    const formulas = _p16dbG('os_formulas', []);
    if (!formulas.length) {
        lib.innerHTML = `<div style="font-size:.75rem;color:var(--text-muted);padding:8px 0;">No formulas yet — add some in the Formulas tab first.</div>`;
        return;
    }
    lib.innerHTML = formulas.map(f =>
        `<div class="p16-ws-lib-card" draggable="true"
            ondragstart="p16_wsDragStart(event,'${_p16esc(f.id)}')"
            title="${_p16esc(f.formula)}">
            <div class="p16-ws-lib-title">${_p16esc(f.title)}</div>
            <div class="p16-ws-lib-expr">${_p16esc(f.formula)}</div>
        </div>`
    ).join('');
};

window.p16_wsDragStart = function(e, fid) {
    e.dataTransfer.setData('p16-fid', fid);
    e.dataTransfer.effectAllowed = 'copy';
};

window.p16_wsDrop = function(e) {
    e.preventDefault();
    document.getElementById('p16-ws-ph')?.classList.remove('drag-over');
    const fid = e.dataTransfer.getData('p16-fid');
    if (fid) p16_wsAddStep(fid);
};

window.p16_wsAddStep = function(fid) {
    const f = _p16dbG('os_formulas', []).find(x => x.id === fid); if (!f) return;
    const ws   = _p16dbG('os_worksheet', { steps:[], savedValues:{} });
    const vars = p16_detectVars(f.formula || '');
    const savedVars = f.vars || [];
    ws.steps.push({
        id: _p16id(), type: 'formula', formulaId: fid,
        title: f.title, formula: f.formula,
        vars: vars.map(sym => {
            const meta = savedVars.find(v => v.sym === sym) || {};
            return { sym, name: meta.name || sym, cat: meta.cat||'dimensionless', unit: meta.unit||'' };
        }),
        solveFor: vars[0] || '', result: null, savedAs: '',
    });
    _p16dbS('os_worksheet', ws);
    p16_wsRender();
};

window.p16_wsAddNote = function() {
    const ws = _p16dbG('os_worksheet', { steps:[], savedValues:{} });
    ws.steps.push({ id:_p16id(), type:'note', content:'' });
    _p16dbS('os_worksheet', ws);
    p16_wsRender();
};

window.p16_wsDeleteStep = function(sid) {
    const ws = _p16dbG('os_worksheet', { steps:[], savedValues:{} });
    ws.steps = ws.steps.filter(s => s.id !== sid);
    _p16dbS('os_worksheet', ws);
    p16_wsRender();
};

window.p16_wsSetSolveFor = function(sid, sym) {
    const ws   = _p16dbG('os_worksheet', { steps:[], savedValues:{} });
    const step = ws.steps.find(s => s.id === sid); if (!step) return;
    step.solveFor = sym; step.result = null;
    _p16dbS('os_worksheet', ws); p16_wsRender();
};

window.p16_wsUpdateNote = function(sid, val) {
    const ws   = _p16dbG('os_worksheet', { steps:[], savedValues:{} });
    const step = ws.steps.find(s => s.id === sid); if (!step) return;
    step.content = val; _p16dbS('os_worksheet', ws);
};

window.p16_wsComputeStep = function(sid) {
    const ws   = _p16dbG('os_worksheet', { steps:[], savedValues:{} });
    const step = ws.steps.find(s => s.id === sid);
    if (!step || step.type !== 'formula') return;
    const knownVals = {};
    for (const v of step.vars) {
        if (v.sym === step.solveFor) continue;
        const inp  = document.querySelector(`[data-wssid="${sid}"] [data-wsvar="${v.sym}"]`);
        const raw  = inp ? inp.value.trim() : '';
        if (!raw) continue;
        if (raw.startsWith('@')) {
            const ref = ws.savedValues[raw.slice(1)];
            if (ref !== undefined) knownVals[v.sym] = typeof ref === 'object' ? ref.value : ref;
            continue;
        }
        const uSel = inp ? inp.nextElementSibling : null;
        const unit = uSel ? uSel.value : (P16_UNIT_CATS[v.cat]?.base ?? '');
        knownVals[v.sym] = p16_toSI(parseFloat(raw), v.cat, unit);
    }
    try {
        step.result = p16_solveFor(step.formula, knownVals, step.solveFor);
        if (step.savedAs) {
            const tMeta = step.vars.find(v => v.sym === step.solveFor) || {};
            ws.savedValues[step.savedAs] = { value: step.result, unit: P16_UNIT_CATS[tMeta.cat]?.base || '' };
        }
        _p16dbS('os_worksheet', ws); p16_wsRender();
    } catch(e) { _p16toast('Compute error: ' + (e.message||'unknown')); }
};

window.p16_wsComputeAll = function() {
    const ws = _p16dbG('os_worksheet', { steps:[], savedValues:{} });
    ws.steps.forEach(s => { if (s.type==='formula') p16_wsComputeStep(s.id); });
};

window.p16_wsSaveAs = function(sid) {
    const nameEl = document.querySelector(`[data-wssid="${sid}"] .ws-saveas-inp`);
    const name   = nameEl ? nameEl.value.trim() : '';
    if (!name) return;
    const ws   = _p16dbG('os_worksheet', { steps:[], savedValues:{} });
    const step = ws.steps.find(s => s.id === sid);
    if (!step || step.result === null) { _p16toast('Compute the step first'); return; }
    step.savedAs = name;
    ws.savedValues[name] = { value: step.result, unit: '' };
    _p16dbS('os_worksheet', ws); p16_wsRender();
    _p16toast(`"${name}" = ${p16_fmt(step.result)} saved`);
};

window.p16_wsDeleteSaved = function(name) {
    const ws = _p16dbG('os_worksheet', { steps:[], savedValues:{} });
    delete ws.savedValues[name];
    // Clear savedAs on any step using this name
    ws.steps.forEach(s => { if (s.savedAs === name) s.savedAs = ''; });
    _p16dbS('os_worksheet', ws); p16_wsRender();
};

window.p16_wsClearAll = function() {
    if (!confirm('Clear the entire worksheet?')) return;
    _p16dbS('os_worksheet', { steps:[], savedValues:{} });
    p16_wsRender();
};

window.p16_wsRender = function() {
    const ws     = _p16dbG('os_worksheet', { steps:[], savedValues:{} });
    const canvas = document.getElementById('p16-ws-canvas'); if (!canvas) return;
    const ph     = document.getElementById('p16-ws-ph');
    const svEl   = document.getElementById('p16-ws-sv');

    // Update saved values bar
    if (svEl) {
        const entries = Object.entries(ws.savedValues || {});
        svEl.innerHTML = entries.length
            ? entries.map(([k,v]) => {
                const val = typeof v === 'object' ? v.value : v;
                return `<div class="p16-ws-saved-badge" title="${_p16esc(k)} = ${val}">
                    ${_p16esc(k)} = ${p16_fmt(val)}
                    <button onclick="p16_wsDeleteSaved('${_p16esc(k)}')"
                        style="background:none;border:none;color:inherit;cursor:pointer;opacity:.6;padding:0;margin-left:2px;font-size:.58rem;">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>`;
            }).join('')
            : `<span style="font-size:.72rem;color:var(--text-muted);">Saved values will appear here</span>`;
    }

    if (!ws.steps || !ws.steps.length) {
        if (ph) ph.style.display = '';
        canvas.querySelectorAll('[data-wssid]').forEach(el => el.remove());
        return;
    }
    if (ph) ph.style.display = 'none';

    // Remove stale step elements
    canvas.querySelectorAll('[data-wssid]').forEach(el => {
        if (!ws.steps.find(s => s.id === el.dataset.wssid)) el.remove();
    });

    ws.steps.forEach((step, i) => {
        let el = canvas.querySelector(`[data-wssid="${step.id}"]`);
        if (!el) {
            el = document.createElement('div');
            el.dataset.wssid = step.id;
            canvas.insertBefore(el, ph || null);
        }
        el.className = 'p16-ws-step';

        if (step.type === 'note') {
            el.innerHTML = `<div class="p16-ws-step-hdr">
                <div class="p16-ws-step-num">${i+1}</div>
                <div class="p16-ws-step-title">Note</div>
                <button onclick="p16_wsDeleteStep('${step.id}')"
                    style="background:none;border:none;color:var(--text-muted);cursor:pointer;font-size:.75rem;margin-left:auto;">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
            <textarea class="p16-var-input" style="width:100%;resize:vertical;min-height:56px;font-family:inherit;"
                placeholder="Write notes here\u2026"
                oninput="p16_wsUpdateNote('${step.id}',this.value)">${_p16esc(step.content||'')}</textarea>`;
        } else {
            const solvOpts = (step.vars||[]).map(v =>
                `<option value="${_p16esc(v.sym)}" ${v.sym===step.solveFor?'selected':''}>
                    ${_p16esc(v.sym)}${v.name&&v.name!==v.sym?' ('+v.name+')':''}
                </option>`).join('');
            const inputVars = (step.vars||[]).filter(v => v.sym !== step.solveFor);
            el.innerHTML = `<div class="p16-ws-step-hdr">
                <div class="p16-ws-step-num">${i+1}</div>
                <div class="p16-ws-step-title">${_p16esc(step.title||'Formula')}</div>
                <button onclick="p16_wsDeleteStep('${step.id}')"
                    style="background:none;border:none;color:var(--text-muted);cursor:pointer;font-size:.75rem;margin-left:auto;">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
            <div class="p16-ws-step-formula">${_p16esc(step.formula||'')}</div>
            <div style="font-size:.7rem;color:var(--text-muted);margin-bottom:9px;">
                Solve for:
                <select onchange="p16_wsSetSolveFor('${step.id}',this.value)"
                    style="background:var(--glass-hover);border:1px solid var(--glass-border);border-radius:6px;padding:2px 6px;color:var(--text-main);font-size:.7rem;outline:none;margin-left:4px;">
                    ${solvOpts}
                </select>
            </div>
            <div class="p16-ws-vars-grid">
                ${inputVars.map(v => {
                    const catDef = P16_UNIT_CATS[v.cat]||P16_UNIT_CATS.dimensionless;
                    const uOpts  = Object.keys(catDef.units).map(u =>
                        `<option value="${_p16esc(u)}" ${u===v.unit?'selected':''}>${_p16esc(u)}</option>`).join('');
                    return `<div class="p16-ws-var-cell">
                        <div class="p16-ws-var-lbl">${_p16esc(v.sym)}</div>
                        <div class="p16-ws-var-sub">${_p16esc(v.name||'')}</div>
                        <div style="display:flex;gap:4px;align-items:center;">
                            <input type="text" class="p16-ws-var-inp" data-wsvar="${_p16esc(v.sym)}"
                                placeholder="value or @name" value="${_p16esc(String(v.value||''))}">
                            <select style="width:58px;font-size:.68rem;padding:4px;border-radius:7px;border:1px solid var(--glass-border);background:var(--glass-hover);color:var(--text-muted);outline:none;">
                                ${uOpts}
                            </select>
                        </div>
                    </div>`;
                }).join('')}
            </div>
            <div class="p16-ws-result-row">
                <button onclick="p16_wsComputeStep('${step.id}')"
                    style="padding:7px 14px;border-radius:9px;background:var(--accent);color:#fff;font-size:.78rem;font-weight:700;border:none;cursor:pointer;">
                    <i class="fa-solid fa-calculator" style="margin-right:5px;"></i>Compute
                </button>
                <div class="p16-ws-result-badge">
                    ${step.result !== null ? p16_fmt(step.result) : '\u2014'}
                </div>
                <input type="text" class="p16-var-input ws-saveas-inp" style="width:100px;"
                    placeholder="save as\u2026" value="${_p16esc(step.savedAs||'')}">
                <button onclick="p16_wsSaveAs('${step.id}')"
                    style="padding:6px 10px;border-radius:8px;border:1px solid var(--glass-border);background:var(--glass-hover);color:var(--text-muted);font-size:.72rem;cursor:pointer;" class="hover:opacity-80">
                    <i class="fa-solid fa-bookmark"></i>
                </button>
            </div>`;
        }
    });
};

/* ================================================================
   SETTINGS — SMALL AVATAR PREVIEW
   ================================================================ */
function _p16_injectSettingsAvatar() {
    function _try() {
        const modal   = document.getElementById('modal-settings'); if (!modal) { setTimeout(_try,900); return; }
        if (document.getElementById('p16-settings-avatar')) return;
        // Find the "Profile Picture" settings row
        const rows = modal.querySelectorAll('.settings-row');
        let targetRow = null;
        rows.forEach(row => { if (row.textContent.includes('Profile Picture')) targetRow = row; });
        if (!targetRow) { setTimeout(_try,1200); return; }

        const avEl = document.createElement('div');
        avEl.id = 'p16-settings-avatar';
        // Copy content from main avatar
        const src = document.getElementById('avatar-preview');
        if (src) { avEl.innerHTML = src.innerHTML; avEl.style.background = src.style.background || 'var(--accent)'; }
        // Insert before the "Edit ->" button
        const editBtn = targetRow.querySelector('button');
        if (editBtn) targetRow.insertBefore(avEl, editBtn);
        else targetRow.appendChild(avEl);

        // Keep in sync with avatar changes
        const ov = new MutationObserver(() => {
            const s = document.getElementById('avatar-preview'); if (!s) return;
            const d = document.getElementById('p16-settings-avatar'); if (!d) return;
            d.innerHTML = s.innerHTML; d.style.background = s.style.background || 'var(--accent)';
        });
        const src2 = document.getElementById('avatar-preview');
        if (src2) ov.observe(src2, { childList:true, subtree:true, attributes:true, characterData:true });
    }
    _try();
}

/* ================================================================
   INIT
   ================================================================ */
(function _p16init() {
    const go = () => {
        // Inject new tab views + modals
        _p16_injectSolverModal();
        _p16_injectRoutineTab();
        _p16_injectAttendanceTab();
        _p16_injectWorksheetTab();

        // Sidebar nav buttons for new tabs
        _p16_injectNavButtons();

        // Patch switchTab for new tabs
        _p16_patchSwitchTab();

        // Formula solver — observe list for Solve button
        _p16_watchFormulaList();

        // Formula modal — variable section
        _p16_enhanceFormulaModal();

        // Settings — nav hide section
        _p16_injectNavSettings();

        // Settings — avatar thumbnail
        _p16_injectSettingsAvatar();

        // Apply persisted nav visibility immediately
        _p16_applyNavHide();

        console.log('[patches16] loaded — formula solver, routine, attendance, worksheet');
    };
    document.readyState === 'loading'
        ? document.addEventListener('DOMContentLoaded', () => setTimeout(go, 900))
        : setTimeout(go, 900);
})();
})();

(() => {
/* ================================================================
   StudentOS — profile-tasks-attendance.js
   IMPROVEMENTS OVER patches16:
   1.  Formula modal  — variable section is collapsible by default
                        (cleaner add/edit experience)
   2.  Settings avatar — 72 px prominent preview (override p16 size)
   3.  Worksheet       — drag-to-reorder steps via grab handles
   4.  Attendance      — "Log History" modal: click any past day to
                         toggle attended/missed on a 8-week calendar
   5.  Routine         — category + notes fields; today-strip at top;
                         duration-progress bar on each block
   6.  Task D&D        — MutationObserver keeps handles alive after
                         any re-render, not just the first one
   7.  Re-render fixes — force calendar/notes/grades re-render when
                         tab is switched back to them after changes
   ================================================================ */

/* ── helpers (same pattern as earlier patches) ─────────────────── */
const _p17lsG = (k, d) => { try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; } catch { return d; } };
const _p17lsS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const _p17dbG = (k, d) => { try { return window.DB?.get ? window.DB.get(k, d) : _p17lsG(k, d); } catch { return d; } };
const _p17dbS = (k, v) => { window.DB?.set ? window.DB.set(k, v) : _p17lsS(k, v); };
const _p17esc  = s => { const d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML; };
const _p17id   = () => Math.random().toString(36).slice(2, 10);
const _p17toast = msg => { const t = document.getElementById('sos-toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3000); };
const _p17date = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');

/* ================================================================
   1.  FORMULA MODAL — collapsible variable section
   ================================================================ */
function _p17_wrapVarSection() {
    function _try() {
        /* Wait until patches16 has injected _p16_injectVarSection */
        if (typeof window._p16_fmDone === 'undefined') { setTimeout(_try, 600); return; }
        if (window._p17_fvDone) return;
        window._p17_fvDone = true;

        /* After patches16 builds the section, wrap it in an accordion */
        function _makeCollapsible(section) {
            if (!section || section.dataset.p17c) return;
            section.dataset.p17c = '1';

            const header = section.querySelector('.p16-fv-header');
            const rows   = section.querySelector('#p16-fv-rows');
            if (!header || !rows) return;

            /* Build accordion toggle */
            const toggle = document.createElement('button');
            toggle.className = 'p17-fv-toggle';
            toggle.innerHTML = `
                <i class="fa-solid fa-tags" style="color:var(--accent);font-size:.72rem;"></i>
                Variables &amp; Units
                <span style="font-size:.67rem;color:var(--text-muted);margin-left:4px;" id="p17-fv-count"></span>
                <i class="fa-solid fa-chevron-down p17-chev"></i>`;

            const body = document.createElement('div');
            body.className = 'p17-fv-body';

            /* Move the old header + rows into the body */
            body.appendChild(header.cloneNode(true));
            body.appendChild(rows);
            header.remove();

            /* Re-attach detect button handler in the new header */
            const detectBtn = body.querySelector('.p16-fv-btn');
            if (detectBtn) detectBtn.onclick = () => typeof window.p16_autoDetectVars === 'function' && window.p16_autoDetectVars();

            /* Insert toggle + body into section */
            section.innerHTML = '';
            section.appendChild(toggle);
            section.appendChild(body);

            /* Update count badge */
            function _updateCount() {
                const n = body.querySelectorAll('.p16-fv-row').length;
                const badge = section.querySelector('#p17-fv-count');
                if (badge) badge.textContent = n ? `(${n})` : '';
                /* Auto-open if there are vars already */
                if (n > 0 && !body.classList.contains('open')) {
                    body.classList.add('open');
                    toggle.classList.add('open');
                }
            }
            _updateCount();

            toggle.addEventListener('click', () => {
                const open = body.classList.toggle('open');
                toggle.classList.toggle('open', open);
            });

            /* Watch for row additions (auto-detect adds rows) */
            new MutationObserver(_updateCount).observe(body, { childList: true, subtree: true });
        }

        /* Observe formula modal for when the section gets injected */
        const modal = document.getElementById('modal-formula');
        if (!modal) return;

        function _checkSection() {
            const sec = modal.querySelector('.p16-formula-vars');
            if (sec) _makeCollapsible(sec);
        }
        _checkSection();
        new MutationObserver(_checkSection).observe(modal, { childList: true, subtree: true });
    }
    _try();
}

/* ================================================================
   2.  SETTINGS AVATAR — keep the 72 px override in sync
   ================================================================ */
function _p17_keepAvatarLarge() {
    function _enforce() {
        const el = document.getElementById('p16-settings-avatar');
        if (!el) return;
        el.style.setProperty('width',         '72px', 'important');
        el.style.setProperty('height',        '72px', 'important');
        el.style.setProperty('border-radius', '18px', 'important');
        el.style.setProperty('font-size',     '2rem', 'important');
    }

    /* Watch settings modal becoming visible */
    function _try() {
        const modal = document.getElementById('modal-settings');
        if (!modal) { setTimeout(_try, 900); return; }
        new MutationObserver(() => {
            if (!modal.classList.contains('hidden')) _enforce();
        }).observe(modal, { attributes: true, attributeFilter: ['class'] });
        _enforce();
    }
    _try();
}

/* ================================================================
   3.  WORKSHEET — drag-to-reorder steps
   ================================================================ */
let _p17_wsDragId = null;

function _p17_attachWsHandles() {
    const canvas = document.getElementById('p16-ws-canvas');
    if (!canvas) return;
    canvas.querySelectorAll('[data-wssid]:not([data-p17h])').forEach(el => {
        el.dataset.p17h = '1';
        el.draggable = true;

        /* Insert handle into step header (after step-num) */
        const hdr = el.querySelector('.p16-ws-step-hdr');
        if (hdr && !hdr.querySelector('.p17-ws-handle')) {
            const h = document.createElement('span');
            h.className = 'p17-ws-handle';
            h.innerHTML = '<i class="fa-solid fa-grip-vertical"></i>';
            hdr.insertBefore(h, hdr.firstChild);
        }

        el.addEventListener('dragstart', e => {
            _p17_wsDragId = el.dataset.wssid;
            el.dataset.p17drag = 'src';
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('p17-wssid', el.dataset.wssid);
        });
        el.addEventListener('dragend', () => {
            el.dataset.p17drag = '';
            _p17_wsDragId = null;
            canvas.querySelectorAll('[data-p17drag]').forEach(x => { x.dataset.p17drag = ''; });
            _p17_saveWsOrder();
        });
        el.addEventListener('dragover', e => {
            e.preventDefault();
            if (_p17_wsDragId && _p17_wsDragId !== el.dataset.wssid)
                el.dataset.p17drag = 'over';
        });
        el.addEventListener('dragleave', () => { el.dataset.p17drag = ''; });
        el.addEventListener('drop', e => {
            e.preventDefault();
            el.dataset.p17drag = '';
            const srcId = e.dataTransfer.getData('p17-wssid');
            if (!srcId || srcId === el.dataset.wssid) return;
            const src = canvas.querySelector(`[data-wssid="${srcId}"]`);
            if (!src) return;
            const siblings = [...canvas.querySelectorAll('[data-wssid]')];
            if (siblings.indexOf(src) < siblings.indexOf(el))
                canvas.insertBefore(src, el.nextSibling);
            else
                canvas.insertBefore(src, el);
            _p17_saveWsOrder();
        });
    });
}

function _p17_saveWsOrder() {
    const canvas = document.getElementById('p16-ws-canvas'); if (!canvas) return;
    const newOrder = [...canvas.querySelectorAll('[data-wssid]')].map(el => el.dataset.wssid);
    const ws = _p17dbG('os_worksheet', { steps: [], savedValues: {} });
    const map = {};
    ws.steps.forEach(s => { map[s.id] = s; });
    ws.steps = newOrder.map(id => map[id]).filter(Boolean);
    /* Renumber displayed step-num badges */
    canvas.querySelectorAll('[data-wssid]').forEach((el, i) => {
        const badge = el.querySelector('.p16-ws-step-num');
        if (badge) badge.textContent = i + 1;
    });
    _p17dbS('os_worksheet', ws);
}

function _p17_watchWorksheet() {
    function _try() {
        const canvas = document.getElementById('p16-ws-canvas');
        if (!canvas) { setTimeout(_try, 800); return; }
        _p17_attachWsHandles();
        new MutationObserver(() => _p17_attachWsHandles())
            .observe(canvas, { childList: true });
    }
    _try();
}

/* ================================================================
   4.  ATTENDANCE — "Log History" modal with 8-week calendar
   ================================================================ */
let _p17_histCid = null;

function _p17_injectHistModal() {
    if (document.getElementById('modal-attend-history')) return;
    const ov = document.getElementById('modal-overlay'); if (!ov) return;
    const m = document.createElement('div');
    m.id        = 'modal-attend-history';
    m.className = 'hidden modal-panel min-card p-0 bg-[var(--bg-color)] border border-[var(--glass-border)] flex flex-col overflow-hidden';
    m.style.maxHeight = '85vh';
    m.innerHTML = `
        <div class="px-7 py-5 border-b border-[var(--glass-border)] flex justify-between items-center flex-shrink-0">
            <div>
                <h3 class="text-lg font-medium" id="p17-hist-title">Attendance History</h3>
                <div id="p17-hist-sub" style="font-size:.72rem;color:var(--text-muted);margin-top:2px;"></div>
            </div>
            <button onclick="closeModals()" style="background:none;border:none;cursor:pointer;color:var(--text-muted);font-size:1.1rem;" class="hover:opacity-70 transition">
                <i class="fa-solid fa-xmark"></i>
            </button>
        </div>
        <div class="overflow-y-auto flex-1 px-7 py-5">
            <div style="font-size:.72rem;color:var(--text-muted);margin-bottom:10px;">
                Click any past day to toggle attended / missed. Today is highlighted in blue.
            </div>
            <div id="p17-hist-cal"></div>
        </div>
        <div class="px-7 py-4 border-t border-[var(--glass-border)] flex justify-between items-center flex-shrink-0">
            <div id="p17-hist-stat" style="font-size:.75rem;color:var(--text-muted);"></div>
            <button onclick="closeModals()" class="px-5 py-2.5 rounded-xl text-sm" style="background:var(--glass-hover);color:var(--text-muted);">Close</button>
        </div>`;
    ov.appendChild(m);
}

window.p17_openHistory = function(courseId) {
    _p17_injectHistModal();
    _p17_histCid = courseId;
    const courses = _p17dbG('os_attend_courses', []);
    const course  = courses.find(c => c.id === courseId);
    if (!course) return;
    document.getElementById('p17-hist-title').textContent = course.name + ' — History';
    document.getElementById('p17-hist-sub').textContent   = course.schedule || '';
    _p17_renderHistCal(courseId);
    if (typeof openModal === 'function') openModal('modal-attend-history');
};

function _p17_renderHistCal(courseId) {
    const calEl  = document.getElementById('p17-hist-cal');
    const statEl = document.getElementById('p17-hist-stat');
    if (!calEl) return;

    const log   = _p17dbG('os_attend_log', []).filter(l => l.courseId === courseId);
    const logMap = {};
    log.forEach(l => { logMap[l.date] = l.status; });

    const today  = _p17date();
    const WEEKS  = 8;
    const DAYS   = WEEKS * 7;
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    /* Build array of DAYS ending today */
    const days = [];
    const todayDate = new Date(today + 'T12:00:00');
    /* Align start to Sunday of 8 weeks ago */
    const startDate = new Date(todayDate);
    startDate.setDate(todayDate.getDate() - (DAYS - 1));
    /* Push back to Sunday */
    const startDow = startDate.getDay();
    startDate.setDate(startDate.getDate() - startDow);

    for (let i = 0; i < WEEKS * 7; i++) {
        const d = new Date(startDate);
        d.setDate(startDate.getDate() + i);
        const ds = _p17date(d);
        days.push({ ds, dow: d.getDay(), month: d.getMonth(), date: d.getDate() });
    }

    /* Group by month for labels */
    let html = '';
    let lastMonth = -1;
    /* Header row */
    html += '<div class="p17-cal-grid">';
    dayNames.forEach(n => { html += `<div class="p17-cal-hdr">${n}</div>`; });
    html += '</div>';

    /* Weeks */
    for (let w = 0; w < WEEKS; w++) {
        const weekDays = days.slice(w * 7, w * 7 + 7);
        /* Check if any new month starts this week */
        weekDays.forEach(d => {
            if (d.month !== lastMonth && d.date <= 7) {
                lastMonth = d.month;
                const mn = new Date(d.ds + 'T12:00:00').toLocaleString('default', { month: 'long', year: 'numeric' });
                html += `<div class="p17-cal-month-lbl">${mn}</div>`;
            }
        });
        html += '<div class="p17-cal-grid">';
        weekDays.forEach(d => {
            const isFuture  = d.ds > today;
            const isToday   = d.ds === today;
            const status    = logMap[d.ds];
            let cls = 'p17-cal-day';
            if (isFuture)            cls += ' future';
            else if (isToday)        cls += ' today';
            if (status === 'attended') cls += ' attended';
            else if (status === 'missed') cls += ' missed';
            const icon = status === 'attended' ? '<div class="p17-cd-icon"><i class="fa-solid fa-circle-check"></i></div>'
                       : status === 'missed'   ? '<div class="p17-cd-icon"><i class="fa-solid fa-circle-xmark"></i></div>'
                       : '';
            html += `<div class="${cls}" onclick="p17_toggleHistDay('${courseId}','${d.ds}')" title="${d.ds}">
                <div class="p17-cd-num">${d.date}</div>
                ${icon}
            </div>`;
        });
        html += '</div>';
    }

    calEl.innerHTML = html;

    /* Stats */
    const total    = log.length;
    const attended = log.filter(l => l.status === 'attended').length;
    const pct      = total > 0 ? Math.round(attended / total * 100) : 0;
    if (statEl) statEl.textContent = `${attended} attended, ${total - attended} missed — ${pct}% attendance`;
}

window.p17_toggleHistDay = function(courseId, dateStr) {
    const today = _p17date();
    if (dateStr > today) return;         /* never toggle future */

    let log = _p17dbG('os_attend_log', []);
    const existing = log.find(l => l.courseId === courseId && l.date === dateStr);
    if (!existing) {
        log.push({ courseId, date: dateStr, status: 'attended' });
    } else if (existing.status === 'attended') {
        existing.status = 'missed';
    } else {
        log = log.filter(l => !(l.courseId === courseId && l.date === dateStr));
    }
    _p17dbS('os_attend_log', log);
    _p17_renderHistCal(courseId);

    /* Also refresh attendance tab if visible */
    if (typeof window.p16_renderAttendance === 'function') window.p16_renderAttendance();
};

/* Inject History button into every course card ────────────────── */
function _p17_addHistButtons() {
    const courses = document.getElementById('p16-att-courses'); if (!courses) return;
    courses.querySelectorAll('.p16-course-card:not([data-p17hb])').forEach(card => {
        card.dataset.p17hb = '1';
        const hdr = card.querySelector('.p16-course-hdr'); if (!hdr) return;
        /* Extract course id from the edit button's onclick */
        const editBtn = hdr.querySelector('[onclick*="p16_openCourseEdit"]');
        if (!editBtn) return;
        const m = editBtn.getAttribute('onclick').match(/p16_openCourseEdit\(['"]([^'"]+)['"]\)/);
        if (!m) return;
        const cid = m[1];
        const histBtn = document.createElement('button');
        histBtn.className = 'p17-hist-btn';
        histBtn.style.cssText = 'background:none;border:none;color:var(--text-muted);cursor:pointer;font-size:.72rem;padding:2px 6px;';
        histBtn.innerHTML = '<i class="fa-solid fa-calendar-days"></i>';
        histBtn.title     = 'View attendance history';
        histBtn.onclick   = e => { e.stopPropagation(); window.p17_openHistory(cid); };
        hdr.insertBefore(histBtn, editBtn);
    });
}

function _p17_watchAttendance() {
    function _try() {
        const el = document.getElementById('p16-att-courses');
        if (!el) { setTimeout(_try, 900); return; }
        _p17_addHistButtons();
        new MutationObserver(() => _p17_addHistButtons()).observe(el, { childList: true });
    }
    _try();
}

/* ================================================================
   5.  ROUTINE — category + notes fields; today strip; duration bar
   ================================================================ */
const P17_CATS = [
    { key: 'study',    label: 'Study',    icon: 'fa-book'          },
    { key: 'break',    label: 'Break',    icon: 'fa-mug-hot'       },
    { key: 'exercise', label: 'Exercise', icon: 'fa-dumbbell'      },
    { key: 'personal', label: 'Personal', icon: 'fa-user'          },
    { key: 'work',     label: 'Work',     icon: 'fa-briefcase'     },
    { key: 'other',    label: 'Other',    icon: 'fa-circle-dot'    },
];

function _p17_enhanceRoutineModal() {
    function _try() {
        const modal = document.getElementById('modal-routine-edit');
        if (!modal || document.getElementById('p17-re-cat')) { setTimeout(_try, 700); return; }

        /* Add Category field before the error line */
        const errEl = document.getElementById('p16-re-err'); if (!errEl) return;
        const catDiv = document.createElement('div');
        catDiv.innerHTML = `
            <div style="margin-top:12px;">
                <label class="text-xs text-[var(--text-muted)] uppercase tracking-widest font-bold mb-2 block">Category</label>
                <select id="p17-re-cat" class="bare-input w-full text-sm bg-transparent">
                    ${P17_CATS.map(c => `<option value="${c.key}">${c.label}</option>`).join('')}
                </select>
            </div>
            <div style="margin-top:10px;">
                <label class="text-xs text-[var(--text-muted)] uppercase tracking-widest font-bold mb-2 block">Notes (optional)</label>
                <textarea id="p17-re-notes" class="bare-input w-full text-sm" rows="2"
                    placeholder="e.g. Chapter 4 review, 20 min run\u2026" style="resize:vertical;min-height:44px;"></textarea>
            </div>`;
        errEl.insertAdjacentElement('beforebegin', catDiv);
    }
    _try();
}

/* Patch p16_openRoutineEdit to pre-fill cat + notes ─────────── */
function _p17_patchOpenRoutineEdit() {
    function _try() {
        if (typeof window.p16_openRoutineEdit !== 'function' || window._p17_oreDone) { setTimeout(_try, 600); return; }
        window._p17_oreDone = true;
        const _orig = window.p16_openRoutineEdit;
        window.p16_openRoutineEdit = function(id) {
            _orig(id);
            setTimeout(() => {
                const item = _p17dbG('os_routine', []).find(x => x.id === id);
                const catSel  = document.getElementById('p17-re-cat');
                const notesTa = document.getElementById('p17-re-notes');
                if (catSel  && item) catSel.value   = item.cat   || 'other';
                if (notesTa && item) notesTa.value  = item.notes || '';
            }, 40);
        };
    }
    _try();
}

/* Patch p16_saveRoutine to persist edited items' cat + notes ─── */
function _p17_patchSaveRoutineEdit() {
    /* We need to intercept when editing (not adding) as well.
       After p16_saveRoutine processes an edit, the item already has the
       old data re-mapped with label/day/time/duration/color but no cat/notes.
       Re-apply them with a small delay. */
    function _try() {
        if (typeof window.p16_saveRoutine !== 'function' || window._p17_sreDone) { setTimeout(_try, 600); return; }
        window._p17_sreDone = true;
        const _orig2 = window.p16_saveRoutine;
        window.p16_saveRoutine = function() {
            const editId = document.getElementById('p16-re-id')?.value || null;
            const cat    = document.getElementById('p17-re-cat')?.value   || 'other';
            const notes  = document.getElementById('p17-re-notes')?.value?.trim() || '';
            _orig2();
            setTimeout(() => {
                let items = _p17dbG('os_routine', []);
                const target = editId ? items.find(x => x.id === editId) : items[items.length - 1];
                if (target) { target.cat = cat; target.notes = notes; _p17dbS('os_routine', items); }
                /* Re-render so today strip + cat badges show */
                if (typeof window.p16_renderRoutine === 'function') window.p16_renderRoutine();
                _p17_renderTodayStrip();
            }, 90);
        };
    }
    _try();
}

/* ── Today strip ─────────────────────────────────────────────── */
function _p17_injectTodayStrip() {
    if (document.getElementById('p17-today-strip')) return;
    const view = document.getElementById('view-routine'); if (!view) return;
    const grid = view.querySelector('.p16-routine-grid'); if (!grid) return;
    const strip = document.createElement('div');
    strip.id        = 'p17-today-strip';
    strip.className = 'p17-today-strip';
    strip.innerHTML = `
        <div class="p17-today-strip-hdr">
            <i class="fa-solid fa-sun"></i>Today's Schedule
        </div>
        <div class="p17-today-blocks" id="p17-today-blocks">
            <span style="font-size:.75rem;color:var(--text-muted);">Nothing scheduled for today.</span>
        </div>`;
    grid.insertAdjacentElement('beforebegin', strip);
    _p17_renderTodayStrip();
}

function _p17_renderTodayStrip() {
    const el = document.getElementById('p17-today-blocks'); if (!el) return;
    const dow     = new Date().getDay();
    const todayKey = ['sun','mon','tue','wed','thu','fri','sat'][dow];
    const items    = _p17dbG('os_routine', [])
        .filter(x => x.day === todayKey)
        .sort((a, b) => a.time.localeCompare(b.time));

    if (!items.length) {
        el.innerHTML = '<span style="font-size:.75rem;color:var(--text-muted);">Nothing scheduled for today.</span>';
        return;
    }
    const safeColor = c => (typeof c === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(c)) ? c : '#3b82f6';
    el.innerHTML = items.map(item => {
        const catObj  = P17_CATS.find(c => c.key === item.cat) || P17_CATS[P17_CATS.length - 1];
        const sc      = safeColor(item.color);
        const dur     = parseInt(item.duration, 10) || 0;
        return `<div class="p17-today-block" style="--bcolor:${sc}" onclick="p16_openRoutineEdit('${_p17esc(item.id)}')">
            <div class="p16-rb-time"><i class="fa-regular fa-clock" style="margin-right:3px;font-size:.52rem;"></i>${_p17esc(item.time || '')}</div>
            <div class="p16-rb-label">${_p17esc(item.label)}</div>
            <div class="p17-rb-cat"><i class="fa-solid ${catObj.icon}"></i>${catObj.label}</div>
            ${item.notes ? `<div class="p17-rb-note">${_p17esc(item.notes)}</div>` : ''}
        </div>`;
    }).join('');
}

/* Patch p16_renderRoutine to also add cat badges + duration bar + today strip */
function _p17_patchRenderRoutine() {
    function _try() {
        if (typeof window.p16_renderRoutine !== 'function' || window._p17_rrDone) { setTimeout(_try, 600); return; }
        window._p17_rrDone = true;
        const _orig = window.p16_renderRoutine;
        window.p16_renderRoutine = function() {
            _orig();
            /* Add category badges and duration bars to rendered blocks */
            _p17_augmentRoutineBlocks();
            /* Ensure today strip is present and updated */
            _p17_injectTodayStrip();
            _p17_renderTodayStrip();
        };
    }
    _try();
}

function _p17_augmentRoutineBlocks() {
    const items = _p17dbG('os_routine', []);
    document.querySelectorAll('.p16-routine-block:not([data-p17aug])').forEach(block => {
        block.dataset.p17aug = '1';
        const onclick = block.getAttribute('onclick') || '';
        const m = onclick.match(/p16_openRoutineEdit\(['"]([^'"]+)['"]\)/);
        if (!m) return;
        const item = items.find(x => x.id === m[1]); if (!item) return;
        const catObj = P17_CATS.find(c => c.key === item.cat) || P17_CATS[P17_CATS.length - 1];
        /* Category badge */
        if (!block.querySelector('.p17-rb-cat')) {
            const badge = document.createElement('div');
            badge.className = 'p17-rb-cat';
            badge.innerHTML = `<i class="fa-solid ${catObj.icon}"></i>${catObj.label}`;
            block.appendChild(badge);
        }
        /* Notes */
        if (item.notes && !block.querySelector('.p17-rb-note')) {
            const n = document.createElement('div');
            n.className = 'p17-rb-note';
            n.textContent = item.notes;
            block.appendChild(n);
        }
        /* Duration bar — % relative to MAX_DURATION_MINUTES */
        if (!block.querySelector('.p17-rb-durbar')) {
            const MAX_DURATION_MINUTES = 240;
            const dur  = Math.min(parseInt(item.duration, 10) || 0, MAX_DURATION_MINUTES);
            const pct  = Math.round(dur / MAX_DURATION_MINUTES * 100);
            const bar  = document.createElement('div');
            bar.className = 'p17-rb-durbar';
            bar.innerHTML = `<div class="p17-rb-durbar-fill" style="width:${pct}%"></div>`;
            block.appendChild(bar);
        }
    });
}

/* ================================================================
   6.  TASK DRAG & DROP — MutationObserver keeps handles alive
   ================================================================ */
function _p17_robustTaskDnD() {
    function _addHandles() {
        document.querySelectorAll('#full-task-list .task-row:not([data-p17h])').forEach(row => {
            row.dataset.p17h = '1';
            if (!row.querySelector('.task-drag-handle')) {
                const inner = row.querySelector('.flex.items-center.gap-3') || row;
                const h = document.createElement('span');
                h.className = 'task-drag-handle';
                h.innerHTML = '<i class="fa-solid fa-grip-vertical"></i>';
                inner.insertBefore(h, inner.firstChild);
            }
        });
    }

    function _try() {
        const list = document.getElementById('full-task-list');
        if (!list) { setTimeout(_try, 900); return; }
        _addHandles();
        new MutationObserver(_addHandles).observe(list, { childList: true, subtree: true });
    }
    _try();
}

/* ================================================================
   7.  RE-RENDER FIXES — calendar, notes, grades re-render on
       switch-back if data was changed while on another tab
   ================================================================ */
let _p17_dirtyCalendar = false;
let _p17_dirtyNotes    = false;
let _p17_dirtyGrades   = false;

function _p17_patchRerenders() {
    /* Track dirty state when DB.set is called */
    function _wrapDB() {
        if (window._p17_dbWrapped || !window.DB?.set) return;
        window._p17_dbWrapped = true;
        const _origSet = window.DB.set.bind(window.DB);
        window.DB.set = function(key, val) {
            if (typeof key === 'string') {
                if (key.startsWith('os_event') || key === 'os_calendar') _p17_dirtyCalendar = true;
                if (key === 'os_notes') _p17_dirtyNotes = true;
                if (key === 'os_subjects' || key === 'os_grades') _p17_dirtyGrades = true;
            }
            return _origSet(key, val);
        };
    }

    /* Patch switchTab to force re-render if dirty */
    function _tryST() {
        if (typeof window.switchTab !== 'function' || window._p17_stDone) { setTimeout(_tryST, 500); return; }
        window._p17_stDone = true;
        const _orig = window.switchTab;
        window.switchTab = function(name) {
            _orig(name);
            if (name === 'calendar' && _p17_dirtyCalendar) {
                _p17_dirtyCalendar = false;
                if (typeof window.renderCalendar === 'function') setTimeout(window.renderCalendar, 60);
            }
            if (name === 'notes' && _p17_dirtyNotes) {
                _p17_dirtyNotes = false;
                if (typeof window.renderNotes === 'function') setTimeout(window.renderNotes, 60);
            }
            if (name === 'grades' && _p17_dirtyGrades) {
                _p17_dirtyGrades = false;
                if (typeof window.renderGrades === 'function') setTimeout(window.renderGrades, 60);
            }
            /* Routine today strip on every visit */
            if (name === 'routine') {
                _p17_injectTodayStrip();
                _p17_renderTodayStrip();
            }
            /* Worksheet handles on every visit */
            if (name === 'worksheet') setTimeout(_p17_attachWsHandles, 80);
        };
    }

    setTimeout(_wrapDB, 1200);
    _tryST();
}

/* ================================================================
   INIT
   ================================================================ */
(function _p17init() {
    const go = () => {
        _p17_wrapVarSection();
        _p17_keepAvatarLarge();
        _p17_watchWorksheet();
        _p17_watchAttendance();
        _p17_enhanceRoutineModal();
        _p17_patchSaveRoutineEdit();   /* covers both add + edit */
        _p17_patchOpenRoutineEdit();
        _p17_patchRenderRoutine();
        _p17_robustTaskDnD();
        _p17_patchRerenders();

        /* Initial renders if tabs already visible */
        setTimeout(() => {
            _p17_injectTodayStrip();
            _p17_renderTodayStrip();
            _p17_attachWsHandles();
            _p17_addHistButtons();
        }, 1800);

        console.log('[patches17] loaded — collapsible vars, larger avatar, ws drag, history modal, routine++, task DnD++, re-render fixes');
    };
    document.readyState === 'loading'
        ? document.addEventListener('DOMContentLoaded', () => setTimeout(go, 1000))
        : setTimeout(go, 1000);
})();
})();

(() => {
/* ================================================================
   StudentOS — profile-tasks-attendance.js
   FIXES & IMPROVEMENTS:
   1.  Sidebar icon consistency  — all nav buttons use fa-solid
   2.  Task drag-and-drop        — full reorder with DOM + DB persistence
   3.  Attendance widget         — dashboard widget + quick-log modal
   4.  Routine mark-done         — check off today's blocks, daily progress
   5.  Worksheet improvements    — collapsible steps, result chaining UX,
                                   cleaner toolbar, better saved-values
   6.  Profile preview sync      — guarantee large avatar in settings
   7.  Re-render on tab switch   — tasks + formulas + attendance + routine
   ================================================================ */

/* ── helpers ─────────────────────────────────────────────────── */
const _p18lsG = (k, d) => { try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; } catch { return d; } };
const _p18lsS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const _p18dbG = (k, d) => { try { return window.DB?.get ? window.DB.get(k, d) : _p18lsG(k, d); } catch { return d; } };
const _p18dbS = (k, v) => { window.DB?.set ? window.DB.set(k, v) : _p18lsS(k, v); };
const _p18esc = s => { const d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML; };
const _p18date = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
const _p18toast = msg => { const t = document.getElementById('sos-toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3000); };
function _p18safeColor(c) { return typeof c === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(c) ? c : '#3b82f6'; }

/* ================================================================
   1.  SIDEBAR ICON CONSISTENCY
       Replace all Phosphor (ph-*) icons in the nav with fa-solid
   ================================================================ */
const P18_NAV_ICON_MAP = {
    'btn-dashboard':  'fa-house',
    'btn-tasks':      'fa-circle-check',
    'btn-calendar':   'fa-calendar-days',
    'btn-notes':      'fa-book',
    'btn-whiteboard': 'fa-pen',
    'btn-cards':      'fa-clone',
    'btn-grades':     'fa-chart-bar',
    'btn-calc':       'fa-calculator',
    'btn-focus':      'fa-stopwatch',
    'btn-music':      'fa-music',
    'btn-formulas':   'fa-superscript',
    'btn-forum':      'fa-comments',
    'btn-routine':    'fa-calendar-week',
    'btn-attendance': 'fa-user-check',
    'btn-worksheet':  'fa-layer-group',
};

function _p18_fixSidebarIcons() {
    function _apply() {
        let changed = 0;
        Object.entries(P18_NAV_ICON_MAP).forEach(([btnId, faIcon]) => {
            const btn = document.getElementById(btnId);
            if (!btn) return;
            const icons = btn.querySelectorAll('i');
            icons.forEach(i => {
                if (i.className.includes('ph')) {
                    i.className = 'fa-solid ' + faIcon + ' text-xl';
                    changed++;
                }
            });
        });

        /* Settings button — no stable id, match by tooltip */
        const settingsBtn = document.querySelector('nav button[data-tooltip="Settings"] i');
        if (settingsBtn && settingsBtn.className.includes('ph')) {
            settingsBtn.className = 'fa-solid fa-gear text-xl';
            changed++;
        }
        return changed;
    }

    function _try(attempts) {
        if (attempts > 20) return;
        /* Wait for all buttons (including p16's injected ones) */
        if (!document.getElementById('btn-dashboard')) { setTimeout(() => _try(attempts + 1), 300); return; }
        _apply();
        /* Run again after p16 injects the new tab buttons */
        setTimeout(() => _apply(), 2200);
    }
    _try(0);
}

/* ================================================================
   2.  TASK DRAG-AND-DROP — full reorder + persistence
   ================================================================ */
function _p18_initTaskDnD() {
    let _dndSrcId = null;
    let _applyingOrder = false;

    function _getOrder() { return _p18lsG('p18_task_order', null); }
    function _saveOrderFromDOM() {
        const list = document.getElementById('full-task-list');
        if (!list) return;
        const ids = [...list.querySelectorAll('.task-row')]
            .map(r => r.id?.replace('task-row-', ''))
            .filter(Boolean);
        _p18lsS('p18_task_order', ids);
    }

    function _applyOrder() {
        if (_applyingOrder) return;
        const order = _getOrder();
        if (!order || !order.length) return;
        const list = document.getElementById('full-task-list');
        if (!list) return;

        _applyingOrder = true;
        const rowMap = {};
        [...list.querySelectorAll('.task-row')].forEach(row => {
            const id = row.id?.replace('task-row-', '');
            if (id) rowMap[id] = row;
        });

        /* Build ordered fragment */
        const placed = new Set();
        const frag = document.createDocumentFragment();
        order.forEach(id => {
            if (rowMap[id]) { frag.appendChild(rowMap[id]); placed.add(id); }
        });
        /* Append any new tasks not yet in saved order */
        Object.keys(rowMap).forEach(id => {
            if (!placed.has(id)) frag.appendChild(rowMap[id]);
        });

        /* Replace list children with reordered fragment */
        list.innerHTML = '';
        list.appendChild(frag);
        _applyingOrder = false;
    }

    function _addDragEvents() {
        const list = document.getElementById('full-task-list');
        if (!list) return;

        list.querySelectorAll('.task-row:not([data-p18dnd])').forEach(row => {
            row.dataset.p18dnd = '1';
            row.draggable = true;

            row.addEventListener('dragstart', e => {
                _dndSrcId = row.id;
                row.dataset.dragstate = 'src';
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', row.id);
            });

            row.addEventListener('dragend', () => {
                row.dataset.dragstate = '';
                _dndSrcId = null;
                list.querySelectorAll('[data-dragstate]').forEach(x => { x.dataset.dragstate = ''; });
            });

            row.addEventListener('dragover', e => {
                e.preventDefault();
                if (_dndSrcId && _dndSrcId !== row.id) row.dataset.dragstate = 'over';
                e.dataTransfer.dropEffect = 'move';
            });

            row.addEventListener('dragleave', e => {
                /* Only clear if leaving this row entirely */
                if (!row.contains(e.relatedTarget)) row.dataset.dragstate = '';
            });

            row.addEventListener('drop', e => {
                e.preventDefault();
                row.dataset.dragstate = '';
                const srcId = e.dataTransfer.getData('text/plain');
                if (!srcId || srcId === row.id) return;
                const src = document.getElementById(srcId);
                if (!src || !list.contains(src)) return;
                /* Insert src before or after row depending on direction */
                const siblings = [...list.querySelectorAll('.task-row')];
                if (siblings.indexOf(src) < siblings.indexOf(row))
                    list.insertBefore(src, row.nextSibling);
                else
                    list.insertBefore(src, row);
                _saveOrderFromDOM();
            });
        });
    }

    function _wrapRenderTasks() {
        if (typeof window.renderTasks !== 'function' || window._p18rtDone) {
            setTimeout(_wrapRenderTasks, 400);
            return;
        }
        window._p18rtDone = true;
        const _orig = window.renderTasks;
        window.renderTasks = function() {
            _orig();
            _applyOrder();
            _addDragEvents();
        };
        /* Initial application */
        _applyOrder();
        _addDragEvents();
    }

    function _tryInit() {
        const list = document.getElementById('full-task-list');
        if (!list) { setTimeout(_tryInit, 900); return; }
        _wrapRenderTasks();
    }
    _tryInit();
}

/* ================================================================
   3.  ATTENDANCE DASHBOARD WIDGET
   ================================================================ */
function _p18_injectAttendanceWidget() {
    let _retries = 0;
    function _tryInject() {
        if (document.getElementById('widget-attendance')) {
            _p18_renderAttWidget();
            return;
        }
        /* Find the dashboard widget grid */
        const grid = document.querySelector('.widgets-grid')
            || document.getElementById('widget-habits')?.parentElement
            || document.getElementById('widget-links')?.parentElement;
        if (!grid) {
            if (++_retries < 30) setTimeout(_tryInject, 500);
            return;
        }

        const w = document.createElement('div');
        w.id = 'widget-attendance';
        w.className = 'col-span-1 min-card p-5 flex flex-col widget-item';
        w.draggable = true;
        w.innerHTML = `
            <div class="flex items-center justify-between mb-3 flex-shrink-0">
                <div class="flex items-center gap-2">
                    <i class="fa-solid fa-user-check text-sm" style="color:var(--accent);"></i>
                    <span class="text-xs uppercase tracking-widest font-bold" style="color:var(--text-muted);">Attendance</span>
                </div>
                <button onclick="typeof switchTab==='function'&&switchTab('attendance')"
                    style="font-size:.68rem;background:none;border:none;cursor:pointer;" class="hover:underline" style="color:var(--accent);">
                    <i class="fa-solid fa-arrow-up-right-from-square" style="font-size:.6rem;"></i> View
                </button>
            </div>
            <div id="p18-att-widget-body" class="flex-1 flex flex-col gap-2 justify-center"></div>
            <button onclick="_p18_openQuickAttModal()"
                class="mt-3 w-full py-2 rounded-xl text-xs font-semibold transition hover:opacity-90 flex items-center justify-center gap-1.5"
                style="background:color-mix(in srgb,var(--accent) 12%,transparent);color:var(--accent);border:1px solid color-mix(in srgb,var(--accent) 25%,transparent);">
                <i class="fa-solid fa-plus"></i> Log Today
            </button>`;

        /* Insert after habits widget if it exists */
        const habits = document.getElementById('widget-habits');
        if (habits && habits.parentElement === grid)
            grid.insertBefore(w, habits.nextSibling);
        else
            grid.appendChild(w);

        /* Register drag-and-drop with existing widget DnD system */
        if (typeof window._wpApplyOnLoad === 'function') setTimeout(window._wpApplyOnLoad, 100);

        _p18_renderAttWidget();

        /* Re-render after a short delay to pick up DB data that may
           not have been ready on the very first call */
        setTimeout(_p18_renderAttWidget, 1500);
        setTimeout(_p18_renderAttWidget, 3500);
    }
    _tryInject();

    /* Re-render on every dashboard switch so the widget updates
       even if the initial render happened before DB was ready */
    function _hookDashSwitch() {
        if (typeof window.switchTab !== 'function' || window._p18_dashAttDone) {
            if (!window._p18_dashAttDone) setTimeout(_hookDashSwitch, 400);
            return;
        }
        window._p18_dashAttDone = true;
        const _origST = window.switchTab;
        window.switchTab = function(name) {
            _origST.apply(this, arguments);
            if (name === 'dashboard') {
                setTimeout(() => {
                    if (!document.getElementById('widget-attendance')) {
                        _retries = 0;
                        _tryInject();
                    } else {
                        _p18_renderAttWidget();
                    }
                }, 150);
            }
        };
    }
    _hookDashSwitch();
}

function _p18_renderAttWidget() {
    const el = document.getElementById('p18-att-widget-body');
    if (!el) return;

    /* Read from the canonical keys used by patches16/17 */
    const courses = _p18dbG('os_attend_courses', []);
    const log     = _p18dbG('os_attend_log',     []);

    if (!courses || !courses.length) {
        el.innerHTML = `<div style="font-size:.75rem;color:var(--text-muted);text-align:center;padding:8px 0;">
            No courses tracked yet.<br>
            <button onclick="typeof switchTab==='function'&&switchTab('attendance')"
                style="color:var(--accent);background:none;border:none;cursor:pointer;font-size:.75rem;text-decoration:underline;margin-top:4px;">
                Set up in Attendance tab
            </button></div>`;
        return;
    }

    /* Compute overall % */
    let totalAtt = 0, totalSess = 0;
    courses.forEach(c => {
        const cLog = log.filter(l => l.courseId === c.id);
        totalSess += cLog.length;
        totalAtt  += cLog.filter(l => l.status === 'attended').length;
    });
    const overallPct = totalSess > 0 ? Math.round(totalAtt / totalSess * 100) : 0;
    const pctColor = overallPct >= 75 ? '#22c55e' : overallPct >= 60 ? '#f59e0b' : '#ef4444';

    /* Show overall stat + top 4 courses */
    const topCourses = courses.slice(0, 4);
    el.innerHTML = `
        <div class="flex items-end gap-3 mb-2">
            <div>
                <div class="p18-att-overall" style="color:${pctColor}">${overallPct}%</div>
                <div class="p18-att-overall-lbl">Overall attendance</div>
            </div>
            <div style="flex:1;padding-bottom:4px;">
                <div class="p18-att-bar-bg">
                    <div class="p18-att-bar-fill" style="width:${overallPct}%;background:${pctColor};"></div>
                </div>
                <div style="font-size:.62rem;color:var(--text-muted);margin-top:3px;">${totalAtt} of ${totalSess} classes</div>
            </div>
        </div>
        ${topCourses.map(c => {
            const cLog     = log.filter(l => l.courseId === c.id);
            const attended = cLog.filter(l => l.status === 'attended').length;
            const total    = cLog.length;
            const pct      = total > 0 ? Math.round(attended / total * 100) : 0;
            const cColor   = _p18safeColor(c.color);
            const barColor = pct >= 75 ? '#22c55e' : pct >= 60 ? '#f59e0b' : '#ef4444';
            return `<div class="p18-att-course-row">
                <div class="p18-att-dot" style="background:${cColor};"></div>
                <div class="p18-att-name">${_p18esc(c.name)}</div>
                <div class="p18-att-pct" style="color:${barColor}">${pct}%</div>
            </div>`;
        }).join('')}`;
}

/* Quick attendance log modal */
window._p18_openQuickAttModal = function() {
    const courses = _p18dbG('os_attend_courses', []);
    if (!courses || !courses.length) {
        _p18toast('No courses set up — go to the Attendance tab first.');
        if (typeof switchTab === 'function') switchTab('attendance');
        return;
    }
    _p18_injectQuickAttModal();
    _p18_renderQuickAttModal();
    if (typeof openModal === 'function') openModal('modal-p18-quick-att');
};

function _p18_injectQuickAttModal() {
    if (document.getElementById('modal-p18-quick-att')) return;
    const ov = document.getElementById('modal-overlay'); if (!ov) return;
    const m = document.createElement('div');
    m.id        = 'modal-p18-quick-att';
    m.className = 'hidden modal-panel min-card p-0 bg-[var(--bg-color)] border border-[var(--glass-border)] overflow-hidden';
    m.style.width = '440px';
    m.innerHTML = `
        <div class="px-6 py-5 border-b border-[var(--glass-border)] flex items-center justify-between">
            <div>
                <h3 class="text-base font-semibold" id="p18-qatt-date"></h3>
                <div class="text-xs" style="color:var(--text-muted);">Log attendance for today</div>
            </div>
            <button onclick="closeModals()" style="background:none;border:none;cursor:pointer;color:var(--text-muted);font-size:1rem;" class="hover:opacity-70"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="px-5 py-4 space-y-2 max-h-[55vh] overflow-y-auto" id="p18-qatt-list"></div>
        <div class="px-6 py-4 border-t border-[var(--glass-border)] flex gap-3">
            <button onclick="closeModals()"
                class="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition"
                style="background:var(--accent);">Done</button>
        </div>`;
    ov.appendChild(m);
}

function _p18_renderQuickAttModal() {
    const courses = _p18dbG('os_attend_courses', []);
    const log     = _p18dbG('os_attend_log',     []);
    const today   = _p18date();

    const dateEl = document.getElementById('p18-qatt-date');
    if (dateEl) dateEl.textContent = new Date().toLocaleDateString(undefined, { weekday:'long', month:'long', day:'numeric' });

    const list = document.getElementById('p18-qatt-list');
    if (!list) return;

    list.innerHTML = courses.map(c => {
        const cLog      = log.filter(l => l.courseId === c.id);
        const todayLog  = cLog.find(l => l.date === today);
        const cColor    = _p18safeColor(c.color);
        return `<div class="p18-qatt-course-card" id="p18-qatt-card-${_p18esc(c.id)}">
            <div class="p18-qatt-dot" style="background:${cColor};"></div>
            <div class="p18-qatt-name">${_p18esc(c.name)}</div>
            <div class="p18-qatt-btns">
                <button class="p18-qatt-btn attend${todayLog?.status==='attended' ? ' active' : ''}"
                    onclick="_p18_quickLog('${_p18esc(c.id)}','attended',this)">
                    <i class="fa-solid fa-check"></i> Attended
                </button>
                <button class="p18-qatt-btn miss${todayLog?.status==='missed' ? ' active' : ''}"
                    onclick="_p18_quickLog('${_p18esc(c.id)}','missed',this)">
                    <i class="fa-solid fa-xmark"></i> Missed
                </button>
            </div>
        </div>`;
    }).join('');
}

window._p18_quickLog = function(cid, status, btn) {
    const today  = _p18date();
    let   log    = _p18dbG('os_attend_log', []).filter(l => !(l.courseId === cid && l.date === today));
    if (status !== 'remove') log.push({ courseId: cid, date: today, status });
    _p18dbS('os_attend_log', log);

    /* Update button states in modal */
    const card = btn.closest('.p18-qatt-course-card');
    if (card) {
        card.querySelectorAll('.p18-qatt-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
    }

    /* Refresh the attendance tab if visible */
    if (typeof window.p16_renderAttendance === 'function') window.p16_renderAttendance();
    /* Refresh widget */
    _p18_renderAttWidget();
    /* Update p16 attendance stat row if visible */
    const statEl = document.getElementById('p16-att-stat-' + cid);
    if (statEl) {
        const allLog   = _p18dbG('os_attend_log', []).filter(l => l.courseId === cid);
        const attended = allLog.filter(l => l.status === 'attended').length;
        const total    = allLog.length;
        const pct      = total > 0 ? Math.round(attended / total * 100) : 0;
        statEl.textContent = `${attended} attended, ${total - attended} missed — ${pct}% attendance`;
    }
};

/* ================================================================
   4.  ROUTINE MARK-DONE TODAY + DAILY PROGRESS
   ================================================================ */
function _p18_enhanceRoutine() {
    /* Daily done tracking key: p18_routine_done_YYYY-MM-DD → [id, id, ...] */
    function _getDoneToday() {
        return _p18lsG('p18_routine_done_' + _p18date(), []);
    }
    function _setDoneToday(ids) {
        _p18lsS('p18_routine_done_' + _p18date(), ids);
    }

    window._p18_toggleRoutineDone = function(itemId, btn) {
        let done = _getDoneToday();
        const isDone = done.includes(itemId);
        if (isDone) done = done.filter(id => id !== itemId);
        else done.push(itemId);
        _setDoneToday(done);

        /* Toggle visual on block */
        const block = btn.closest('.p16-routine-block');
        if (block) block.classList.toggle('p18-done-today', !isDone);
        btn.classList.toggle('done', !isDone);
        if (!isDone) btn.innerHTML = '<i class="fa-solid fa-check"></i>';
        else btn.innerHTML = '';

        _p18_renderRoutineProgress();
    };

    function _injectDoneButtons() {
        const view = document.getElementById('view-routine'); if (!view) return;
        const doneToday = _getDoneToday();
        view.querySelectorAll('.p16-routine-block:not([data-p18done])').forEach(block => {
            block.dataset.p18done = '1';
            const btn = document.createElement('button');
            btn.className = 'p18-rb-done-btn';
            btn.title = 'Mark done today';
            const id = block.getAttribute('onclick')?.match(/p16_openRoutineEdit\(['"]([^'"]+)['"]\)/)?.[1] || '';
            btn.dataset.rid = id;
            const isDone = id && doneToday.includes(id);
            if (isDone) { btn.classList.add('done'); btn.innerHTML = '<i class="fa-solid fa-check"></i>'; block.classList.add('p18-done-today'); }
            btn.onclick = (e) => { e.stopPropagation(); window._p18_toggleRoutineDone(btn.dataset.rid, btn); };
            block.appendChild(btn);
        });
    }

    function _injectProgressBar() {
        const view = document.getElementById('view-routine'); if (!view) return;
        if (document.getElementById('p18-routine-progress')) return;

        const todayStrip = view.querySelector('.p17-today-strip');
        const insertBefore = todayStrip || view.querySelector('.p16-routine-grid');
        if (!insertBefore) return;

        const bar = document.createElement('div');
        bar.id = 'p18-routine-progress';
        bar.className = 'p18-routine-progress';
        bar.innerHTML = `
            <i class="fa-solid fa-circle-half-stroke" style="color:var(--accent);font-size:.75rem;flex-shrink:0;"></i>
            <div class="p18-routine-progress-bar">
                <div class="p18-routine-progress-fill" id="p18-rp-fill" style="width:0%"></div>
            </div>
            <div class="p18-routine-progress-lbl" id="p18-rp-lbl">0 / 0 done today</div>`;
        view.insertBefore(bar, insertBefore);
        _p18_renderRoutineProgress();
    }

    window._p18_renderRoutineProgress = function() {
        const dow = new Date().getDay();
        const todayKey = ['sun','mon','tue','wed','thu','fri','sat'][dow];
        const items = _p18dbG('os_routine', []).filter(x => x.day === todayKey);
        const doneToday = _getDoneToday();
        const total = items.length;
        const done  = items.filter(item => doneToday.includes(item.id)).length;
        const pct   = total > 0 ? Math.round(done / total * 100) : 0;

        const fill = document.getElementById('p18-rp-fill');
        const lbl  = document.getElementById('p18-rp-lbl');
        if (fill) fill.style.width = pct + '%';
        if (lbl)  lbl.textContent  = `${done} / ${total} done today`;
    };

    /* Patch p16_renderRoutine to inject done buttons afterward */
    function _patchRenderRoutine() {
        if (typeof window.p16_renderRoutine !== 'function' || window._p18rrDone) {
            setTimeout(_patchRenderRoutine, 500);
            return;
        }
        window._p18rrDone = true;
        const _orig = window.p16_renderRoutine;
        window.p16_renderRoutine = function() {
            _orig();
            setTimeout(() => {
                _injectDoneButtons();
                _injectProgressBar();
                _p18_renderRoutineProgress();
            }, 50);
        };
    }

    function _tryRoutine() {
        const view = document.getElementById('view-routine');
        if (!view) { setTimeout(_tryRoutine, 1000); return; }
        _patchRenderRoutine();
        _injectDoneButtons();
        _injectProgressBar();
    }
    _tryRoutine();
}

/* ================================================================
   5.  WORKSHEET IMPROVEMENTS
       • Collapsible steps
       • Inline editable step title
       • Auto-chain: suggest feeding last result into next step
       • Clear-all button in toolbar
       • Better note block textarea
   ================================================================ */
function _p18_enhanceWorksheet() {

    /* Wrap p16_wsRender to enhance steps after render */
    function _patchWsRender() {
        if (typeof window.p16_wsRender !== 'function' || window._p18wsrDone) {
            setTimeout(_patchWsRender, 600);
            return;
        }
        window._p18wsrDone = true;
        const _orig = window.p16_wsRender;
        window.p16_wsRender = function() {
            _orig();
            _p18_enhanceWsSteps();
            _p18_addWsClearBtn();
        };
        _p18_enhanceWsSteps();
        _p18_addWsClearBtn();
    }

    function _p18_addWsClearBtn() {
        const view = document.getElementById('view-worksheet'); if (!view) return;
        if (view.querySelector('.p18-ws-clear-btn')) return;
        const toolbar = view.querySelector('.flex.gap-2');
        if (!toolbar) return;
        const btn = document.createElement('button');
        btn.className = 'p18-ws-tb-btn p18-ws-clear-btn';
        btn.innerHTML = '<i class="fa-solid fa-trash-can"></i> Clear';
        btn.title = 'Clear all steps';
        btn.onclick = () => {
            if (typeof window.p16_wsClearAll === 'function') window.p16_wsClearAll();
        };
        toolbar.insertBefore(btn, toolbar.firstChild);
    }

    function _p18_enhanceWsSteps() {
        const canvas = document.getElementById('p16-ws-canvas'); if (!canvas) return;
        const ws = _p18dbG('os_worksheet', { steps:[], savedValues:{} });

        canvas.querySelectorAll('[data-wssid]:not([data-p18ws])').forEach((el, stepIdx) => {
            el.dataset.p18ws = '1';
            const sid = el.dataset.wssid;

            /* --- Collapse button in step header --- */
            const hdr = el.querySelector('.p16-ws-step-hdr');
            if (hdr && !hdr.querySelector('.p18-ws-collapse-btn')) {
                const colBtn = document.createElement('button');
                colBtn.className = 'p18-ws-collapse-btn';
                colBtn.innerHTML = '<i class="fa-solid fa-chevron-up"></i>';
                colBtn.title = 'Collapse step';
                colBtn.onclick = () => {
                    el.classList.toggle('collapsed');
                    const icon = colBtn.querySelector('i');
                    if (icon) icon.className = el.classList.contains('collapsed')
                        ? 'fa-solid fa-chevron-down'
                        : 'fa-solid fa-chevron-up';
                };
                hdr.appendChild(colBtn);
            }

            /* --- Wrap non-header content in collapsible body div --- */
            if (!el.querySelector('.p18-ws-step-body')) {
                const body = document.createElement('div');
                body.className = 'p18-ws-step-body';
                [...el.children].forEach(child => {
                    if (!child.classList.contains('p16-ws-step-hdr')) body.appendChild(child);
                });
                el.appendChild(body);
            }

            /* --- Auto-chain suggestion: if previous step had a result,
                   offer to use it for a variable in this step --- */
            if (stepIdx > 0) {
                const prevSteps = ws.steps.filter((_, i) => i < stepIdx);
                const lastResultStep = [...prevSteps].reverse().find(s => s.type === 'formula' && s.result !== null && s.savedAs);
                const step = ws.steps.find(s => s.id === sid);
                if (lastResultStep && step?.type === 'formula') {
                    const body = el.querySelector('.p18-ws-step-body');
                    if (body && !body.querySelector('.p18-ws-chain-row')) {
                        const chainRow = document.createElement('div');
                        chainRow.className = 'p18-ws-chain-row';
                        chainRow.innerHTML = `<i class="fa-solid fa-link-horizontal" style="font-size:.62rem;"></i>
                            Use <span class="p18-ws-chain-badge" title="Click to copy reference"
                                onclick="navigator.clipboard?.writeText('@${_p18esc(lastResultStep.savedAs)}')">
                                @${_p18esc(lastResultStep.savedAs)}
                            </span>
                            from previous step as a variable input`;
                        body.insertBefore(chainRow, body.firstChild);
                    }
                }
            }
        });
    }

    function _tryWs() {
        const view = document.getElementById('view-worksheet');
        if (!view) { setTimeout(_tryWs, 1000); return; }
        _patchWsRender();
    }
    _tryWs();
}

/* ================================================================
   6.  PROFILE PICTURE PREVIEW — guarantee large avatar in settings
   ================================================================ */
function _p18_keepAvatarSync() {
    function _syncAvatar() {
        const src = document.getElementById('avatar-preview');
        const dst = document.getElementById('p16-settings-avatar') || document.getElementById('p18-settings-avatar');
        if (!src || !dst) return;
        dst.innerHTML = src.innerHTML;
        if (src.style.background) dst.style.background = src.style.background;
        /* Force size in case something overrode it */
        dst.style.setProperty('width',  '72px', 'important');
        dst.style.setProperty('height', '72px', 'important');
        dst.style.setProperty('font-size', '2rem', 'important');
    }

    /* Patch renderProfileDisplay to also update settings avatar */
    function _patchRPD() {
        if (typeof window.renderProfileDisplay !== 'function' || window._p18rpdDone) {
            setTimeout(_patchRPD, 500);
            return;
        }
        window._p18rpdDone = true;
        const _orig = window.renderProfileDisplay;
        window.renderProfileDisplay = function() {
            _orig();
            setTimeout(_syncAvatar, 80);
        };
    }

    /* Also sync whenever settings modal opens */
    function _watchSettingsModal() {
        const modal = document.getElementById('modal-settings');
        if (!modal) { setTimeout(_watchSettingsModal, 900); return; }
        new MutationObserver(() => {
            if (!modal.classList.contains('hidden')) setTimeout(_syncAvatar, 150);
        }).observe(modal, { attributes: true, attributeFilter: ['class'] });
    }

    _patchRPD();
    _watchSettingsModal();
}

/* ================================================================
   7.  RE-RENDER ON TAB SWITCH — tasks, formulas, attendance, routine
   ================================================================ */
function _p18_patchReRenders() {
    function _wrap() {
        if (typeof window.switchTab !== 'function' || window._p18stDone) {
            setTimeout(_wrap, 500);
            return;
        }
        window._p18stDone = true;
        const _orig = window.switchTab;
        window.switchTab = function(name) {
            _orig(name);

            /* Tasks: re-read from DB in case of remote change */
            if (name === 'tasks') {
                setTimeout(() => {
                    if (window.DB?.get && window.tasks) {
                        const fresh = window.DB.get('os_tasks', []);
                        if (JSON.stringify(fresh) !== JSON.stringify(window.tasks)) {
                            window.tasks = fresh;
                            if (typeof window.renderTasks === 'function') window.renderTasks();
                            if (typeof window.updateDashWidgets === 'function') window.updateDashWidgets();
                        }
                    }
                }, 120);
            }

            /* Formulas: re-render list */
            if (name === 'formulas') {
                setTimeout(() => {
                    if (typeof window.initFormulas === 'function') window.initFormulas();
                    else if (typeof window.renderFormulaList === 'function') window.renderFormulaList();
                }, 80);
            }

            /* Attendance: re-render tab + widget */
            if (name === 'attendance') {
                setTimeout(() => {
                    if (typeof window.p16_renderAttendance === 'function') window.p16_renderAttendance();
                }, 80);
                _p18_renderAttWidget();
            }

            /* Routine: inject done buttons + progress */
            if (name === 'routine') {
                setTimeout(() => {
                    if (window._p18_renderRoutineProgress) window._p18_renderRoutineProgress();
                    /* re-inject done buttons on re-render */
                    const view = document.getElementById('view-routine');
                    if (view) {
                        view.querySelectorAll('.p16-routine-block').forEach(b => delete b.dataset.p18done);
                    }
                    /* trigger a re-render to add done buttons */
                    if (typeof window.p16_renderRoutine === 'function') window.p16_renderRoutine();
                }, 100);
            }

            /* Dashboard: refresh attendance widget */
            if (name === 'dashboard') {
                _p18_renderAttWidget();
            }
        };
    }
    _wrap();
}

/* ================================================================
   INIT
   ================================================================ */
(function _p18init() {
    const go = () => {
        _p18_fixSidebarIcons();
        _p18_initTaskDnD();
        _p18_injectAttendanceWidget();
        _p18_enhanceRoutine();
        _p18_enhanceWorksheet();
        _p18_keepAvatarSync();
        _p18_patchReRenders();

        /* Refresh attendance widget when attendance tab data changes */
        setTimeout(() => {
            const origP16dbS = window._p16dbS;  /* not accessible — use DB.set wrap */
            if (window.DB?.set && !window._p18dbWrapped) {
                window._p18dbWrapped = true;
                const _origSet = window.DB.set.bind(window.DB);
                window.DB.set = function(key, val) {
                    const result = _origSet(key, val);
                    if (key === 'os_attend_courses' || key === 'os_attend_log') {
                        _p18_renderAttWidget();
                    }
                    return result;
                };
            }
        }, 1500);

        console.log('[patches18] loaded — sidebar FA icons, task DnD, attendance widget, routine done, worksheet+, avatar sync, re-renders');
    };

    document.readyState === 'loading'
        ? document.addEventListener('DOMContentLoaded', () => setTimeout(go, 1100))
        : setTimeout(go, 1100);
})();
})();

(() => {
/* ================================================================
   StudentOS — profile-tasks-attendance.js
   FIXES & IMPROVEMENTS:
   1.  Background tint  — fix setBg() to write --custom-bg variable
                          so patches17/18 !important CSS picks it up
   2.  Worksheet        — full whiteboard redesign: block-based canvas,
                          formula blocks with clean variable inputs,
                          heading / text / divider block types,
                          add-block picker sheet, drag-to-reorder
   3.  Formula modal    — hide unit selects, slimmer variable rows
   4.  Task DnD         — pointer-events fallback (touch support)
   5.  Avatar sync      — reliable large preview in settings
   6.  Routine polish   — ensure done-buttons & progress bar persist
   7.  Re-render guard  — prevent stale view after remote DB sync
   ================================================================ */

/* ── helpers ─────────────────────────────────────────────────── */
const _p19lsG = (k, d) => { try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; } catch { return d; } };
const _p19lsS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const _p19dbG = (k, d) => { try { return window.DB?.get ? window.DB.get(k, d) : _p19lsG(k, d); } catch { return d; } };
const _p19dbS = (k, v) => { window.DB?.set ? window.DB.set(k, v) : _p19lsS(k, v); };
const _p19esc = s => { const d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML; };
const _p19id  = () => Math.random().toString(36).slice(2, 10);
const _p19toast = msg => { const t = document.getElementById('sos-toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3000); };
const _p19date = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
function _p19safeColor(c) { return typeof c === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(c) ? c : '#3b82f6'; }
function _p19fmt(n) {
    if (!isFinite(n)) return String(n);
    const a = Math.abs(n);
    if (a === 0) return '0';
    if (a >= 1e6 || (a < 1e-3 && a > 0)) return n.toExponential(4);
    return parseFloat(n.toPrecision(6)).toString();
}

/* ================================================================
   1.  BACKGROUND TINT FIX
       The original setBg() sets an inline background style on the
       #ambient-bg element, but features-forum.css uses !important on the
       .ambient-light class, overriding the inline style.
       Fix: wrap setBg() to write the --custom-bg CSS variable on
       :root instead (which is exactly what var(--custom-bg, …) in
       the CSS already consumes).
   ================================================================ */
function _p19_fixBgTint() {
    function _patchSetBg() {
        if (typeof window.setBg !== 'function' || window._p19setBgDone) {
            if (!window._p19setBgDone) setTimeout(_patchSetBg, 400);
            return;
        }
        window._p19setBgDone = true;

        window.setBg = function(c) {
            /* Build two-stop gradient with the user's chosen colour at a visible opacity */
            const safe = _p19safeColor(c);
            const gradient = [
                `radial-gradient(ellipse at 28% 5%,  ${safe}99, transparent 52%)`,
                `radial-gradient(ellipse at 88% 90%, ${safe}66, transparent 52%)`,
                `radial-gradient(ellipse at 60% 55%, ${safe}33, transparent 42%)`,
            ].join(', ');

            /* Write the CSS variable so the !important rule picks it up */
            document.documentElement.style.setProperty('--custom-bg', gradient);

            /* Also set inline as a non-!important fallback for older patches */
            const el = document.getElementById('ambient-bg');
            if (el) el.style.setProperty('background', gradient, 'important');

            /* Persist */
            if (window.DB?.set) window.DB.set('os_bg_color', c);
            else try { localStorage.setItem('os_bg_color', JSON.stringify(c)); } catch {}
        };

        /* Re-apply whatever was saved so the page immediately shows the colour */
        const saved = _p19dbG('os_bg_color', '');
        if (saved) window.setBg(saved);

        /* Sync the colour pickers in Settings so they reflect the saved value */
        setTimeout(() => {
            ['p9-bg-color', 'p10-bg-color'].forEach(id => {
                const el = document.getElementById(id);
                if (el && saved) el.value = saved;
            });
        }, 800);
    }
    _patchSetBg();
}

/* ================================================================
   2.  WORKSHEET WHITEBOARD
       A full-width block-based canvas that replaces the sidebar
       library + step-list layout with a clean scratchpad feel.
       Data stays in the same `os_worksheet` key for compatibility.
   ================================================================ */

/* ── block helpers ──────────────────────────────────────────── */
function _p19_wbGetData() { return _p19dbG('os_worksheet', { blocks: [], savedValues: {} }); }
function _p19_wbSave(ws)  { _p19dbS('os_worksheet', ws); }

/* Upgrade old steps[] format produced by patches16 → blocks[] */
function _p19_wbMigrate(ws) {
    if (Array.isArray(ws.blocks)) return ws;  /* already new format (even if empty) */
    const blocks = (ws.steps || []).map(s => {
        if (s.type === 'note')    return { id: s.id || _p19id(), type: 'text',    content: s.content || '' };
        if (s.type === 'formula') return {
            id: s.id || _p19id(), type: 'formula',
            formulaId: s.formulaId, title: s.title, formula: s.formula,
            vars: s.vars || [], solveFor: s.solveFor || '',
            result: s.result ?? null, savedAs: s.savedAs || '',
        };
        return { id: s.id || _p19id(), type: 'text', content: '' };
    });
    return { blocks, savedValues: ws.savedValues || {}, steps: ws.steps };
}

/* ── main render ─────────────────────────────────────────────── */
window.p19_wbRender = function() {
    const board = document.getElementById('p19-ws-board');
    if (!board) return;

    const raw = _p19_wbGetData();
    const ws  = _p19_wbMigrate(raw);

    /* ── Saved values bar (built with DOM APIs) ─────────────────── */
    const svBar = document.getElementById('p19-ws-sv-bar');
    if (svBar) {
        svBar.innerHTML = '';
        const entries = Object.entries(ws.savedValues || {});
        if (entries.length) {
            entries.forEach(([k, v]) => {
                const val = typeof v === 'object' ? v.value : v;
                const chip = document.createElement('div');
                chip.className = 'p19-ws-sv-chip';
                chip.innerHTML = '<i class="fa-solid fa-at" style="font-size:.6rem;"></i>';
                const label = document.createTextNode(` ${k} = ${_p19fmt(val)} `);
                chip.appendChild(label);
                const delBtn = document.createElement('button');
                delBtn.title = 'Remove';
                delBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
                delBtn.dataset.p19action = 'del-saved';
                delBtn.dataset.name = k;
                chip.appendChild(delBtn);
                svBar.appendChild(chip);
            });
        } else {
            const hint = document.createElement('span');
            hint.style.cssText = 'font-size:.7rem;color:var(--text-muted);';
            hint.textContent = 'Saved values from formula steps appear here as @name references';
            svBar.appendChild(hint);
        }
    }

    /* ── Blocks (static structure + DOM-injected values) ─────────── */
    board.innerHTML = '';
    (ws.blocks || []).forEach(block => {
        const el = _p19_buildBlock(block, ws);
        if (el) board.appendChild(el);
    });

    /* Sticky add button */
    const addBtn = document.createElement('button');
    addBtn.id = 'p19-ws-add-btn-fixed';
    addBtn.innerHTML = '<i class="fa-solid fa-plus"></i> Add block';
    addBtn.addEventListener('click', () => window.p19_wbOpenPicker());
    board.appendChild(addBtn);

    /* Wire event delegation */
    _p19_wbAttachEvents(board, ws);

    /* Re-attach drag handles */
    _p19_wbInitDnD();
};

/* ── event delegation ────────────────────────────────────────── */
function _p19_wbAttachEvents(board, ws) {
    /* Remove old listeners by replacing the board's listener key */
    if (board._p19clickHandler) board.removeEventListener('click', board._p19clickHandler);
    if (board._p19inputHandler) board.removeEventListener('input', board._p19inputHandler);

    board._p19clickHandler = function(e) {
        const btn = e.target.closest('[data-p19action]');
        if (!btn) return;
        const action = btn.dataset.p19action;
        const bid    = btn.dataset.bid   || btn.closest('[data-bid]')?.dataset.bid;
        const sym    = btn.dataset.sym;
        const name   = btn.dataset.name;

        if (action === 'del-block'   && bid)       window.p19_wbDeleteBlock(bid);
        if (action === 'del-saved'   && name)      window.p19_wbDeleteSaved(name);
        if (action === 'compute'     && bid)       window.p19_wbCompute(bid);
        if (action === 'save-result' && bid)       window.p19_wbSaveResult(bid);
        if (action === 'solve-for'   && bid && sym) window.p19_wbSetSolveFor(bid, sym);
    };

    board._p19inputHandler = function(e) {
        const el  = e.target;
        const bid = el.dataset.bid || el.closest('[data-bid]')?.dataset.bid;
        if (!bid) return;

        if (el.dataset.p19input === 'text')   window.p19_wbUpdateText(bid, el.value);
        if (el.dataset.p19input === 'var')    window.p19_wbVarInput(bid, el.dataset.sym, el.value);
        if (el.dataset.p19input === 'saveas') window.p19_wbSetSaveAs(bid, el.value);
    };

    board.addEventListener('click', board._p19clickHandler);
    board.addEventListener('input', board._p19inputHandler);
}

/* ── block builders (DOM API — no user data in innerHTML) ────── */
function _p19_buildBlock(block, ws) {
    if (block.type === 'heading') return _p19_buildHeadingBlock(block);
    if (block.type === 'divider') return _p19_buildDividerBlock(block);
    if (block.type === 'text')    return _p19_buildTextBlock(block);
    if (block.type === 'formula') return _p19_buildFormulaBlock(block, ws);
    return null;
}

function _p19_makeActions(bid) {
    const wrap = document.createElement('div');
    wrap.className = 'p19-ws-block-actions';

    const handle = document.createElement('button');
    handle.className = 'p19-ws-block-btn handle';
    handle.dataset.bid = bid;
    handle.title = 'Drag to reorder';
    handle.innerHTML = '<i class="fa-solid fa-grip-lines"></i>';

    const del = document.createElement('button');
    del.className = 'p19-ws-block-btn del';
    del.dataset.p19action = 'del-block';
    del.dataset.bid = bid;
    del.title = 'Delete block';
    del.innerHTML = '<i class="fa-solid fa-xmark"></i>';

    wrap.appendChild(handle);
    wrap.appendChild(del);
    return wrap;
}

function _p19_buildHeadingBlock(block) {
    const el = document.createElement('div');
    el.className = 'p19-ws-block heading-block';
    el.dataset.bid = block.id;

    el.appendChild(_p19_makeActions(block.id));

    const inp = document.createElement('input');
    inp.className = 'p19-ws-heading-input';
    inp.placeholder = 'Section heading\u2026';
    inp.value = block.content || '';
    inp.style.paddingRight = '64px';
    inp.dataset.p19input = 'text';
    inp.dataset.bid = block.id;
    el.appendChild(inp);
    return el;
}

function _p19_buildDividerBlock(block) {
    const el = document.createElement('div');
    el.className = 'p19-ws-block divider-block';
    el.dataset.bid = block.id;
    el.appendChild(_p19_makeActions(block.id));
    el.appendChild(document.createElement('hr'));
    return el;
}

function _p19_buildTextBlock(block) {
    const el = document.createElement('div');
    el.className = 'p19-ws-block note-block';
    el.dataset.bid = block.id;
    el.appendChild(_p19_makeActions(block.id));

    const ta = document.createElement('textarea');
    ta.className = 'p19-ws-note-textarea';
    ta.placeholder = 'Notes, observations, equations\u2026';
    ta.value = block.content || '';
    ta.style.paddingRight = '64px';
    ta.dataset.p19input = 'text';
    ta.dataset.bid = block.id;
    el.appendChild(ta);
    return el;
}

function _p19_buildFormulaBlock(block, ws) {
    const el = document.createElement('div');
    el.className = 'p19-ws-block formula-block';
    el.dataset.bid = block.id;
    el.appendChild(_p19_makeActions(block.id));

    /* Header: title + expression */
    const hdr = document.createElement('div');
    hdr.className = 'p19-ws-formula-header';
    const hdrInner = document.createElement('div');

    const titleEl = document.createElement('div');
    titleEl.className = 'p19-ws-formula-title';
    titleEl.textContent = block.title || 'Formula';

    const exprEl = document.createElement('div');
    exprEl.className = 'p19-ws-formula-expr';
    exprEl.textContent = block.formula || '';

    hdrInner.appendChild(titleEl);
    hdrInner.appendChild(exprEl);
    hdr.appendChild(hdrInner);
    el.appendChild(hdr);

    /* Variable inputs */
    const grid = document.createElement('div');
    grid.className = 'p19-ws-vars-grid';
    (block.vars || []).forEach(v => {
        const isSolveFor = v.sym === block.solveFor;
        const row = document.createElement('div');
        row.className = 'p19-ws-var-row' + (isSolveFor ? ' solve-for-row' : '');

        const symEl = document.createElement('div');
        symEl.className = 'p19-ws-var-sym';
        symEl.textContent = v.sym;

        const eqEl = document.createElement('div');
        eqEl.className = 'p19-ws-var-eq';
        eqEl.textContent = '=';

        const inp = document.createElement('input');
        inp.className = 'p19-ws-var-input';
        inp.type = 'text';
        inp.placeholder = isSolveFor ? 'solve' : 'value';
        inp.dataset.p19input = 'var';
        inp.dataset.bid = block.id;
        inp.dataset.sym = v.sym;
        if (isSolveFor) {
            inp.value = block.result !== null ? _p19fmt(block.result) : '';
            inp.readOnly = true;
            inp.style.cssText = 'color:var(--accent);font-weight:700;';
        } else {
            inp.value = v.value !== undefined ? String(v.value) : '';
        }

        const ring = document.createElement('div');
        ring.className = 'p19-ws-var-solve-ring' + (isSolveFor ? ' active' : '');
        ring.title = 'Solve for this variable';
        ring.dataset.p19action = 'solve-for';
        ring.dataset.bid = block.id;
        ring.dataset.sym = v.sym;
        if (isSolveFor) ring.innerHTML = '<i class="fa-solid fa-equals"></i>';

        row.appendChild(symEl);
        row.appendChild(eqEl);
        row.appendChild(inp);
        row.appendChild(ring);
        grid.appendChild(row);
    });
    el.appendChild(grid);

    /* Compute button */
    const acts = document.createElement('div');
    acts.className = 'p19-ws-formula-actions';
    const computeBtn = document.createElement('button');
    computeBtn.className = 'p19-ws-formula-solve-btn';
    computeBtn.dataset.p19action = 'compute';
    computeBtn.dataset.bid = block.id;
    computeBtn.innerHTML = '<i class="fa-solid fa-bolt"></i> Compute';
    acts.appendChild(computeBtn);
    el.appendChild(acts);

    /* Result */
    if (block.result !== null) {
        const res = document.createElement('div');
        res.className = 'p19-ws-result';

        const symLabel = document.createElement('div');
        symLabel.className = 'p19-ws-result-sym';
        symLabel.textContent = (block.solveFor || '') + ' =';

        const valEl = document.createElement('div');
        valEl.className = 'p19-ws-result-val';
        valEl.textContent = _p19fmt(block.result);

        const saveRow = document.createElement('div');
        saveRow.className = 'p19-ws-saveas-row';

        const saveInp = document.createElement('input');
        saveInp.className = 'p19-ws-saveas-inp';
        saveInp.placeholder = 'Save as @name\u2026';
        saveInp.value = block.savedAs || '';
        saveInp.dataset.p19input = 'saveas';
        saveInp.dataset.bid = block.id;

        const saveBtn = document.createElement('button');
        saveBtn.className = 'p19-ws-saveas-btn';
        saveBtn.dataset.p19action = 'save-result';
        saveBtn.dataset.bid = block.id;
        saveBtn.innerHTML = '<i class="fa-solid fa-bookmark"></i> Save';

        saveRow.appendChild(saveInp);
        saveRow.appendChild(saveBtn);
        res.appendChild(symLabel);
        res.appendChild(valEl);
        res.appendChild(saveRow);
        el.appendChild(res);
    }

    return el;
}

/* ── block actions ───────────────────────────────────────────── */
window.p19_wbUpdateText = function(bid, val) {
    const ws = _p19_wbGetData();
    const migrated = _p19_wbMigrate(ws);
    const block = (migrated.blocks || []).find(b => b.id === bid);
    if (!block) return;
    block.content = val;
    migrated.steps = migrated.steps; // keep old compat key
    _p19_wbSave(migrated);
};

window.p19_wbVarInput = function(bid, sym, val) {
    const ws = _p19_wbGetData();
    const migrated = _p19_wbMigrate(ws);
    const block = (migrated.blocks || []).find(b => b.id === bid);
    if (!block || !block.vars) return;
    const v = block.vars.find(x => x.sym === sym);
    if (v) v.value = val;
    _p19_wbSave(migrated);
};

window.p19_wbSetSolveFor = function(bid, sym) {
    const ws = _p19_wbGetData();
    const migrated = _p19_wbMigrate(ws);
    const block = (migrated.blocks || []).find(b => b.id === bid);
    if (!block) return;
    block.solveFor = sym;
    block.result = null;
    _p19_wbSave(migrated);
    p19_wbRender();
};

window.p19_wbSetSaveAs = function(bid, val) {
    const ws = _p19_wbGetData();
    const migrated = _p19_wbMigrate(ws);
    const block = (migrated.blocks || []).find(b => b.id === bid);
    if (!block) return;
    block.savedAs = val;
    _p19_wbSave(migrated);
};

window.p19_wbCompute = function(bid) {
    const ws = _p19_wbGetData();
    const migrated = _p19_wbMigrate(ws);
    const block = (migrated.blocks || []).find(b => b.id === bid);
    if (!block || block.type !== 'formula') return;

    /* Gather input values from DOM (may have been typed without triggering input event) */
    const blockEl = document.querySelector(`[data-bid="${CSS.escape(bid)}"]`);
    if (blockEl) {
        (block.vars || []).forEach(v => {
            if (v.sym === block.solveFor) return;
            const inp = blockEl.querySelector(`[data-p19input="var"][data-sym="${CSS.escape(v.sym)}"]`);
            if (inp) v.value = inp.value.trim();
        });
    }

    const knownVals = {};
    (block.vars || []).forEach(v => {
        if (v.sym === block.solveFor) return;
        const raw = v.value || '';
        if (!raw) return;
        /* @ref support */
        if (raw.startsWith('@')) {
            const ref = (migrated.savedValues || {})[raw.slice(1)];
            if (ref !== undefined) knownVals[v.sym] = typeof ref === 'object' ? ref.value : ref;
            return;
        }
        const num = parseFloat(raw);
        if (!isNaN(num)) knownVals[v.sym] = num;
    });

    try {
        /* Use patches16 solver if available, otherwise use a simple eval-based one */
        if (typeof window.p16_solveFor === 'function') {
            block.result = window.p16_solveFor(block.formula, knownVals, block.solveFor);
        } else {
            block.result = _p19_simpleSolve(block.formula, knownVals, block.solveFor);
        }
        if (block.savedAs) {
            migrated.savedValues = migrated.savedValues || {};
            migrated.savedValues[block.savedAs] = { value: block.result };
        }
        _p19_wbSave(migrated);
        p19_wbRender();
    } catch (e) {
        _p19toast('Compute error: ' + (e.message || 'unknown'));
    }
};

/* Minimal fallback solver (bisection) when patches16 isn't available */
function _p19_simpleSolve(formula, knownVals, target) {
    const eq = formula.indexOf('=');
    if (eq < 0) throw new Error('No = in formula');
    const lhs = formula.slice(0, eq).trim();
    const rhs = formula.slice(eq + 1).trim();

    function _prep(expr) {
        return expr.replace(/\^/g, '**')
            .replace(/\bsin\b/g, 'Math.sin')
            .replace(/\bcos\b/g, 'Math.cos')
            .replace(/\btan\b/g, 'Math.tan')
            .replace(/\bsqrt\b/g, 'Math.sqrt')
            .replace(/\babs\b/g, 'Math.abs')
            .replace(/\bpi\b/gi, 'Math.PI')
            .replace(/\be\b/g, 'Math.E');
    }

    const keys = Object.keys(knownVals);
    const vals = Object.values(knownVals);
    /* eslint-disable-next-line no-new-func */
    const fn = new Function(...keys, target, `return (${_prep(lhs)}) - (${_prep(rhs)})`);
    const eval_ = (x) => fn(...vals, x);

    /* Try direct */
    try {
        /* eslint-disable-next-line no-new-func */
        const direct = new Function(...keys, `return ${_prep(lhs === target ? rhs : lhs)}`)(...vals);
        if (isFinite(direct)) return direct;
    } catch {}

    /* Bisection */
    let lo = -1e9, hi = 1e9, mid;
    for (let i = 0; i < 100; i++) {
        mid = (lo + hi) / 2;
        if (Math.abs(eval_(mid)) < 1e-10) return mid;
        if (eval_(lo) * eval_(mid) < 0) hi = mid; else lo = mid;
    }
    return mid;
}

window.p19_wbSaveResult = function(bid) {
    const ws = _p19_wbGetData();
    const migrated = _p19_wbMigrate(ws);
    const block = (migrated.blocks || []).find(b => b.id === bid);
    if (!block || block.result === null) { _p19toast('Compute the step first'); return; }
    /* Read from the DOM input (data-p19input="saveas") or fall back to block.savedAs */
    const saveAsInp = document.querySelector(`[data-bid="${CSS.escape(bid)}"] [data-p19input="saveas"]`);
    const name = (saveAsInp ? saveAsInp.value.trim() : block.savedAs) || '';
    if (!name) { _p19toast('Enter a name to save as'); return; }
    block.savedAs = name;
    migrated.savedValues = migrated.savedValues || {};
    migrated.savedValues[name] = { value: block.result };
    _p19_wbSave(migrated);
    _p19toast(`@${name} = ${_p19fmt(block.result)} saved`);
    p19_wbRender();
};

window.p19_wbDeleteSaved = function(name) {
    const ws = _p19_wbGetData();
    const migrated = _p19_wbMigrate(ws);
    delete (migrated.savedValues || {})[name];
    (migrated.blocks || []).forEach(b => { if (b.savedAs === name) b.savedAs = ''; });
    _p19_wbSave(migrated);
    p19_wbRender();
};

window.p19_wbDeleteBlock = function(bid) {
    const ws = _p19_wbGetData();
    const migrated = _p19_wbMigrate(ws);
    migrated.blocks = (migrated.blocks || []).filter(b => b.id !== bid);
    _p19_wbSave(migrated);
    p19_wbRender();
};

window.p19_wbAddBlock = function(type, formulaId) {
    p19_wbClosePicker();
    const ws = _p19_wbGetData();
    const migrated = _p19_wbMigrate(ws);
    migrated.blocks = migrated.blocks || [];

    if (type === 'formula' && formulaId) {
        const f = _p19dbG('os_formulas', []).find(x => x.id === formulaId);
        if (!f) return;
        let vars;
        if (typeof window.p16_detectVars === 'function') {
            vars = window.p16_detectVars(f.formula || '').map(sym => {
                const meta = (f.vars || []).find(v => v.sym === sym) || {};
                return { sym, name: meta.name || sym, value: '' };
            });
        } else {
            vars = (f.formula.match(/[a-zA-Z_][a-zA-Z0-9_]*/g) || [])
                .filter(s => !['sin','cos','tan','sqrt','abs','log','pi','e'].includes(s.toLowerCase()))
                .filter((s, i, a) => a.indexOf(s) === i)
                .map(sym => ({ sym, name: sym, value: '' }));
        }
        migrated.blocks.push({
            id: _p19id(), type: 'formula',
            formulaId: f.id, title: f.title, formula: f.formula,
            vars, solveFor: vars[0]?.sym || '',
            result: null, savedAs: '',
        });
    } else if (type === 'heading') {
        migrated.blocks.push({ id: _p19id(), type: 'heading', content: '' });
    } else if (type === 'text') {
        migrated.blocks.push({ id: _p19id(), type: 'text', content: '' });
    } else if (type === 'divider') {
        migrated.blocks.push({ id: _p19id(), type: 'divider' });
    }

    _p19_wbSave(migrated);
    p19_wbRender();

    /* Focus new block */
    setTimeout(() => {
        const board = document.getElementById('p19-ws-board');
        if (!board) return;
        const last = board.querySelector('[data-bid]:last-of-type input, [data-bid]:last-of-type textarea');
        if (last) { last.focus(); last.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
    }, 80);
};

window.p19_wbClearAll = function() {
    if (!confirm('Clear the entire worksheet?')) return;
    _p19_wbSave({ blocks: [], savedValues: {} });
    p19_wbRender();
};

/* ── picker sheet ────────────────────────────────────────────── */
window.p19_wbOpenPicker = function() {
    let picker = document.getElementById('p19-ws-picker');
    if (!picker) {
        picker = document.createElement('div');
        picker.id = 'p19-ws-picker';
        picker.innerHTML = `
            <div id="p19-ws-picker-backdrop" onclick="p19_wbClosePicker()"></div>
            <div id="p19-ws-picker-sheet">
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
                    <div style="font-size:.88rem;font-weight:700;color:var(--text-main);">Add block</div>
                    <button onclick="p19_wbClosePicker()" style="background:none;border:none;cursor:pointer;color:var(--text-muted);font-size:.9rem;" class="hover:opacity-70">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>
                <div class="p19-picker-section">
                    <div class="p19-picker-section-hdr">Content blocks</div>
                    <div class="p19-picker-block-types">
                        <button class="p19-picker-type-btn" onclick="p19_wbAddBlock('heading')">
                            <i class="fa-solid fa-heading"></i>Heading
                        </button>
                        <button class="p19-picker-type-btn" onclick="p19_wbAddBlock('text')">
                            <i class="fa-solid fa-align-left"></i>Text note
                        </button>
                        <button class="p19-picker-type-btn" onclick="p19_wbAddBlock('divider')">
                            <i class="fa-solid fa-minus"></i>Divider
                        </button>
                    </div>
                </div>
                <div class="p19-picker-section" id="p19-picker-formulas-sec">
                    <div class="p19-picker-section-hdr">Formula steps — click to add</div>
                    <div class="p19-picker-formula-grid" id="p19-picker-formula-grid"></div>
                </div>
            </div>`;
        document.body.appendChild(picker);
    }

    /* Populate formula grid */
    const grid = document.getElementById('p19-picker-formula-grid');
    if (grid) {
        grid.innerHTML = '';
        const formulas = _p19dbG('os_formulas', []);
        if (!formulas.length) {
            const empty = document.createElement('div');
            empty.style.cssText = 'font-size:.75rem;color:var(--text-muted);grid-column:1/-1;';
            empty.textContent = 'No formulas yet — add some in the Formulas tab first.';
            grid.appendChild(empty);
        } else {
            formulas.forEach(f => {
                const card = document.createElement('div');
                card.className = 'p19-picker-formula-card';
                card.dataset.fid = f.id;

                const titleEl = document.createElement('div');
                titleEl.className = 'p19-picker-formula-title';
                titleEl.textContent = f.title || '';

                const exprEl = document.createElement('div');
                exprEl.className = 'p19-picker-formula-expr';
                exprEl.textContent = f.formula || '';

                card.appendChild(titleEl);
                card.appendChild(exprEl);
                card.addEventListener('click', () => window.p19_wbAddBlock('formula', f.id));
                grid.appendChild(card);
            });
        }
    }

    requestAnimationFrame(() => picker.classList.add('open'));
};

window.p19_wbClosePicker = function() {
    const picker = document.getElementById('p19-ws-picker');
    if (picker) picker.classList.remove('open');
};

/* ── drag-and-drop reorder ───────────────────────────────────── */
function _p19_wbInitDnD() {
    const board = document.getElementById('p19-ws-board'); if (!board) return;

    let srcBid = null;
    let _ptr = { active: false, srcEl: null, placeholder: null };

    function _getBlocks() { return [...board.querySelectorAll('.p19-ws-block[data-bid]')]; }

    function _startDrag(e, handle) {
        const block = handle.closest('.p19-ws-block'); if (!block) return;
        srcBid = block.dataset.bid;
        block.dataset.dragstate = 'src';
        block.classList.add('drag-src');
        e.dataTransfer && (e.dataTransfer.effectAllowed = 'move');
    }
    function _endDrag() {
        srcBid = null;
        _getBlocks().forEach(b => { b.classList.remove('drag-src', 'drag-over'); delete b.dataset.dragstate; });
    }
    function _dropOn(target) {
        if (!srcBid || !target || target.dataset.bid === srcBid) return;
        const ws = _p19_wbGetData();
        const migrated = _p19_wbMigrate(ws);
        const blocks = migrated.blocks || [];
        const srcIdx = blocks.findIndex(b => b.id === srcBid);
        const dstIdx = blocks.findIndex(b => b.id === target.dataset.bid);
        if (srcIdx < 0 || dstIdx < 0) return;
        const [moved] = blocks.splice(srcIdx, 1);
        blocks.splice(dstIdx, 0, moved);
        _p19_wbSave(migrated);
        p19_wbRender();
    }

    /* Attach events on each handle button */
    board.querySelectorAll('.p19-ws-block-btn.handle').forEach(handle => {
        const block = handle.closest('.p19-ws-block'); if (!block) return;

        /* HTML5 drag (desktop) */
        handle.addEventListener('mousedown', () => { block.draggable = true; });
        handle.addEventListener('mouseup',   () => { block.draggable = false; });
        block.addEventListener('dragstart',  e => _startDrag(e, handle));
        block.addEventListener('dragend',    _endDrag);
        block.addEventListener('dragover',   e => {
            e.preventDefault();
            if (srcBid && block.dataset.bid !== srcBid) block.classList.add('drag-over');
            e.dataTransfer && (e.dataTransfer.dropEffect = 'move');
        });
        block.addEventListener('dragleave',  e => {
            if (!block.contains(e.relatedTarget)) block.classList.remove('drag-over');
        });
        block.addEventListener('drop',       e => {
            e.preventDefault();
            block.classList.remove('drag-over');
            _dropOn(block);
        });

        /* Touch / pointer events (mobile) */
        handle.addEventListener('pointerdown', e => {
            if (e.pointerType === 'touch' || e.pointerType === 'pen') {
                e.preventDefault();
                handle.setPointerCapture(e.pointerId);
                _ptr.active = true;
                _ptr.srcEl  = block;
                srcBid      = block.dataset.bid;
                block.classList.add('drag-src');
            }
        });
        handle.addEventListener('pointermove', e => {
            if (!_ptr.active) return;
            const under = document.elementFromPoint(e.clientX, e.clientY);
            const target = under?.closest('.p19-ws-block[data-bid]');
            _getBlocks().forEach(b => b.classList.remove('drag-over'));
            if (target && target.dataset.bid !== srcBid) target.classList.add('drag-over');
        });
        handle.addEventListener('pointerup', e => {
            if (!_ptr.active) return;
            _ptr.active = false;
            const under = document.elementFromPoint(e.clientX, e.clientY);
            const target = under?.closest('.p19-ws-block[data-bid]');
            if (target) _dropOn(target);
            _endDrag();
        });
        handle.addEventListener('pointercancel', _endDrag);
    });
}

/* ── inject whiteboard into existing worksheet view ─────────── */
function _p19_injectWhiteboard() {
    function _try() {
        const view = document.getElementById('view-worksheet');
        if (!view) { setTimeout(_try, 1000); return; }
        if (view.querySelector('#p19-ws-board')) return; /* already injected */

        /* Mark view as whiteboard-active (CSS hides old layout) */
        view.classList.add('p19-ws-active');

        /* Hide old toolbar if present */
        const oldToolbar = view.querySelector('.flex.items-center.justify-between.mb-3');
        if (oldToolbar) oldToolbar.style.display = 'none';

        /* Build new toolbar */
        const toolbar = document.createElement('div');
        toolbar.id = 'p19-ws-toolbar';
        toolbar.innerHTML = `
            <div style="flex:1;">
                <span style="font-size:1.5rem;font-weight:300;color:var(--text-main);">Worksheet</span>
            </div>
            <button class="p19-ws-tb-btn" onclick="p19_wbOpenPicker()">
                <i class="fa-solid fa-plus"></i> Add block
            </button>
            <button class="p19-ws-tb-btn danger" onclick="p19_wbClearAll()">
                <i class="fa-solid fa-trash-can"></i> Clear
            </button>`;

        /* Saved-values bar */
        const svBar = document.createElement('div');
        svBar.id = 'p19-ws-sv-bar';

        /* Main board */
        const board = document.createElement('div');
        board.id = 'p19-ws-board';

        view.prepend(board);
        view.prepend(svBar);
        view.prepend(toolbar);

        p19_wbRender();
    }
    _try();
}

/* Patch switchTab so worksheet always uses the whiteboard */
function _p19_patchSwitchTabWs() {
    function _try() {
        if (typeof window.switchTab !== 'function' || window._p19stWsDone) {
            setTimeout(_try, 400);
            return;
        }
        window._p19stWsDone = true;
        const _orig = window.switchTab;
        window.switchTab = function(name) {
            _orig(name);
            if (name === 'worksheet') {
                setTimeout(() => {
                    _p19_injectWhiteboard();
                    p19_wbRender();
                }, 80);
            }
        };
    }
    _try();
}

/* ================================================================
   3.  FORMULA MODAL — minimal variable rows
       Hide category and unit selects (handled by features-forum.css).
       The JS here only forces a re-clean when the modal opens,
       since patches17 moves elements around in the DOM.
   ================================================================ */
function _p19_simplifyFormulaModal() {
    function _clean() {
        const modal = document.getElementById('modal-formula'); if (!modal) return;
        modal.querySelectorAll('.p16-fv-ci, .p16-fv-ui').forEach(el => {
            el.style.setProperty('display', 'none', 'important');
        });
        modal.querySelectorAll('.p16-fv-row').forEach(row => {
            row.style.gridTemplateColumns = '48px 1fr 26px';
        });
    }
    const modal = document.getElementById('modal-formula');
    if (modal) {
        new MutationObserver(_clean).observe(modal, { childList: true, subtree: true });
        _clean();
    } else {
        setTimeout(_p19_simplifyFormulaModal, 1200);
    }
}

/* ================================================================
   4.  TASK DRAG-AND-DROP — pointer event fallback
       Augments patches18's HTML5 DnD with a pointer-events
       implementation that works on touch screens.
   ================================================================ */
function _p19_taskDnDPointer() {
    let _src = null;
    let _moved = false;

    function _getList() { return document.getElementById('full-task-list'); }

    function _attachPointer(row) {
        const handle = row.querySelector('.task-drag-handle');
        if (!handle || handle.dataset.p19pe) return;
        handle.dataset.p19pe = '1';

        handle.addEventListener('pointerdown', e => {
            if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
            e.preventDefault();
            handle.setPointerCapture(e.pointerId);
            _src = row;
            _moved = false;
            row.dataset.dragstate = 'src';
        });

        handle.addEventListener('pointermove', e => {
            if (!_src || _src !== row) return;
            _moved = true;
            const list = _getList(); if (!list) return;
            const under = document.elementFromPoint(e.clientX, e.clientY);
            const target = under?.closest('.task-row');
            list.querySelectorAll('.task-row').forEach(r => { r.dataset.dragstate = r === _src ? 'src' : ''; });
            if (target && target !== _src && list.contains(target)) target.dataset.dragstate = 'over';
        });

        handle.addEventListener('pointerup', e => {
            if (!_src || _src !== row || !_moved) { _src = null; _moved = false; return; }
            const list = _getList(); if (!list) return;
            const under = document.elementFromPoint(e.clientX, e.clientY);
            const target = under?.closest('.task-row');
            if (target && target !== _src && list.contains(target)) {
                const siblings = [...list.querySelectorAll('.task-row')];
                if (siblings.indexOf(_src) < siblings.indexOf(target))
                    list.insertBefore(_src, target.nextSibling);
                else
                    list.insertBefore(_src, target);
                /* Persist order — re-use p18 helper if available */
                try {
                    const ids = [...list.querySelectorAll('.task-row')]
                        .map(r => r.id?.replace('task-row-', '')).filter(Boolean);
                    localStorage.setItem('p18_task_order', JSON.stringify(ids));
                } catch {}
            }
            list.querySelectorAll('.task-row').forEach(r => { r.dataset.dragstate = ''; });
            _src = null; _moved = false;
        });

        handle.addEventListener('pointercancel', () => {
            if (_getList()) _getList().querySelectorAll('.task-row').forEach(r => { r.dataset.dragstate = ''; });
            _src = null; _moved = false;
        });
    }

    function _attachAll() {
        const list = _getList(); if (!list) return;
        list.querySelectorAll('.task-row').forEach(row => _attachPointer(row));
    }

    /* Re-attach whenever the task list re-renders */
    function _watch() {
        const list = _getList();
        if (!list) { setTimeout(_watch, 900); return; }
        new MutationObserver(_attachAll).observe(list, { childList: true });
        _attachAll();
    }
    _watch();
}

/* ================================================================
   5.  AVATAR SYNC — reliable large preview in Settings
   ================================================================ */
function _p19_avatarSync() {
    function _sync() {
        const src = document.getElementById('avatar-preview'); if (!src) return;
        ['p16-settings-avatar', 'p10-avatar-preview-tab'].forEach(id => {
            const dst = document.getElementById(id); if (!dst) return;
            dst.innerHTML     = src.innerHTML;
            dst.style.background = src.style.background || 'var(--accent)';
            dst.style.setProperty('width',     '80px', 'important');
            dst.style.setProperty('height',    '80px', 'important');
            dst.style.setProperty('font-size', '2.2rem', 'important');
        });
    }

    function _patchRPD() {
        if (typeof window.renderProfileDisplay !== 'function' || window._p19rpdDone) {
            setTimeout(_patchRPD, 500);
            return;
        }
        window._p19rpdDone = true;
        const _orig = window.renderProfileDisplay;
        window.renderProfileDisplay = function() { _orig(); setTimeout(_sync, 80); };
    }

    /* Sync on settings modal open */
    function _watchSettings() {
        const modal = document.getElementById('modal-settings');
        if (!modal) { setTimeout(_watchSettings, 900); return; }
        new MutationObserver(() => {
            if (!modal.classList.contains('hidden')) setTimeout(_sync, 150);
        }).observe(modal, { attributes: true, attributeFilter: ['class'] });
        _sync();
    }

    _patchRPD();
    _watchSettings();
}

/* ================================================================
   6.  ROUTINE POLISH — ensure done-buttons & progress bar survive
       re-renders triggered by patches17/18
   ================================================================ */
function _p19_routinePolish() {
    /* Patches18 already handles routine done-buttons, but the
       MutationObserver from p18 sometimes fires before p19 is ready.
       We simply re-call its helpers after any view-routine mutation. */
    function _watch() {
        const view = document.getElementById('view-routine');
        if (!view) { setTimeout(_watch, 1000); return; }
        new MutationObserver(() => {
            if (typeof window._p18_renderRoutineProgress === 'function')
                setTimeout(window._p18_renderRoutineProgress, 60);
        }).observe(view, { childList: true, subtree: true });
    }
    _watch();
}

/* ================================================================
   7.  RE-RENDER GUARD
       Merged into _p19_patchSwitchTabWs above; no-op kept for
       clarity.
   ================================================================ */
function _p19_reRenderGuard() {
    /* Handled in _p19_patchSwitchTabWs */
}

/* ================================================================
   INIT
   ================================================================ */
(function _p19init() {
    const go = () => {
        _p19_fixBgTint();
        _p19_injectWhiteboard();
        _p19_patchSwitchTabWs();
        _p19_simplifyFormulaModal();
        _p19_taskDnDPointer();
        _p19_avatarSync();
        _p19_routinePolish();
        _p19_reRenderGuard();
        console.log('[patches19] loaded — bg tint fix, worksheet whiteboard, formula modal cleanup, task DnD touch, avatar sync');
    };

    document.readyState === 'loading'
        ? document.addEventListener('DOMContentLoaded', () => setTimeout(go, 1300))
        : setTimeout(go, 1300);
})();
})();

(() => {
/* ================================================================
   StudentOS — profile-tasks-attendance.js
   FIXES & IMPROVEMENTS:
   1.  Attendance widget  — fix broken data source bridge
                            (patches18 reads os_attendance but all
                             data lives in os_attend_courses + os_attend_log)
                            Overrides widget render + quick-log modal
   2.  Routine overhaul  — vertical timeline today view with
                            done-tracking, stats bar, improved
                            weekly grid with category icons
   3.  Sidebar section   — label rename + polished appearance
   4.  Re-render guard   — force attendance/routine re-render on tab visit
   ================================================================ */

'use strict';

/* ── helpers (same pattern as earlier patches) ─────────────────── */
const _p20lsG = (k, d) => { try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; } catch { return d; } };
const _p20lsS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const _p20dbG = (k, d) => { try { return window.DB?.get ? window.DB.get(k, d) : _p20lsG(k, d); } catch { return d; } };
const _p20dbS = (k, v) => { window.DB?.set ? window.DB.set(k, v) : _p20lsS(k, v); };
const _p20esc = s => { const d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML; };
const _p20id  = () => Math.random().toString(36).slice(2, 10);
const _p20toast = msg => { const t = document.getElementById('sos-toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3000); };
const _p20date = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
function _p20safeColor(c) { return typeof c === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(c) ? c : '#3b82f6'; }

/* ── category map (same as p17 so icons remain consistent) ────── */
const P20_CATS = [
    { key: 'study',    label: 'Study',    icon: 'fa-book'       },
    { key: 'break',    label: 'Break',    icon: 'fa-mug-hot'    },
    { key: 'exercise', label: 'Exercise', icon: 'fa-dumbbell'   },
    { key: 'personal', label: 'Personal', icon: 'fa-user'       },
    { key: 'work',     label: 'Work',     icon: 'fa-briefcase'  },
    { key: 'other',    label: 'Other',    icon: 'fa-circle-dot' },
];
function _p20cat(key) { return P20_CATS.find(c => c.key === key) || P20_CATS[P20_CATS.length - 1]; }

/* ── done tracking (same keys as patches18 so state is shared) ── */
const _p20_getDoneToday = () => _p20lsG('p18_routine_done_' + _p20date(), []);
const _p20_setDoneToday = ids => _p20lsS('p18_routine_done_' + _p20date(), ids);

/* ================================================================
   1.  ATTENDANCE WIDGET — fix broken data source
       The widget in patches18 was written to read from 'os_attendance'
       (a new format with embedded sessions arrays), but all actual data
       is stored in 'os_attend_courses' and 'os_attend_log' by patches16/17.
       Solution: override the widget renderer and the quick-log functions
       to always use the canonical keys.
   ================================================================ */
function _p20_fixAttendanceWidget() {

    /* ── Core widget renderer ─────────────────────────────────── */
    function _renderWidget() {
        const el = document.getElementById('p18-att-widget-body');
        if (!el) return;

        const courses = _p20dbG('os_attend_courses', []);
        const log     = _p20dbG('os_attend_log',     []);
        const today   = _p20date();

        if (!courses.length) {
            el.innerHTML = `
                <div style="font-size:.75rem;color:var(--text-muted);text-align:center;padding:8px 0;">
                    No courses tracked yet.
                    <br>
                    <button onclick="typeof switchTab==='function'&&switchTab('attendance')"
                        style="color:var(--accent);background:none;border:none;cursor:pointer;font-size:.75rem;text-decoration:underline;margin-top:4px;">
                        Set up in Attendance tab
                    </button>
                </div>`;
            return;
        }

        /* Compute overall stats */
        let totalAtt = 0, totalSess = 0;
        courses.forEach(c => {
            const cLog = log.filter(l => l.courseId === c.id);
            totalSess += cLog.length;
            totalAtt  += cLog.filter(l => l.status === 'attended').length;
        });
        const overallPct = totalSess > 0 ? Math.round(totalAtt / totalSess * 100) : 0;
        const pctColor   = overallPct >= 75 ? '#22c55e' : overallPct >= 60 ? '#f59e0b' : '#ef4444';

        /* Build DOM safely (no user data in innerHTML) */
        el.innerHTML = '';

        /* Overall row */
        const overallRow = document.createElement('div');
        overallRow.className = 'p20-att-overall-row';

        const leftDiv = document.createElement('div');
        const pctDiv  = document.createElement('div');
        pctDiv.className = 'p20-att-overall-pct';
        pctDiv.style.color = pctColor;
        pctDiv.textContent = overallPct + '%';
        const lblDiv = document.createElement('div');
        lblDiv.className = 'p20-att-overall-lbl';
        lblDiv.textContent = 'Overall';
        leftDiv.appendChild(pctDiv);
        leftDiv.appendChild(lblDiv);

        const rightDiv = document.createElement('div');
        rightDiv.style.cssText = 'flex:1;padding-bottom:2px;';
        const barBg = document.createElement('div');
        barBg.className = 'p20-att-bar-bg';
        const barFill = document.createElement('div');
        barFill.className = 'p20-att-bar-fill';
        barFill.style.cssText = `width:${overallPct}%;background:${pctColor};`;
        barBg.appendChild(barFill);
        const sessTxt = document.createElement('div');
        sessTxt.style.cssText = 'font-size:.6rem;color:var(--text-muted);margin-top:2px;';
        sessTxt.textContent = totalAtt + ' of ' + totalSess + ' classes';
        rightDiv.appendChild(barBg);
        rightDiv.appendChild(sessTxt);

        overallRow.appendChild(leftDiv);
        overallRow.appendChild(rightDiv);
        el.appendChild(overallRow);

        /* Individual course rows (top 5) */
        courses.slice(0, 5).forEach(c => {
            const cLog     = log.filter(l => l.courseId === c.id);
            const attended = cLog.filter(l => l.status === 'attended').length;
            const total    = cLog.length;
            const pct      = total > 0 ? Math.round(attended / total * 100) : 0;
            const cColor   = _p20safeColor(c.color);
            const barColor = pct >= 75 ? '#22c55e' : pct >= 60 ? '#f59e0b' : '#ef4444';
            const todayLog = cLog.find(l => l.date === today);

            const row = document.createElement('div');
            row.className = 'p20-att-course-row';

            const dot = document.createElement('div');
            dot.className = 'p20-att-dot';
            dot.style.background = cColor;

            const name = document.createElement('div');
            name.className = 'p20-att-name';
            name.textContent = c.name;

            const tdDot = document.createElement('div');
            tdDot.className = 'p20-att-today-dot' +
                (todayLog?.status === 'attended' ? ' attended' : todayLog?.status === 'missed' ? ' missed' : '');
            tdDot.title = todayLog ? 'Today: ' + todayLog.status : 'Not logged today';

            const pctEl = document.createElement('div');
            pctEl.className = 'p20-att-pct';
            pctEl.style.color = barColor;
            pctEl.textContent = pct + '%';

            row.appendChild(dot);
            row.appendChild(name);
            row.appendChild(tdDot);
            row.appendChild(pctEl);
            el.appendChild(row);
        });
    }

    /* ── Override quick-log modal opener ─────────────────────── */
    window._p18_openQuickAttModal = function() {
        const courses = _p20dbG('os_attend_courses', []);
        if (!courses.length) {
            _p20toast('No courses set up — go to the Attendance tab first.');
            if (typeof switchTab === 'function') switchTab('attendance');
            return;
        }
        _p20_injectQuickAttModal();
        _p20_renderQuickAttModal();
        if (typeof openModal === 'function') openModal('modal-p20-quick-att');
    };

    /* ── Override quick-log save ──────────────────────────────── */
    window._p18_quickLog = function(cid, status, btn) {
        const today = _p20date();
        let log = _p20dbG('os_attend_log', []).filter(l => !(l.courseId === cid && l.date === today));
        if (status !== 'remove') log.push({ courseId: cid, date: today, status });
        _p20dbS('os_attend_log', log);

        /* Update button states in modal */
        const card = btn.closest('.p20-qatt-course-card');
        if (card) {
            card.querySelectorAll('.p20-qatt-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            /* Update percentage text */
            const allLog  = _p20dbG('os_attend_log', []).filter(l => l.courseId === cid);
            const att     = allLog.filter(l => l.status === 'attended').length;
            const tot     = allLog.length;
            const pct     = tot > 0 ? Math.round(att / tot * 100) : 0;
            const statEl  = card.querySelector('.p20-qatt-stat');
            if (statEl) {
                statEl.style.color = pct >= 75 ? '#22c55e' : pct >= 60 ? '#f59e0b' : '#ef4444';
                statEl.textContent = pct + '%';
            }
        }

        /* Refresh widget */
        _renderWidget();
        /* Refresh attendance tab if visible */
        if (typeof window.p16_renderAttendance === 'function') {
            setTimeout(window.p16_renderAttendance, 40);
        }
    };

    /* ── Wire up the widget re-render ─────────────────────────── */
    function _waitForWidget() {
        const el = document.getElementById('p18-att-widget-body');
        if (!el) { setTimeout(_waitForWidget, 1500); return; }
        _renderWidget();
    }
    _waitForWidget();

    /* Expose so switchTab override can call it */
    window._p20_renderAttWidget = _renderWidget;
}

/* ── Quick-log modal DOM injection ───────────────────────────── */
function _p20_injectQuickAttModal() {
    if (document.getElementById('modal-p20-quick-att')) return;
    const ov = document.getElementById('modal-overlay'); if (!ov) return;
    const m = document.createElement('div');
    m.id        = 'modal-p20-quick-att';
    m.className = 'hidden modal-panel min-card p-0 bg-[var(--bg-color)] border border-[var(--glass-border)] overflow-hidden';
    m.style.width = '440px';
    m.innerHTML = `
        <div class="px-6 py-5 border-b border-[var(--glass-border)] flex items-center justify-between">
            <div>
                <h3 class="text-base font-semibold" id="p20-qatt-date"></h3>
                <div class="text-xs" style="color:var(--text-muted);">Log class attendance for today</div>
            </div>
            <button onclick="closeModals()" style="background:none;border:none;cursor:pointer;color:var(--text-muted);font-size:1rem;" class="hover:opacity-70">
                <i class="fa-solid fa-xmark"></i>
            </button>
        </div>
        <div class="px-5 py-4 space-y-2 max-h-[58vh] overflow-y-auto" id="p20-qatt-list"></div>
        <div class="px-6 py-4 border-t border-[var(--glass-border)]">
            <button onclick="closeModals()"
                class="w-full py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition"
                style="background:var(--accent);">Done</button>
        </div>`;
    ov.appendChild(m);
}

function _p20_renderQuickAttModal() {
    const courses = _p20dbG('os_attend_courses', []);
    const log     = _p20dbG('os_attend_log',     []);
    const today   = _p20date();

    const dateEl = document.getElementById('p20-qatt-date');
    if (dateEl) dateEl.textContent = new Date().toLocaleDateString(undefined, {
        weekday: 'long', month: 'long', day: 'numeric'
    });

    const list = document.getElementById('p20-qatt-list');
    if (!list) return;
    list.innerHTML = '';

    if (!courses.length) {
        const empty = document.createElement('div');
        empty.style.cssText = 'text-align:center;padding:24px;color:var(--text-muted);font-size:.83rem;';
        empty.textContent = 'No courses set up yet.';
        list.appendChild(empty);
        return;
    }

    courses.forEach(c => {
        const cLog     = log.filter(l => l.courseId === c.id);
        const todayLog = cLog.find(l => l.date === today);
        const cColor   = _p20safeColor(c.color);
        const attended = cLog.filter(l => l.status === 'attended').length;
        const total    = cLog.length;
        const pct      = total > 0 ? Math.round(attended / total * 100) : 0;
        const pctColor = pct >= 75 ? '#22c55e' : pct >= 60 ? '#f59e0b' : '#ef4444';

        const card = document.createElement('div');
        card.className = 'p20-qatt-course-card';
        card.id = 'p20-qatt-card-' + c.id;

        /* Top row */
        const top = document.createElement('div');
        top.className = 'p20-qatt-top';

        const dot = document.createElement('div');
        dot.className = 'p20-qatt-dot';
        dot.style.background = cColor;

        const nm = document.createElement('div');
        nm.className = 'p20-qatt-name';
        nm.textContent = c.name;

        const stat = document.createElement('div');
        stat.className = 'p20-qatt-stat';
        stat.style.color = pctColor;
        stat.textContent = pct + '%';

        top.appendChild(dot);
        top.appendChild(nm);
        top.appendChild(stat);

        /* Buttons */
        const btns = document.createElement('div');
        btns.className = 'p20-qatt-btns';

        const attBtn = document.createElement('button');
        attBtn.className = 'p20-qatt-btn attend' + (todayLog?.status === 'attended' ? ' active' : '');
        attBtn.innerHTML = '<i class="fa-solid fa-check"></i> Attended';
        attBtn.addEventListener('click', function() { window._p18_quickLog(c.id, 'attended', attBtn); });

        const missBtn = document.createElement('button');
        missBtn.className = 'p20-qatt-btn miss' + (todayLog?.status === 'missed' ? ' active' : '');
        missBtn.innerHTML = '<i class="fa-solid fa-xmark"></i> Missed';
        missBtn.addEventListener('click', function() { window._p18_quickLog(c.id, 'missed', missBtn); });

        btns.appendChild(attBtn);
        btns.appendChild(missBtn);

        card.appendChild(top);
        card.appendChild(btns);
        list.appendChild(card);
    });
}

/* ================================================================
   2.  ROUTINE OVERHAUL
       Replaces p16_renderRoutine with a full vertical-timeline
       "Today" panel + improved weekly grid.
       All data stays in 'os_routine' for backward compatibility.
   ================================================================ */
function _p20_routineOverhaul() {
    /* ── Build and inject the new layout into view-routine ─────── */
    function _injectLayout() {
        const view = document.getElementById('view-routine'); if (!view) return;
        if (document.getElementById('p20-routine-wrap')) return;   /* already injected */

        /* Mark the view so CSS can hide the old grid */
        view.classList.add('p20-routine-active');

        /* Build wrapper */
        const wrap = document.createElement('div');
        wrap.id = 'p20-routine-wrap';

        /* Stats bar */
        wrap.innerHTML = `
            <div id="p20-routine-stats">
                <div class="p20-stat-card">
                    <div class="p20-stat-val" id="p20-stat-total">0</div>
                    <div class="p20-stat-lbl">Today total</div>
                </div>
                <div class="p20-stat-card">
                    <div class="p20-stat-val" id="p20-stat-mins">0 min</div>
                    <div class="p20-stat-lbl">Time planned</div>
                </div>
                <div class="p20-stat-card">
                    <div class="p20-stat-val" id="p20-stat-done">0 / 0</div>
                    <div class="p20-stat-lbl">Done today</div>
                </div>
            </div>

            <!-- Today timeline panel -->
            <div id="p20-today-panel">
                <div class="p20-today-hdr">
                    <div class="p20-today-hdr-left">
                        <i class="fa-solid fa-sun" style="color:var(--accent);font-size:.82rem;"></i>
                        <span class="p20-today-hdr-title">Today</span>
                        <span class="p20-today-hdr-date" id="p20-today-date"></span>
                    </div>
                    <div class="p20-today-progress-pill" id="p20-today-pill">0 / 0</div>
                </div>
                <div class="p20-today-progress-bar-wrap">
                    <div class="p20-today-progress-bar-fill" id="p20-today-bar" style="width:0%"></div>
                </div>
                <div class="p20-today-list" id="p20-today-list"></div>
            </div>

            <!-- Weekly grid wrapper -->
            <div id="p20-weekly-wrap">
                <div class="p20-week-hdr">
                    <span class="p20-week-hdr-title">Weekly Plan</span>
                </div>
                <div class="p20-week-grid" id="p20-week-grid"></div>
            </div>`;

        /* Append after the heading row (first child of view) */
        const heading = view.querySelector('.flex.items-center.justify-between');
        if (heading) heading.insertAdjacentElement('afterend', wrap);
        else view.appendChild(wrap);
    }

    /* ── Render the full routine view ─────────────────────────── */
    function _render() {
        _injectLayout();

        const items    = _p20dbG('os_routine', []);
        const now      = new Date();
        const dow      = now.getDay();
        const todayKey = ['sun','mon','tue','wed','thu','fri','sat'][dow];
        const todayItems = items.filter(x =>
                                x.day === todayKey ||
                                (x.recurring && Array.isArray(x.recurDays) && x.recurDays.includes(todayKey))
                            ).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
        const doneToday  = _p20_getDoneToday();
        const totalMins  = todayItems.reduce((s, x) => s + (parseInt(x.duration, 10) || 0), 0);
        const doneCount  = todayItems.filter(x => doneToday.includes(x.id)).length;

        /* Stats */
        const statTotal = document.getElementById('p20-stat-total');
        const statMins  = document.getElementById('p20-stat-mins');
        const statDone  = document.getElementById('p20-stat-done');
        if (statTotal) statTotal.textContent = todayItems.length;
        if (statMins)  statMins.textContent  = totalMins + ' min';
        if (statDone)  statDone.textContent  = doneCount + ' / ' + todayItems.length;

        /* Today date label */
        const dateEl = document.getElementById('p20-today-date');
        if (dateEl) dateEl.textContent = now.toLocaleDateString(undefined, {
            weekday: 'long', month: 'short', day: 'numeric'
        });

        /* Today pill + bar */
        const pill = document.getElementById('p20-today-pill');
        const bar  = document.getElementById('p20-today-bar');
        const pct  = todayItems.length > 0 ? Math.round(doneCount / todayItems.length * 100) : 0;
        if (pill) pill.textContent = doneCount + ' / ' + todayItems.length + ' done';
        if (bar)  bar.style.width  = pct + '%';

        /* Today timeline */
        _renderTodayList(todayItems, doneToday);

        /* Weekly grid */
        _renderWeeklyGrid(items, todayKey, doneToday);
    }

    /* ── Today timeline list ─────────────────────────────────── */
    function _renderTodayList(todayItems, doneToday) {
        const list = document.getElementById('p20-today-list');
        if (!list) return;
        list.innerHTML = '';

        if (!todayItems.length) {
            const empty = document.createElement('div');
            empty.className = 'p20-today-empty';
            empty.innerHTML = '<i class="fa-solid fa-calendar-xmark"></i>Nothing scheduled for today.<br><button onclick="p16_openRoutineAdd(\'' + ['sun','mon','tue','wed','thu','fri','sat'][new Date().getDay()] + '\')" style="margin-top:8px;color:var(--accent);background:none;border:none;cursor:pointer;font-size:.75rem;text-decoration:underline;">Add a block</button>';
            list.appendChild(empty);
            return;
        }

        todayItems.forEach(item => {
            const isDone = doneToday.includes(item.id);
            const catObj = _p20cat(item.cat);
            const sc     = _p20safeColor(item.color);

            const row = document.createElement('div');
            row.className = 'p20-timeline-row' + (isDone ? ' done' : '');
            row.dataset.rid = item.id;

            /* Time column */
            const timeCol = document.createElement('div');
            timeCol.className = 'p20-tl-time-col';
            const timeEl = document.createElement('div');
            timeEl.className = 'p20-tl-time';
            timeEl.textContent = item.time || '';
            const dotEl = document.createElement('div');
            dotEl.className = 'p20-tl-dot';
            timeCol.appendChild(timeEl);
            timeCol.appendChild(dotEl);

            /* Card */
            const card = document.createElement('div');
            card.className = 'p20-tl-card';
            card.style.borderLeftColor = sc;
            card.title = 'Edit block';

            const info = document.createElement('div');
            info.className = 'p20-tl-card-info';

            const label = document.createElement('div');
            label.className = 'p20-tl-label';
            label.textContent = item.label || '';

            const meta = document.createElement('div');
            meta.className = 'p20-tl-meta';

            const dur = document.createElement('div');
            dur.className = 'p20-tl-dur';
            dur.textContent = (parseInt(item.duration, 10) || 0) + ' min';

            const cat = document.createElement('div');
            cat.className = 'p20-tl-cat-badge';
            cat.innerHTML = '<i class="fa-solid ' + catObj.icon + '"></i>' + catObj.label;

            meta.appendChild(dur);
            meta.appendChild(cat);
            if (item.notes) {
                const noteEl = document.createElement('div');
                noteEl.style.cssText = 'font-size:.6rem;color:var(--text-muted);margin-left:6px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;max-width:120px;';
                noteEl.textContent = item.notes;
                meta.appendChild(noteEl);
            }

            info.appendChild(label);
            info.appendChild(meta);

            /* Done button */
            const doneBtn = document.createElement('button');
            doneBtn.className = 'p20-tl-done-btn';
            doneBtn.title = isDone ? 'Mark undone' : 'Mark done';
            if (isDone) doneBtn.innerHTML = '<i class="fa-solid fa-check"></i>';
            doneBtn.addEventListener('click', e => {
                e.stopPropagation();
                _p20_toggleDone(item.id, row, doneBtn);
            });

            card.appendChild(info);
            card.appendChild(doneBtn);
            card.addEventListener('click', () => {
                if (typeof window.p16_openRoutineEdit === 'function') window.p16_openRoutineEdit(item.id);
            });

            row.appendChild(timeCol);
            row.appendChild(card);
            list.appendChild(row);
        });
    }

    /* ── Toggle done state for a timeline block ─────────────── */
    function _p20_toggleDone(itemId, rowEl, btnEl) {
        let done = _p20_getDoneToday();
        const isDone = done.includes(itemId);
        if (isDone) done = done.filter(id => id !== itemId);
        else done.push(itemId);
        _p20_setDoneToday(done);

        rowEl.classList.toggle('done', !isDone);
        btnEl.title = !isDone ? 'Mark undone' : 'Mark done';
        btnEl.innerHTML = !isDone ? '<i class="fa-solid fa-check"></i>' : '';

        /* Update stats & bar */
        const doneToday = _p20_getDoneToday();
        const items     = _p20dbG('os_routine', []);
        const dow       = new Date().getDay();
        const todayKey  = ['sun','mon','tue','wed','thu','fri','sat'][dow];
        const todayItems = items.filter(x =>
                                x.day === todayKey ||
                                (x.recurring && Array.isArray(x.recurDays) && x.recurDays.includes(todayKey))
                            );
        const doneCount  = todayItems.filter(x => doneToday.includes(x.id)).length;
        const pct        = todayItems.length > 0 ? Math.round(doneCount / todayItems.length * 100) : 0;

        const pill = document.getElementById('p20-today-pill');
        const bar  = document.getElementById('p20-today-bar');
        const statDone = document.getElementById('p20-stat-done');
        if (pill) pill.textContent = doneCount + ' / ' + todayItems.length + ' done';
        if (bar)  bar.style.width  = pct + '%';
        if (statDone) statDone.textContent = doneCount + ' / ' + todayItems.length;

        /* Keep p18 progress bar in sync if present */
        const fill = document.getElementById('p18-rp-fill');
        const lbl  = document.getElementById('p18-rp-lbl');
        if (fill) fill.style.width = pct + '%';
        if (lbl)  lbl.textContent  = doneCount + ' / ' + todayItems.length + ' done today';
    }
    /* Export so inline onclick can reach it */
    window._p20_toggleDone = _p20_toggleDone;

    /* ── Weekly grid ─────────────────────────────────────────── */
    const P20_DAYS = [
        { key:'mon', label:'Mon' }, { key:'tue', label:'Tue' },
        { key:'wed', label:'Wed' }, { key:'thu', label:'Thu' },
        { key:'fri', label:'Fri' }, { key:'sat', label:'Sat' },
        { key:'sun', label:'Sun' },
    ];

    function _renderWeeklyGrid(items, todayKey, doneToday) {
        const grid = document.getElementById('p20-week-grid');
        if (!grid) return;
        grid.innerHTML = '';

        P20_DAYS.forEach(d => {
            const col = document.createElement('div');
            col.className = 'p20-day-col';

            const hdr = document.createElement('div');
            hdr.className = 'p20-day-hdr' + (d.key === todayKey ? ' today' : '');
            hdr.textContent = d.label;
            col.appendChild(hdr);

            const blocks = document.createElement('div');
            blocks.className = 'p20-day-blocks';

            const dayItems = items.filter(x =>
                                   x.day === d.key ||
                                   (x.recurring && Array.isArray(x.recurDays) && x.recurDays.includes(d.key))
                               ).sort((a, b) => (a.time || '').localeCompare(b.time || ''));

            dayItems.forEach(item => {
                const sc     = _p20safeColor(item.color);
                const catObj = _p20cat(item.cat);
                const isDone = doneToday.includes(item.id) && d.key === todayKey;

                const block = document.createElement('div');
                block.className = 'p20-rb' + (isDone ? ' done-today' : '');
                block.style.setProperty('--bcolor', sc);
                block.title = (item.time || '') + (item.duration ? ' · ' + item.duration + 'min' : '') + (item.notes ? '\n' + item.notes : '');
                block.addEventListener('click', () => {
                    if (typeof window.p16_openRoutineEdit === 'function') window.p16_openRoutineEdit(item.id);
                });

                const catIcon = document.createElement('div');
                catIcon.className = 'p20-rb-cat-icon';
                catIcon.innerHTML = '<i class="fa-solid ' + catObj.icon + '"></i>';

                const timeEl = document.createElement('div');
                timeEl.className = 'p20-rb-time';
                timeEl.textContent = item.time || '';

                const labelEl = document.createElement('div');
                labelEl.className = 'p20-rb-label';
                labelEl.textContent = item.label || '';

                const durEl = document.createElement('div');
                durEl.className = 'p20-rb-dur';
                durEl.textContent = (parseInt(item.duration, 10) || 0) + ' min';

                block.appendChild(catIcon);
                block.appendChild(timeEl);
                block.appendChild(labelEl);
                block.appendChild(durEl);
                blocks.appendChild(block);
            });

            /* Add button */
            const addBtn = document.createElement('button');
            addBtn.className = 'p20-day-add-btn';
            addBtn.innerHTML = '<i class="fa-solid fa-plus"></i>';
            addBtn.title = 'Add block on ' + d.label;
            addBtn.addEventListener('click', () => {
                if (typeof window.p16_openRoutineAdd === 'function') window.p16_openRoutineAdd(d.key);
            });

            col.appendChild(blocks);
            col.appendChild(addBtn);
            grid.appendChild(col);
        });
    }

    /* ── Override p16_renderRoutine ───────────────────────────── */
    function _patchRenderRoutine() {
        if (typeof window.p16_renderRoutine !== 'function' || window._p20_rrDone) {
            setTimeout(_patchRenderRoutine, 500);
            return;
        }
        window._p20_rrDone = true;
        const _origRR = window.p16_renderRoutine;
        window.p16_renderRoutine = function() {
            /* Run p16's original render (keeps data changes applied) */
            _origRR();
            /* Then apply our improved display */
            setTimeout(_render, 40);
        };
        /* Initial render */
        _render();
    }

    /* ── Wait for the routine view to exist ──────────────────── */
    function _tryInit() {
        const view = document.getElementById('view-routine');
        if (!view) { setTimeout(_tryInit, 1200); return; }
        _patchRenderRoutine();
    }
    _tryInit();

    /* Expose for re-render on tab switch */
    window._p20_renderRoutine = _render;
}

/* ================================================================
   3.  SIDEBAR SETTINGS — rename section, improve styling
   ================================================================ */
function _p20_polishSidebarSettings() {
    function _try() {
        const sec = document.getElementById('p16-nav-settings-section');
        if (!sec) { setTimeout(_try, 1200); return; }

        /* Rename heading from "Navigation Items" to "Sidebar" */
        const hdr = sec.querySelector('.text-xs.text-\\[var\\(--text-muted\\)\\].uppercase');
        if (hdr && hdr.textContent.trim() === 'Navigation Items') {
            hdr.textContent = 'Sidebar';
        }
        /* Rename any heading elements with exact text */
        sec.querySelectorAll('div, p, span').forEach(el => {
            if (el.children.length === 0 && el.textContent.trim() === 'Navigation Items') {
                el.textContent = 'Sidebar';
            }
        });
    }
    _try();
}

/* ================================================================
   4.  RE-RENDER — attendance + routine on every tab visit
   ================================================================ */
function _p20_patchSwitchTab() {
    function _try() {
        if (typeof window.switchTab !== 'function' || window._p20_stDone) {
            setTimeout(_try, 500);
            return;
        }
        window._p20_stDone = true;
        const _origST = window.switchTab;
        window.switchTab = function(name) {
            _origST(name);
            if (name === 'dashboard') {
                setTimeout(() => { if (typeof window._p20_renderAttWidget === 'function') window._p20_renderAttWidget(); }, 120);
            }
            if (name === 'routine') {
                setTimeout(() => { if (typeof window._p20_renderRoutine === 'function') window._p20_renderRoutine(); }, 80);
            }
            if (name === 'attendance') {
                setTimeout(() => { if (typeof window.p16_renderAttendance === 'function') window.p16_renderAttendance(); }, 80);
            }
        };
    }
    _try();
}

/* ================================================================
   INIT
   ================================================================ */
(function _p20init() {
    const go = () => {
        _p20_fixAttendanceWidget();
        _p20_routineOverhaul();
        _p20_polishSidebarSettings();
        _p20_patchSwitchTab();
        console.log('[patches20] loaded — attendance widget fix, routine overhaul, sidebar settings polish, re-render guard');
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(go, 1500));
    } else {
        setTimeout(go, 1500);
    }
})();
})();
