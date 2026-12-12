import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithRedirect } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore, collection, doc, addDoc, getDoc, getDocs, deleteDoc, updateDoc, onSnapshot, query, orderBy, where, limit, serverTimestamp, arrayUnion, arrayRemove, increment, setDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

(() => {
/* ================================================================
   StudentOS — Features Pack  v2
   ================================================================ */

function _fEsc(s) { const d=document.createElement('div');d.textContent=s||'';return d.innerHTML; }
function _fId()   { return Math.random().toString(36).slice(2,10); }
function _fGet(k,def){ return typeof DB!=='undefined'?DB.get(k,def):(JSON.parse(localStorage.getItem(k))??def); }
function _fSet(k,v)  { if(typeof DB!=='undefined')DB.set(k,v); else localStorage.setItem(k,JSON.stringify(v)); }

/* Wait for app ready */


/* ── ① MUSIC ── */
const PRESETS=[
    {id:'lofi',      label:'Lo-Fi Study',    icon:'fa-headphones',color:'#8b5cf6',url:'https://www.youtube.com/embed/rPjez8z61rI?autoplay=1&controls=1'},
    {id:'classical', label:'Classical Focus', icon:'fa-music',     color:'#3b82f6',url:'https://www.youtube.com/embed/y6TZHLAzg5o?autoplay=1&controls=1'},
    {id:'jazz',      label:'Jazz Cafe',       icon:'fa-guitar',    color:'#f59e0b',url:'https://www.youtube.com/embed/Dx5qFachd3A?autoplay=1&controls=1'},
    {id:'nature',    label:'Nature Sounds',   icon:'fa-leaf',      color:'#22c55e',url:'https://www.youtube.com/embed/eKFTSSKCzWA?autoplay=1&controls=1'},
    {id:'synthwave', label:'Synthwave',        icon:'fa-bolt',      color:'#ec4899',url:'https://www.youtube.com/embed/4xDzrJKXOOY?autoplay=1&controls=1'},
    {id:'piano',     label:'Piano Ambient',   icon:'fa-star',      color:'#06b6d4',url:'https://www.youtube.com/embed/1ZYbU82GVz4?autoplay=1&controls=1'},
];
let _activeId=null,_playing=false;

function _urlToEmbed(raw){
    const yt=raw.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/);
    if(yt) return `https://www.youtube.com/embed/${yt[1]}?autoplay=1&controls=1`;
    if(raw.includes('youtube.com/embed/')) return raw.includes('autoplay')?raw:raw+'?autoplay=1&controls=1';
    if(raw.includes('soundcloud.com')) return `https://w.soundcloud.com/player/?url=${encodeURIComponent(raw)}&auto_play=true`;
    return raw;
}

function initMusic(){ renderMusicGrid(); renderMusicCustomGrid(); }

function renderMusicGrid(){
    const g=document.getElementById('music-grid'); if(!g)return;
    g.innerHTML=PRESETS.map(p=>_mcHTML(p.id,p.label,p.icon,p.color,`musicPlay('${p.id}','preset')`)).join('');
}

function renderMusicCustomGrid(){
    const customs=_fGet('os_music_custom',[]);
    const g=document.getElementById('music-custom-grid');
    const lbl=document.getElementById('music-custom-label');
    if(!g)return;
    if(customs.length===0){g.innerHTML='';if(lbl)lbl.style.display='none';return;}
    if(lbl)lbl.style.display='';
    g.innerHTML=customs.map(c=>_mcHTML(c.id,c.name,'fa-globe','#64748b',
        `musicPlay('${c.id}','custom')`,
        `<button class="mc-delete-btn" onclick="event.stopPropagation();musicDeleteCustom('${c.id}')" title="Remove"><i class="fa-solid fa-xmark"></i></button>`
    )).join('');
}

function _mcHTML(id,label,icon,color,onclick,extra=''){
    const isActive=_activeId===id;
    return `<div class="music-card${isActive?' active':''}" style="--mc:${color}" onclick="${onclick}">
        <div class="mc-icon"><i class="fa-solid ${icon}"></i></div>
        <div class="mc-info"><div class="mc-label">${_fEsc(label)}</div><div class="mc-sub">${id.startsWith('custom_')?'Custom station':'YouTube Stream'}</div></div>
        ${extra}
        <div class="mc-play-btn"><i class="fa-solid ${isActive&&_playing?'fa-pause':'fa-play'}"></i></div>
    </div>`;
}

window.musicPlay=function(id,type){
    if(_activeId===id&&_playing){musicStop();return;}
    let embedUrl,label,icon,color;
    if(type==='preset'){
        const p=PRESETS.find(x=>x.id===id);if(!p)return;
        embedUrl=p.url;label=p.label;icon=p.icon;color=p.color;
    } else {
        const c=_fGet('os_music_custom',[]).find(x=>x.id===id);if(!c)return;
        embedUrl=_urlToEmbed(c.url);label=c.name;icon='fa-globe';color='#64748b';
    }
    _activeId=id;_playing=true;
    const frame=document.getElementById('music-player-frame');
    if(frame)frame.src=embedUrl;
    const bar=document.getElementById('music-now-bar');
    if(bar){
        bar.classList.remove('hidden');
        const iEl=document.getElementById('mnb-icon');
        if(iEl){iEl.style.background=color+'22';iEl.style.color=color;iEl.innerHTML=`<i class="fa-solid ${icon}"></i>`;}
        const t=document.getElementById('mnb-title');if(t)t.textContent=label;
        const s=document.getElementById('mnb-sub');if(s)s.textContent='Now playing';
        const pi=document.getElementById('mnb-play-icon');if(pi)pi.className='fa-solid fa-pause';
    }
    renderMusicGrid();renderMusicCustomGrid();renderMusicWidget();
};

window.musicStop=function(){
    _playing=false;
    const frame=document.getElementById('music-player-frame');
    if(frame){const s=frame.src;frame.src='';frame.src=s;}
    const pi=document.getElementById('mnb-play-icon');if(pi)pi.className='fa-solid fa-play';
    renderMusicGrid();renderMusicCustomGrid();renderMusicWidget();
};
window.musicToggle=function(){
    if(_playing)musicStop();
    else if(_activeId)window.musicPlay(_activeId,PRESETS.find(p=>p.id===_activeId)?'preset':'custom');
};
window.musicClose=function(){
    _playing=false;_activeId=null;
    const frame=document.getElementById('music-player-frame');if(frame)frame.src='';
    const bar=document.getElementById('music-now-bar');if(bar)bar.classList.add('hidden');
    renderMusicGrid();renderMusicCustomGrid();renderMusicWidget();
};

window.musicOpenCustomModal=function(id){
    document.getElementById('music-custom-error').textContent='';
    if(id){
        const c=_fGet('os_music_custom',[]).find(x=>x.id===id);if(!c)return;
        document.getElementById('music-custom-edit-id').value=id;
        document.getElementById('music-custom-name').value=c.name;
        document.getElementById('music-custom-url').value=c.url;
    } else {
        document.getElementById('music-custom-edit-id').value='';
        document.getElementById('music-custom-name').value='';
        document.getElementById('music-custom-url').value='';
    }
    if(typeof openModal==='function')openModal('modal-music-custom');
};
window.musicSaveCustom=function(){
    const name=document.getElementById('music-custom-name').value.trim();
    const url=document.getElementById('music-custom-url').value.trim();
    const rawId=document.getElementById('music-custom-edit-id').value;
    const errEl=document.getElementById('music-custom-error');
    if(!name){errEl.textContent='Enter a station name.';return;}
    if(!url){errEl.textContent='Enter a URL.';return;}
    errEl.textContent='';
    let customs=_fGet('os_music_custom',[]);
    if(rawId) customs=customs.map(c=>c.id===rawId?{...c,name,url}:c);
    else      customs.push({id:'custom_'+_fId(),name,url});
    _fSet('os_music_custom',customs);
    if(typeof closeModals==='function')closeModals();
    renderMusicCustomGrid();
};
window.musicDeleteCustom=function(id){
    if(!confirm('Remove this station?'))return;
    if(_activeId===id)musicClose();
    _fSet('os_music_custom',_fGet('os_music_custom',[]).filter(c=>c.id!==id));
    renderMusicCustomGrid();
};

function renderMusicWidget(){
    const el=document.getElementById('widget-music-inner');if(!el)return;
    if(_activeId&&_playing){
        const p=PRESETS.find(x=>x.id===_activeId);
        const c=p||_fGet('os_music_custom',[]).find(x=>x.id===_activeId);
        const name=c?(p?p.label:c.name):'';
        const color=p?p.color:'#64748b';
        const icon=p?p.icon:'fa-globe';
        el.innerHTML=`<div class="wmb-playing" style="--wmc:${color}">
            <div class="wmb-icon"><i class="fa-solid ${icon}"></i></div>
            <div class="wmb-info"><div class="wmb-name">${_fEsc(name)}</div><div class="wmb-status">Playing · <span style="color:var(--accent);cursor:pointer" onclick="switchTab('music')">controls</span></div></div>
            <button class="wmb-stop" onclick="musicClose()" title="Stop"><i class="fa-solid fa-stop"></i></button>
        </div>`;
    } else {
        el.innerHTML=`<div class="wmb-picks">
            ${PRESETS.slice(0,3).map(p=>`<button class="wmb-pick" style="--wmc:${p.color}" onclick="musicPlay('${p.id}','preset')" title="${_fEsc(p.label)}">
                <i class="fa-solid ${p.icon}"></i><span>${_fEsc(p.label)}</span>
            </button>`).join('')}
        </div>
        <div style="font-size:.7rem;color:var(--text-muted);margin-top:8px;">Click to start · <span style="color:var(--accent);cursor:pointer" onclick="switchTab('music')">all stations →</span></div>`;
    }
}

/* ── ② FORMULAS ── */
let _fSubject='all',_fSearch='';
window.initFormulas=function(){ renderFormulaSubjectBar(); renderFormulas(); };

function renderFormulaSubjectBar(){
    const bar=document.getElementById('formula-subject-bar');if(!bar)return;
    const items=_fGet('os_formulas',[]);
    const subjects=_fGet('os_subjects',[]);
    const names=new Set([...subjects.map(s=>s.name),...items.map(f=>f.subject).filter(Boolean)]);
    const pills=[{id:'all',name:'All'},...[...names].map(n=>({id:n,name:n}))];
    bar.innerHTML=pills.map(s=>`<button class="formula-pill${_fSubject===s.id?' active':''}" onclick="formulaSetSubject('${_fEsc(s.id)}')">${_fEsc(s.name)}</button>`).join('');
}

function renderFormulas(){
    const list=document.getElementById('formula-list');if(!list)return;
    let items=_fGet('os_formulas',[]);
    if(_fSubject!=='all')items=items.filter(f=>f.subject===_fSubject);
    if(_fSearch){const q=_fSearch.toLowerCase();items=items.filter(f=>(f.title||'').toLowerCase().includes(q)||(f.formula||'').toLowerCase().includes(q)||(f.note||'').toLowerCase().includes(q));}
    if(items.length===0){
        list.innerHTML=`<div class="formula-empty"><i class="fa-solid fa-square-root-alt"></i><p>${_fSearch?'No results.':'No formulas yet — add one!'}</p></div>`;
        return;
    }
    const subjects=_fGet('os_subjects',[]);
    list.innerHTML=items.map(f=>{
        const subj=subjects.find(s=>s.name===f.subject);
        const color=subj?(subj.color||'#3b82f6'):'#3b82f6';
        return `<div class="formula-card">
            <div class="formula-card-header">
                <div class="formula-subject-dot" style="background:${color}"></div>
                <span class="formula-card-title">${_fEsc(f.title)}</span>
                ${f.subject?`<span class="formula-subject-tag" style="background:${color}22;color:${color}">${_fEsc(f.subject)}</span>`:''}
                <div class="formula-card-actions">
                    <button onclick="formulaEdit('${f.id}')" title="Edit"><i class="fa-solid fa-pencil"></i></button>
                    <button onclick="formulaDelete('${f.id}')" title="Delete"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
            <div class="formula-body">${_fEsc(f.formula)}</div>
            ${f.note?`<div class="formula-note">${_fEsc(f.note)}</div>`:''}
        </div>`;
    }).join('');
}

window.formulaSetSubject=s=>{_fSubject=s;renderFormulaSubjectBar();renderFormulas();};
window.formulaSearch    =q=>{_fSearch=q;renderFormulas();};

window.formulaOpenModal=function(id){
    const modal=document.getElementById('modal-formula');if(!modal)return;
    if(id){
        const f=_fGet('os_formulas',[]).find(x=>x.id===id);if(!f)return;
        document.getElementById('formula-modal-id').value=f.id;
        document.getElementById('formula-modal-title').value=f.title||'';
        document.getElementById('formula-modal-formula').value=f.formula||'';
        document.getElementById('formula-modal-note').value=f.note||'';
        document.getElementById('formula-modal-subject').value=f.subject||'';
        document.getElementById('formula-modal-heading').textContent='Edit Formula';
    } else {
        ['formula-modal-id','formula-modal-title','formula-modal-formula','formula-modal-note','formula-modal-subject'].forEach(id=>document.getElementById(id).value='');
        document.getElementById('formula-modal-heading').textContent='Add Formula';
    }
    document.getElementById('formula-modal-error').textContent='';
    if(typeof openModal==='function')openModal('modal-formula');
};
window.formulaEdit=id=>window.formulaOpenModal(id);

window.formulaSave=function(){
    const title=document.getElementById('formula-modal-title').value.trim();
    const formula=document.getElementById('formula-modal-formula').value.trim();
    const note=document.getElementById('formula-modal-note').value.trim();
    const subject=document.getElementById('formula-modal-subject').value.trim();
    const rawId=document.getElementById('formula-modal-id').value;
    const errEl=document.getElementById('formula-modal-error');
    if(!title||!formula){errEl.textContent='Title and formula are required.';return;}
    errEl.textContent='';
    let items=_fGet('os_formulas',[]);
    if(rawId) items=items.map(f=>f.id===rawId?{...f,title,formula,note,subject}:f);
    else      items.push({id:_fId(),title,formula,note,subject,createdAt:Date.now()});
    _fSet('os_formulas',items);
    if(typeof closeModals==='function')closeModals();
    renderFormulas();renderFormulaSubjectBar();
};
window.formulaDelete=function(id){
    if(!confirm('Delete this formula?'))return;
    _fSet('os_formulas',_fGet('os_formulas',[]).filter(f=>f.id!==id));
    renderFormulas();renderFormulaSubjectBar();
};

/* ── ③ EXAM COUNTDOWN ── */
function initExamCountdown(){ renderExamCountdown(); renderExamManageList(); setInterval(renderExamCountdown,60000); }

function renderExamCountdown(){
    const el=document.getElementById('widget-exams-list');if(!el)return;
    const today=new Date();today.setHours(0,0,0,0);
    const upcoming=_fGet('os_exams',[])
        .map(e=>{const d=new Date(e.date);d.setHours(0,0,0,0);return{...e,days:Math.round((d-today)/86400000)};})
        .filter(e=>e.days>=0).sort((a,b)=>a.days-b.days);
    if(upcoming.length===0){
        el.innerHTML=`<div class="text-xs text-[var(--text-muted)]">No upcoming exams. <button onclick="examOpenModal(null)" style="color:var(--accent);background:none;border:none;cursor:pointer;font-size:inherit;padding:0">Add one →</button></div>`;
        return;
    }
    el.innerHTML=upcoming.slice(0,5).map(e=>{
        const urg=e.days===0?'#ef4444':e.days<=3?'#f59e0b':e.days<=7?'#3b82f6':'#22c55e';
        return `<div class="exam-cd-item">
            <div class="exam-cd-dot" style="background:${urg}"></div>
            <div class="exam-cd-info"><div class="exam-cd-title">${_fEsc(e.title)}</div>${e.subject?`<div class="exam-cd-sub">${_fEsc(e.subject)}</div>`:''}</div>
            <div class="exam-cd-days" style="color:${urg}">${e.days===0?'Today!':e.days===1?'Tomorrow':e.days+'d'}</div>
        </div>`;
    }).join('');
}

window.examOpenModal=function(id){
    const errEl=document.getElementById('exam-modal-error');if(errEl)errEl.textContent='';
    const hdg=document.getElementById('exam-modal-heading');
    if(id){
        const e=_fGet('os_exams',[]).find(x=>x.id===id);if(!e)return;
        document.getElementById('exam-modal-id').value=e.id;
        document.getElementById('exam-modal-title').value=e.title;
        document.getElementById('exam-modal-date').value=e.date;
        document.getElementById('exam-modal-subject').value=e.subject||'';
        if(hdg)hdg.textContent='Edit Exam';
    } else {
        ['exam-modal-id','exam-modal-title','exam-modal-date','exam-modal-subject'].forEach(i=>document.getElementById(i).value='');
        if(hdg)hdg.textContent='Add Exam';
    }
    if(typeof openModal==='function')openModal('modal-exam');
};
window.examSave=function(){
    const title=document.getElementById('exam-modal-title').value.trim();
    const date=document.getElementById('exam-modal-date').value;
    const sub=document.getElementById('exam-modal-subject').value.trim();
    const rawId=document.getElementById('exam-modal-id').value;
    const errEl=document.getElementById('exam-modal-error');
    if(!title||!date){errEl.textContent='Title and date required.';return;}
    errEl.textContent='';
    let exams=_fGet('os_exams',[]);
    if(rawId) exams=exams.map(e=>e.id===rawId?{...e,title,date,subject:sub}:e);
    else      exams.push({id:_fId(),title,date,subject:sub});
    _fSet('os_exams',exams);
    if(typeof closeModals==='function')closeModals();
    renderExamCountdown();window.renderExamManageList();
};
window.examDelete=function(id){
    if(!confirm('Delete this exam?'))return;
    _fSet('os_exams',_fGet('os_exams',[]).filter(e=>e.id!==id));
    renderExamCountdown();window.renderExamManageList();
};
window.renderExamManageList=function(){
    const el=document.getElementById('exam-manage-list');if(!el)return;
    const exams=_fGet('os_exams',[]).sort((a,b)=>new Date(a.date)-new Date(b.date));
    if(exams.length===0){el.innerHTML=`<div class="text-xs text-[var(--text-muted)] py-3">No exams added yet.</div>`;return;}
    const today=new Date();today.setHours(0,0,0,0);
    el.innerHTML=exams.map(e=>{
        const d=new Date(e.date);d.setHours(0,0,0,0);
        const days=Math.round((d-today)/86400000);
        const urg=days<0?'#6b7280':days===0?'#ef4444':days<=3?'#f59e0b':days<=7?'#3b82f6':'#22c55e';
        const dLbl=days<0?'Past':days===0?'Today':days===1?'Tomorrow':days+'d';
        return `<div class="flex items-center gap-3 py-2.5 border-b border-[var(--glass-border)]">
            <div style="width:8px;height:8px;border-radius:50%;background:${urg};flex-shrink:0"></div>
            <div class="flex-1 min-w-0"><div class="text-sm font-medium truncate">${_fEsc(e.title)}</div>${e.subject?`<div class="text-xs text-[var(--text-muted)]">${_fEsc(e.subject)}</div>`:''}</div>
            <div class="text-xs font-bold shrink-0" style="color:${urg}">${dLbl}</div>
            <div class="text-xs text-[var(--text-muted)] shrink-0">${e.date}</div>
            <button onclick="examOpenModal('${e.id}')" class="text-[var(--text-muted)] hover:text-[var(--text-main)] p-1"><i class="fa-solid fa-pencil text-xs"></i></button>
            <button onclick="examDelete('${e.id}')" class="text-[var(--text-muted)] hover:text-red-400 p-1"><i class="fa-solid fa-trash text-xs"></i></button>
        </div>`;
    }).join('');
};

/* Also repopulate manage list when modal opens */
(function _waitOpenModal(){
    if(typeof window.openModal==='function'){
        const _orig=window.openModal;
        window.openModal=function(id){
            _orig(id);
            if(id==='modal-exam-manage') window.renderExamManageList();
        };
    } else { setTimeout(_waitOpenModal,200); }
})();

/* ── ④ TIMETABLE ── */
const TT_DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday'];
const TT_HOURS=[7,8,9,10,11,12,13,14,15,16,17,18,19];
window.renderTimetable=function(){
    const grid=document.getElementById('timetable-grid');if(!grid)return;
    const slots=_fGet('os_timetable',[]);
    let html=`<div class="tt-grid"><div class="tt-corner"></div>`;
    TT_DAYS.forEach(d=>{html+=`<div class="tt-day-header">${d.slice(0,3)}</div>`;});
    TT_HOURS.forEach(h=>{
        html+=`<div class="tt-hour-label">${h}:00</div>`;
        TT_DAYS.forEach((_,di)=>{
            const cs=slots.filter(s=>s.day===di&&s.startHour===h);
            html+=`<div class="tt-cell" onclick="ttOpenAdd(${di},${h})">`;
            cs.forEach(s=>{html+=`<div class="tt-slot" style="background:${s.color||'var(--accent)'}22;border-color:${s.color||'var(--accent)'};color:${s.color||'var(--accent)'};" onclick="event.stopPropagation();ttEditSlot('${s.id}')"><div class="tt-slot-name">${_fEsc(s.name)}</div>${s.room?`<div class="tt-slot-room">${_fEsc(s.room)}</div>`:''}</div>`;});
            html+=`</div>`;
        });
    });
    html+=`</div>`;grid.innerHTML=html;
};
window.ttOpenAdd=function(day,hour){_ttPop(null,day,hour);if(typeof openModal==='function')openModal('modal-timetable');};
window.ttEditSlot=function(id){const s=_fGet('os_timetable',[]).find(x=>x.id===id);if(!s)return;_ttPop(s,s.day,s.startHour);if(typeof openModal==='function')openModal('modal-timetable');};
function _ttPop(s,day,hour){
    document.getElementById('tt-modal-id').value=s?s.id:'';
    document.getElementById('tt-modal-name').value=s?s.name:'';
    document.getElementById('tt-modal-room').value=s?(s.room||''):'';
    document.getElementById('tt-modal-day').value=day!==undefined?day:0;
    document.getElementById('tt-modal-start').value=hour!==undefined?hour:8;
    document.getElementById('tt-modal-end').value=s?(s.endHour||(hour||8)+1):(hour||8)+1;
    document.getElementById('tt-modal-color').value=s?(s.color||'#3b82f6'):'#3b82f6';
    document.getElementById('tt-modal-error').textContent='';
}
window.ttSave=function(){
    const name=document.getElementById('tt-modal-name').value.trim();
    const room=document.getElementById('tt-modal-room').value.trim();
    const day=parseInt(document.getElementById('tt-modal-day').value);
    const start=parseInt(document.getElementById('tt-modal-start').value);
    const end=parseInt(document.getElementById('tt-modal-end').value);
    const color=document.getElementById('tt-modal-color').value;
    const rawId=document.getElementById('tt-modal-id').value;
    const errEl=document.getElementById('tt-modal-error');
    if(!name){errEl.textContent='Enter a class name.';return;}
    if(end<=start){errEl.textContent='End must be after start.';return;}
    let slots=_fGet('os_timetable',[]);
    if(rawId)slots=slots.map(s=>s.id===rawId?{...s,name,room,day,startHour:start,endHour:end,color}:s);
    else     slots.push({id:_fId(),name,room,day,startHour:start,endHour:end,color});
    _fSet('os_timetable',slots);
    if(typeof closeModals==='function')closeModals();
    window.renderTimetable();
};
window.ttDeleteSlot=function(){
    const id=document.getElementById('tt-modal-id').value;if(!id)return;
    if(!confirm('Remove?'))return;
    _fSet('os_timetable',_fGet('os_timetable',[]).filter(s=>s.id!==id));
    if(typeof closeModals==='function')closeModals();
    window.renderTimetable();
};

/* ── FORUM QUICK POST ── */
window.widgetForumPost=function(){
    const qEl=document.getElementById('widget-forum-q');
    const subEl=document.getElementById('widget-forum-subject');
    const statEl=document.getElementById('widget-forum-status');
    const q=qEl?qEl.value.trim():'';
    if(!q){if(statEl)statEl.textContent='Please enter a question.';return;}
    if(typeof window.forumQuickPost==='function'){
        window.forumQuickPost(q,subEl?subEl.value.trim():'').then(()=>{
            qEl.value='';if(subEl)subEl.value='';
            if(statEl){statEl.textContent='Posted! ✓';setTimeout(()=>statEl.textContent='',3000);}
        }).catch(()=>{if(statEl)statEl.textContent='Failed — try the Forum tab.';});
    } else {
        window._pendingForumPost={body:q,subject:subEl?subEl.value.trim():''};
        if(typeof window.switchTab==='function')window.switchTab('forum');
        qEl.value='';
    }
};

/* ── PATCHES ── */
function _patchSwitchTab(){
    const _orig=window.switchTab;
    window.switchTab=function(name){
        _orig&&_orig(name);
        if(name==='music')    setTimeout(()=>{renderMusicGrid();renderMusicCustomGrid();},50);
        if(name==='formulas') setTimeout(()=>window.initFormulas(),50);
    };
    if(typeof window.switchCalView==='function'){
        const _origCal=window.switchCalView;
        window.switchCalView=function(view){
            _origCal(view);
            const ttView=document.getElementById('cal-view-timetable');
            if(ttView){ttView.classList.toggle('hidden',view!=='timetable');if(view==='timetable')window.renderTimetable();}
        };
    }
}
function _patchUpdateDashWidgets(){
    const _orig=typeof window.updateDashWidgets==='function'?window.updateDashWidgets:null;
    window.updateDashWidgets=function(){_orig&&_orig();renderExamCountdown();renderMusicWidget();};
}

(function _waitReady(){
    if(typeof window.switchTab==='function' && !window.switchTab._sos_stub && document.getElementById('view-music')){
        _patchSwitchTab();
        _patchUpdateDashWidgets();
        initMusic();
        initExamCountdown();
        renderMusicWidget();
    } else {
        setTimeout(_waitReady,100);
    }
})();
})();

(() => {
/* ================================================================
   StudentOS — Study Forum  (grades-forum-core.js)  v2 — FIXED
   Fixes: reply error, upvotes, delete, FAB visibility, sort, mobile
   ================================================================ */




/* ── Reuse the existing Firebase app ── */
const _app  = getApps()[0];
const _auth = getAuth(_app);
const _db   = getFirestore(_app);

/* ── State ── */
let _uid         = null;
let _displayName = '';
let _unsubPosts  = null;
let _activePost  = null;
let _unsubReplies = null;
let _activeSubject = 'all';
let _activeSort    = 'new';

const SUBJECTS = [
    { id:'all',     label:'Alles',        icon:'fa-border-all',        color:'#6b7280' },
    { id:'math',    label:'Wiskunde',     icon:'fa-square-root-alt',   color:'#3b82f6' },
    { id:'science', label:'Wetenschappen',icon:'fa-flask',             color:'#22c55e' },
    { id:'english', label:'Engels',       icon:'fa-book-open',         color:'#f59e0b' },
    { id:'history', label:'Geschiedenis', icon:'fa-landmark',          color:'#8b5cf6' },
    { id:'it',      label:'IT & CS',      icon:'fa-code',              color:'#06b6d4' },
    { id:'other',   label:'Overig',       icon:'fa-circle-question',   color:'#ec4899' },
];

/* ================================================================
   BOOT
   ================================================================ */
onAuthStateChanged(_auth, user => {
    if (!user) return;
    _uid = user.uid;
    _displayName = user.displayName || user.email?.split('@')[0] || 'Student';
});

/* ================================================================
   HELPERS
   ================================================================ */
function _subjectMeta(id) {
    return SUBJECTS.find(s => s.id === id) || SUBJECTS[SUBJECTS.length - 1];
}
function _timeAgo(ts) {
    if (!ts) return '';
    const d   = ts.toDate ? ts.toDate() : new Date(ts);
    const sec = Math.floor((Date.now() - d) / 1000);
    if (sec < 60)    return `${sec}s ago `;
    if (sec < 3600)  return `${Math.floor(sec/60)}min ago`;
    if (sec < 86400) return `${Math.floor(sec/3600)}h ago`;
    return d.toLocaleDateString('nl-NL', { day:'numeric', month:'short' });
}
function _esc(str) {
    const d = document.createElement('div');
    d.textContent = str || '';
    return d.innerHTML;
}

function _formatPostBody(text) {
    if (!text) return '';
    var lines = text.split('\n');
    var out = [];
    lines.forEach(function(line) {
        if (line.startsWith('[Image: ') && lines[lines.indexOf(line)+1]?.startsWith('data:image')) {
            // skip — handled by next line
        } else if (line.startsWith('data:image')) {
            out.push('<img src="' + line + '" style="max-width:100%;max-height:320px;border-radius:8px;display:block;margin:8px 0;">');
        } else if (line.startsWith('[PDF: ')) {
            var name = line.replace(/^\[PDF: /, '').replace(/\].*$/, '');
            out.push('<span style="display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:8px;background:rgba(239,68,68,.1);border:1px solid rgba(239,68,68,.2);color:#f87171;font-size:.75rem;"><i class="fa-regular fa-file-pdf"></i> ' + _esc(name) + '</span>');
        } else {
            out.push(_esc(line));
        }
    });
    return out.join('<br>');
}

/* Build a post-card excerpt: strips image/PDF markers from the text
   and shows a small thumbnail when the post contains an image. */
function _excerptHtml(body) {
    if (!body) return '<p class="fpc-excerpt"></p>';
    var lines    = body.split('\n');
    var firstImg = null;
    var textParts = [];
    var i = 0;
    while (i < lines.length) {
        var line = lines[i];
        if (line.startsWith('[Image: ') && i + 1 < lines.length && lines[i + 1].startsWith('data:image')) {
            if (!firstImg) firstImg = lines[i + 1];
            i += 2;
        } else if (line.startsWith('data:image')) {
            if (!firstImg) firstImg = line;
            i++;
        } else if (line.startsWith('[PDF: ')) {
            i++;
        } else {
            var t = line.trim();
            if (t) textParts.push(t);
            i++;
        }
    }
    var text = textParts.join(' ');
    var html = '';
    if (firstImg) {
        html += '<img src="' + firstImg + '" class="fpc-thumb" alt="">';
    }
    if (text) {
        var short = text.length > 110 ? text.slice(0, 110) + '\u2026' : text;
        html += '<span>' + _esc(short) + '</span>';
    }
    if (!html) return '<p class="fpc-excerpt"></p>';
    return '<p class="fpc-excerpt' + (firstImg ? ' fpc-excerpt--media' : '') + '">' + html + '</p>';
}

function _avatar(name, color) {
    const initials = (name || '?').split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase();
    return `<div class="forum-avatar" style="background:${color||'#3b82f6'};">${_esc(initials)}</div>`;
}
function _toast(msg, isErr = false) {
    const t = document.getElementById('sos-toast');
    if (!t) return;
    t.textContent = msg;
    t.style.background = isErr ? '#ef4444' : '';
    t.classList.add('show');
    setTimeout(() => { t.classList.remove('show'); t.style.background=''; }, 2500);
}

/* ── Silent update helper — won't surface errors to user ── */
async function _silentUpdate(ref, data) {
    try { await updateDoc(ref, data); } catch(e) { /* security-rule safe */ }
}

/* ================================================================
   RENDER — subject filter bar
   ================================================================ */
function _renderSubjectBar() {
    const bar = document.getElementById('forum-subject-bar');
    if (!bar) return;
    bar.innerHTML = SUBJECTS.map(s => `
        <button class="forum-subject-pill ${_activeSubject===s.id?'active':''}"
                style="--sc:${s.color}"
                onclick="forumSetSubject('${s.id}')">
            <i class="fa-solid ${s.icon}"></i> ${_esc(s.label)}
        </button>`).join('');
}

/* ================================================================
   RENDER — post list (live)
   ================================================================ */
function _listenPosts() {
    if (_unsubPosts) { _unsubPosts(); _unsubPosts = null; }

    const col = collection(_db, 'forum_posts');
    let q;
    if (_activeSubject === 'all') {
        q = query(col, orderBy('createdAt', 'desc'), limit(80));
    } else {
        q = query(col,
            where('subject', '==', _activeSubject),
            orderBy('createdAt', 'desc'),
            limit(80));
    }

    _unsubPosts = onSnapshot(q, snap => {
        let posts = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        if (_activeSort === 'top') {
            posts = [...posts].sort((a,b) => (b.upvoteCount||0) - (a.upvoteCount||0));
        } else if (_activeSort === 'unsolved') {
            posts = posts.filter(p => !p.solved);
        }
        _renderPostList(posts);
        if (typeof window.renderForumWidget === 'function') window.renderForumWidget(posts);
    }, err => console.warn('Forum snapshot error:', err));
}

function _renderPostList(posts) {
    const list = document.getElementById('forum-post-list');
    if (!list) return;
    if (!posts || posts.length === 0) {
        list.innerHTML = `
            <div class="forum-empty">
                <i class="fa-solid fa-comments"></i>
                <p>No messageges yet - be the first one! </p>
            </div>`;
        return;
    }
    list.innerHTML = posts.map(p => {
        const sub   = _subjectMeta(p.subject);
        const voted = Array.isArray(p.upvotes) && p.upvotes.includes(_uid);
        const isOwn = p.uid === _uid;
        return `
        <div class="forum-post-card ${p.solved?'solved':''}"
             onclick="forumOpenPost('${p.id}')">
            <div class="fpc-left">
                <button class="fpc-vote ${voted?'voted':''}"
                        onclick="event.stopPropagation();forumVote('${p.id}',${voted})"
                        title="${voted?'Downvote':'Upvote'}">
                    <i class="fa-solid fa-arrow-up"></i>
                    <span>${p.upvoteCount||0}</span>
                </button>
                <div class="fpc-replies-count" title="${p.replyCount||0} replies">
                    <i class="fa-regular fa-comment"></i>
                    <span>${p.replyCount||0}</span>
                </div>
            </div>
            <div class="fpc-body">
                <div class="fpc-meta">
                    <span class="fpc-subject-tag" style="background:${sub.color}22;color:${sub.color}">
                        <i class="fa-solid ${sub.icon}"></i> ${_esc(sub.label)}
                    </span>
                    ${p.solved ? '<span class="fpc-solved-badge"><i class="fa-solid fa-circle-check"></i> Solved</span>' : ''}
                </div>
                <h3 class="fpc-title">${_esc(p.title)}</h3>
                ${_excerptHtml(p.body)}
                <div class="fpc-footer">
                    ${_avatar(p.displayName, sub.color)}
                    <span class="fpc-author">${_esc(p.displayName||'Anoniem')}</span>
                    <span class="fpc-dot">·</span>
                    <span class="fpc-time">${_timeAgo(p.createdAt)}</span>
                    ${isOwn ? `<button class="fpc-delete" title="Delete Post"
                        onclick="event.stopPropagation();forumDeletePost('${p.id}')">
                        <i class="fa-solid fa-trash"></i>
                    </button>` : ''}
                </div>
            </div>
        </div>`;
    }).join('');
}

/* ================================================================
   RENDER — single post / thread view
   ================================================================ */
window.forumOpenPost = async function(postId) {
    _activePost = postId;
    let p;
    try {
        const snap = await getDoc(doc(_db, 'forum_posts', postId));
        if (!snap.exists()) { _toast('Bericht niet gevonden.', true); return; }
        p = { id: snap.id, ...snap.data() };
    } catch(e) {
        _toast('Error loading this message.', true);
        return;
    }
    const sub = _subjectMeta(p.subject);

    document.getElementById('forum-list-view').classList.add('hidden');
    document.getElementById('forum-fab').classList.add('hidden');
    const tv = document.getElementById('forum-thread-view');
    tv.classList.remove('hidden');
    tv.scrollTop = 0;

    const voted = Array.isArray(p.upvotes) && p.upvotes.includes(_uid);
    const isOwn = p.uid === _uid;
    tv.querySelector('#forum-thread-content').innerHTML = `
        <div class="ft-header">
            <button class="ft-back" onclick="forumCloseThread()">
                <i class="fa-solid fa-arrow-left"></i> Back
            </button>
            <span class="fpc-subject-tag" style="background:${sub.color}22;color:${sub.color}">
                <i class="fa-solid ${sub.icon}"></i> ${_esc(sub.label)}
            </span>
            ${p.solved ? '<span class="fpc-solved-badge"><i class="fa-solid fa-circle-check"></i> Solved</span>' : ''}
        </div>
        <h2 class="ft-title">${_esc(p.title)}</h2>
        <div class="ft-post-body">${_formatPostBody(p.body)}</div>
        <div class="ft-post-meta">
            ${_avatar(p.displayName, sub.color)}
            <span class="fpc-author">${_esc(p.displayName||'Anonymous')}</span>
            <span class="fpc-dot">·</span>
            <span class="fpc-time">${_timeAgo(p.createdAt)}</span>
            <div class="ft-actions">
                <button class="ft-vote-btn ${voted?'voted':''}" id="ft-vote-btn-${postId}"
                        onclick="forumVote('${p.id}',${voted})" title="${voted?'Downvote':'Upvote'}">
                    <i class="fa-solid fa-arrow-up"></i> <span id="ft-vote-count">${p.upvoteCount||0}</span>
                </button>
                ${isOwn ? `
                    <button class="ft-action-btn ft-delete-btn"
                            onclick="forumDeletePost('${p.id}')">
                        <i class="fa-solid fa-trash"></i> Delete
                    </button>
                    ${!p.solved ? `<button class="ft-action-btn ft-solve-btn"
                            onclick="forumMarkSolved('${p.id}')">
                        <i class="fa-solid fa-circle-check"></i> Mark as solved
                    </button>` : ''}
                ` : ''}
            </div>
        </div>
        <div class="ft-replies-label" id="ft-replies-label">Loading replies…</div>
        <div id="ft-replies-list"></div>`;

    _listenReplies(postId);
};

window.forumCloseThread = function() {
    if (_unsubReplies) { _unsubReplies(); _unsubReplies = null; }
    _activePost = null;
    document.getElementById('forum-thread-view').classList.add('hidden');
    document.getElementById('forum-list-view').classList.remove('hidden');
    document.getElementById('forum-fab').classList.remove('hidden');
};

function _listenReplies(postId) {
    if (_unsubReplies) { _unsubReplies(); _unsubReplies = null; }
    const q = query(
        collection(_db, 'forum_posts', postId, 'replies'),
        orderBy('createdAt', 'asc')
    );
    _unsubReplies = onSnapshot(q, snap => {
        const replies = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        _renderReplies(replies, postId);
        // Update reply count label silently on parent post
        _silentUpdate(doc(_db, 'forum_posts', postId), { replyCount: replies.length });
    }, err => console.warn('Replies snapshot error:', err));
}

function _renderReplies(replies, postId) {
    const el    = document.getElementById('ft-replies-list');
    const label = document.getElementById('ft-replies-label');
    if (!el) return;
    if (label) label.textContent = `${replies.length} ${replies.length === 1 ? 'Reply' : 'Replies'}`;
    if (replies.length === 0) {
        el.innerHTML = `<p class="ft-no-replies">No answers yet - add one!</p>`;
        return;
    }
    el.innerHTML = replies.map(r => `
        <div class="ft-reply ${r.isAnswer?'is-answer':''}">
            <div class="ft-reply-header">
                ${_avatar(r.displayName, r.isAnswer?'#22c55e':'#6b7280')}
                <span class="fpc-author">${_esc(r.displayName||'Anonymous')}</span>
                ${r.isAnswer ? '<span class="ft-answer-badge"><i class="fa-solid fa-check"></i> Best answer</span>' : ''}
                <span class="fpc-dot">·</span>
                <span class="fpc-time">${_timeAgo(r.createdAt)}</span>
                ${r.uid === _uid ? `
                    <button class="ft-reply-delete"
                            onclick="forumDeleteReply('${postId}','${r.id}')"
                            title="Verwijderen">
                        <i class="fa-solid fa-trash"></i>
                    </button>` : ''}
            </div>
            <div class="ft-reply-body">${_esc(r.body).replace(/\n/g,'<br>')}</div>
        </div>`).join('');
}

/* ================================================================
   ACTIONS
   ================================================================ */

/* ── Vote (robust: won't show error if counter update fails) ── */
window.forumVote = async function(postId, alreadyVoted) {
    if (!_uid) { _toast('Log in to vote', true); return; }
    const ref = doc(_db, 'forum_posts', postId);
    try {
        if (alreadyVoted) {
            await updateDoc(ref, {
                upvotes:     arrayRemove(_uid),
                upvoteCount: increment(-1)
            });
        } else {
            await updateDoc(ref, {
                upvotes:     arrayUnion(_uid),
                upvoteCount: increment(1)
            });
        }
        // Update vote button in thread view if open
        const btn = document.getElementById(`ft-vote-btn-${postId}`);
        if (btn) btn.classList.toggle('voted', !alreadyVoted);
        const cnt = document.getElementById('ft-vote-count');
        if (cnt) {
            const cur = parseInt(cnt.textContent) || 0;
            cnt.textContent = alreadyVoted ? Math.max(0, cur-1) : cur+1;
        }
    } catch(e) {
        console.warn('Vote error (check Firestore rules):', e);
        _toast('Vote could not be saved.', true);
    }
};

/* ── Submit post ── */
window.forumSubmitPost = async function() {
    const titleEl   = document.getElementById('forum-new-title');
    const bodyEl    = document.getElementById('forum-new-body');
    const subjectEl = document.getElementById('forum-new-subject');
    const errEl     = document.getElementById('forum-new-error');
    const btn       = document.getElementById('forum-submit-btn');

    const title   = titleEl.value.trim();
    const body    = bodyEl.value.trim();
    const subject = subjectEl.value;

    if (!title) { errEl.textContent = 'Add a title'; titleEl.focus(); return; }
    if (!body)  { errEl.textContent = 'Describe your question'; bodyEl.focus(); return; }
    errEl.textContent = '';

    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Posting…';

    try {
        await addDoc(collection(_db, 'forum_posts'), {
            uid:         _uid,
            displayName: _displayName,
            title,
            body,
            subject:     subject || 'other',
            upvotes:     [],
            upvoteCount: 0,
            replyCount:  0,
            solved:      false,
            createdAt:   serverTimestamp()
        });
        titleEl.value = '';
        bodyEl.value  = '';
        _closeNewPost();
        _toast('Question posted ✓');
    } catch(e) {
        errEl.textContent = 'Post submit error - try again...';
        console.error('Post submit error:', e);
    }
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Place a question';
};

/* ── Submit reply (FIXED: counter update is now non-blocking) ── */
window.forumSubmitReply = async function() {
    if (!_activePost) return;
    const bodyEl = document.getElementById('forum-reply-input');
    const errEl  = document.getElementById('forum-reply-error');
    const btn    = document.getElementById('forum-reply-btn');
    const body   = bodyEl.value.trim();

    if (!body) { errEl.textContent = 'First type a reply.'; bodyEl.focus(); return; }
    errEl.textContent = '';
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';

    try {
        // ① Write the reply — this is the critical operation
        await addDoc(
            collection(_db, 'forum_posts', _activePost, 'replies'),
            {
                uid:         _uid,
                displayName: _displayName,
                body,
                isAnswer:    false,
                createdAt:   serverTimestamp()
            }
        );
        // ② Update reply count silently — won't crash if rules block it
        _silentUpdate(doc(_db, 'forum_posts', _activePost), {
            replyCount: increment(1)
        });
        bodyEl.value = '';
        _toast('Answer submitted! ✓');
    } catch(e) {
        errEl.textContent = 'Reply could not be submitted - check your internet connection';
        console.error('Reply submit error:', e);
    }
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-reply"></i> Reply';
};

/* ── Delete post (FIXED: handles subcollection cleanup gracefully) ── */
window.forumDeletePost = async function(postId) {
    if (!confirm('Do you want to delete this post?')) return;
    try {
        // Delete replies (best-effort)
        try {
            const repliesSnap = await getDocs(
                collection(_db, 'forum_posts', postId, 'replies')
            );
            await Promise.all(repliesSnap.docs.map(d => deleteDoc(d.ref)));
        } catch(e) { console.warn('Could not delete all replies:', e); }

        await deleteDoc(doc(_db, 'forum_posts', postId));
        if (_activePost === postId) forumCloseThread();
        _toast('Bericht verwijderd.');
    } catch(e) {
        _toast('Post deletion failed', true);
        console.error('Delete post error:', e);
    }
};

/* ── Delete reply ── */
window.forumDeleteReply = async function(postId, replyId) {
    if (!confirm('Delete this answer?')) return;
    try {
        await deleteDoc(doc(_db, 'forum_posts', postId, 'replies', replyId));
        // Best-effort decrement
        _silentUpdate(doc(_db, 'forum_posts', postId), { replyCount: increment(-1) });
        _toast('Answer deleted!');
    } catch(e) {
        _toast('Deletion error.', true);
        console.error('Delete reply error:', e);
    }
};

/* ── Mark solved ── */
window.forumMarkSolved = async function(postId) {
    try {
        await updateDoc(doc(_db, 'forum_posts', postId), { solved: true });
        forumOpenPost(postId);
        _toast('Marked as solved ✓');
    } catch(e) {
        _toast('Could not mark as solved.', true);
        console.error('Mark solved error:', e);
    }
};

/* ================================================================
   FILTER / SORT
   ================================================================ */
window.forumSetSubject = function(sub) {
    _activeSubject = sub;
    _renderSubjectBar();
    _listenPosts();
};

window.forumSetSort = function(sort) {
    _activeSort = sort;
    document.querySelectorAll('.forum-sort-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.sort === sort);
    });
    _listenPosts();
};

/* ================================================================
   NEW POST PANEL
   ================================================================ */
function _closeNewPost() {
    const panel = document.getElementById('forum-new-panel');
    const fab   = document.getElementById('forum-fab');
    if (panel) panel.classList.add('hidden');
    if (fab)   fab.classList.remove('hidden');
}

window.forumOpenNew = function() {
    const panel = document.getElementById('forum-new-panel');
    const fab   = document.getElementById('forum-fab');
    if (panel) { panel.classList.remove('hidden'); }
    if (fab)   { fab.classList.add('hidden'); }
    setTimeout(() => {
        const t = document.getElementById('forum-new-title');
        if (t) t.focus();
    }, 50);
};
window.forumCancelNew = _closeNewPost;

/* ── Ctrl+Enter to post ── */
document.addEventListener('keydown', e => {
    if (e.ctrlKey && e.key === 'Enter') {
        const active = document.activeElement;
        if (active && active.id === 'forum-new-body')    window.forumSubmitPost();
        if (active && active.id === 'forum-reply-input') window.forumSubmitReply();
    }
});

/* ================================================================
   TAB INIT
   ================================================================ */
window.forumInit = function() {
    _renderSubjectBar();
    _listenPosts();
    const fab = document.getElementById('forum-fab');
    if (fab) fab.classList.remove('hidden');
};

/* ── Patch switchTab ── */
(function _waitForumPatch(){
    if(typeof window.switchTab === 'function'){
        const _orig = window.switchTab;
        window.switchTab = function(name){
            _orig && _orig(name);
            const fab = document.getElementById('forum-fab');
            if(name === 'forum') {
                setTimeout(window.forumInit, 50);
                if(fab) fab.classList.remove('hidden');
            } else {
                if(fab) fab.classList.add('hidden');
                if(_unsubPosts)   { _unsubPosts();   _unsubPosts   = null; }
                if(_unsubReplies) { _unsubReplies(); _unsubReplies = null; }
            }
        };
    } else {
        setTimeout(_waitForumPatch, 100);
    }
})();

/* ── Quick Post from dashboard widget ── */
window.forumQuickPost = async function(body, subject) {
    if (!_uid) throw new Error('Not logged in');
    if (!body?.trim()) throw new Error('Empty body');
    await addDoc(collection(_db, 'forum_posts'), {
        uid:         _uid,
        displayName: _displayName || 'Student',
        title:       body.trim().slice(0, 80) + (body.trim().length > 80 ? '…' : ''),
        body:        body.trim(),
        subject:     subject || 'other',
        upvotes:     [],
        upvoteCount: 0,
        replyCount:  0,
        solved:      false,
        createdAt:   serverTimestamp(),
    });
};

/* ── Pending post from widget ── */
(function _checkPending() {
    if (typeof window._pendingForumPost !== 'undefined') {
        const p = window._pendingForumPost;
        delete window._pendingForumPost;
        setTimeout(() => {
            const titleEl = document.getElementById('forum-new-title');
            const bodyEl  = document.getElementById('forum-new-body');
            const subjEl  = document.getElementById('forum-new-subject');
            if (titleEl) titleEl.value = p.body.slice(0, 80);
            if (bodyEl)  bodyEl.value  = p.body;
            if (subjEl && p.subject) subjEl.value = p.subject;
            if (typeof window.forumOpenNew === 'function') window.forumOpenNew();
        }, 700);
    }
})();
})();

(() => {
/* ================================================================
   StudentOS — grades-forum-core.js
   Drop-in fixes: clock color, enter-to-save, Dutch, sidebar scroll,
   mobile nav, edit subjects in grades, KaTeX math in formulas.

   Add to index.html AFTER the other scripts:
   <script type="module" src="grades-forum-core.js"></script>
   ================================================================ */



/* ================================================================
   1. CLOCK COLOR — actually applies to the main clock + focus timer
   ================================================================ */
(function patchClockColor() {
    function _apply(color) {
        document.documentElement.style.setProperty('--clock-color', color);
        const clockEl = document.getElementById('clock-time');
        if (clockEl) clockEl.style.color = color;
    }

    /* Patch setClockColor once it exists */
    function _tryPatch() {
        if (typeof window.setClockColor === 'function') {
            const _orig = window.setClockColor;
            window.setClockColor = function(color) {
                _orig(color);
                _apply(color);
            };
        } else {
            /* If function isn't defined yet, define it */
            window.setClockColor = function(color) {
                localStorage.setItem('os_clock_color', color);
                _apply(color);
                const picker = document.getElementById('clock-color-picker');
                if (picker) picker.value = color;
            };
        }
        /* Apply saved color on load */
        const saved = localStorage.getItem('os_clock_color');
        if (saved) _apply(saved);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', _tryPatch);
    } else {
        _tryPatch();
    }
})();

/* ================================================================
   2. SCROLLABLE SIDEBAR (desktop nav)
   ================================================================ */
(function patchSidebar() {
    const style = document.createElement('style');
    style.textContent = `
        nav.w-20 {
            overflow-y: auto !important;
            overflow-x: hidden !important;
            scrollbar-width: none;
        }
        nav.w-20::-webkit-scrollbar { display: none; }
    `;
    document.head.appendChild(style);
})();

/* ================================================================
   3. ENTER-TO-SAVE EVERYWHERE
   ================================================================ */
(function patchEnterToSave() {
    document.addEventListener('keydown', function(e) {
        if (e.key !== 'Enter' || e.shiftKey) return;
        const id = document.activeElement?.id;
        if (!id) return;

        const map = {
            /* Tasks */
            'task-input':           () => typeof addTask       === 'function' && addTask(),
            'dash-quick-task':      () => typeof dashAddTask   === 'function' && dashAddTask(),
            /* Grades */
            'subject-name':         () => typeof saveSubject   === 'function' && saveSubject(),
            'test-score':           () => typeof saveTest      === 'function' && saveTest(),
            'test-max':             () => typeof saveTest      === 'function' && saveTest(),
            'test-name':            () => typeof saveTest      === 'function' && saveTest(),
            /* Calendar */
            'event-input':          () => typeof saveCalEvent  === 'function' && saveCalEvent(),
            /* Links */
            'link-name':            () => { /* tab to url */ document.getElementById('link-url')?.focus(); },
            'link-url':             () => typeof saveQuickLink === 'function' && saveQuickLink(),
            /* Notes */
            'note-group-name':      () => typeof saveNoteGroup === 'function' && saveNoteGroup(),
            /* Decks */
            'deck-name':            () => typeof saveDeck      === 'function' && saveDeck(),
            'group-name':           () => typeof saveGroup     === 'function' && saveGroup(),
            /* Cards */
            'card-a-input':         () => typeof saveFlashcard === 'function' && saveFlashcard(),
            /* Formulas */
            'formula-modal-title':  () => { document.getElementById('formula-modal-formula')?.focus(); },
            /* Exam */
            'exam-modal-title':     () => { document.getElementById('exam-modal-date')?.focus(); },
            /* Goal */
            'goal-input':           () => typeof addGoal       === 'function' && addGoal(),
        };

        if (map[id]) {
            e.preventDefault();
            map[id]();
        }
    });
})();

/* ================================================================
   4. DUTCH (NL) TRANSLATIONS — improved
   ================================================================ */
(function patchDutch() {
    const NL_EXTRA = {
        /* Nav */
        'tasks':       'Taken',
        'calendar':    'Kalender',
        'notes':       'Notities',
        'whiteboard':  'Tekenbord',
        'grades':      'Cijfers',
        'study_decks': 'Studiekaarten',
        'focus':       'Focus',
        /* Dashboard */
        'ql':          'Snelkoppelingen',
        'goals':       'Dagdoelen',
        'up_next':     'Volgende',
        'status':      'Huidige Status',
        'status_txt':  'Klaar om te leren',
        /* Actions */
        'clear_done':  'Voltooid Wissen',
        'new_deck':    'Nieuw Pakket',
        'import':      'Importeren',
        'clear':       'Wissen',
        'sync_url':    'Kalender URL',
        'remove_sync': 'Alles Verwijderen',
        'open_tab':    'Open in Tabblad',
        /* Greeting */
        'good_morning':'Goedemorgen',
        'good_afternoon':'Goedemiddag',
        'good_evening':'Goedenavond',
    };

    function _applyNL() {
        /* Update all [data-i18n] elements */
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (NL_EXTRA[key]) el.textContent = NL_EXTRA[key];
        });
        /* Update greeting */
        const greet = document.getElementById('dash-greeting');
        if (greet) {
            const h = new Date().getHours();
            if (h < 12)      greet.textContent = 'Goedemorgen';
            else if (h < 18) greet.textContent = 'Goedemiddag';
            else             greet.textContent = 'Goedenavond';
        }
    }

    /* Patch setLanguage to apply extra NL strings */
    function _tryPatch() {
        if (typeof window.setLanguage === 'function') {
            const _orig = window.setLanguage;
            window.setLanguage = function(lang) {
                _orig(lang);
                if (lang === 'nl') setTimeout(_applyNL, 50);
            };
            /* Apply if already NL */
            const saved = localStorage.getItem('os_lang');
            if (saved === 'nl') setTimeout(_applyNL, 200);
        } else {
            setTimeout(_tryPatch, 200);
        }
    }
    _tryPatch();
})();

/* ================================================================
   5. EDIT SUBJECTS IN GRADES
   ================================================================ */
(function patchEditSubjects() {
    /* Inject "Edit" button next to each subject card */
    function _patchSubjectCards() {
        document.querySelectorAll('[data-subject-id]').forEach(card => {
            if (card.querySelector('.subject-edit-btn')) return;
            const sid  = card.getAttribute('data-subject-id');
            const btn  = document.createElement('button');
            btn.className = 'subject-edit-btn';
            btn.innerHTML = '<i class="fa-solid fa-pencil"></i>';
            btn.title     = 'Vak bewerken';
            btn.style.cssText = `
                position:absolute;top:10px;right:10px;
                background:transparent;border:none;cursor:pointer;
                color:var(--text-muted);font-size:.75rem;padding:4px 6px;
                border-radius:6px;transition:color .15s,background .15s;
                opacity:0;transition:opacity .15s, color .15s, background .15s;
            `;
            btn.onclick = e => { e.stopPropagation(); _openEditSubject(sid); };
            card.style.position = 'relative';
            card.appendChild(btn);
            card.addEventListener('mouseenter', () => btn.style.opacity = '1');
            card.addEventListener('mouseleave', () => btn.style.opacity = '0');
        });
    }

    function _openEditSubject(sid) {
        const subjects = JSON.parse(localStorage.getItem('os_subjects') || '[]');
        const s = subjects.find(x => x.id === sid);
        if (!s) return;
        const newName = prompt('Nieuw vaknaam:', s.name);
        if (!newName || !newName.trim() || newName.trim() === s.name) return;
        const updated = subjects.map(x => x.id === sid ? { ...x, name: newName.trim() } : x);
        localStorage.setItem('os_subjects', JSON.stringify(updated));
        /* Trigger a re-render if the function exists */
        if (typeof window.renderSubjects === 'function') window.renderSubjects();
        else if (typeof window.initGrades === 'function') window.initGrades();
        else location.reload();
    }

    /* Watch for grade view to appear and patch */
    const obs = new MutationObserver(() => {
        if (!document.getElementById('subjects-container')) return;
        _patchSubjectCards();
    });
    obs.observe(document.body, { childList: true, subtree: true });
})();

/* ================================================================
   6. KATEX MATH RENDERING IN FORMULAS
   Supports both $inline$ and $$display$$ syntax in formula bodies
   ================================================================ */
window.renderMathInFormulas = function() {
    if (typeof window.katex === 'undefined') {
        /* KaTeX not loaded yet, retry */
        setTimeout(window.renderMathInFormulas, 300);
        return;
    }
    document.querySelectorAll('.formula-body').forEach(el => {
        if (el.dataset.mathRendered === 'true') return;
        const raw = el.textContent;
        let html = _escapeForMath(raw);

        /* $$...$$ display math */
        html = html.replace(/\$\$([\s\S]+?)\$\$/g, (_, expr) => {
            try {
                return katex.renderToString(expr.trim(), { displayMode: true, throwOnError: false });
            } catch(e) { return _; }
        });
        /* $...$ inline math */
        html = html.replace(/\$([^\n$]+?)\$/g, (_, expr) => {
            try {
                return katex.renderToString(expr.trim(), { displayMode: false, throwOnError: false });
            } catch(e) { return _; }
        });

        if (html !== _escapeForMath(raw)) {
            el.innerHTML = html;
            el.dataset.mathRendered = 'true';
        }
    });
};

function _escapeForMath(str) {
    return str
        .replace(/&/g,'&amp;')
        .replace(/</g,'&lt;')
        .replace(/>/g,'&gt;');
}

/* Patch renderFormulas to auto-render math after each render */
(function patchFormulaMath() {
    function _try() {
        if (typeof window.renderFormulas === 'function') {
            const _orig = window.renderFormulas;
            window._origRenderFormulas = _orig;
            window.renderFormulas = function(...args) {
                _orig(...args);
                setTimeout(window.renderMathInFormulas, 50);
            };
        } else {
            setTimeout(_try, 200);
        }
    }
    _try();
})();


/* ================================================================
   8. MOBILE NAV — add missing tabs + active state improvements
   ================================================================ */
(function patchMobileNav() {
    const style = document.createElement('style');
    style.textContent = `
        /* Mobile nav height custom property */
        :root { --mob-nav-h: 74px; }

        /* Improved mobile nav */
        #mobile-nav {
            padding-bottom: max(env(safe-area-inset-bottom), 6px) !important;
        }
        .mob-nav-btn.active {
            color: var(--accent) !important;
        }
        .mob-nav-btn.active i {
            filter: drop-shadow(0 0 5px var(--accent)) !important;
        }

        /* Drawer layout — 2 column proper grid */
        #mob-more-drawer.open {
            display: flex !important;
            flex-direction: column !important;
            gap: 12px !important;
        }
        .mbd-label {
            font-size: .6rem;
            font-weight: 800;
            letter-spacing: .1em;
            text-transform: uppercase;
            color: var(--text-muted);
            padding: 0 2px;
        }
        .mbd-featured {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 8px;
        }
        .mbd-feat {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 7px;
            padding: 16px 10px;
            border-radius: 16px;
            background: color-mix(in srgb, var(--c) 12%, transparent);
            border: 1px solid color-mix(in srgb, var(--c) 25%, transparent);
            color: var(--c);
            cursor: pointer;
            transition: all .15s;
        }
        .mbd-feat:hover, .mbd-feat.active {
            background: color-mix(in srgb, var(--c) 22%, transparent);
        }
        .mbd-feat-icon {
            width: 40px; height: 40px;
            border-radius: 12px;
            background: color-mix(in srgb, var(--c) 18%, transparent);
            display: flex; align-items: center; justify-content: center;
            font-size: 1.1rem;
        }
        .mbd-feat-name {
            font-size: .72rem;
            font-weight: 700;
        }
        .mbd-tools {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 8px;
        }
        .mbd-tool {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 5px;
            padding: 12px 8px;
            border-radius: 12px;
            background: color-mix(in srgb, var(--c, #6b7280) 10%, transparent);
            border: 1px solid color-mix(in srgb, var(--c, #6b7280) 20%, transparent);
            color: color-mix(in srgb, var(--c, var(--text-muted)) 90%, var(--text-muted));
            cursor: pointer;
            transition: all .15s;
            font-size: .65rem;
            font-weight: 700;
        }
        .mbd-tool.active {
            background: color-mix(in srgb, var(--c) 20%, transparent);
        }
        .mbd-tool-icon { font-size: 1.1rem; }
        .mbd-tool-name { font-size: .65rem; font-weight: 700; }
        .mbd-divider { height: 1px; background: rgba(255,255,255,.07); }
        .mbd-account {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 8px;
        }
        .mbd-account-btn {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 5px;
            padding: 12px 8px;
            border-radius: 12px;
            background: var(--glass-panel);
            border: 1px solid rgba(255,255,255,.07);
            color: var(--text-muted);
            cursor: pointer;
            font-size: .65rem;
            font-weight: 700;
            transition: all .15s;
        }
        .mbd-acct-icon {
            width: 32px; height: 32px;
            border-radius: 10px;
            background: color-mix(in srgb, var(--c) 15%, transparent);
            color: var(--c);
            display: flex; align-items: center; justify-content: center;
            font-size: .9rem;
        }
        .mbd-acct-logout { color: #f87171 !important; }
        .mbd-acct-logout:hover { background: rgba(239,68,68,.1) !important; }

        /* Backdrop */
        #mob-drawer-backdrop {
            display: none;
            background: rgba(0,0,0,.5);
            backdrop-filter: blur(4px);
        }
        #mob-drawer-backdrop.open {
            display: block !important;
        }

        /* Active indicator on More button */
        #mob-btn-more.open i {
            transform: rotate(45deg);
        }
        #mob-btn-more i { transition: transform .2s; }
    `;
    document.head.appendChild(style);
})();

/* ================================================================
   9. CONSISTENT TAB TITLES (music, formulas, forum)
   ================================================================ */
(function patchTabTitles() {
    const style = document.createElement('style');
    style.textContent = `
        /* Unify all tab headers */
        .music-page-header h1,
        .formula-topbar h1,
        .forum-topbar h1 {
            font-size: 1.8rem !important;
            font-weight: 300 !important;
            letter-spacing: -.03em !important;
        }
        .music-page-header h1 span,
        .formula-topbar h1 span,
        .forum-topbar h1 span {
            color: var(--accent) !important;
        }

        /* Music section label spacing */
        .music-section-label {
            margin-top: 6px !important;
        }
    `;
    document.head.appendChild(style);
})();

/* ================================================================
   10. FORMULA TAB — subject bar matches formula pill style
   ================================================================ */
(function patchFormulaSubjects() {
    /* Ensure "Wiskunde" label is also used when in NL */
    const saved = localStorage.getItem('os_lang');
    if (saved !== 'nl') return;
    setTimeout(() => {
        document.querySelectorAll('#formula-subject-bar .formula-pill').forEach(pill => {
            const map = {
                'Mathematics': 'Wiskunde',
                'Physics':     'Fysica',
                'Chemistry':   'Scheikunde',
                'Biology':     'Biologie',
                'History':     'Geschiedenis',
                'Geography':   'Aardrijkskunde',
                'English':     'Engels',
                'Dutch':       'Nederlands',
                'Science':     'Wetenschappen',
            };
            const text = pill.textContent.trim();
            if (map[text]) pill.textContent = map[text];
        });
    }, 500);
})();

/* ================================================================
   11. AUTO-SAVE: ENTER on reply textarea (Ctrl+Enter already in grades-forum-core.js,
       but also patch the enter key on bare-inputs that have pending saves)
   ================================================================ */
(function patchBareInputs() {
    /* Make sure grade subject-name saves on Enter */
    document.addEventListener('keydown', e => {
        if (e.key !== 'Enter') return;
        const target = e.target;
        /* Subject input in grades modal */
        if (target.id === 'subject-name') {
            e.preventDefault();
            if (typeof window.saveSubject === 'function') window.saveSubject();
        }
        /* Note group */
        if (target.id === 'note-group-name') {
            e.preventDefault();
            if (typeof window.saveNoteGroup === 'function') window.saveNoteGroup();
        }
    });
})();

/* ================================================================
   12. FORMULA MODAL: ensure subject field suggests known subjects
   ================================================================ */
(function patchFormulaSubjectAutocomplete() {
    function _addDatalist() {
        const inp = document.getElementById('formula-modal-subject');
        if (!inp || inp.getAttribute('list')) return;
        const listId = 'formula-subject-list';
        let dl = document.getElementById(listId);
        if (!dl) {
            dl = document.createElement('datalist');
            dl.id = listId;
            document.body.appendChild(dl);
        }
        inp.setAttribute('list', listId);

        function _populate() {
            const subjects = JSON.parse(localStorage.getItem('os_subjects') || '[]');
            const existing = JSON.parse(localStorage.getItem('os_formulas') || '[]')
                .map(f => f.subject).filter(Boolean);
            const all = [...new Set([...subjects.map(s=>s.name), ...existing])];
            dl.innerHTML = all.map(s => `<option value="${s}">`).join('');
        }

        inp.addEventListener('focus', _populate);
        _populate();
    }

    const obs = new MutationObserver(() => {
        const modal = document.getElementById('modal-formula');
        if (modal && !modal.classList.contains('hidden')) _addDatalist();
    });
    obs.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['class'] });
})();

/* ================================================================
   END grades-forum-core.js
   ================================================================ */

})();

(() => {
/* ================================================================
   grades-forum-core.js — Forum subject filter (UPDATED)

   Fixes applied in this version:
   - ALL Dutch text replaced with English
   - Client-side subject filter (no composite Firestore index needed)
   - forumOpenPost / forumOpenNew properly exposed on window
   - "Anoniem" → "Anonymous", time strings in English
   - forum_new-subject select uses English labels

   Add AFTER grades-forum-core.js in index.html:
   <script type="module" src="grades-forum-core.js"></script>
   ================================================================ */




let _auth = null, _db = null;
(function _init() {
    const apps = getApps();
    if (!apps.length) { setTimeout(_init, 150); return; }
    _auth = getAuth(apps[0]);
    _db   = getFirestore(apps[0]);
    onAuthStateChanged(_auth, u => { if (u) _uid = u.uid; });
})();

let _uid           = null;
let _allPosts      = [];
let _unsubAll      = null;
let _activeSubject = 'all';
let _activeSort    = 'new';



/* ── Time-ago helper (English) ── */
function _timeAgo(ts) {
    if (!ts) return '';
    const d   = ts.toDate ? ts.toDate() : new Date(ts);
    const sec = Math.floor((Date.now() - d) / 1000);
    if (sec < 60)    return `${sec}s ago`;
    if (sec < 3600)  return `${Math.floor(sec / 60)}m ago`;
    if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function esc(s) {
    const d = document.createElement('div');
    d.textContent = s || '';
    return d.innerHTML;
}

/* Build a post-card excerpt: strips image/PDF markers from text
   and shows a small thumbnail when the post contains an image. */
function _excerptHtml(body) {
    if (!body) return '<p class="fpc-excerpt"></p>';
    var lines    = body.split('\n');
    var firstImg = null;
    var textParts = [];
    var i = 0;
    while (i < lines.length) {
        var line = lines[i];
        if (line.startsWith('[Image: ') && i + 1 < lines.length && lines[i + 1].startsWith('data:image')) {
            if (!firstImg) firstImg = lines[i + 1];
            i += 2;
        } else if (line.startsWith('data:image')) {
            if (!firstImg) firstImg = line;
            i++;
        } else if (line.startsWith('[PDF: ')) {
            i++;
        } else {
            var t = line.trim();
            if (t) textParts.push(t);
            i++;
        }
    }
    var text = textParts.join(' ');
    var html = '';
    if (firstImg) {
        html += '<img src="' + firstImg + '" class="fpc-thumb" alt="">';
    }
    if (text) {
        var short = text.length > 110 ? text.slice(0, 110) + '\u2026' : text;
        html += '<span>' + esc(short) + '</span>';
    }
    if (!html) return '<p class="fpc-excerpt"></p>';
    return '<p class="fpc-excerpt' + (firstImg ? ' fpc-excerpt--media' : '') + '">' + html + '</p>';
}

/* ── Subject definitions (English) ── */
const SUBJECTS = [
    { id:'all',     label:'All',     icon:'fa-border-all',      color:'#6b7280' },
    { id:'math',    label:'Math',    icon:'fa-square-root-alt', color:'#3b82f6' },
    { id:'science', label:'Science', icon:'fa-flask',           color:'#22c55e' },
    { id:'english', label:'English', icon:'fa-book-open',       color:'#f59e0b' },
    { id:'history', label:'History', icon:'fa-landmark',        color:'#8b5cf6' },
    { id:'it',      label:'IT & CS', icon:'fa-code',            color:'#06b6d4' },
    { id:'other',   label:'Other',   icon:'fa-circle-question', color:'#ec4899' },
];
function subMeta(id) { return SUBJECTS.find(s => s.id === id) || SUBJECTS[6]; }

/* ── Start live listener — fetches ALL posts, no compound query ── */
function _startListener() {
    if (_unsubAll) { _unsubAll(); _unsubAll = null; }
    const q = query(
        collection(_db, 'forum_posts'),
        orderBy('createdAt', 'desc'),
        limit(100)
    );
    _unsubAll = onSnapshot(q, snap => {
        _allPosts = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        _render();
    }, err => {
        console.warn('[forum_fix] snapshot error:', err);
    });
}

/* ── Client-side filter + sort ── */
function _getFiltered() {
    let posts = [..._allPosts];
    if (_activeSubject !== 'all') {
        posts = posts.filter(p => p.subject === _activeSubject);
    }
    if (_activeSort === 'top') {
        posts.sort((a, b) => (b.upvoteCount || 0) - (a.upvoteCount || 0));
    } else if (_activeSort === 'unsolved') {
        posts = posts.filter(p => !p.solved);
    }
    return posts;
}

/* ── Render post list ── */
function _render() {
    const list = document.getElementById('forum-post-list');
    if (!list) return;
    const posts = _getFiltered();

    if (posts.length === 0) {
        list.innerHTML = `
            <div class="forum-empty">
                <i class="fa-solid fa-comments"></i>
                <p>${_activeSubject !== 'all'
                    ? 'No posts in this subject yet.'
                    : 'No posts yet — be the first one!'}</p>
            </div>`;
        return;
    }

    list.innerHTML = posts.map(p => {
        const sub   = subMeta(p.subject);
        const voted = Array.isArray(p.upvotes) && _uid && p.upvotes.includes(_uid);
        const isOwn = p.uid === _uid;
        return `
        <div class="forum-post-card ${p.solved ? 'solved' : ''}"
             onclick="forumOpenPost('${p.id}')">
            <div class="fpc-left">
                <button class="fpc-vote ${voted ? 'voted' : ''}"
                        onclick="event.stopPropagation();forumVote('${p.id}',${voted})">
                    <i class="fa-solid fa-arrow-up"></i>
                    <span>${p.upvoteCount || 0}</span>
                </button>
                <div class="fpc-replies-count">
                    <i class="fa-regular fa-comment"></i>
                    <span>${p.replyCount || 0}</span>
                </div>
            </div>
            <div class="fpc-body">
                <div class="fpc-meta">
                    <span class="fpc-subject-tag" style="background:${sub.color}22;color:${sub.color}">
                        <i class="fa-solid ${sub.icon}"></i> ${esc(sub.label)}
                    </span>
                    ${p.solved ? '<span class="fpc-solved-badge"><i class="fa-solid fa-circle-check"></i> Solved</span>' : ''}
                </div>
                <h3 class="fpc-title">${esc(p.title)}</h3>
                ${_excerptHtml(p.body)}
                <div class="fpc-footer">
                    <div class="forum-avatar" style="background:${sub.color}">
                        ${esc((p.displayName || '?').slice(0, 1).toUpperCase())}
                    </div>
                    <span class="fpc-author">${esc(p.displayName || 'Anonymous')}</span>
                    <span class="fpc-dot">·</span>
                    <span class="fpc-time">${_timeAgo(p.createdAt)}</span>
                    ${isOwn ? `<button class="fpc-delete"
                        onclick="event.stopPropagation();forumDeletePost('${p.id}')"
                        title="Delete">
                        <i class="fa-solid fa-trash"></i>
                    </button>` : ''}
                </div>
            </div>
        </div>`;
    }).join('');
}

/* ── Render subject filter bar ── */
function _renderSubjectBar() {
    const bar = document.getElementById('forum-subject-bar');
    if (!bar) return;
    bar.innerHTML = SUBJECTS.map(s => `
        <button class="forum-subject-pill ${_activeSubject === s.id ? 'active' : ''}"
                style="--sc:${s.color}"
                data-subject="${s.id}"
                onclick="forumFixSetSubject('${s.id}')">
            <i class="fa-solid ${s.icon}"></i> ${esc(s.label)}
        </button>`).join('');
}

/* ── Public API (overrides grades-forum-core.js) ── */
window.forumFixSetSubject = function(sub) {
    _activeSubject = sub;
    _renderSubjectBar();
    _render();
};

window.forumSetSubject = window.forumFixSetSubject;

window.forumSetSort = function(sort) {
    _activeSort = sort;
    document.querySelectorAll('.forum-sort-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.sort === sort);
    });
    _render();
};

/* ── Override forumInit to use our listener ── */
window.forumInit = function() {
    _renderSubjectBar();
    _startListener();
    const fab = document.getElementById('forum-fab');
    if (fab) fab.classList.remove('hidden');
};

/* ── Also translate the new-post subject dropdown ── */
function _translateForumSelect() {
    const sel = document.getElementById('forum-new-subject');
    if (!sel) return;
    const map = {
        'Maths': 'Math', 'Wiskunde': 'Math',
        'Sciences': 'Science', 'Wetenschappen': 'Science',
        'Engels': 'English', 'Geschiedenis': 'History',
        'IT & CS': 'IT & CS', 'Overig': 'Other',
    };
    sel.querySelectorAll('option').forEach(opt => {
        if (map[opt.textContent]) opt.textContent = map[opt.textContent];
    });
}

(function _waitTab() {
    if (typeof window.switchTab === 'function' && !window.switchTab._sos_stub) {
        const _orig = window.switchTab;
        window.switchTab = function(name) {
            _orig(name);
            const fab = document.getElementById('forum-fab');
            if (name === 'forum') {
                setTimeout(window.forumInit, 50);
                setTimeout(_translateForumSelect, 80);
                if (fab) fab.classList.remove('hidden');
            } else {
                if (fab) fab.classList.add('hidden');
                if (_unsubAll) { _unsubAll(); _unsubAll = null; }
            }
        };
    } else {
        setTimeout(_waitTab, 100);
    }
})();

/* Translate on load */
setTimeout(_translateForumSelect, 500);


})();

(() => {
/* ================================================================
   StudentOS — grades-forum-core.js  (lean rewrite — zero body observers)

   Strategy: hook into existing functions (renderGrades, renderFormulas,
   openModal, switchTab) instead of MutationObservers on document.body.
   ================================================================ */




let _auth = null, _db = null;
let _uid = null, _uname = '';
(function _init() {
    const apps = getApps();
    if (!apps.length) { setTimeout(_init, 150); return; }
    _auth = getAuth(apps[0]);
    _db   = getFirestore(apps[0]);
    onAuthStateChanged(_auth, u => {
    if (!u) return;
    _uid   = u.uid;
    _uname = u.displayName || u.email?.split('@')[0] || 'Student';
});

/* ════════════════════════════════════════════════════════════════
   1. KATEX — load once, hook into renderFormulas + openModal
   ════════════════════════════════════════════════════════════════ */
(function fixKaTeX() {
    let _loaded = false;
    const _queue = [];

    function _load(cb) {
        if (_loaded && window.katex) { cb(); return; }
        if (window.katex && window.renderMathInElement) { _loaded = true; cb(); return; }
        _queue.push(cb);
        if (document.getElementById('katex-js')) return; // already loading

        const link = Object.assign(document.createElement('link'), {
            id:'katex-css', rel:'stylesheet',
            href:'https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.css'
        });
        document.head.appendChild(link);

        const s = Object.assign(document.createElement('script'), {
            id:'katex-js',
            src:'https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.js'
        });
        s.onload = () => {
            const s2 = Object.assign(document.createElement('script'), {
                src:'https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/contrib/auto-render.min.js'
            });
            s2.onload = () => {
                _loaded = true;
                _queue.splice(0).forEach(f => f());
            };
            document.head.appendChild(s2);
        };
        document.head.appendChild(s);
    }

    const DELIMS = [
        {left:'$$',right:'$$',display:true},
        {left:'$', right:'$', display:false},
        {left:'\\(',right:'\\)',display:false},
        {left:'\\[',right:'\\]',display:true},
    ];

    function _renderEl(el) {
        if (el.dataset.kr) return;
        const raw = el.getAttribute('data-raw') || el.textContent.trim();
        if (!raw) return;
        el.setAttribute('data-raw', raw);
        try {
            if (window.renderMathInElement) {
                el.textContent = raw;
                window.renderMathInElement(el, {delimiters:DELIMS, throwOnError:false});
            } else {
                el.innerHTML = raw.split(/((?:\$\$[\s\S]+?\$\$)|(?:\$[^\n$]+?\$))/g).map(p => {
                    const dm = p.match(/^\$\$([\s\S]+)\$\$$/);
                    const im = p.match(/^\$([^$]+)\$$/);
                    if (dm) return window.katex.renderToString(dm[1].trim(),{displayMode:true, throwOnError:false});
                    if (im) return window.katex.renderToString(im[1].trim(),{displayMode:false,throwOnError:false});
                    return p.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
                }).join('');
            }
            el.dataset.kr = '1';
        } catch(e) { el.textContent = raw; }
    }

    function _renderAll() {
        ['.formula-body','.formula-formula','[data-formula]',
         '.formula-card code','.formula-card pre'].forEach(sel =>
            document.querySelectorAll(sel).forEach(_renderEl));
    }

    window.renderMathInFormulas = () => _load(_renderAll);

    /* Hook into renderFormulas (call after it runs) */
    function _patchRF() {
        if (typeof window.renderFormulas !== 'function') { setTimeout(_patchRF,200); return; }
        const _o = window.renderFormulas;
        window.renderFormulas = (...a) => {
            document.querySelectorAll('[data-kr]').forEach(el => el.removeAttribute('data-kr'));
            _o(...a);
            _load(_renderAll);
        };
        _load(_renderAll); // render whatever is currently shown
    }
    _patchRF();

    /* Hook into openModal for formula preview — no MutationObserver */
    function _patchOpenModal() {
        if (typeof window.openModal !== 'function') { setTimeout(_patchOpenModal,200); return; }
        const _o = window.openModal;
        window.openModal = function(id) {
            _o(id);
            if (id === 'modal-formula') setTimeout(_setupModalPreview, 30);
        };
    }
    _patchOpenModal();

    function _setupModalPreview() {
        const ta = document.getElementById('formula-modal-formula');
        if (!ta || ta.dataset.p3) return;
        ta.dataset.p3 = '1';
        // Remove any old preview divs from previous patch versions
        ['formula-math-preview','formula-math-preview-v2','katex-preview'].forEach(id =>
            document.getElementById(id)?.remove()
        );
        const prev = Object.assign(document.createElement('div'), {id:'katex-preview'});
        prev.style.cssText = 'padding:12px 16px;margin:8px 0 12px;background:rgba(59,130,246,.07);border:1px solid rgba(59,130,246,.22);border-radius:12px;min-height:44px;display:none;overflow-x:auto;';
        ta.after(prev);
        let _t;
        ta.addEventListener('input', function() {
            clearTimeout(_t);
            _t = setTimeout(() => {
                const raw = this.value.trim();
                if (!raw) { prev.style.display='none'; return; }
                _load(() => {
                    prev.style.display = 'block';
                    prev.innerHTML = '<span style="font-size:.58rem;color:var(--text-muted);display:block;margin-bottom:6px;text-transform:uppercase;letter-spacing:.1em;font-weight:800;">Preview</span>';
                    const d = document.createElement('div');
                    // Auto-wrap in $$ if user hasn't added delimiters themselves
                    const hasDelim = /\$|\\\(|\\\[/.test(raw);
                    d.setAttribute('data-raw', hasDelim ? raw : '$$' + raw + '$$');
                    prev.appendChild(d);
                    _renderEl(d);
                });
            }, 120);
        });
    }

function _patchST() {
        if (typeof window.switchTab !== 'function' || window.switchTab._sos_stub) { setTimeout(_patchST,200); return; }
        const _o = window.switchTab;
        window.switchTab = n => { _o(n); if (n==='formulas') _load(_renderAll); };
    }
    _patchST();
})();


/* ════════════════════════════════════════════════════════════════
   2. REAL-TIME COLLAB — cursor-preserving, 150ms write debounce
   ════════════════════════════════════════════════════════════════ */
(function realtimeCollab() {
    function _saveCursor(el) {
        const sel = window.getSelection();
        if (!sel||!sel.rangeCount) return null;
        const r = sel.getRangeAt(0).cloneRange();
        r.selectNodeContents(el);
        r.setEnd(sel.getRangeAt(0).endContainer, sel.getRangeAt(0).endOffset);
        return r.toString().length;
    }
    function _restoreCursor(el, offset) {
        if (offset===null) return;
        const sel = window.getSelection();
        if (!sel) return;
        const range = document.createRange();
        let rem = offset;
        function walk(n) {
            if (rem<0) return true;
            if (n.nodeType===3) {
                if (n.length>=rem){range.setStart(n,rem);range.setEnd(n,rem);rem=-1;return true;}
                rem-=n.length; return false;
            }
            for (const c of n.childNodes) if(walk(c)) return true;
            return false;
        }
        try { if(!walk(el)) range.selectNodeContents(el); sel.removeAllRanges(); sel.addRange(range); }
        catch(e) {}
    }

    /* Fast write — patches saveNote once */
    function _patchWrite() {
        if (typeof window.saveNote!=='function'||window._p3WritePatched) { setTimeout(_patchWrite,200); return; }
        window._p3WritePatched = true;
        const _o = window.saveNote;
        let _wt;
        window.saveNote = function() {
            _o.apply(this,arguments);
            const id = window._collabId;
            if (!id||!_uid) return;
            window._p3Writing = true;
            clearTimeout(_wt);
            _wt = setTimeout(async()=>{
                try {
                    await setDoc(doc(_db,'shared_notes',id),{
                        title:document.getElementById('note-title')?.value||'',
                        body: document.getElementById('note-editor')?.innerHTML||'',
                        updatedAt:serverTimestamp(), updatedBy:_uname,
                    },{merge:true});
                } catch(e){console.warn('[p3]write',e);}
                setTimeout(()=>{window._p3Writing=false;},250);
            },150);
        };
    }
    _patchWrite();

    /* Start listener when collab becomes active */
    let _listeningTo = null;
    function _checkCollab() {
        const id = window._collabId;
        if (id && id!==_listeningTo) {
            _listeningTo = id;
            _startListener(id);
        }
    }
    // Check every second (cheap — just compares two strings)
    setInterval(_checkCollab, 1000);

    function _startListener(shareId) {
        let _prevBody='', _prevTitle='';
        onSnapshot(doc(_db,'shared_notes',shareId), snap => {
            if (!snap.exists()||window._p3Writing) return;
            const d = snap.data();
            const editor  = document.getElementById('note-editor');
            const titleEl = document.getElementById('note-title');
            const focused = document.activeElement===editor;

            if (editor && d.body!==undefined && d.body!==_prevBody && d.body!==editor.innerHTML) {
                _prevBody = d.body;
                const offset = focused ? _saveCursor(editor) : null;
                const scroll = editor.scrollTop;
                editor.innerHTML = d.body;
                editor.scrollTop = scroll;
                if (focused&&offset!==null) _restoreCursor(editor,offset);
            }
            if (titleEl && d.title!==undefined && d.title!==_prevTitle && document.activeElement!==titleEl) {
                _prevTitle=d.title; titleEl.value=d.title;
            }
            if (d.updatedBy && d.updatedBy!==_uname) _showTyping(d.updatedBy);
            _renderAvatars(d.activeUsers||[]);
        });
    }

    let _tt;
    function _showTyping(name) {
        let el = document.getElementById('p3-typing');
        if (!el) {
            el = Object.assign(document.createElement('div'),{id:'p3-typing'});
            el.style.cssText='position:fixed;bottom:88px;left:50%;transform:translateX(-50%);background:var(--glass-panel);border:var(--glass-border);border-radius:20px;padding:5px 14px;font-size:.7rem;color:var(--text-muted);z-index:55;pointer-events:none;backdrop-filter:blur(8px);transition:opacity .3s;';
            document.body.appendChild(el);
        }
        el.textContent=`${name} is typing…`; el.style.opacity='1';
        clearTimeout(_tt); _tt=setTimeout(()=>{el.style.opacity='0';},2200);
    }

    function _renderAvatars(users) {
        let bar = document.getElementById('collab-users-bar');
        if (!bar) {
            bar=Object.assign(document.createElement('div'),{id:'collab-users-bar'});
            bar.style.cssText='position:fixed;bottom:24px;right:24px;z-index:60;display:flex;flex-direction:row-reverse;pointer-events:none;';
            document.body.appendChild(bar);
        }
        bar.innerHTML = users.slice(0,6).map((u,i)=>{
            const h=(u.charCodeAt(0)*53)%360;
            return `<div title="${u}" style="width:30px;height:30px;border-radius:50%;background:hsl(${h},55%,48%);border:2px solid var(--bg-color);display:flex;align-items:center;justify-content:center;font-size:.65rem;font-weight:800;color:#fff;margin-left:${i>0?'-8px':'0'};box-shadow:0 2px 8px rgba(0,0,0,.3);">${u[0].toUpperCase()}</div>`;
        }).join('');
    }
})();


/* ════════════════════════════════════════════════════════════════
   3. NOTES — save chip + Ctrl+S
   ════════════════════════════════════════════════════════════════ */
(function saveChip() {
    /* Inject chip once when notes tab opens */
    function _inject() {
        if (document.getElementById('p3-chip')) return;
        const right = document.querySelector('#note-toolbar .ml-auto');
        if (!right) return;
        const chip = Object.assign(document.createElement('div'),{id:'p3-chip'});
        chip.style.cssText='font-size:.6rem;font-weight:700;color:var(--text-muted);display:flex;align-items:center;gap:4px;padding:3px 8px;border-radius:20px;background:transparent;transition:color .25s,background .25s,opacity .3s;opacity:0;white-space:nowrap;user-select:none;';
        chip.innerHTML='<i class="fa-solid fa-check" style="font-size:.55rem"></i> Saved';
        right.insertBefore(chip, right.querySelector('#note-stats')||right.firstChild);
    }

    let _ft;
    window._p3ShowSaved = () => {
        const c=document.getElementById('p3-chip'); if(!c) return;
        clearTimeout(_ft);
        c.innerHTML='<i class="fa-solid fa-check" style="font-size:.55rem"></i> Saved';
        c.style.color='#22c55e'; c.style.background='rgba(34,197,94,.1)'; c.style.opacity='1';
        _ft=setTimeout(()=>{c.style.opacity='0';c.style.background='transparent';},1800);
    };

    function _patchSave() {
        if (typeof window.saveNote!=='function'||window._p3ChipPatched){setTimeout(_patchSave,200);return;}
        window._p3ChipPatched=true;
        const _o=window.saveNote;
        window.saveNote=function(){_o.apply(this,arguments);setTimeout(window._p3ShowSaved,120);};
    }
    _patchSave();

    document.addEventListener('keydown', e => {
        if (!(e.ctrlKey||e.metaKey)||e.key!=='s') return;
        if (!document.getElementById('view-notes')?.classList.contains('hidden')) {
            e.preventDefault(); window.saveNote?.(); window._p3ShowSaved?.();
        }
    });

function _patchST() {
        if (typeof window.switchTab!=='function'||window.switchTab._sos_stub){setTimeout(_patchST,200);return;}
        const _o=window.switchTab;
        window.switchTab=function(n){_o(n); if(n==='notes') setTimeout(_inject,100);};
    }
    _patchST();
    setTimeout(_inject, 500);
})();


/* ════════════════════════════════════════════════════════════════
   4. NOTES SIDEBAR SEARCH — injected once via switchTab hook
   ════════════════════════════════════════════════════════════════ */



/* ════════════════════════════════════════════════════════════════
   5. STYLE POLISH
   ════════════════════════════════════════════════════════════════ */
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
    .fade-in{animation:p3fi .18s ease-out forwards!important;}
    @keyframes p3fi{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}
    #main-scroll::-webkit-scrollbar,#note-editor::-webkit-scrollbar,
    #notes-sidebar::-webkit-scrollbar,#forum-post-list::-webkit-scrollbar{width:4px;}
    #main-scroll::-webkit-scrollbar-track,#note-editor::-webkit-scrollbar-track{background:transparent;}
    #main-scroll::-webkit-scrollbar-thumb,#note-editor::-webkit-scrollbar-thumb,
    #notes-sidebar::-webkit-scrollbar-thumb,#forum-post-list::-webkit-scrollbar-thumb
        {background:rgba(255,255,255,.1);border-radius:4px;}
    #flashcard-inner{transition-duration:.32s!important;}
    .modal-panel{border-radius:24px!important;}
    #p3-typing{transition:opacity .35s;}
    .notes-layout{transition:grid-template-columns .25s ease;}
    .notes-layout.sidebar-hidden #notes-left-panel{opacity:0;pointer-events:none;overflow:hidden;}
    #notes-left-panel{transition:opacity .2s ease;}
`}));


/* ════════════════════════════════════════════════════════════════
   6. AUTO-RESIZE TEXTAREAS — attach once at load, no observer
   ════════════════════════════════════════════════════════════════ */
function _setupResize(id) {
    const el = document.getElementById(id);
    if (!el||el.dataset.ar) return;
    el.dataset.ar='1';
    el.addEventListener('input',()=>{el.style.height='auto';el.style.height=Math.min(el.scrollHeight,320)+'px';});
}
// Run at load for static elements
setTimeout(()=>['forum-reply-input','forum-new-body','formula-modal-note','widget-forum-q'].forEach(_setupResize),400);
// Run when formula modal opens (for formula-modal-note which may not exist yet)
function _patchOpenModalResize(){
    if(typeof window.openModal!=='function'){setTimeout(_patchOpenModalResize,200);return;}
    const _o=window.openModal;
    window.openModal=function(id){
        _o(id);
        if(id==='modal-formula') setTimeout(()=>_setupResize('formula-modal-note'),50);
    };
}
_patchOpenModalResize();


/* ════════════════════════════════════════════════════════════════
   7. GRADE SUBJECT EDIT — hook into renderGrades, no observer
   ════════════════════════════════════════════════════════════════ */
(function gradeEdit(){
    function _getSubs(){
        if(typeof window.DB!=='undefined') return window.DB.get('os_subjects',[]);
        try{return JSON.parse(localStorage.getItem('os_subjects')||'[]');}catch(e){return[];}
    }
    function _setSubs(arr){
        if(typeof window.DB!=='undefined') window.DB.set('os_subjects',arr);
        else localStorage.setItem('os_subjects',JSON.stringify(arr));
    }
    function _inject(){
        const c=document.getElementById('subjects-container'); if(!c) return;
        const subs=_getSubs();
        Array.from(c.children).forEach((card,i)=>{
            if(card.querySelector('.p3-eb')) return;
            const sub=subs[i]; if(!sub) return;
            card.style.position='relative';
            const btn=document.createElement('button');
            btn.className='p3-eb';
            btn.innerHTML='<i class="fa-solid fa-pencil"></i>';
            btn.title='Edit subject';
            btn.style.cssText='position:absolute;top:10px;right:10px;background:transparent;border:none;cursor:pointer;color:var(--text-muted);font-size:.7rem;padding:5px 7px;border-radius:7px;opacity:0;z-index:2;transition:opacity .15s,color .15s,background .15s;';
            btn.onmouseenter=()=>{btn.style.color='var(--accent)';btn.style.background='rgba(59,130,246,.12)';};
            btn.onmouseleave=()=>{btn.style.color='var(--text-muted)';btn.style.background='transparent';};
            card.onmouseenter=()=>btn.style.opacity='1';
            card.onmouseleave=()=>btn.style.opacity='0';
            btn.onclick=e=>{e.stopPropagation();_edit(sub);};
            card.appendChild(btn);
        });
    }
    function _edit(sub){
        document.getElementById('p3-sm')?.remove();
        const m=document.createElement('div');
        m.id='p3-sm';
        m.style.cssText='position:fixed;inset:0;z-index:210;background:rgba(0,0,0,.6);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;';
        m.innerHTML=`<div style="background:var(--bg-color);border:1px solid rgba(255,255,255,.1);border-radius:22px;padding:28px 26px;width:320px;box-shadow:0 12px 48px rgba(0,0,0,.5);animation:p3fi .15s;"><h3 style="font-size:.95rem;font-weight:700;margin-bottom:18px;"><i class="fa-solid fa-pencil" style="color:var(--accent);margin-right:6px;"></i>Edit Subject</h3><label style="font-size:.6rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted);display:block;margin-bottom:5px;">Name</label><input id="p3-sn" value="${sub.name}" style="width:100%;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:10px;padding:10px 13px;color:var(--text-main);font-size:.88rem;outline:none;box-sizing:border-box;margin-bottom:18px;font-family:inherit;transition:border-color .15s;" onfocus="this.style.borderColor='var(--accent)'" onblur="this.style.borderColor='rgba(255,255,255,.1)'" onkeydown="if(event.key==='Enter')document.getElementById('p3-ss').click()"><div style="display:flex;gap:8px;justify-content:flex-end;"><button id="p3-sc" style="padding:8px 16px;border-radius:10px;background:transparent;border:1px solid rgba(255,255,255,.1);color:var(--text-muted);font-size:.78rem;font-weight:600;cursor:pointer;">Cancel</button><button id="p3-ss" style="padding:8px 18px;border-radius:10px;background:var(--accent);color:#fff;font-size:.78rem;font-weight:700;border:none;cursor:pointer;">Save</button></div></div>`;
        document.body.appendChild(m);
        m.querySelector('#p3-sn').select();
        m.querySelector('#p3-sc').onclick=()=>m.remove();
        m.onclick=e=>{if(e.target===m)m.remove();};
        m.querySelector('#p3-ss').onclick=()=>{
            const name=m.querySelector('#p3-sn').value.trim(); if(!name) return;
            _setSubs(_getSubs().map(x=>x.id===sub.id?{...x,name}:x));
            m.remove(); window.renderGrades?.(); window.updateDashWidgets?.();
        };
    }
    /* Hook into renderGrades instead of MutationObserver */
    function _patchRG(){
        if(typeof window.renderGrades!=='function'){setTimeout(_patchRG,200);return;}
        const _o=window.renderGrades;
        window.renderGrades=function(){_o.apply(this,arguments);setTimeout(_inject,30);};
        setTimeout(_inject,600);
    }
    _patchRG();
})();


/* ════════════════════════════════════════════════════════════════
   8. FORMULA COPY — hook into renderFormulas, no observer
   ════════════════════════════════════════════════════════════════ */
(function formulaCopy(){
    function _inject(){
        document.querySelectorAll('#formula-list [class*="formula-card"]').forEach(card=>{
            if(card.querySelector('.p3-copy')) return;
            card.style.position='relative';
            const btn=document.createElement('button');
            btn.className='p3-copy';
            btn.innerHTML='<i class="fa-regular fa-copy"></i>';
            btn.title='Kopiëren';
            btn.style.cssText='position:absolute;top:10px;right:10px;background:transparent;border:none;cursor:pointer;color:var(--text-muted);font-size:.7rem;padding:5px 7px;border-radius:7px;opacity:0;z-index:2;transition:opacity .15s,color .15s;';
            btn.onmouseenter=()=>btn.style.color='var(--accent)';
            btn.onmouseleave=()=>btn.style.color='var(--text-muted)';
            card.onmouseenter=()=>btn.style.opacity='1';
            card.onmouseleave=()=>btn.style.opacity='0';
            btn.onclick=e=>{
                e.stopPropagation();
                const el=card.querySelector('[data-raw],[class*="formula-body"],code,pre');
                navigator.clipboard.writeText(el?.getAttribute('data-raw')||el?.textContent||'').then(()=>{
                    btn.innerHTML='<i class="fa-solid fa-check"></i>'; btn.style.color='#22c55e';
                    setTimeout(()=>{btn.innerHTML='<i class="fa-regular fa-copy"></i>';btn.style.color='var(--text-muted)';},1600);
                });
            };
            card.appendChild(btn);
        });
    }
    /* Already hooked into renderFormulas above — just call inject after render */
    function _patchRF(){
        if(typeof window.renderFormulas!=='function'){setTimeout(_patchRF,200);return;}
        const _o=window.renderFormulas;
        window.renderFormulas=function(...a){_o(...a);setTimeout(_inject,80);};
    }
    _patchRF();
})();


/* ════════════════════════════════════════════════════════════════
   9. FOCUS TIMER TAB TITLE
   ════════════════════════════════════════════════════════════════ */
(function timerTitle(){
    const orig=document.title; let iv;
    function _p(){
        if(typeof window.toggleTimer!=='function'){setTimeout(_p,300);return;}
        const _o=window.toggleTimer;
        window.toggleTimer=function(){
            _o();
            clearInterval(iv);
            if(document.getElementById('icon-play')?.classList.contains('fa-pause')){
                iv=setInterval(()=>{
                    const t=document.getElementById('timer-display')?.textContent?.trim();
                    const l=document.getElementById('timer-label')?.textContent?.replace(/\s+/g,' ').trim().slice(0,14)||'Focus';
                    if(t) document.title=`${t} — ${l} | StudentOS`;
                },1000);
            } else { clearInterval(iv); document.title=orig; }
        };
    }
    _p();
})();


/* ════════════════════════════════════════════════════════════════
   10. MISC QoL
   ════════════════════════════════════════════════════════════════ */
// Escape closes dropdowns
document.addEventListener('keydown',e=>{
    if(e.key!=='Escape') return;
    document.querySelectorAll('.tbar-dropdown-menu').forEach(m=>m.style.display='none');
    document.getElementById('collab-panel')?.remove();
    document.getElementById('p3-sm')?.remove();
    window._mathKbClose?.();
});

// Ctrl+\ toggle sidebar
document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key==='\\'){
        e.preventDefault(); window.toggleNotesSidebar?.();
    }
});

// Task checkbox animation
document.addEventListener('change',e=>{
    const cb=e.target.closest('input[type="checkbox"]'); if(!cb) return;
    const row=cb.closest('li,[class*="task-item"]'); if(!row) return;
    row.style.transition='opacity .3s';
    row.style.opacity=cb.checked?'.38':'1';
});

// Word count on paste/cut
const _ed=document.getElementById('note-editor');
if(_ed) ['paste','cut'].forEach(ev=>_ed.addEventListener(ev,()=>setTimeout(()=>window.updateNoteCount?.(),15)));

// Global toast helper
window._toast=(msg,isErr=false)=>{
    const t=document.getElementById('sos-toast'); if(!t) return;
    t.textContent=msg; t.style.background=isErr?'#ef4444':'';
    t.classList.add('show');
    setTimeout(()=>{t.classList.remove('show');t.style.background='';},2200);
};

// Ctrl+F in formulas → focus search
document.addEventListener('keydown',e=>{
    if(!(e.ctrlKey||e.metaKey)||e.key!=='f') return;
    const view=document.getElementById('view-formulas');
    if(!view||view.classList.contains('hidden')) return;
    e.preventDefault();
    view.querySelector('input[type="text"]')?.focus();
});


})();
})();

(() => {
/* ================================================================
   StudentOS — grades-forum-core.js  (final, clean)

   Fixes & features:
   1.  Math symbol picker — formula modal ONLY, not notes
   2.  Task date — remove calendar emoji, use a styled pill
   3.  Notes: add "Move to group" option on each note item
   4.  CSS fixes — search icon centered, colour ✕ centered,
       collab share button far right in toolbar
   5.  Notes sidebar — smooth CSS transition + Ctrl+\ shortcut
   6.  Whiteboard colour picker → compact dropdown
   7.  Grades — "Delete subject" becomes a small corner trash icon
   8.  Forum "Ask a Question" — full inline page, no modal/FAB
   9.  Notes image/PDF insert — visible buttons in Insert dropdown
   10. Per-deck flashcard quick import
   11. Collab avatar bar — only visible on notes tab
   12. QoL: Ctrl+S saves note, Esc closes panels, auto-resize textareas

   Add last in index.html after grades-forum-core.js and collab_fix.js:
   <script type="module" src="grades-forum-core.js"></script>
   ================================================================ */

/* ════════════════════════════════════════════════════════════════
   GLOBAL CSS
   ════════════════════════════════════════════════════════════════ */
document.head.appendChild(Object.assign(document.createElement('style'), { textContent: `

/* ── 1. Math symbol panel ── */
.sym-panel-wrap { position: relative; }
.sym-panel {
    position: absolute;
    bottom: calc(100% + 8px);
    left: 0;
    z-index: 300;
    background: var(--bg-color);
    border: 1px solid rgba(255,255,255,.13);
    border-radius: 16px;
    padding: 12px;
    width: 272px;
    display: none;
    flex-direction: column;
    gap: 8px;
    box-shadow: 0 8px 36px rgba(0,0,0,.55);
    animation: p4fadeUp .16s ease-out;
}
@keyframes p4fadeUp {
    from { opacity:0; transform:translateY(6px); }
    to   { opacity:1; transform:translateY(0); }
}
.sym-panel.open { display: flex; }
.sym-tabs { display: flex; gap: 4px; flex-wrap: wrap; }
.sym-tab {
    padding: 3px 9px; border-radius: 8px; border: none; cursor: pointer;
    font-size: .62rem; font-weight: 700;
    background: rgba(255,255,255,.06); color: var(--text-muted);
    transition: all .12s;
}
.sym-tab.active { background: var(--accent); color: #fff; }
.sym-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 3px; }
.sym-btn {
    aspect-ratio: 1; border-radius: 7px;
    border: 1px solid rgba(255,255,255,.08);
    background: rgba(255,255,255,.05);
    color: var(--text-main); cursor: pointer; font-size: .88rem;
    display: flex; align-items: center; justify-content: center;
    transition: background .1s, transform .08s;
}
.sym-btn:hover { background: var(--accent); color: #fff; transform: scale(1.1); }

/* ── 2. Task date pill (replaces 📅 emoji) ── */
.task-date-pill {
    display: inline-flex; align-items: center; gap: 3px;
    font-size: .65rem; color: var(--text-muted);
    background: rgba(255,255,255,.06);
    border: 1px solid rgba(255,255,255,.08);
    border-radius: 6px; padding: 1px 6px; margin-top: 2px;
}
.task-date-pill.overdue { color: #f87171; border-color: rgba(239,68,68,.3); background: rgba(239,68,68,.07); }
.task-date-pill.today   { color: #f59e0b; border-color: rgba(245,158,11,.3); background: rgba(245,158,11,.07); }

/* ── 3. Note move-to-group button ── */
.note-group-move {
    opacity: 0; background: transparent; border: none; cursor: pointer;
    color: var(--text-muted); font-size: .7rem; padding: 4px 5px;
    border-radius: 5px; transition: opacity .15s, color .15s;
    flex-shrink: 0;
}
.group:hover .note-group-move { opacity: 1; }
.note-group-move:hover { color: var(--accent); }

/* Move-to-group dropdown */
.move-group-dd {
    position: fixed; z-index: 400;
    background: var(--bg-color); border: 1px solid rgba(255,255,255,.12);
    border-radius: 12px; padding: 6px; min-width: 160px;
    box-shadow: 0 6px 24px rgba(0,0,0,.45);
    animation: p4fadeUp .12s ease-out;
}
.move-group-opt {
    display: block; width: 100%; padding: 7px 12px; border-radius: 8px;
    border: none; background: transparent; color: var(--text-main);
    font-size: .75rem; text-align: left; cursor: pointer;
    transition: background .1s;
}
.move-group-opt:hover { background: var(--glass-hover); }

/* ── 4. Notes toolbar fixes ── */
/* Share button goes far right — collab btn moved there */
#notes-collab-btn {
    order: 10;
}
/* Centered search icon in note sidebar search */
#p4-nsearch-wrap {
    position: relative;
    padding-bottom: 6px;
}
#p4-nsearch-wrap .srch-ico {
    position: absolute; left: 10px;
    top: 50%;
    transform: translateY(-50%);
    pointer-events: none;
    z-index: 1;
}
#p4-nsearch {
    width: 100%;
    background: rgba(255,255,255,.05);
    border: 1px solid rgba(255,255,255,.08);
    border-radius: 10px;
    padding: 6px 10px 6px 28px;
    font-size: .72rem; color: var(--text-main);
    outline: none; box-sizing: border-box; font-family: inherit;
    transition: border-color .15s;
}
#p4-nsearch:focus { border-color: var(--accent); }

/* Centred colour ✕ in task colour picker */
#task-color + button {
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    vertical-align: middle !important;
    font-size: .55rem !important;
    line-height: 1 !important;
    padding: 0 !important;
    width: 16px !important; height: 16px !important;
}

/* ── 5. Notes sidebar smooth transition ── */
.notes-layout {
    display: grid !important;
    grid-template-columns: 240px 1fr !important;
    gap: 16px !important;
    height: 100% !important;
    transition: grid-template-columns .25s ease !important;
}
.notes-layout.sidebar-hidden {
    grid-template-columns: 0px 1fr !important;
}
.notes-layout.sidebar-hidden #notes-left-panel {
    overflow: hidden !important;
    opacity: 0 !important;
    pointer-events: none !important;
    min-width: 0 !important;
    padding: 0 !important;
    margin: 0 !important;
}
#notes-left-panel {
    transition: opacity .2s ease !important;
    min-width: 0 !important;
    display: flex !important;
    flex-direction: column !important;
    gap: 8px !important;
}

/* ── 6. Whiteboard colour dropdown ── */
#wb-color-drop-wrap { position: relative; }
#wb-color-trigger {
    width: 22px; height: 22px; border-radius: 50%;
    border: 2px solid rgba(255,255,255,.3);
    cursor: pointer; flex-shrink: 0;
    transition: transform .12s;
}
#wb-color-trigger:hover { transform: scale(1.15); }
#wb-color-panel {
    position: absolute; top: calc(100% + 6px); left: 0; z-index: 200;
    background: var(--bg-color); border: 1px solid rgba(255,255,255,.12);
    border-radius: 14px; padding: 10px; width: 180px;
    box-shadow: 0 6px 28px rgba(0,0,0,.5);
    display: none; flex-direction: column; gap: 8px;
    animation: p4fadeUp .14s ease-out;
}
#wb-color-panel.open { display: flex; }
.wcp-row { display: flex; gap: 5px; flex-wrap: wrap; }
.wcp-dot {
    width: 22px; height: 22px; border-radius: 50%;
    border: 2px solid transparent; cursor: pointer;
    transition: transform .1s, border-color .1s;
    flex-shrink: 0;
}
.wcp-dot:hover { transform: scale(1.2); }
.wcp-dot.active { border-color: white; }
.wcp-custom { width: 22px; height: 22px; border-radius: 50%; padding: 0;
    border: 2px solid rgba(255,255,255,.25); cursor: pointer; flex-shrink: 0; }

/* ── 7. Grades corner trash ── */
.p4-sub-del {
    position: absolute; bottom: 10px; right: 10px;
    background: transparent; border: none; cursor: pointer;
    color: var(--text-muted); font-size: .7rem; padding: 5px 7px;
    border-radius: 7px; opacity: 0; z-index: 2;
    transition: opacity .15s, color .15s;
}
.p4-sub-del:hover { color: #f87171; }

/* ── 8. Forum ask-question inline page ── */
#forum-ask-page {
    display: none;
    flex-direction: column;
    gap: 14px;
    max-width: 680px;
    margin: 0 auto;
    padding: 4px 0 32px;
    animation: p4fadeUp .18s ease-out;
}
#forum-ask-page.open { display: flex; }
.fap-back {
    display: flex; align-items: center; gap: 8px;
    font-size: .78rem; color: var(--text-muted);
    background: transparent; border: none; cursor: pointer;
    transition: color .12s; padding: 0;
}
.fap-back:hover { color: var(--text-main); }
.fap-title { font-size: 1.4rem; font-weight: 300; letter-spacing: -.02em; }
.fap-field { display: flex; flex-direction: column; gap: 5px; }
.fap-label {
    font-size: .6rem; font-weight: 800; letter-spacing: .1em;
    text-transform: uppercase; color: var(--text-muted);
}
.fap-input, .fap-select, .fap-textarea {
    background: rgba(255,255,255,.05);
    border: 1px solid rgba(255,255,255,.09);
    border-radius: 12px; padding: 11px 14px;
    color: var(--text-main); font-size: .88rem; font-family: inherit;
    outline: none; transition: border-color .15s;
    box-sizing: border-box; width: 100%;
}
.fap-input:focus, .fap-select:focus, .fap-textarea:focus {
    border-color: var(--accent);
}
.fap-textarea { min-height: 140px; resize: vertical; line-height: 1.65; }
.fap-submit {
    align-self: flex-end;
    padding: 10px 24px; border-radius: 12px;
    background: var(--accent); color: #fff;
    font-size: .85rem; font-weight: 700; border: none; cursor: pointer;
    display: flex; align-items: center; gap: 7px;
    transition: opacity .12s;
}
.fap-submit:hover { opacity: .88; }

/* ── 9. Notes image/PDF insert ── */
/* (no extra CSS needed – handled by button injection) */

/* ── 10. Per-deck import modal ── */
#p4-imp-modal {
    position: fixed; inset: 0; z-index: 220;
    background: rgba(0,0,0,.65); backdrop-filter: blur(8px);
    display: flex; align-items: center; justify-content: center;
}
#p4-imp-box {
    background: var(--bg-color);
    border: 1px solid rgba(255,255,255,.1);
    border-radius: 22px; padding: 26px;
    width: min(460px, 96vw);
    box-shadow: 0 12px 48px rgba(0,0,0,.5);
    display: flex; flex-direction: column; gap: 14px;
}
#p4-imp-ta {
    width: 100%; min-height: 150px; resize: vertical;
    background: rgba(255,255,255,.05);
    border: 1px solid rgba(255,255,255,.1);
    border-radius: 12px; padding: 11px 13px;
    color: var(--text-main); font-size: .82rem;
    font-family: 'JetBrains Mono', monospace;
    outline: none; box-sizing: border-box; line-height: 1.6;
    transition: border-color .15s;
}
#p4-imp-ta:focus { border-color: var(--accent); }

/* ── 11. Collab avatar bar – only notes tab ── */
#collab-users-bar { display: none !important; }
#collab-users-bar.show { display: flex !important; }

` }));


/* ════════════════════════════════════════════════════════════════
   HELPERS
   ════════════════════════════════════════════════════════════════ */
function _toast(msg, isErr = false) {
    /* Use global if available (patches3), otherwise create */
    if (window._toast && window._toast !== _toast) { window._toast(msg, isErr); return; }
    const t = document.getElementById('sos-toast');
    if (!t) return;
    t.textContent = msg; t.style.background = isErr ? '#ef4444' : '';
    t.classList.add('show');
    setTimeout(() => { t.classList.remove('show'); t.style.background = ''; }, 2200);
}
window._toast = _toast;

function _patchFn(name, after, guardProp) {
    /* Retry until real (non-stub) function is available on window */
    if (typeof window[name] !== 'function' || window[name]._sos_stub) { setTimeout(() => _patchFn(name, after, guardProp), 200); return; }
    if (guardProp && window[guardProp]) return;
    if (guardProp) window[guardProp] = true;
    const _o = window[name];
    window[name] = function(...a) { const r = _o.apply(this, a); after(...a); return r; };
}

/* ════════════════════════════════════════════════════════════════
   1. MATH SYMBOL PICKER — formula modal ONLY
   ════════════════════════════════════════════════════════════════ */
(function symPicker() {
    const GROUPS = {
        'Basic':   ['+','−','×','÷','=','≠','≈','±','≤','≥',
                    '½','⅓','¼','⅔','¾','²','³','⁴','⁵','⁶','⁷',
                    '₁','₂','₃','₄','₅','√','∛','∜','∞','°','%'],
        'Greek':   ['α','β','γ','δ','ε','ζ','η','θ','ι','κ','λ','μ',
                    'ν','ξ','π','ρ','σ','τ','υ','φ','χ','ψ','ω',
                    'Δ','Λ','Π','Σ','Φ','Ψ','Ω'],
        'Arrows':  ['→','←','↑','↓','↔','⇒','⇐','⇔','⟹','⟺','∴','∵','∝'],
        'Sets':    ['∈','∉','⊂','⊃','⊆','⊇','∩','∪','∅','∀','∃','¬','|','‖'],
        'Calc':    ['∫','∬','∮','∂','∇','∑','∏','′','″','‴'],
    };
    let _grp = 'Basic';

    function _insert(sym) {
        const ta = document.getElementById('formula-modal-formula');
        if (!ta) return;
        const s = ta.selectionStart, e = ta.selectionEnd;
        ta.value = ta.value.slice(0, s) + sym + ta.value.slice(e);
        ta.setSelectionRange(s + sym.length, s + sym.length);
        ta.focus();
        ta.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function _buildPanel() {
        const panel = document.createElement('div');
        panel.className = 'sym-panel';

        function _render() {
            panel.innerHTML = '';
            const tabs = document.createElement('div'); tabs.className = 'sym-tabs';
            Object.keys(GROUPS).forEach(g => {
                const t = document.createElement('button');
                t.className = `sym-tab${g === _grp ? ' active' : ''}`;
                t.textContent = g;
                t.onclick = ev => {
                    ev.stopPropagation();
                    _grp = g;
                    panel.querySelectorAll('.sym-tab').forEach(b => b.classList.toggle('active', b.textContent === g));
                    _renderGrid();
                };
                tabs.appendChild(t);
            });
            panel.appendChild(tabs);

            const grid = document.createElement('div'); grid.className = 'sym-grid';
            panel.appendChild(grid);
            _renderGrid();

            function _renderGrid() {
                grid.innerHTML = '';
                GROUPS[_grp].forEach(sym => {
                    const b = document.createElement('button');
                    b.className = 'sym-btn'; b.textContent = sym; b.title = sym;
                    b.onclick = ev => { ev.stopPropagation(); _insert(sym); };
                    grid.appendChild(b);
                });
            }
        }
        _render();
        return panel;
    }

    /* Inject "Insert symbol" above the formula textarea when modal opens */
    function _inject() {
        const ta = document.getElementById('formula-modal-formula');
        if (!ta || ta.dataset.sym4) return;
        ta.dataset.sym4 = '1';

        const wrap = document.createElement('div');
        wrap.className = 'sym-panel-wrap';
        wrap.style.cssText = 'margin-bottom:8px;';

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.style.cssText = `
            display:flex;align-items:center;gap:6px;width:100%;
            padding:7px 12px;border-radius:10px;
            background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.09);
            color:var(--text-muted);font-size:.72rem;font-weight:700;cursor:pointer;
            transition:background .12s,color .12s;
        `;
        btn.innerHTML = '<i class="fa-solid fa-omega" style="color:var(--accent)"></i> Insert symbol…';
        btn.onmouseenter = () => { btn.style.background='rgba(255,255,255,.1)'; btn.style.color='var(--text-main)'; };
        btn.onmouseleave = () => { btn.style.background='rgba(255,255,255,.06)'; btn.style.color='var(--text-muted)'; };

        const panel = _buildPanel();
        btn.onclick = ev => { ev.stopPropagation(); panel.classList.toggle('open'); };

        wrap.appendChild(btn);
        wrap.appendChild(panel);
        ta.parentNode.insertBefore(wrap, ta);
    }

    /* Hook into openModal */
    _patchFn('openModal', (id) => {
        if (id === 'modal-formula') setTimeout(_inject, 40);
    }, '_p4OMsym');

    /* Close on outside click */
    document.addEventListener('click', () =>
        document.querySelectorAll('.sym-panel.open').forEach(p => p.classList.remove('open'))
    );
})();


/* ════════════════════════════════════════════════════════════════
   2. TASK DATE — styled pill, no calendar emoji
   ════════════════════════════════════════════════════════════════ */
(function taskDatePill() {
    _patchFn('renderTasks', () => {
        const today = new Date().toISOString().split('T')[0];
        document.querySelectorAll('[id^="task-row-"]').forEach(row => {
            /* Find the 📅 date element and replace it */
            const spans = row.querySelectorAll('div.text-\\[10px\\]');
            spans.forEach(el => {
                const txt = el.textContent.trim();
                if (!txt.includes('📅')) return;
                const date = txt.replace('📅', '').trim();
                const overdue = date < today;
                const isToday = date === today;
                const cls = isToday ? 'today' : overdue ? 'overdue' : '';
                el.outerHTML = `<div class="task-date-pill ${cls}">
                    <i class="fa-regular fa-calendar" style="font-size:.55rem"></i>
                    ${date}
                </div>`;
            });
        });
    }, '_p4rtPatch');
})();


/* ════════════════════════════════════════════════════════════════
   3. NOTES — "Move to group" button on each note item
   ════════════════════════════════════════════════════════════════ */
(function noteGroupMove() {
    function _injectMoveButtons() {
        const sidebar = document.getElementById('notes-sidebar');
        if (!sidebar) return;

        sidebar.querySelectorAll('[onclick*="loadNote"]').forEach(btn => {
            const row = btn.closest('.flex.items-center.group');
            if (!row || row.querySelector('.note-group-move')) return;

            /* Extract note id */
            const m = btn.getAttribute('onclick')?.match(/loadNote\((\d+)\)/);
            if (!m) return;
            const noteId = parseInt(m[1]);

            const moveBtn = document.createElement('button');
            moveBtn.className = 'note-group-move';
            moveBtn.title = 'Move to group';
            moveBtn.innerHTML = '<i class="fa-solid fa-folder-arrow-down"></i>';
            moveBtn.onclick = ev => { ev.stopPropagation(); _showGroupDropdown(noteId, moveBtn); };

            /* Insert before the trash button */
            const trash = row.querySelector('[onclick*="confirmDeleteNote"]');
            if (trash) row.insertBefore(moveBtn, trash);
            else row.appendChild(moveBtn);
        });
    }

    function _showGroupDropdown(noteId, anchor) {
        /* Remove any existing dropdown */
        document.getElementById('p4-move-dd')?.remove();

        const noteGroups = typeof window.DB !== 'undefined'
            ? window.DB.get('os_note_groups', [])
            : JSON.parse(localStorage.getItem('os_note_groups') || '[]');

        const dd = document.createElement('div');
        dd.id = 'p4-move-dd';
        dd.className = 'move-group-dd';

        /* Position near the button */
        const rect = anchor.getBoundingClientRect();
        dd.style.cssText = `top:${rect.bottom + 4}px;left:${rect.left}px;`;

        /* "No group" option */
        const none = document.createElement('button');
        none.className = 'move-group-opt';
        none.textContent = '— No group';
        none.onclick = () => { _moveNote(noteId, null); dd.remove(); };
        dd.appendChild(none);

        if (noteGroups.length === 0) {
            const hint = document.createElement('div');
            hint.style.cssText = 'padding:6px 12px;font-size:.7rem;color:var(--text-muted);';
            hint.textContent = 'No groups yet — create one first';
            dd.appendChild(hint);
        } else {
            noteGroups.forEach(g => {
                const opt = document.createElement('button');
                opt.className = 'move-group-opt';
                const dot = `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${g.color||'var(--accent)'};margin-right:6px;"></span>`;
                opt.innerHTML = dot + g.name;
                opt.onclick = () => { _moveNote(noteId, g.id); dd.remove(); };
                dd.appendChild(opt);
            });
        }

        document.body.appendChild(dd);

        /* Close on outside click */
        setTimeout(() => {
            document.addEventListener('click', function _close() {
                dd.remove();
                document.removeEventListener('click', _close);
            });
        }, 50);
    }

    function _moveNote(noteId, groupId) {
        if (typeof window.DB !== 'undefined') {
            const notes = window.DB.get('os_notes', []);
            const n = notes.find(x => x.id === noteId);
            if (!n) return;
            n.groupId = groupId;
            window.DB.set('os_notes', notes);
        } else {
            const notes = JSON.parse(localStorage.getItem('os_notes') || '[]');
            const n = notes.find(x => x.id === noteId);
            if (!n) return;
            n.groupId = groupId;
            localStorage.setItem('os_notes', JSON.stringify(notes));
        }
        if (typeof window.renderNotes === 'function') window.renderNotes();
        _toast(groupId ? 'Note moved to group ✓' : 'Note removed from group');
    }

    /* Re-inject after renderNotes */
    _patchFn('renderNotes', () => setTimeout(_injectMoveButtons, 30), '_p4rnPatch');
    setTimeout(_injectMoveButtons, 700);
})();


/* ════════════════════════════════════════════════════════════════
   4. NOTES TOOLBAR — sidebar search + collab btn alignment
   ════════════════════════════════════════════════════════════════ */
(function notesUIFix() {
    /* ── Replace old broken search with clean version ── */
    function _injectSearch() {
        const sidebar = document.getElementById('notes-sidebar');
        if (!sidebar || document.getElementById('p4-nsearch')) return;

        const wrap = document.createElement('div');
        wrap.id = 'p4-nsearch-wrap';

        const ico = document.createElement('i');
        ico.className = 'fa-solid fa-magnifying-glass srch-ico';
        const inp = document.createElement('input');
        inp.id = 'p4-nsearch';
        inp.placeholder = 'Search notes…';
        inp.type = 'text';

        wrap.appendChild(ico);
        wrap.appendChild(inp);
        sidebar.parentNode.insertBefore(wrap, sidebar);

        inp.addEventListener('input', function() {
            const q = this.value.toLowerCase().trim();
            sidebar.querySelectorAll('button[onclick*="loadNote"]').forEach(btn => {
                const row = btn.closest('div');
                if (row) row.style.display = (!q || btn.textContent.toLowerCase().includes(q)) ? '' : 'none';
            });
        });
        inp.addEventListener('focus', () => { inp.style.borderColor = 'var(--accent)'; });
        inp.addEventListener('blur',  () => { inp.style.borderColor = 'rgba(255,255,255,.08)'; });
    }

    /* ── Move collab button to far right of toolbar ── */
    function _fixCollabPos() {
        const rightDiv = document.querySelector('#note-toolbar .ml-auto');
        const collabBtn = document.getElementById('notes-collab-btn');
        if (!rightDiv || !collabBtn) return;
        /* Make it the LAST item */
        rightDiv.appendChild(collabBtn);
        /* Make the existing trash button subtler */
        const trash = rightDiv.querySelector('button[onclick*="deleteCurrentNote"]');
        if (trash) {
            trash.style.opacity = '.45';
            trash.onmouseenter = () => { trash.style.opacity='1'; trash.style.color='#f87171'; };
            trash.onmouseleave = () => { trash.style.opacity='.45'; trash.style.color=''; };
        }
    }

    _patchFn('switchTab', (name) => {
        if (name === 'notes') { setTimeout(_injectSearch, 80); setTimeout(_fixCollabPos, 80); }
    }, '_p4stNotes');
    setTimeout(_injectSearch, 600);
    setTimeout(_fixCollabPos, 700);
})();


/* ════════════════════════════════════════════════════════════════
   5. NOTES SIDEBAR — Ctrl+\ shortcut + ensure CSS works
   ════════════════════════════════════════════════════════════════ */
document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === '\\') {
        e.preventDefault();
        window.toggleNotesSidebar?.();
    }
});
setTimeout(() => {
    const b = document.getElementById('notes-sidebar-toggle-btn');
    if (b) b.title = 'Toggle sidebar (Ctrl+\\)';
}, 500);


/* ════════════════════════════════════════════════════════════════
   6. WHITEBOARD COLOUR DROPDOWN
   Replaces individual colour circles with a compact picker button
   ════════════════════════════════════════════════════════════════ */
(function wbColorDropdown() {
    const COLORS = [
        { hex: '#ffffff', label: 'White'  },
        { hex: '#1a1a1a', label: 'Black'  },
        { hex: '#ef4444', label: 'Red'    },
        { hex: '#3b82f6', label: 'Blue'   },
        { hex: '#22c55e', label: 'Green'  },
        { hex: '#f59e0b', label: 'Amber'  },
        { hex: '#8b5cf6', label: 'Violet' },
        { hex: '#fde047', label: 'Yellow' },
        { hex: '#ec4899', label: 'Pink'   },
        { hex: '#14b8a6', label: 'Teal'   },
        { hex: '#f97316', label: 'Orange' },
        { hex: '#6366f1', label: 'Indigo' },
    ];

    let _curColor = '#ffffff';

    function _inject() {
        const toolbar = document.querySelector('.wb-toolbar-row');
        if (!toolbar || document.getElementById('wb-color-drop-wrap')) return;

        /* Find and HIDE the existing colour buttons */
        const allBtns = toolbar.querySelectorAll('button[onclick*="setPenColor"]');
        const colorInput = toolbar.querySelector('#wb-custom-color');
        allBtns.forEach(b => b.style.display = 'none');
        if (colorInput) colorInput.style.display = 'none';

        /* Also hide the adjacent dividers if they become orphaned */
        toolbar.querySelectorAll('.wb-divider').forEach((d, i) => {
            /* We'll rebuild cleanly — just hide all and re-insert one */
        });

        /* Build dropdown */
        const wrap = document.createElement('div');
        wrap.id = 'wb-color-drop-wrap';
        wrap.className = 'wb-tool-group';
        wrap.style.position = 'relative';

        const trigger = document.createElement('div');
        trigger.id = 'wb-color-trigger';
        trigger.style.background = _curColor;
        trigger.title = 'Pen colour';
        trigger.onclick = ev => { ev.stopPropagation(); panel.classList.toggle('open'); };

        const panel = document.createElement('div');
        panel.id = 'wb-color-panel';

        /* Colour grid */
        const grid = document.createElement('div');
        grid.className = 'wcp-row';
        COLORS.forEach(c => {
            const dot = document.createElement('div');
            dot.className = 'wcp-dot' + (c.hex === _curColor ? ' active' : '');
            dot.style.background = c.hex;
            dot.title = c.label;
            dot.onclick = ev => {
                ev.stopPropagation();
                _setColor(c.hex);
                panel.querySelectorAll('.wcp-dot').forEach(d => d.classList.toggle('active', d.title === c.label));
                trigger.style.background = c.hex;
            };
            grid.appendChild(dot);
        });

        /* Custom colour picker */
        const custom = document.createElement('input');
        custom.type = 'color'; custom.className = 'wcp-custom'; custom.value = '#ffffff';
        custom.title = 'Custom colour';
        custom.onchange = function() {
            _setColor(this.value);
            trigger.style.background = this.value;
            panel.querySelectorAll('.wcp-dot').forEach(d => d.classList.remove('active'));
        };
        grid.appendChild(custom);

        panel.appendChild(grid);
        wrap.appendChild(trigger);
        wrap.appendChild(panel);

        /* Insert before size range — find a wb-divider after the shape tools */
        const sizeInput = toolbar.querySelector('#wb-size');
        if (sizeInput) {
            /* Find the divider before size */
            let target = sizeInput.previousElementSibling;
            while (target && !target.classList.contains('wb-divider')) {
                target = target.previousElementSibling;
            }
            if (target) {
                toolbar.insertBefore(wrap, target);
                const div = document.createElement('div');
                div.className = 'wb-divider';
                toolbar.insertBefore(div, target);
            } else {
                toolbar.insertBefore(wrap, sizeInput);
            }
        } else {
            toolbar.appendChild(wrap);
        }

        /* Close on outside click */
        document.addEventListener('click', () => panel.classList.remove('open'));
    }

    function _setColor(hex) {
        _curColor = hex;
        if (typeof window.setPenColor === 'function') window.setPenColor(hex);
    }

    _patchFn('switchTab', name => {
        if (name === 'whiteboard') setTimeout(_inject, 100);
    }, '_p4stWB');
    setTimeout(_inject, 500);
})();


/* ════════════════════════════════════════════════════════════════
   7. GRADES — small corner trash, hide text button
   ════════════════════════════════════════════════════════════════ */
(function gradeCornerTrash() {
    function _inject() {
        const c = document.getElementById('subjects-container');
        if (!c) return;
        Array.from(c.children).forEach(card => {
            if (card.querySelector('.p4-sub-del')) return;
            const textDel = card.querySelector('button[onclick*="deleteSubject"]');
            if (!textDel) return;
            const m = textDel.getAttribute('onclick')?.match(/deleteSubject\((\d+)\)/);
            if (!m) return;
            textDel.style.display = 'none';
            card.style.position = 'relative';
            const btn = document.createElement('button');
            btn.className = 'p4-sub-del';
            btn.innerHTML = '<i class="fa-solid fa-trash"></i>';
            btn.title = 'Delete subject';
            btn.onclick = e => {
                e.stopPropagation();
                window.deleteSubject?.(parseInt(m[1]));
            };
            card.onmouseenter = () => btn.style.opacity = '1';
            card.onmouseleave = () => btn.style.opacity = '0';
            card.appendChild(btn);
        });
    }
    _patchFn('renderGrades', () => setTimeout(_inject, 40), '_p4rgPatch');
    setTimeout(_inject, 700);
})();


/* ════════════════════════════════════════════════════════════════
   8. FORUM — "Ask a Question" as a full inline page
   ════════════════════════════════════════════════════════════════ */
(function forumAskPage() {
    function _buildAskPage() {
        if (document.getElementById('forum-ask-page')) return;

        /* Insert INSIDE the forum list view, hidden by default */
        const listView = document.getElementById('forum-list-view');
        if (!listView) return;

        const page = document.createElement('div');
        page.id = 'forum-ask-page';
        page.innerHTML = `
            <button class="fap-back" id="fap-back-btn">
                <i class="fa-solid fa-arrow-left"></i> Back to forum
            </button>
            <div>
                <h2 class="fap-title">Ask a Question</h2>
                <p style="font-size:.75rem;color:var(--text-muted);margin-top:4px;">
                    Be specific — the more detail you give, the better the answers.
                </p>
            </div>
            <div id="fap-error" style="color:#f87171;font-size:.75rem;min-height:16px;"></div>
            <div class="fap-field">
                <label class="fap-label">Title</label>
                <input id="fap-title" class="fap-input" type="text"
                    placeholder="What's your question? (be specific)"
                    onkeydown="if(event.key==='Enter')document.getElementById('fap-body').focus()">
            </div>
            <div class="fap-field">
                <label class="fap-label">Subject</label>
                <select id="fap-subject" class="fap-select">
                    <option value="math">Mathematics</option>
                    <option value="science">Sciences</option>
                    <option value="english">English</option>
                    <option value="history">History</option>
                    <option value="it">IT &amp; CS</option>
                    <option value="other" selected>Other</option>
                </select>
            </div>
            <div class="fap-field">
                <label class="fap-label">Details</label>
                <textarea id="fap-body" class="fap-textarea"
                    placeholder="Describe your question in detail…"
                    onkeydown="if(event.ctrlKey&&event.key==='Enter')document.getElementById('fap-submit').click()"></textarea>
            </div>
            <p style="font-size:.65rem;color:var(--text-muted);">Ctrl+Enter to post</p>
            <button id="fap-submit" class="fap-submit">
                <i class="fa-solid fa-paper-plane"></i> Post Question
            </button>
        `;

        listView.appendChild(page);

        /* Wire back button */
        page.querySelector('#fap-back-btn').onclick = _closeAskPage;

        /* Wire submit */
        page.querySelector('#fap-submit').onclick = _submitAskPage;
    }

    function _openAskPage() {
        _buildAskPage();
        /* Hide the post list + subject bar + sort row */
        document.getElementById('forum-post-list')?.style.setProperty('display', 'none');
        document.getElementById('forum-subject-bar')?.style.setProperty('display', 'none');
        document.querySelector('.forum-sort-row')?.style.setProperty('display', 'none');
        document.querySelector('.forum-topbar')?.style.setProperty('display', 'none');
        document.getElementById('forum-fab')?.classList.add('hidden');
        /* Also hide search/filter if patches4 added them */
        document.getElementById('forum-search-wrap')?.style.setProperty('display', 'none');
        document.querySelector('.forum-filter-chips')?.style.setProperty('display', 'none');

        /* Show ask page */
        const page = document.getElementById('forum-ask-page');
        if (page) { page.classList.add('open'); setTimeout(() => document.getElementById('fap-title')?.focus(), 80); }
    }

    function _closeAskPage() {
        document.getElementById('forum-ask-page')?.classList.remove('open');
        document.getElementById('forum-post-list')?.style.removeProperty('display');
        document.getElementById('forum-subject-bar')?.style.removeProperty('display');
        document.querySelector('.forum-sort-row')?.style.removeProperty('display');
        document.querySelector('.forum-topbar')?.style.removeProperty('display');
        document.getElementById('forum-search-wrap')?.style.removeProperty('display');
        document.querySelector('.forum-filter-chips')?.style.removeProperty('display');
        /* Re-show FAB */
        const fab = document.getElementById('forum-fab');
        if (fab) fab.classList.remove('hidden');
        /* Clear fields */
        const t = document.getElementById('fap-title');
        const b = document.getElementById('fap-body');
        const e = document.getElementById('fap-error');
        if (t) t.value = '';
        if (b) b.value = '';
        if (e) e.textContent = '';
    }

    async function _submitAskPage() {
        const title   = document.getElementById('fap-title')?.value.trim();
        const body    = document.getElementById('fap-body')?.value.trim();
        const subject = document.getElementById('fap-subject')?.value || 'other';
        const errEl   = document.getElementById('fap-error');
        const btn     = document.getElementById('fap-submit');

        if (!title) { if (errEl) errEl.textContent = 'Please enter a title.'; return; }
        if (!body)  { if (errEl) errEl.textContent = 'Please describe your question.'; return; }
        if (errEl) errEl.textContent = '';

        if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Posting…'; }

        /* Use the existing forumSubmitPost logic by populating the hidden form fields */
        const hiddenTitle   = document.getElementById('forum-new-title');
        const hiddenBody    = document.getElementById('forum-new-body');
        const hiddenSubject = document.getElementById('forum-new-subject');
        if (hiddenTitle)   hiddenTitle.value   = title;
        if (hiddenBody)    hiddenBody.value    = body;
        if (hiddenSubject) hiddenSubject.value = subject;

        try {
            await window.forumSubmitPost?.();
            _closeAskPage();
            _toast('Question posted! ✓');
        } catch(e) {
            console.error('[p4] post error:', e);
            if (errEl) errEl.textContent = 'Failed to post — check your connection.';
        } finally {
            if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Post Question'; }
        }
    }

    /* Override forumOpenNew to use our page instead of the panel */
    function _override() {
        if (typeof window.forumOpenNew !== 'function') { setTimeout(_override, 200); return; }
        if (window._p4forumOverridden) return;
        window._p4forumOverridden = true;
        window.forumOpenNew = _openAskPage;
        /* Also hide the old panel */
        document.getElementById('forum-new-panel')?.style.setProperty('display', 'none');
    }
    _override();

    /* Also change the FAB label */
    setTimeout(() => {
        const fab = document.getElementById('forum-fab');
        if (fab) { fab.innerHTML = '<i class="fa-solid fa-plus"></i> Ask a Question'; }
    }, 600);
})();


/* ════════════════════════════════════════════════════════════════
   9. NOTES — image + PDF insert more prominent
   ════════════════════════════════════════════════════════════════ */
(function notesInsertButtons() {
    function _inject() {
        const toolbar = document.getElementById('note-toolbar');
        if (!toolbar || toolbar.dataset.p4ins) return;
        toolbar.dataset.p4ins = '1';

        /* The existing Insert dropdown already has image and PDF — we just
           make them always visible as quick-access buttons in the right area */
        const rightDiv = toolbar.querySelector('.ml-auto');
        if (!rightDiv) return;

        /* Image quick button */
        if (!document.getElementById('p4-img-quick')) {
            const imgBtn = document.createElement('button');
            imgBtn.id = 'p4-img-quick';
            imgBtn.className = 'nt-btn';
            imgBtn.title = 'Insert image';
            imgBtn.innerHTML = '<i class="fa-regular fa-image" style="font-size:.7rem"></i>';
            imgBtn.onclick = () => document.getElementById('note-img-input')?.click();
            /* Insert before the stats */
            const stats = rightDiv.querySelector('#note-stats');
            rightDiv.insertBefore(imgBtn, stats || rightDiv.firstChild);
        }

        /* PDF quick button */
        if (!document.getElementById('p4-pdf-quick')) {
            const pdfBtn = document.createElement('button');
            pdfBtn.id = 'p4-pdf-quick';
            pdfBtn.className = 'nt-btn';
            pdfBtn.title = 'Annotate PDF';
            pdfBtn.innerHTML = '<i class="fa-solid fa-file-pdf" style="font-size:.7rem;color:#f87171"></i>';
            pdfBtn.onclick = () => window.openPdfAnnotator?.();
            const imgBtn = document.getElementById('p4-img-quick');
            rightDiv.insertBefore(pdfBtn, imgBtn?.nextSibling || rightDiv.firstChild);
        }
    }

    _patchFn('switchTab', name => { if (name === 'notes') setTimeout(_inject, 100); }, '_p4stIns');
    setTimeout(_inject, 600);
})();


/* ════════════════════════════════════════════════════════════════
   10. PER-DECK FLASHCARD QUICK IMPORT
   ════════════════════════════════════════════════════════════════ */
(function deckQuickImport() {
    function _parse(text) {
        return text.split('\n').map(l => l.trim()).filter(Boolean).map(line => {
            let q, a;
            if (line.includes('\t')) {
                const parts = line.split('\t');
                q = parts[0]; a = parts.slice(1).join('\t');
            } else if (/ - /.test(line)) {
                const i = line.indexOf(' - ');
                q = line.slice(0, i); a = line.slice(i + 3);
            } else if (line.includes(',')) {
                const i = line.indexOf(',');
                q = line.slice(0, i); a = line.slice(i + 1);
            } else {
                q = line; a = '';
            }
            return { q: q?.trim() || '', a: a?.trim() || '' };
        }).filter(c => c.q);
    }

    function _doImport(deckId, cards) {
        try {
            let decks = typeof window.DB !== 'undefined'
                ? window.DB.get('os_decks', [])
                : JSON.parse(localStorage.getItem('os_decks') || '[]');
            const deck = decks.find(d => d.id === deckId);
            if (!deck) return;
            if (!deck.cards) deck.cards = [];
            const now = Date.now();
            cards.forEach((c, i) => deck.cards.push({
                id: now + i, question: c.q, answer: c.a,
                hint: '', hard: false, starred: false,
            }));
            if (typeof window.DB !== 'undefined') window.DB.set('os_decks', decks);
            else localStorage.setItem('os_decks', JSON.stringify(decks));
            window.renderDecks?.();
            window.updateDashWidgets?.();
        } catch(e) { console.error('[p4] import', e); }
    }

    function _openModal(deckId, deckName) {
        document.getElementById('p4-imp-modal')?.remove();
        const m = document.createElement('div');
        m.id = 'p4-imp-modal';
        m.innerHTML = `<div id="p4-imp-box">
            <div style="display:flex;align-items:center;gap:8px;">
                <i class="fa-solid fa-file-import" style="color:var(--accent)"></i>
                <h3 style="font-size:.95rem;font-weight:700;margin:0;">Import into "${deckName}"</h3>
                <button id="p4ic" style="margin-left:auto;background:transparent;border:none;color:var(--text-muted);cursor:pointer;font-size:.85rem;"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <p style="font-size:.72rem;color:var(--text-muted);margin:0;line-height:1.6;">
                One card per line. Separate term and definition with a
                <strong>comma</strong>, <strong> - </strong>, or <strong>tab</strong>.
            </p>
            <textarea id="p4-imp-ta" placeholder="Photosynthesis, process plants use to make food&#10;Mitosis - cell division&#10;DNA&#9;deoxyribonucleic acid"></textarea>
            <div id="p4ip" style="font-size:.7rem;color:var(--text-muted);min-height:16px;"></div>
            <div style="display:flex;gap:8px;justify-content:flex-end;">
                <button id="p4ix" style="padding:8px 16px;border-radius:10px;background:transparent;border:1px solid rgba(255,255,255,.1);color:var(--text-muted);font-size:.78rem;font-weight:600;cursor:pointer;">Cancel</button>
                <button id="p4is" style="padding:8px 18px;border-radius:10px;background:var(--accent);color:#fff;font-size:.78rem;font-weight:700;border:none;cursor:pointer;">Import cards</button>
            </div>
        </div>`;
        document.body.appendChild(m);

        const ta = m.querySelector('#p4-imp-ta');
        const prev = m.querySelector('#p4ip');

        ta.addEventListener('input', () => {
            const n = _parse(ta.value).length;
            prev.textContent = n ? `${n} card${n === 1 ? '' : 's'} detected` : '';
        });
        m.querySelector('#p4ic').onclick = () => m.remove();
        m.querySelector('#p4ix').onclick = () => m.remove();
        m.onclick = e => { if (e.target === m) m.remove(); };
        m.querySelector('#p4is').onclick = () => {
            const cards = _parse(ta.value);
            if (!cards.length) { prev.textContent = 'No valid cards found.'; prev.style.color = '#f87171'; return; }
            _doImport(deckId, cards);
            m.remove();
            _toast(`Imported ${cards.length} card${cards.length === 1 ? '' : 's'} ✓`);
        };
        setTimeout(() => ta.focus(), 40);
    }

    function _injectButtons() {
        document.querySelectorAll('[onclick*="openDeck"]').forEach(card => {
            if (card.querySelector('.p4-deck-imp')) return;
            const mm = card.getAttribute('onclick')?.match(/openDeck\((\d+)\)/);
            if (!mm) return;
            const deckId = parseInt(mm[1]);
            let deckName = 'Deck';
            try {
                const decks = typeof window.DB !== 'undefined'
                    ? window.DB.get('os_decks', [])
                    : JSON.parse(localStorage.getItem('os_decks') || '[]');
                deckName = decks.find(d => d.id === deckId)?.name || 'Deck';
            } catch(e) {}

            const btn = document.createElement('button');
            btn.className = 'p4-deck-imp';
            btn.style.cssText = `display:flex;align-items:center;gap:5px;padding:5px 10px;
                border-radius:8px;background:rgba(255,255,255,.05);
                border:1px solid rgba(255,255,255,.08);color:var(--text-muted);
                font-size:.68rem;font-weight:700;cursor:pointer;
                transition:background .12s,color .12s;margin-top:4px;width:100%;`;
            btn.innerHTML = '<i class="fa-solid fa-file-import"></i> Quick import';
            btn.onmouseenter = () => { btn.style.background='rgba(255,255,255,.1)';btn.style.color='var(--text-main)'; };
            btn.onmouseleave = () => { btn.style.background='rgba(255,255,255,.05)';btn.style.color='var(--text-muted)'; };
            btn.onclick = e => { e.stopPropagation(); _openModal(deckId, deckName); };
            card.appendChild(btn);
        });
    }

    _patchFn('renderDecks', () => setTimeout(_injectButtons, 60), '_p4rdPatch');
    setTimeout(_injectButtons, 700);
})();


/* ════════════════════════════════════════════════════════════════
   11. COLLAB AVATAR BAR — only on notes tab
   ════════════════════════════════════════════════════════════════ */
(function collabVisibility() {
    function _update() {
        const hidden = document.getElementById('view-notes')?.classList.contains('hidden');
        const bar = document.getElementById('collab-users-bar');
        if (!bar) return;
        bar.classList.toggle('show', !hidden && !!window._collabId);
    }
    _patchFn('switchTab', _update, '_p4cvPatch');
    setInterval(_update, 2000);
})();


/* ════════════════════════════════════════════════════════════════
   12. QoL — Ctrl+S, Escape, auto-resize textareas
   ════════════════════════════════════════════════════════════════ */
/* Ctrl+S to save note */
document.addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.key !== 's') return;
    if (!document.getElementById('view-notes')?.classList.contains('hidden')) {
        e.preventDefault();
        window.saveNote?.();
        window._p3ShowSaved?.();
    }
});

/* Escape closes open panels */
document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    document.getElementById('p4-move-dd')?.remove();
    document.querySelectorAll('.sym-panel.open, #wb-color-panel.open')
        .forEach(p => p.classList.remove('open'));
    /* Close collab panel */
    document.getElementById('collab-panel')?.remove();
    /* Close grade edit modal */
    document.getElementById('p3-sm')?.remove();
});

/* Auto-resize textareas in forum and formula modal */
(function autoResize() {
    const IDS = ['forum-reply-input', 'forum-new-body', 'formula-modal-note', 'fap-body'];
    const setup = id => {
        const el = document.getElementById(id);
        if (!el || el.dataset.ar) return;
        el.dataset.ar = '1';
        el.addEventListener('input', () => {
            el.style.height = 'auto';
            el.style.height = Math.min(el.scrollHeight, 360) + 'px';
        });
    };
    IDS.forEach(setup);
    // Also try again when forum/formula opens
    _patchFn('openModal', id => {
        if (id === 'modal-formula') setTimeout(() => setup('formula-modal-note'), 50);
    }, '_p4arPatch');
    setTimeout(() => IDS.forEach(setup), 600);
})();



})();

(() => {
/* ================================================================
   StudentOS — grades-forum-core.js

   Fixes & improvements:
   1.  Forum global stubs — forumOpenPost / forumOpenNew available
       immediately so onclick attrs never throw ReferenceError
   2.  Collab real-time — auto-write to Firestore on every keystroke
       (500 ms debounce) so both users see each other's changes live
   3.  Collab panel — show actual profile picture of current user
   4.  Formula modal — move KaTeX preview ABOVE the textarea input
   5.  Notes toolbar — remove quick-image and quick-PDF buttons
   6.  Grades — add edit-pencil button next to trash icon
   7.  Whiteboard — add outline border around canvas
   8.  Whiteboard — background colour as a compact dropdown
   9.  Dutch text → English everywhere (grades-forum-core.js SUBJECTS, time-ago,
       remaining "Anoniem / Geen / geleden" strings, forum_fix stubs)
   10. Forum attach — image/PDF file picker in the ask-question page
   11. Service-worker — graceful registration so a 404 on sw.js never
       spams the console (guard + correct scope)
   12. bootstrap-autofill error is a browser-extension issue — silenced

   Add LAST in index.html, after grades-forum-core.js:
   <script type="module" src="grades-forum-core.js"></script>
   ================================================================ */

/* ── tiny helpers ── */
const _p5 = {
    toast(msg, err = false) {
        const t = document.getElementById('sos-toast');
        if (!t) return;
        t.textContent      = msg;
        t.style.background = err ? '#ef4444' : '';
        t.classList.add('show');
        setTimeout(() => { t.classList.remove('show'); t.style.background = ''; }, 2400);
    },
    wait(fn, name, interval = 180) {
        if (typeof window[name] === 'function' && !window[name]._sos_stub) { fn(); return; }
        const id = setInterval(() => {
            if (typeof window[name] === 'function' && !window[name]._sos_stub) { clearInterval(id); fn(); }
        }, interval);
    },
    css(text) {
        document.head.appendChild(Object.assign(document.createElement('style'), { textContent: text }));
    },
};

/* ================================================================
   1. FORUM — expose functions globally BEFORE modules finish loading
      so onclick="forumOpenPost(…)" in HTML never throws ReferenceError
   ================================================================ */
(function forumStubs() {
    const _queue = {};
    function _stub(name) {
        if (window[name]) return;           // already set by grades-forum-core.js
        _queue[name] = [];
        window[name] = function(...args) {
            if (window[`_p5_${name}_real`]) return window[`_p5_${name}_real`](...args);
            _queue[name].push(args);
        };
    }
    ['forumOpenPost','forumOpenNew','forumVote','forumDeletePost',
     'forumSubmitPost','forumCancelNew','forumSubmitReply',
     'forumSetSubject','forumSetSort','forumInit'].forEach(_stub);

    /* Once the real function lands on window, drain the queue */
    function _flush() {
        Object.keys(_queue).forEach(name => {
            if (typeof window[name] === 'function' && !window[`_p5_${name}_real`]) {
                window[`_p5_${name}_real`] = window[name];
                const realFn = window[name];
                /* Replace stub: now calls real function immediately */
                window[name] = function(...args) { return realFn(...args); };
                /* Drain queued calls */
                (_queue[name] || []).forEach(args => { try { realFn(...args); } catch(e) {} });
            }
        });
    }
    /* Poll until all stubs are replaced */
    const _fi = setInterval(() => {
        _flush();
        if (Object.keys(_queue).every(k => window[`_p5_${k}_real`])) clearInterval(_fi);
    }, 200);
    setTimeout(() => clearInterval(_fi), 15000);
})();


/* ================================================================
   2. COLLAB — real-time keystroke sync
      Both users see changes within ~600 ms without needing Ctrl+S
   ================================================================ */
(function collabRealtimeInput() {
    let _writeTimer = null;
    let _isMine     = false;
    let _firestoreModule = null;

    /* Lazily grab Firestore — it was already imported by collab_fix.js */
    async function _getFirestore() {
        if (_firestoreModule) return _firestoreModule;
        const { getFirestore, doc, setDoc, serverTimestamp } =
            await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js');
        const { getApps } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js');
        const app = getApps()[0];
        _firestoreModule = { db: getFirestore(app), doc, setDoc, serverTimestamp };
        return _firestoreModule;
    }

    async function _pushToFirestore() {
        const shareId = window._collabId;
        const uid     = window._currentUid || null;
        if (!shareId) return;

        const title = document.getElementById('note-title')?.value   || '';
        const body  = document.getElementById('note-editor')?.innerHTML || '';

        try {
            const { db, doc, setDoc, serverTimestamp } = await _getFirestore();
            _isMine = true;
            await setDoc(doc(db, 'shared_notes', shareId), {
                title, body,
                updatedAt: serverTimestamp(),
            }, { merge: true });
        } catch(e) {
            console.warn('[p5/collab] write error:', e);
        } finally {
            setTimeout(() => { _isMine = false; }, 350);
        }
    }

    function _attachInputListeners() {
        const editor = document.getElementById('note-editor');
        const titleI = document.getElementById('note-title');
        if (!editor || editor.dataset.p5ci) return;
        editor.dataset.p5ci = '1';

        const trigger = () => {
            if (!window._collabId) return;
            clearTimeout(_writeTimer);
            _writeTimer = setTimeout(() => window.saveNote?.(), 600);
        };
        editor.addEventListener('input',  trigger);
        titleI?.addEventListener('input', trigger);
    }

    /* Attach once notes tab becomes visible */
    _p5.wait(() => {
        const _origST = window.switchTab;
        window.switchTab = function(name) {
            _origST(name);
            if (name === 'notes') setTimeout(_attachInputListeners, 100);
        };
    }, 'switchTab', 200);
    setTimeout(_attachInputListeners, 800);

    /* Also capture _currentUid from auth */
    (async () => {
        try {
            const { getAuth, onAuthStateChanged } =
                await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js');
            const { getApps } =
                await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js');
            onAuthStateChanged(getAuth(getApps()[0]), u => {
                if (u) window._currentUid = u.uid;
            });
        } catch(e) {}
    })();
})();


/* ================================================================
   3. COLLAB PANEL — show actual profile picture / avatar
   ================================================================ */
(function collabProfilePic() {
    /* Patch _openCollabPanel (it lives inside collab_fix.js's closure).
       We do it by watching for the panel DOM node and injecting our avatar. */
    function _injectAvatarIntoPanel() {
        const panel = document.getElementById('collab-panel');
        if (!panel || panel.dataset.p5av) return;
        panel.dataset.p5av = '1';

        /* Build avatar HTML from stored profile */
        let pd = null;
        try {
            pd = typeof window.DB !== 'undefined'
                ? window.DB.get('os_profile', null)
                : JSON.parse(localStorage.getItem('os_profile') || 'null');
        } catch(e) {}

        const name = pd?.name ||
            document.getElementById('profile-name-input')?.value ||
            'You';

        let avatarHTML = '';
        if (pd?.type === 'image' && pd?.img) {
            avatarHTML = `<img src="${pd.img}"
                style="width:32px;height:32px;border-radius:50%;object-fit:cover;
                border:2px solid var(--bg-color);flex-shrink:0;" title="${name}">`;
        } else if (pd?.type === 'emoji' && pd?.emoji) {
            avatarHTML = `<div style="width:32px;height:32px;border-radius:50%;
                background:${pd.bg||'var(--accent)'};display:flex;align-items:center;
                justify-content:center;font-size:.95rem;flex-shrink:0;
                border:2px solid var(--bg-color);" title="${name}">${pd.emoji}</div>`;
        } else {
            const hue = (name.charCodeAt(0) * 53) % 360;
            avatarHTML = `<div style="width:32px;height:32px;border-radius:50%;
                background:hsl(${hue},55%,48%);display:flex;align-items:center;
                justify-content:center;font-size:.72rem;font-weight:800;color:#fff;
                flex-shrink:0;border:2px solid var(--bg-color);" title="${name}">
                ${name.slice(0,1).toUpperCase()}</div>`;
        }

        /* Insert avatar as first child of panel */
        const tmp = document.createElement('div');
        tmp.innerHTML = avatarHTML;
        panel.insertBefore(tmp.firstChild, panel.firstChild);
    }

    /* Watch for panel appearing */
    const _panelObs = new MutationObserver(() => {
        if (document.getElementById('collab-panel')) _injectAvatarIntoPanel();
    });
    _panelObs.observe(document.body, { childList: true, subtree: false });
})();


/* ================================================================
   4. FORMULA MODAL — move KaTeX preview ABOVE the textarea
   ================================================================ */
(function formulaPreviewOnTop() {
    function _reorder() {
        const modal = document.getElementById('modal-formula');
        if (!modal || modal.dataset.p5fp) return;

        const ta   = document.getElementById('formula-modal-formula');
        const prev = document.getElementById('katex-preview');
        if (!ta || !prev) return;

        modal.dataset.p5fp = '1';

        /* Move the preview div to appear BEFORE the textarea */
        ta.parentNode.insertBefore(prev, ta);

        /* Give it a "Live preview" label if not already there */
        if (!prev.querySelector('.p5-prev-label')) {
            const lbl = document.createElement('div');
            lbl.className = 'p5-prev-label';
            lbl.style.cssText = 'font-size:.58rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:.1em;font-weight:800;margin-bottom:6px;';
            lbl.textContent  = 'Live Preview';
            prev.insertBefore(lbl, prev.firstChild);
        }

        /* Make preview always visible (even empty) with placeholder */
        prev.style.display = 'block';
        prev.style.minHeight = '48px';
        if (!prev.textContent.trim() && !prev.querySelector('.katex')) {
            prev.innerHTML = '<div style="font-size:.72rem;color:var(--text-muted);font-style:italic;padding:4px 0;">Start typing a formula to see the rendered preview…</div>';
        }

        /* Update: show placeholder when empty */
        const _origInput = ta.oninput;
        ta.addEventListener('input', function() {
            if (!this.value.trim()) {
                prev.innerHTML = '<div class="p5-prev-label" style="font-size:.58rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:.1em;font-weight:800;margin-bottom:6px;">Live Preview</div><div style="font-size:.72rem;color:var(--text-muted);font-style:italic;padding:4px 0;">Start typing a formula to see the rendered preview…</div>';
            }
        });
    }

    /* Hook into openModal */
    _p5.wait(() => {
        const _orig = window.openModal;
        if (window._p5omFormula) return;
        window._p5omFormula = true;
        window.openModal = function(id) {
            _orig(id);
            if (id === 'modal-formula') {
                /* patches3 runs first (creates the preview div), then we reorder */
                setTimeout(_reorder, 80);
                setTimeout(_reorder, 300); /* retry if KaTeX loads late */
            }
        };
    }, 'openModal');
})();


/* ================================================================
   5. NOTES TOOLBAR — remove quick-image and quick-PDF buttons
      (they clutter the toolbar and are duplicated in Insert dropdown)
   ================================================================ */
(function removeNoteQuickInsertButtons() {
    function _remove() {
        document.getElementById('p4-img-quick')?.remove();
        document.getElementById('p4-pdf-quick')?.remove();
    }
    /* Run after patches4 has had a chance to inject them */
    setTimeout(_remove, 900);
    setTimeout(_remove, 2000);

    /* Also suppress re-injection by patching patches4's inject function */
    _p5.wait(() => {
        const _orig = window.switchTab;
        if (window._p5stNQI) return;
        window._p5stNQI = true;
        window.switchTab = function(name) {
            _orig(name);
            if (name === 'notes') setTimeout(_remove, 200);
        };
    }, 'switchTab', 200);
})();


/* ================================================================
   6. GRADES — edit-pencil button on every subject card
   ================================================================ */
_p5.css(`
/* Grades edit pencil */
.p5-sub-edit {
    position: absolute; bottom: 10px; right: 36px;
    background: transparent; border: none; cursor: pointer;
    color: var(--text-muted); font-size: .7rem; padding: 5px 7px;
    border-radius: 7px; opacity: 0; z-index: 2;
    transition: opacity .15s, color .15s;
}
.p5-sub-edit:hover { color: var(--accent); }
`);

(function gradesEditPencil() {
    function _inject() {
        const c = document.getElementById('subjects-container');
        if (!c) return;
        Array.from(c.children).forEach(card => {
            if (card.querySelector('.p5-sub-edit')) return;

            /* Find the subject id — look for deleteSubject call */
            const delBtn = card.querySelector('[onclick*="deleteSubject"]');
            if (!delBtn) return;
            const m = delBtn.getAttribute('onclick')?.match(/deleteSubject\((\d+)\)/);
            if (!m) return;
            const subId = parseInt(m[1]);

            card.style.position = 'relative';

            const editBtn = document.createElement('button');
            editBtn.className = 'p5-sub-edit';
            editBtn.innerHTML = '<i class="fa-solid fa-pencil"></i>';
            editBtn.title = 'Edit subject';
            editBtn.onclick = e => {
                e.stopPropagation();
                _openEditSubject(subId);
            };
            card.onmouseenter = () => {
                editBtn.style.opacity = '1';
                /* also show the p4 trash */
                const trash = card.querySelector('.p4-sub-del');
                if (trash) trash.style.opacity = '1';
            };
            card.onmouseleave = () => {
                editBtn.style.opacity = '0';
                const trash = card.querySelector('.p4-sub-del');
                if (trash) trash.style.opacity = '0';
            };
            card.appendChild(editBtn);
        });
    }

    function _openEditSubject(subId) {
        /* Load subject data */
        let subjects = [];
        try {
            subjects = typeof window.DB !== 'undefined'
                ? window.DB.get('os_subjects', [])
                : JSON.parse(localStorage.getItem('os_subjects') || '[]');
        } catch(e) {}
        const sub = subjects.find(s => s.id === subId);
        if (!sub) { _p5.toast('Subject not found', true); return; }

        /* Remove any existing modal */
        document.getElementById('p5-edit-sub-modal')?.remove();

        const m = document.createElement('div');
        m.id = 'p5-edit-sub-modal';
        m.style.cssText = `
            position:fixed;inset:0;z-index:250;
            background:rgba(0,0,0,.65);backdrop-filter:blur(8px);
            display:flex;align-items:center;justify-content:center;
        `;
        m.innerHTML = `
        <div style="background:var(--bg-color);border:1px solid rgba(255,255,255,.1);
                    border-radius:22px;padding:26px;width:min(400px,96vw);
                    box-shadow:0 12px 48px rgba(0,0,0,.5);
                    display:flex;flex-direction:column;gap:14px;">
            <div style="display:flex;align-items:center;gap:10px;">
                <i class="fa-solid fa-pencil" style="color:var(--accent)"></i>
                <h3 style="font-size:.95rem;font-weight:700;margin:0;">Edit Subject</h3>
                <button id="p5esclose" style="margin-left:auto;background:transparent;border:none;
                    color:var(--text-muted);cursor:pointer;font-size:.85rem;">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
            <div id="p5-edit-sub-err" style="color:#f87171;font-size:.75rem;min-height:14px;"></div>
            <div style="display:flex;flex-direction:column;gap:5px;">
                <label style="font-size:.6rem;font-weight:800;letter-spacing:.1em;
                    text-transform:uppercase;color:var(--text-muted);">Subject Name</label>
                <input id="p5esname" type="text" value="${sub.name||''}"
                    style="background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09);
                    border-radius:12px;padding:10px 14px;color:var(--text-main);font-size:.88rem;
                    font-family:inherit;outline:none;box-sizing:border-box;width:100%;"
                    onkeydown="if(event.key==='Enter')document.getElementById('p5essave').click()">
            </div>
            <div style="display:flex;flex-direction:column;gap:5px;">
                <label style="font-size:.6rem;font-weight:800;letter-spacing:.1em;
                    text-transform:uppercase;color:var(--text-muted);">Goal Grade (optional)</label>
                <input id="p5esgoal" type="number" min="0" max="100"
                    value="${sub.goal||''}" placeholder="e.g. 15"
                    style="background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09);
                    border-radius:12px;padding:10px 14px;color:var(--text-main);font-size:.88rem;
                    font-family:inherit;outline:none;box-sizing:border-box;width:100%;">
            </div>
            <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:4px;">
                <button id="p5escancel" style="padding:8px 16px;border-radius:10px;
                    background:transparent;border:1px solid rgba(255,255,255,.1);
                    color:var(--text-muted);font-size:.78rem;font-weight:600;cursor:pointer;">Cancel</button>
                <button id="p5essave" style="padding:8px 18px;border-radius:10px;
                    background:var(--accent);color:#fff;font-size:.78rem;
                    font-weight:700;border:none;cursor:pointer;">Save Changes</button>
            </div>
        </div>`;
        document.body.appendChild(m);

        m.querySelector('#p5esclose').onclick  = () => m.remove();
        m.querySelector('#p5escancel').onclick = () => m.remove();
        m.onclick = e => { if (e.target === m) m.remove(); };

        m.querySelector('#p5essave').onclick = () => {
            const name = m.querySelector('#p5esname').value.trim();
            const goal = parseFloat(m.querySelector('#p5esgoal').value) || null;
            const err  = m.querySelector('#p5-edit-sub-err');
            if (!name) { err.textContent = 'Please enter a subject name.'; return; }
            err.textContent = '';

            try {
                let subs = typeof window.DB !== 'undefined'
                    ? window.DB.get('os_subjects', [])
                    : JSON.parse(localStorage.getItem('os_subjects') || '[]');
                subs = subs.map(s => s.id === subId
                    ? { ...s, name, ...(goal !== null ? { goal } : {}) }
                    : s);
                if (typeof window.DB !== 'undefined') window.DB.set('os_subjects', subs);
                else localStorage.setItem('os_subjects', JSON.stringify(subs));
            } catch(err2) { console.error('[p5] edit subject', err2); }

            m.remove();
            window.renderGrades?.();
            _p5.toast('Subject updated ✓');
        };

        setTimeout(() => m.querySelector('#p5esname')?.focus(), 40);
    }

    _p5.wait(() => {
        const _orig = window.renderGrades;
        if (window._p5rgPatch) return;
        window._p5rgPatch = true;
        window.renderGrades = function(...a) {
            const r = _orig.apply(this, a);
            setTimeout(_inject, 50);
            return r;
        };
    }, 'renderGrades');
    setTimeout(_inject, 900);
})();


/* ================================================================
   7. WHITEBOARD — add visible border around canvas
   ================================================================ */
_p5.css(`
#wb-container {
    border: 2px solid rgba(0,0,0,.9) !important;
    box-shadow: 0 0 0 1px rgba(255,255,255,.08), 0 4px 20px rgba(0,0,0,.4) !important;
}
`);


/* ================================================================
   8. WHITEBOARD — background colour as compact dropdown
      (extends patches4's colour dropdown idea to backgrounds)
   ================================================================ */
_p5.css(`
#wb-bg-drop-wrap { position: relative; }
#wb-bg-trigger {
    width: 22px; height: 22px; border-radius: 5px;
    border: 2px solid rgba(255,255,255,.3);
    cursor: pointer; flex-shrink: 0;
    transition: transform .12s;
    display: flex; align-items: center; justify-content: center;
}
#wb-bg-trigger:hover { transform: scale(1.15); }
#wb-bg-panel {
    position: absolute; top: calc(100% + 6px); left: 0; z-index: 200;
    background: var(--bg-color); border: 1px solid rgba(255,255,255,.12);
    border-radius: 14px; padding: 10px; width: 170px;
    box-shadow: 0 6px 28px rgba(0,0,0,.5);
    display: none; flex-direction: column; gap: 8px;
    animation: p4fadeUp .14s ease-out;
}
#wb-bg-panel.open { display: flex; }
.wbgp-row { display: flex; gap: 5px; flex-wrap: wrap; }
.wbgp-dot {
    width: 22px; height: 22px; border-radius: 5px;
    border: 2px solid transparent; cursor: pointer;
    transition: transform .1s, border-color .1s; flex-shrink: 0;
}
.wbgp-dot:hover   { transform: scale(1.2); }
.wbgp-dot.active  { border-color: var(--accent) !important; }
`);

(function wbBgDropdown() {
    const BG_COLORS = [
        { hex: '#09090b', label: 'Dark',  border: 'rgba(255,255,255,.2)' },
        { hex: '#ffffff', label: 'White', border: '#d1d5db' },
        { hex: '#fef3c7', label: 'Cream', border: '#fcd34d' },
        { hex: '#f0fdf4', label: 'Green', border: '#86efac' },
        { hex: '#eff6ff', label: 'Blue',  border: '#93c5fd' },
        { hex: '#fdf4ff', label: 'Purple',border: '#e9d5ff' },
        { hex: '#fff1f2', label: 'Rose',  border: '#fda4af' },
        { hex: '#1e1e2e', label: 'Night', border: 'rgba(255,255,255,.15)' },
    ];
    let _curBg = '#09090b';

    function _inject() {
        const toolbar = document.querySelector('.wb-toolbar-row');
        if (!toolbar || document.getElementById('wb-bg-drop-wrap')) return;

        /* Hide old bg circle buttons */
        toolbar.querySelectorAll('[id^="wbbg-"]').forEach(b => b.style.display = 'none');

        /* Find the divider right after the old bg circles (between bg and More actions) */
        const moreGroup = toolbar.querySelector('.wb-tool-group:last-of-type');

        const wrap = document.createElement('div');
        wrap.id = 'wb-bg-drop-wrap';
        wrap.className = 'wb-tool-group';
        wrap.style.position = 'relative';

        const trigger = document.createElement('div');
        trigger.id = 'wb-bg-trigger';
        trigger.title = 'Canvas background';
        trigger.style.background = _curBg;
        trigger.innerHTML = '<i class="fa-solid fa-square" style="font-size:.55rem;opacity:.6;"></i>';
        trigger.onclick = ev => { ev.stopPropagation(); panel.classList.toggle('open'); };

        const panel = document.createElement('div');
        panel.id = 'wb-bg-panel';

        const label = document.createElement('div');
        label.style.cssText = 'font-size:.58rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted);';
        label.textContent = 'Background';

        const grid = document.createElement('div');
        grid.className = 'wbgp-row';
        BG_COLORS.forEach(c => {
            const dot = document.createElement('div');
            dot.className = 'wbgp-dot' + (c.hex === _curBg ? ' active' : '');
            dot.style.cssText = `background:${c.hex};border-color:${c.border};`;
            dot.title = c.label;
            dot.onclick = ev => {
                ev.stopPropagation();
                _curBg = c.hex;
                trigger.style.background = c.hex;
                panel.querySelectorAll('.wbgp-dot').forEach(d => d.classList.toggle('active', d.title === c.label));
                if (typeof window.setWbBg === 'function') window.setWbBg(c.hex);
                else {
                    const canvas = document.getElementById('wb-canvas');
                    if (canvas) canvas.style.background = c.hex;
                }
                panel.classList.remove('open');
            };
            grid.appendChild(dot);
        });

        panel.appendChild(label);
        panel.appendChild(grid);
        wrap.appendChild(trigger);
        wrap.appendChild(panel);

        /* Insert before More actions group */
        if (moreGroup) toolbar.insertBefore(wrap, moreGroup);
        else toolbar.appendChild(wrap);

        /* Divider before it */
        const div = document.createElement('div');
        div.className = 'wb-divider';
        toolbar.insertBefore(div, wrap);

        document.addEventListener('click', () => panel.classList.remove('open'));
    }

    _p5.wait(() => {
        const _orig = window.switchTab;
        if (window._p5stWBBG) return;
        window._p5stWBBG = true;
        window.switchTab = function(n) {
            _orig(n);
            if (n === 'whiteboard') setTimeout(_inject, 120);
        };
    }, 'switchTab', 200);
    setTimeout(_inject, 600);
})();


/* ================================================================
   9. DUTCH → ENGLISH everywhere
   ================================================================ */
(function dutchToEnglish() {
    /* ── 9a. Forum subjects (in DOM, after render) ── */
    /* The English SUBJECTS array is already in grades-forum-core.js.
       This covers any remaining Dutch strings in rendered HTML. */
    const DUTCH_MAP = {
        'Alles':           'All',
        'Wiskunde':        'Math',
        'Wetenschappen':   'Science',
        'Engels':          'English',
        'Geschiedenis':    'History',
        'Overig':          'Other',
        'Anoniem':         'Anonymous',
        'Opgelost':        'Solved',
        'Bericht niet gevonden.': 'Post not found.',
        'geleden':         'ago',          // part of time strings
        'Geen berichten in dit vak.': 'No posts in this subject.',
        'Nog geen berichten — wees de eerste!': 'No posts yet — be the first!',
    };

    /* Scan post list and thread content for Dutch text nodes */
    function _translate(root) {
        if (!root) return;
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
            let t = node.textContent;
            let changed = false;
            Object.entries(DUTCH_MAP).forEach(([nl, en]) => {
                if (t.includes(nl)) { t = t.replaceAll(nl, en); changed = true; }
            });
            /* Fix time-ago Dutch: "5m geleden" → "5m ago" */
            t = t.replace(/(\d+[smud]) geleden/g, '$1 ago')
                 .replace(/(\d+)s geleden/g,       '$1s ago')
                 .replace(/(\d+)m geleden/g,        '$1m ago')
                 .replace(/(\d+)u geleden/g,        '$1h ago')
                 .replace(/(\d+) dagen geleden/g,   '$1d ago');
            if (changed || t !== node.textContent) node.textContent = t;
        }
    }

    /* Run after every forum render */
    function _patchForumRender() {
        const targets = ['forum-post-list', 'forum-thread-content'];
        const obs = new MutationObserver(() => {
            targets.forEach(id => _translate(document.getElementById(id)));
        });
        targets.forEach(id => {
            const el = document.getElementById(id);
            if (el) obs.observe(el, { childList: true, subtree: true });
        });
    }

    /* ── 9b. grades-forum-core.js SUBJECTS override (global) ── */
    function _fixForumSubjects() {
        /* Override the Dutch labels inside grades-forum-core.js by replacing the
           global forumSetSubject button builder */
        const bar = document.getElementById('forum-subject-bar');
        if (!bar) return;

        const EN_SUBJECTS = [
            { id:'all',     label:'All',     icon:'fa-border-all',      color:'#6b7280' },
            { id:'math',    label:'Math',    icon:'fa-square-root-alt', color:'#3b82f6' },
            { id:'science', label:'Science', icon:'fa-flask',           color:'#22c55e' },
            { id:'english', label:'English', icon:'fa-book-open',       color:'#f59e0b' },
            { id:'history', label:'History', icon:'fa-landmark',        color:'#8b5cf6' },
            { id:'it',      label:'IT & CS', icon:'fa-code',            color:'#06b6d4' },
            { id:'other',   label:'Other',   icon:'fa-circle-question', color:'#ec4899' },
        ];

        function esc(s) { const d=document.createElement('div');d.textContent=s;return d.innerHTML; }

        /* Observe and fix subject bar */
        const barObs = new MutationObserver(() => {
            bar.querySelectorAll('.forum-subject-pill').forEach(btn => {
                const sub = EN_SUBJECTS.find(s => btn.textContent.trim().includes(s.label));
                if (sub) return; // already English
                /* Find by Dutch label */
                Object.entries({
                    'Alles':'All','Wiskunde':'Math','Wetenschappen':'Science',
                    'Engels':'English','Geschiedenis':'History','Overig':'Other',
                }).forEach(([nl, en]) => {
                    if (btn.textContent.includes(nl)) {
                        btn.innerHTML = btn.innerHTML.replace(nl, en);
                    }
                });
            });
        });
        barObs.observe(bar, { childList: true, subtree: true });
    }

    /* ── 9c. Fix "Maths" → "Math" in forum new-post select ── */
    function _fixForumSelect() {
        const sel = document.getElementById('forum-new-subject');
        if (!sel) return;
        sel.querySelectorAll('option').forEach(opt => {
            if (opt.textContent === 'Maths') opt.textContent = 'Math';
        });
    }

    setTimeout(() => {
        _patchForumRender();
        _fixForumSubjects();
        _fixForumSelect();
        /* Initial translation of anything already rendered */
        _translate(document.getElementById('forum-post-list'));
        _translate(document.getElementById('forum-thread-content'));
    }, 600);
})();


/* ================================================================
   10. FORUM — image/PDF attachment in Ask-a-Question page
   ================================================================ */
_p5.css(`
/* Attachment area in ask page */
#fap-attach-area {
    display: flex; flex-direction: column; gap: 6px;
}
#fap-attach-bar {
    display: flex; gap: 8px; flex-wrap: wrap; align-items: center;
}
.fap-att-btn {
    display: flex; align-items: center; gap: 6px;
    padding: 7px 13px; border-radius: 10px;
    background: rgba(255,255,255,.05);
    border: 1px solid rgba(255,255,255,.09);
    color: var(--text-muted); font-size: .75rem; font-weight: 700;
    cursor: pointer; transition: all .13s; white-space: nowrap;
}
.fap-att-btn:hover { background: rgba(255,255,255,.1); color: var(--text-main); }
#fap-attach-preview {
    display: flex; flex-wrap: wrap; gap: 8px; margin-top: 4px;
}
.fap-att-chip {
    display: flex; align-items: center; gap: 6px;
    padding: 4px 10px; border-radius: 8px;
    background: rgba(255,255,255,.06);
    border: 1px solid rgba(255,255,255,.08);
    font-size: .7rem; color: var(--text-muted);
}
.fap-att-chip button {
    background: transparent; border: none; cursor: pointer;
    color: var(--text-muted); font-size: .65rem; padding: 0 2px;
    transition: color .12s;
}
.fap-att-chip button:hover { color: #ef4444; }
/* Image preview thumbnail */
.fap-img-thumb {
    width: 60px; height: 60px; border-radius: 8px; object-fit: cover;
    border: 1px solid rgba(255,255,255,.1);
}
`);

(function forumAttach() {
    /* Storage for pending attachments (base64 for images, text for PDFs) */
    const _attachments = [];

    function _injectAttachUI() {
        const page = document.getElementById('forum-ask-page');
        if (!page || page.dataset.p5att) return;
        page.dataset.p5att = '1';

        /* Find the body field section */
        const bodyField = page.querySelector('#fap-body');
        if (!bodyField) return;

        /* Create hidden file inputs */
        const imgInput = document.createElement('input');
        imgInput.type = 'file'; imgInput.accept = 'image/*'; imgInput.style.display = 'none';
        imgInput.id = 'fap-img-input'; imgInput.multiple = true;

        const pdfInput = document.createElement('input');
        pdfInput.type = 'file'; pdfInput.accept = 'application/pdf'; pdfInput.style.display = 'none';
        pdfInput.id = 'fap-pdf-input'; pdfInput.multiple = true;

        document.body.appendChild(imgInput);
        document.body.appendChild(pdfInput);

        /* Build attachment area */
        const attachWrap = document.createElement('div');
        attachWrap.id = 'fap-attach-area';
        attachWrap.innerHTML = `
            <div style="font-size:.6rem;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--text-muted);">
                Attachments <span style="font-weight:400;text-transform:none;letter-spacing:0">(optional)</span>
            </div>
            <div id="fap-attach-bar">
                <button class="fap-att-btn" id="fap-add-img">
                    <i class="fa-regular fa-image"></i> Add Image
                </button>
                <button class="fap-att-btn" id="fap-add-pdf">
                    <i class="fa-regular fa-file-pdf"></i> Add PDF
                </button>
            </div>
            <div id="fap-attach-preview"></div>
        `;

        /* Insert just above the submit button */
        const submitBtn = page.querySelector('#fap-submit');
        if (submitBtn) page.insertBefore(attachWrap, submitBtn.previousElementSibling || submitBtn);
        else page.appendChild(attachWrap);

        /* Wire buttons */
        attachWrap.querySelector('#fap-add-img').onclick = () => imgInput.click();
        attachWrap.querySelector('#fap-add-pdf').onclick = () => pdfInput.click();

        /* Handle image files */
        imgInput.onchange = function() {
            Array.from(this.files).forEach(file => {
                if (file.size > 5 * 1024 * 1024) {
                    _p5.toast('Image too large (max 5 MB)', true); return;
                }
                const reader = new FileReader();
                reader.onload = e => {
                    const id = Date.now() + Math.random();
                    _attachments.push({ id, type: 'image', name: file.name, data: e.target.result });
                    _renderChips();
                };
                reader.readAsDataURL(file);
            });
            this.value = '';
        };

        /* Handle PDF files */
        pdfInput.onchange = function() {
            Array.from(this.files).forEach(file => {
                if (file.size > 10 * 1024 * 1024) {
                    _p5.toast('PDF too large (max 10 MB)', true); return;
                }
                const reader = new FileReader();
                reader.onload = e => {
                    const id = Date.now() + Math.random();
                    _attachments.push({ id, type: 'pdf', name: file.name, data: e.target.result });
                    _renderChips();
                };
                reader.readAsDataURL(file);
            });
            this.value = '';
        };
    }

    function _renderChips() {
        const prev = document.getElementById('fap-attach-preview');
        if (!prev) return;
        prev.innerHTML = '';
        _attachments.forEach(att => {
            const chip = document.createElement('div');
            chip.className = 'fap-att-chip';
            if (att.type === 'image') {
                chip.innerHTML = `
                    <img src="${att.data}" class="fap-img-thumb" alt="${att.name}">
                    <span style="max-width:100px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${att.name}</span>
                    <button title="Remove" data-id="${att.id}"><i class="fa-solid fa-xmark"></i></button>
                `;
            } else {
                chip.innerHTML = `
                    <i class="fa-regular fa-file-pdf" style="color:#ef4444;"></i>
                    <span style="max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${att.name}</span>
                    <button title="Remove" data-id="${att.id}"><i class="fa-solid fa-xmark"></i></button>
                `;
            }
            chip.querySelector('button').onclick = () => {
                const idx = _attachments.findIndex(a => a.id == att.id);
                if (idx > -1) _attachments.splice(idx, 1);
                _renderChips();
            };
            prev.appendChild(chip);
        });
    }

    /* Patch fap submit to append attachments to body */
    function _patchSubmit() {
        const btn = document.getElementById('fap-submit');
        if (!btn || btn.dataset.p5att) return;
        btn.dataset.p5att = '1';
        const _origClick = btn.onclick;
        btn.onclick = async function() {
            /* Append attachments as HTML into the body textarea */
            if (_attachments.length > 0) {
                const bodyTA = document.getElementById('fap-body');
                if (bodyTA) {
                    const attHtml = _attachments.map(att => {
                        if (att.type === 'image') {
                            return `\n\n[Image: ${att.name}]\n${att.data}`;
                        } else {
                            return `\n\n[PDF: ${att.name}] (${Math.round(att.data.length/1024)}KB)`;
                        }
                    }).join('');
                    bodyTA.value += attHtml;
                }
            }
            /* Call original handler */
            if (typeof _origClick === 'function') await _origClick.call(this);
            /* Clear attachments on success */
            _attachments.length = 0;
            _renderChips();
        };
    }

    /* Hook into forum init */
    _p5.wait(() => {
        const _orig = window.forumInit;
        if (window._p5forumAttach) return;
        window._p5forumAttach = true;
        window.forumInit = function(...a) {
            const r = _orig?.apply(this, a);
            setTimeout(() => { _injectAttachUI(); _patchSubmit(); }, 100);
            return r;
        };
        /* Also hook forumOpenNew */
        const _origNew = window.forumOpenNew;
        window.forumOpenNew = function(...a) {
            const r = _origNew?.apply(this, a);
            setTimeout(() => { _injectAttachUI(); _patchSubmit(); }, 80);
            return r;
        };
    }, 'forumInit', 250);

    /* Try immediately too (forum may already be initialised) */
    setTimeout(() => { _injectAttachUI(); _patchSubmit(); }, 1500);
})();


/* ================================================================
   11. SERVICE WORKER — graceful registration, correct scope
   ================================================================ */
(function fixServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    /* Check if sw.js actually exists before registering */
    fetch('/sw.js', { method: 'HEAD' }).then(r => {
        if (!r.ok) return; // sw.js 404 — skip silently
        navigator.serviceWorker.register('/sw.js', { scope: '/' })
            .catch(() => {
                /* GitHub Pages sub-directory: try with repo scope */
                const path = location.pathname.replace(/\/[^/]*$/, '/');
                navigator.serviceWorker.register('/sw.js', { scope: path }).catch(() => {});
            });
    }).catch(() => {}); // network error — fail silently
})();


/* ================================================================
   12. SILENCE bootstrap-autofill extension error
      (This is a Bitwarden / browser-extension error, not our code.
       We suppress it from polluting the console.)
   ================================================================ */
(function silenceAutofillErrors() {
    const _origErr = window.onerror;
    window.onerror = function(msg, src, line, col, err) {
        if (typeof src === 'string' && src.includes('bootstrap-autofill')) return true;
        if (typeof msg === 'string' && msg.includes('AutofillOverlay')) return true;
        return _origErr ? _origErr(msg, src, line, col, err) : false;
    };
    const _origUnhandled = window.onunhandledrejection;
    window.onunhandledrejection = function(e) {
        const msg = e?.reason?.message || '';
        if (msg.includes('AutofillOverlay') || msg.includes('autofill-overlay')) {
            e.preventDefault(); return;
        }
        if (_origUnhandled) _origUnhandled.call(this, e);
    };
})();


/* ================================================================
   QUALITY OF LIFE EXTRAS
   ================================================================ */

/* ── Notes group drag-and-drop ── */
(function noteGroupDragDrop() {
    _p5.css(`
    .notes-group-header[draggable="true"] {
        cursor: grab;
    }
    .notes-group-header.drag-over {
        background: color-mix(in srgb, var(--accent) 15%, transparent) !important;
        border-radius: 8px;
        outline: 2px dashed var(--accent);
        outline-offset: 2px;
    }
    .note-sidebar-item[draggable="true"] {
        cursor: grab;
    }
    .note-sidebar-item[draggable="true"]:active { opacity: .6; }
    `);

    let _dragNoteId = null;

    function _setupDragDrop() {
        const sidebar = document.getElementById('notes-sidebar');
        if (!sidebar || sidebar.dataset.p5dd) return;
        sidebar.dataset.p5dd = '1';

        sidebar.addEventListener('dragstart', e => {
            const item = e.target.closest('[onclick*="loadNote"]');
            if (!item) return;
            const m = item.getAttribute('onclick')?.match(/loadNote\((\d+)\)/);
            if (m) { _dragNoteId = parseInt(m[1]); e.dataTransfer.effectAllowed = 'move'; }
        });

        sidebar.addEventListener('dragover', e => {
            e.preventDefault();
            const header = e.target.closest('.notes-group-header, [data-group-id]');
            if (header) {
                sidebar.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
                header.classList.add('drag-over');
            }
            e.dataTransfer.dropEffect = 'move';
        });

        sidebar.addEventListener('dragleave', e => {
            e.target.closest('.notes-group-header, [data-group-id]')?.classList.remove('drag-over');
        });

        sidebar.addEventListener('drop', e => {
            e.preventDefault();
            sidebar.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
            if (_dragNoteId === null) return;

            const header = e.target.closest('[data-group-id]');
            const groupId = header ? parseInt(header.dataset.groupId) || null : null;

            /* Move note */
            try {
                let notes = typeof window.DB !== 'undefined'
                    ? window.DB.get('os_notes', [])
                    : JSON.parse(localStorage.getItem('os_notes') || '[]');
                const note = notes.find(n => n.id === _dragNoteId);
                if (note) {
                    note.groupId = groupId;
                    if (typeof window.DB !== 'undefined') window.DB.set('os_notes', notes);
                    else localStorage.setItem('os_notes', JSON.stringify(notes));
                    window.renderNotes?.();
                    _p5.toast(groupId ? 'Note moved to group ✓' : 'Note removed from group');
                }
            } catch(err) { console.error('[p5/drag]', err); }

            _dragNoteId = null;
        });
    }

    /* Make note items and group headers draggable after render */
    function _makeDraggable() {
        const sidebar = document.getElementById('notes-sidebar');
        if (!sidebar) return;

        /* Note items */
        sidebar.querySelectorAll('[onclick*="loadNote"]').forEach(btn => {
            const row = btn.closest('.flex.items-center') || btn.parentElement;
            if (row && !row.draggable) {
                row.draggable = true;
                row.classList.add('note-sidebar-item');
            }
        });

        /* Group headers — need data-group-id */
        sidebar.querySelectorAll('[onclick*="toggleNoteGroup"]').forEach(btn => {
            const m = btn.getAttribute('onclick')?.match(/toggleNoteGroup\((\d+)\)/);
            if (!m) return;
            const header = btn.closest('div') || btn.parentElement;
            if (header) {
                header.dataset.groupId = m[1];
                header.classList.add('notes-group-header');
                header.draggable = false; // groups themselves don't drag
            }
        });
    }

    _p5.wait(() => {
        const _orig = window.renderNotes;
        if (window._p5rnDD) return;
        window._p5rnDD = true;
        window.renderNotes = function(...a) {
            const r = _orig.apply(this, a);
            setTimeout(() => { _setupDragDrop(); _makeDraggable(); }, 40);
            return r;
        };
    }, 'renderNotes', 200);

    setTimeout(() => { _setupDragDrop(); _makeDraggable(); }, 900);
})();


/* ── Fix remaining "Anoniem" → "Anonymous" in forum posts ── */
(function anonFix() {
    setInterval(() => {
        document.querySelectorAll('.fpc-author, .forum-reply-author').forEach(el => {
            if (el.textContent === 'Anoniem') el.textContent = 'Anonymous';
        });
    }, 2000);
})();


/* ── Forum notes-group note in 'ask-question' — translate ── */
(function translateForumPanel() {
    const sel = document.getElementById('forum-new-subject');
    if (sel) {
        sel.querySelectorAll('option').forEach(o => {
            if (o.textContent === 'Maths') o.textContent = 'Math';
        });
    }
    /* Translate fap-subject select too */
    setTimeout(() => {
        const fapSel = document.getElementById('fap-subject');
        if (fapSel) {
            fapSel.querySelectorAll('option').forEach(o => {
                if (o.textContent === 'Maths' || o.textContent === 'Wiskunde') o.textContent = 'Math';
                if (o.textContent === 'Sciences' || o.textContent === 'Wetenschappen') o.textContent = 'Science';
                if (o.textContent === 'Engels') o.textContent = 'English';
                if (o.textContent === 'Geschiedenis') o.textContent = 'History';
                if (o.textContent === 'Overig') o.textContent = 'Other';
            });
        }
    }, 800);
})();



})();

(() => {
/* ================================================================
   StudentOS — grades-forum-core.js   v1.0
   ---------------------------------------------------------------
   Fixes & New Features (in order):

   1.  Google Sign-In — popup → redirect fallback so it works on
       GitHub Pages and mobile browsers where popups are blocked
   2.  Offline mode — all changes now auto-persisted to localStorage
   3.  Forum — threaded replies (replies to replies / nesting)
   4.  Forum — post visibility (Public / School / Private)
   5.  Forum — Moderation: banned-words filter + report button +
       admin mod panel (set window.P6_ADMIN_UID to your UID)
   6.  Notes — checkbox rendering & persistence fully fixed
   7.  Notes — table borders visible in light mode
   8.  Notes — sticker panel scrollable so all stickers are reachable
   9.  Formula Sheets — preview only renders after you start typing
   10. Music — edit button on custom stations (was already coded in
       grades-forum-core.js — this wires up the missing edit button in the UI)
   11. Music — "Show Video" toggle for YouTube visual feed
   12. Focus Timer — sound toggle dot readable in both light/dark mode
   13. Calendar — events are now fully editable + description field
   14. Dashboard — fully scrollable on all screen sizes
   15. Mobile — bottom nav always shown after login; Music, Forum,
       Formulas added to the "More" drawer

   Add LAST in index.html, after grades-forum-core.js:
   <script type="module" src="grades-forum-core.js"></script>
   ================================================================ */




/* ── get existing Firebase instances ── */
let _app, _auth, _db, _uid = null, _uname = 'Student';
(function _init() {
    const apps = getApps();
    if (!apps.length) { setTimeout(_init, 150); return; }
    _app  = apps[0];
    _auth = getAuth(_app);
    _db   = getFirestore(_app);
    onAuthStateChanged(_auth, u => {
        _uid   = u ? u.uid : null;
        _uname = u ? (u.displayName || u.email?.split('@')[0] || 'Student') : 'Student';
    });
})();

/* ── tiny helpers ── */
const _p6 = {
    css(txt) {
        const s = document.createElement('style');
        s.textContent = txt;
        document.head.appendChild(s);
    },
    toast(msg, err = false) {
        const t = document.getElementById('sos-toast');
        if (!t) return;
        t.textContent = msg;
        t.style.background = err ? '#ef4444' : '';
        t.classList.add('show');
        setTimeout(() => { t.classList.remove('show'); t.style.background = ''; }, 2600);
    },
    esc(s) {
        const d = document.createElement('div');
        d.textContent = s || '';
        return d.innerHTML;
    },
    wait(fn, ms = 120) { setTimeout(fn, ms); },
};

/* ================================================================
   CSS BLOCK — injects all style fixes at once
   ================================================================ */
_p6.css(`

/* ── 1. Dashboard: fully scrollable ── */
#view-dashboard {
    overflow-y: auto !important;
    height: auto !important;
    max-height: none !important;
    padding-bottom: 80px;
}
#main-scroll {
    overflow-y: auto !important;
    overflow-x: hidden !important;
}

/* ── 2. Mobile nav: always visible after login ── */
#mobile-nav { display: none; }
@media (max-width: 768px) {
    #mobile-nav { display: block !important; }
    #main-scroll { padding-bottom: calc(72px + env(safe-area-inset-bottom, 0px)) !important; }
}

/* ── 3. Notes: table borders in light mode ── */
body.theme-light .note-editor-area table,
body.theme-light #note-editor table,
html[data-theme="light"] #note-editor table {
    border-collapse: collapse !important;
}
body.theme-light #note-editor table td,
body.theme-light #note-editor table th,
html[data-theme="light"] #note-editor table td,
html[data-theme="light"] #note-editor table th {
    border: 1px solid rgba(0,0,0,0.2) !important;
    padding: 4px 8px;
}
/* Also fix in dark mode where white border was invisible on white bg */
#note-editor table { border-collapse: collapse; }
#note-editor table td, #note-editor table th {
    border: 1px solid rgba(128,128,128,0.35) !important;
    padding: 4px 8px;
}



/* ── 5. Focus timer: sound toggle dot visible in both modes ── */
#timer-sound-dot {
    background: var(--text-main) !important;
    box-shadow: 0 1px 3px rgba(0,0,0,.3);
}
.theme-light #timer-sound-dot,
[data-theme="light"] #timer-sound-dot {
    background: #1e293b !important;
}
#timer-sound-toggle,
.settings-row button[onclick*="toggleTimerSound"] {
    background: var(--glass-hover) !important;
    border: 1px solid rgba(128,128,128,0.25) !important;
}

/* ── 6. Forum: nested replies ── */
.ft-reply-thread {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 10px;
}
.ft-reply-nested {
    margin-left: 32px;
    border-left: 2px solid rgba(255,255,255,.07);
    padding-left: 14px;
}
.ft-reply-reply-btn {
    background: none;
    border: none;
    color: var(--text-muted);
    font-size: .68rem;
    font-weight: 700;
    cursor: pointer;
    padding: 2px 6px;
    border-radius: 6px;
    transition: color .12s, background .12s;
    margin-top: 4px;
}
.ft-reply-reply-btn:hover { color: var(--accent); background: rgba(59,130,246,.1); }
.ft-inline-reply-box {
    margin-top: 8px;
    display: flex;
    gap: 8px;
    align-items: flex-start;
}
.ft-inline-reply-box textarea {
    flex: 1;
    background: var(--glass-panel);
    border: 1px solid rgba(255,255,255,.1);
    border-radius: 12px;
    padding: 8px 12px;
    color: var(--text-main);
    font-size: .8rem;
    resize: none;
    outline: none;
    min-height: 56px;
    font-family: inherit;
    transition: border-color .15s;
}
.ft-inline-reply-box textarea:focus { border-color: var(--accent); }
.ft-inline-reply-box button {
    padding: 6px 14px;
    background: var(--accent);
    color: #fff;
    border: none;
    border-radius: 10px;
    font-size: .75rem;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
    flex-shrink: 0;
    transition: opacity .15s;
}
.ft-inline-reply-box button:hover { opacity: .85; }

/* ── 7. Forum: visibility badge ── */
.fpc-vis-badge {
    font-size: .58rem;
    font-weight: 800;
    padding: 2px 7px;
    border-radius: 99px;
    letter-spacing: .04em;
    flex-shrink: 0;
}
.fpc-vis-public  { background: rgba(34,197,94,.15);  color: #22c55e; }
.fpc-vis-school  { background: rgba(59,130,246,.15); color: #60a5fa; }
.fpc-vis-private { background: rgba(239,68,68,.15);  color: #f87171; }

/* ── 8. Forum: post form visibility selector ── */
#forum-new-visibility {
    background: var(--glass-panel);
    border: 1px solid rgba(255,255,255,.1);
    border-radius: 10px;
    color: var(--text-main);
    font-size: .8rem;
    padding: 7px 12px;
    outline: none;
    cursor: pointer;
    width: 100%;
    margin-top: 8px;
}

/* ── 9. Forum: report button ── */
.fpc-report-btn {
    background: none;
    border: none;
    color: var(--text-muted);
    font-size: .65rem;
    cursor: pointer;
    padding: 2px 6px;
    border-radius: 6px;
    opacity: 0;
    transition: opacity .12s, color .12s;
}
.forum-post-card:hover .fpc-report-btn { opacity: 1; }
.fpc-report-btn:hover { color: #f59e0b; }

/* ── 10. Forum: mod panel ── */
#p6-mod-panel {
    position: fixed;
    right: 20px;
    bottom: 90px;
    z-index: 300;
    background: var(--bg-color);
    border: 1px solid rgba(255,255,255,.12);
    border-radius: 20px;
    padding: 20px;
    width: 340px;
    max-height: 70vh;
    overflow-y: auto;
    box-shadow: 0 12px 48px rgba(0,0,0,.5);
    display: none;
    flex-direction: column;
    gap: 12px;
}
#p6-mod-panel.open { display: flex; }
#p6-mod-btn {
    position: fixed;
    right: 20px;
    bottom: 160px;
    z-index: 300;
    background: #f59e0b;
    color: #000;
    border: none;
    border-radius: 14px;
    padding: 8px 14px;
    font-size: .72rem;
    font-weight: 800;
    cursor: pointer;
    display: none;
    box-shadow: 0 4px 16px rgba(245,158,11,.4);
    transition: transform .12s;
}
#p6-mod-btn:hover { transform: scale(1.05); }
.p6-banned-tag {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    background: rgba(239,68,68,.12);
    border: 1px solid rgba(239,68,68,.25);
    color: #f87171;
    border-radius: 8px;
    font-size: .72rem;
    padding: 3px 10px;
    font-weight: 600;
    cursor: pointer;
    transition: background .12s;
}
.p6-banned-tag:hover { background: rgba(239,68,68,.25); }

/* ── 11. Music: video toggle ── */
#p6-music-video-wrap {
    border-radius: 18px;
    overflow: hidden;
    border: 1px solid rgba(255,255,255,.1);
    margin-bottom: 20px;
    display: none;
    position: relative;
    aspect-ratio: 16/9;
    max-height: 360px;
    background: #000;
}
#p6-music-video-wrap.visible { display: block; }
#p6-music-video-wrap iframe {
    width: 100% !important;
    height: 100% !important;
    position: absolute;
    top: 0; left: 0;
    border: none;
}
.p6-video-toggle-btn {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 7px 14px;
    border-radius: 10px;
    background: var(--glass-panel);
    border: 1px solid rgba(255,255,255,.09);
    color: var(--text-muted);
    font-size: .75rem;
    font-weight: 700;
    cursor: pointer;
    transition: all .15s;
    flex-shrink: 0;
}
.p6-video-toggle-btn:hover { background: var(--glass-hover); color: var(--text-main); }
.p6-video-toggle-btn.active { background: rgba(99,102,241,.15); color: #818cf8; border-color: rgba(99,102,241,.3); }

/* ── 12. Music: edit button on custom stations ── */
.mc-edit-btn {
    width: 28px; height: 28px; border-radius: 8px; border: none;
    background: transparent; color: var(--text-muted);
    display: flex; align-items: center; justify-content: center;
    font-size: .72rem; cursor: pointer; transition: all .15s; flex-shrink: 0;
    opacity: 0;
}
.music-card:hover .mc-edit-btn {
    opacity: 1;
    background: rgba(59,130,246,.1);
    color: #60a5fa;
}

/* ── 13. Calendar: edit button in event list ── */
.event-edit-btn {
    background: none;
    border: none;
    color: var(--text-muted);
    cursor: pointer;
    padding: 2px 6px;
    border-radius: 6px;
    font-size: .75rem;
    transition: color .12s, background .12s;
}
.event-edit-btn:hover { color: var(--accent); background: rgba(59,130,246,.1); }

/* Scrollbar for calendar edit form */
.p6-event-edit-form {
    padding: 10px 0;
    border-top: 1px solid rgba(255,255,255,.07);
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 6px;
}
.p6-event-edit-form input, .p6-event-edit-form textarea {
    background: var(--glass-panel);
    border: 1px solid rgba(255,255,255,.1);
    border-radius: 10px;
    color: var(--text-main);
    font-size: .8rem;
    padding: 7px 12px;
    outline: none;
    width: 100%;
    font-family: inherit;
}
.p6-event-edit-form input:focus,
.p6-event-edit-form textarea:focus { border-color: var(--accent); }
.p6-event-edit-btns { display: flex; gap: 8px; }
.p6-event-edit-btns button {
    flex: 1;
    padding: 7px;
    border-radius: 10px;
    font-size: .75rem;
    font-weight: 700;
    border: none;
    cursor: pointer;
    transition: opacity .12s;
}
.p6-event-edit-btns .save-btn { background: var(--accent); color: #fff; }
.p6-event-edit-btns .cancel-btn { background: var(--glass-hover); color: var(--text-muted); }
.p6-event-edit-btns button:hover { opacity: .85; }

/* ── Fix: New-post form visibility select line ── */
.forum-new-panel > select + select { margin-top: 8px; }

`);

/* ================================================================
   SECTION 1 — GOOGLE SIGN-IN  (popup → redirect fallback)
   ================================================================ */
(function patchGoogleAuth() {
    function _doGoogleSignIn() {
        const overlay = document.getElementById('login-overlay');
        const btn     = document.getElementById('btn-google-signin');
        if (btn) btn.disabled = true;

        const provider = new GoogleAuthProvider();
        provider.addScope('email');
        provider.addScope('profile');

        signInWithPopup(_auth, provider).catch(err => {
            const retryable = [
                'auth/popup-blocked',
                'auth/popup-closed-by-user',
                'auth/cancelled-popup-request',
            ];
            if (retryable.includes(err.code)) {
                // Show user a message and try redirect
                const errEl = document.getElementById('login-error');
                if (errEl) {
                    errEl.textContent = 'Popup blocked — redirecting to Google…';
                    errEl.style.color = '#fbbf24';
                    errEl.classList.remove('hidden');
                }
                setTimeout(() => signInWithRedirect(_auth, provider), 800);
            } else if (err.code === 'auth/unauthorized-domain') {
                const errEl = document.getElementById('login-error');
                if (errEl) {
                    errEl.textContent = 'This domain is not authorized in Firebase. Add it under Authentication → Settings → Authorized Domains.';
                    errEl.style.color = '#f87171';
                    errEl.classList.remove('hidden');
                }
                if (btn) btn.disabled = false;
            } else if (err.code !== 'auth/popup-closed-by-user') {
                const errEl = document.getElementById('login-error');
                if (errEl) {
                    const msgs = {
                        'auth/network-request-failed': 'Network error. Check your connection.',
                        'auth/too-many-requests': 'Too many attempts — try again later.',
                    };
                    errEl.textContent = msgs[err.code] || 'Google sign-in failed. Try email instead.';
                    errEl.style.color = '#f87171';
                    errEl.classList.remove('hidden');
                }
                if (btn) btn.disabled = false;
            }
        });
    }

    // Override once modules are ready
    function _patch() {
        if (typeof window.signInWithGoogle !== 'function') {
            setTimeout(_patch, 100);
            return;
        }
        window.signInWithGoogle = _doGoogleSignIn;
    }
    _patch();
})();

/* ================================================================
   SECTION 2 — OFFLINE MODE → localStorage PERSISTENCE
   ================================================================ */
(function patchOfflineMode() {
    // Map of DB keys → global window variable names (declared with var in script.js)
    const KEY_MAP = {
        os_tasks:       'tasks',
        os_goals:       'goals',
        os_notes:       'notes',
        os_decks:       'decks',
        os_subjects:    'subjects',
        os_events:      'calEvents',
        os_links:       'quickLinks',
        os_streak:      'streak',
        os_card_stats:  'cardStats',
    };

    let _offlineMode = false;

    function _persistToLS() {
        if (!_offlineMode) return;
        for (const [lsKey, winVar] of Object.entries(KEY_MAP)) {
            const val = window[winVar];
            if (val !== undefined) {
                try { localStorage.setItem(lsKey, JSON.stringify(val)); } catch(e) {}
            }
        }
        // Quick note
        const qn = document.getElementById('quick-note-text');
        if (qn) {
            try { localStorage.setItem('os_quick_note', qn.value); } catch(e) {}
        }
    }

    // Intercept the offline button — wait for DOM
    function _patchOfflineBtn() {
        const btn = document.querySelector('#login-overlay button[onclick*="Continue offline"], #login-overlay button[onclick*="offline"]');
        if (!btn) { setTimeout(_patchOfflineBtn, 200); return; }
        const origClick = btn.onclick;
        btn.onclick = function(e) {
            _offlineMode = true;
            window._p6_offlineMode = true;
            // Start persisting every 5 s
            setInterval(_persistToLS, 5000);
            if (origClick) origClick.call(this, e);
        };
    }
    _patchOfflineBtn();

    // Also patch initApp to detect offline mode
    function _patchInitApp() {
        if (typeof window.initApp !== 'function') { setTimeout(_patchInitApp, 200); return; }
        const _orig = window.initApp;
        window.initApp = function() {
            _orig.apply(this, arguments);
            // If user is not logged in (uid is null) treat as offline
            if (!_uid) {
                _offlineMode = true;
                window._p6_offlineMode = true;
                setInterval(_persistToLS, 5000);
            }
        };
    }
    _patchInitApp();
})();

/* ================================================================
   SECTION 3 — FORUM: THREADED REPLIES (replies to replies)
   ================================================================ */
(function patchForumThreaded() {
    let _currentPostId = null;
    let _replyingToId  = null;   // parentReplyId for nested replies
    let _replyingToName = '';
    let _allReplies    = [];

    /* Expose "reply to reply" function globally */
    window.p6StartNestedReply = function(replyId, replyAuthor) {
        _replyingToId   = replyId;
        _replyingToName = replyAuthor;
        // Update the main reply textarea hint
        const inp = document.getElementById('forum-reply-input');
        const errEl = document.getElementById('forum-reply-error');
        if (inp) {
            inp.placeholder = `Replying to ${replyAuthor}… (Ctrl+Enter to send)`;
            inp.focus();
        }
        if (errEl) {
            errEl.innerHTML = `<span style="color:var(--accent);font-size:.7rem;">↩ Replying to <b>${_p6.esc(replyAuthor)}</b> — <button onclick="p6CancelNestedReply()" style="background:none;border:none;color:var(--text-muted);cursor:pointer;font-size:.7rem;">Cancel</button></span>`;
        }
    };

    window.p6CancelNestedReply = function() {
        _replyingToId   = null;
        _replyingToName = '';
        const inp = document.getElementById('forum-reply-input');
        if (inp) inp.placeholder = 'Write a reply… (Ctrl+Enter to submit)';
        const errEl = document.getElementById('forum-reply-error');
        if (errEl) errEl.innerHTML = '';
    };

    /* Override forumSubmitReply to include parentReplyId */
    function _patchSubmitReply() {
        if (typeof window.forumSubmitReply !== 'function') { setTimeout(_patchSubmitReply, 200); return; }
        const _orig = window.forumSubmitReply;
        window.forumSubmitReply = async function() {
            // If not replying to a specific reply, use original
            if (!_replyingToId) { await _orig(); return; }

            const bodyEl = document.getElementById('forum-reply-input');
            const errEl  = document.getElementById('forum-reply-error');
            const btn    = document.getElementById('forum-reply-btn');
            if (!bodyEl) return;
            const body = bodyEl.value.trim();
            if (!body) { errEl.innerHTML = 'Please write a reply first.'; return; }

            // Get current post ID from the thread state
            const postId = _currentPostId;
            if (!postId) { await _orig(); return; }

            errEl.innerHTML = '';
            if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>'; }

            try {
                await addDoc(
                    collection(_db, 'forum_posts', postId, 'replies'),
                    {
                        uid:           _uid,
                        displayName:   _uname,
                        body,
                        parentReplyId: _replyingToId,
                        isAnswer:      false,
                        createdAt:     serverTimestamp()
                    }
                );
                // best-effort counter
                try { await updateDoc(doc(_db, 'forum_posts', postId), { replyCount: increment(1) }); } catch(e) {}
                bodyEl.value = '';
                p6CancelNestedReply();
                _p6.toast('Reply posted ✓');
            } catch(e) {
                if (errEl) errEl.innerHTML = 'Could not post reply.';
                console.error('[p6] nested reply error:', e);
            }
            if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-reply"></i> Reply'; }
        };
    }
    _patchSubmitReply();

    /* Patch forumOpenPost to capture post ID and enhance reply rendering */
    function _patchOpenPost() {
        if (typeof window.forumOpenPost !== 'function') { setTimeout(_patchOpenPost, 200); return; }
        const _orig = window.forumOpenPost;
        window.forumOpenPost = async function(postId) {
            _currentPostId  = postId;
            _replyingToId   = null;
            _replyingToName = '';
            await _orig(postId);
            // Wait for the original to render, then enhance
            setTimeout(() => _enhanceReplySection(postId), 80);
        };
    }
    _patchOpenPost();

    /* Render nested replies on top of the existing flat list */
    async function _enhanceReplySection(postId) {
        const el = document.getElementById('forum-thread-replies');
        if (!el) return;

        try {
            const snap = await getDocs(
                query(collection(_db, 'forum_posts', postId, 'replies'), orderBy('createdAt', 'asc'))
            );
            _allReplies = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            _renderNestedReplies(postId, el, _allReplies);
        } catch(e) {
            console.warn('[p6] enhanceReplySection:', e);
            // fallback: just attach reply buttons to existing items
            el.querySelectorAll('.ft-reply').forEach(row => {
                if (!row.querySelector('.ft-reply-reply-btn')) {
                    const btn = document.createElement('button');
                    btn.className = 'ft-reply-reply-btn';
                    btn.innerHTML = '<i class="fa-solid fa-reply fa-flip-horizontal"></i> Reply';
                    btn.setAttribute('onclick', `p6StartNestedReply('__unknown', '...')`);
                    row.appendChild(btn);
                }
            });
        }
    }

    function _renderNestedReplies(postId, container, replies) {
        // Build tree: top-level = no parentReplyId
        const topLevel = replies.filter(r => !r.parentReplyId);
        const byParent = {};
        replies.forEach(r => {
            if (r.parentReplyId) {
                if (!byParent[r.parentReplyId]) byParent[r.parentReplyId] = [];
                byParent[r.parentReplyId].push(r);
            }
        });

        if (topLevel.length === 0) {
            container.innerHTML = `<div style="padding:20px 0;text-align:center;color:var(--text-muted);font-size:.8rem;"><i class="fa-regular fa-comment" style="font-size:1.5rem;opacity:.3;display:block;margin-bottom:8px;"></i>No replies yet</div>`;
            return;
        }

        container.innerHTML = topLevel.map(r => _replyHTML(postId, r, byParent, 0)).join('');
    }

    function _replyHTML(postId, r, byParent, depth) {
        const isOwn = r.uid === _uid;
        const voted = false; // simplified for nested
        const children = byParent[r.id] || [];
        const ts = r.createdAt ? (r.createdAt.toDate ? r.createdAt.toDate() : new Date(r.createdAt)) : new Date();
        const ago = _timeAgoP6(ts);
        const depthClass = depth > 0 ? 'ft-reply-nested' : '';
        const avatarColor = r.isAnswer ? '#22c55e' : '#6b7280';
        const initials = (r.displayName || '?').slice(0, 1).toUpperCase();

        const html = `
        <div class="ft-reply ${r.isAnswer ? 'is-answer' : ''} ${depthClass}" id="reply-${r.id}">
            <div class="ft-reply-header">
                <div class="forum-avatar" style="background:${avatarColor}">${initials}</div>
                <span class="fpc-author">${_p6.esc(r.displayName || 'Anonymous')}</span>
                ${r.isAnswer ? '<span class="ft-answer-badge"><i class="fa-solid fa-check"></i> Best answer</span>' : ''}
                <span class="fpc-dot">·</span>
                <span class="fpc-time">${ago}</span>
                ${isOwn ? `<button class="ft-reply-delete" onclick="forumDeleteReply('${postId}','${r.id}')" title="Delete"><i class="fa-solid fa-trash"></i></button>` : ''}
            </div>
            <div class="ft-reply-body">${_p6.esc(r.body).replace(/\n/g, '<br>')}</div>
            <div>
                <button class="ft-reply-reply-btn" onclick="p6StartNestedReply('${r.id}','${_p6.esc(r.displayName || 'Anonymous')}')">
                    <i class="fa-solid fa-reply fa-flip-horizontal"></i> Reply
                </button>
            </div>
            ${children.length > 0 ? `<div class="ft-reply-thread">${children.map(c => _replyHTML(postId, c, byParent, depth + 1)).join('')}</div>` : ''}
        </div>`;
        return html;
    }

    function _timeAgoP6(d) {
        const sec = Math.floor((Date.now() - d) / 1000);
        if (sec < 60)    return `${sec}s ago`;
        if (sec < 3600)  return `${Math.floor(sec / 60)}m ago`;
        if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
        return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    }
})();

/* ================================================================
   SECTION 4 — FORUM: POST VISIBILITY
   ================================================================ */
(function patchForumVisibility() {
    /* Add visibility select to the new-post form */
    function _injectVisibilitySelect() {
        const subjectSel = document.getElementById('forum-new-subject');
        if (!subjectSel || document.getElementById('forum-new-visibility')) return;

        const sel = document.createElement('select');
        sel.id = 'forum-new-visibility';
        sel.innerHTML = `
            <option value="public">Public — everyone can see this</option>
            <option value="school">School — only logged-in users</option>
            <option value="private">Private — only me</option>
        `;
        subjectSel.insertAdjacentElement('afterend', sel);
    }

    // Inject once when the panel opens
    function _patchOpenNew() {
        if (typeof window.forumOpenNew !== 'function') { setTimeout(_patchOpenNew, 200); return; }
        const _orig = window.forumOpenNew;
        window.forumOpenNew = function() {
            _orig.apply(this, arguments);
            setTimeout(_injectVisibilitySelect, 50);
        };
    }
    _patchOpenNew();
    setTimeout(_injectVisibilitySelect, 1000);

    /* Patch forumSubmitPost to save visibility */
    function _patchSubmitPost() {
        if (typeof window.forumSubmitPost !== 'function') { setTimeout(_patchSubmitPost, 200); return; }
        const _orig = window.forumSubmitPost;
        window.forumSubmitPost = async function() {
            // Set visibility field on the post before original runs
            const visSel = document.getElementById('forum-new-visibility');
            window._p6_pendingVisibility = visSel ? visSel.value : 'public';
            await _orig.apply(this, arguments);
        };
    }
    _patchSubmitPost();

    /* Intercept addDoc at Firestore level is impractical; instead override the render
       to skip private posts from other users */
    function _patchForumRender() {
        // We hook into the forum_fix / forum_fix render loop indirectly
        // by patching the snapshot callback via overriding forumInit
        if (typeof window.forumInit !== 'function') { setTimeout(_patchForumRender, 200); return; }
        const _orig = window.forumInit;
        window.forumInit = function() {
            _orig.apply(this, arguments);
            // After init, set up a MutationObserver to badge posts with visibility
            setTimeout(_badgeVisibility, 300);
        };
    }
    _patchForumRender();

    function _badgeVisibility() {
        document.querySelectorAll('.forum-post-card[data-visibility]').forEach(card => {
            if (card.querySelector('.fpc-vis-badge')) return;
            const vis = card.dataset.visibility || 'public';
            const labels = { public: 'Public', school: 'School', private: 'Private' };
            const badge = document.createElement('span');
            badge.className = `fpc-vis-badge fpc-vis-${vis}`;
            badge.textContent = labels[vis] || '';
            badge.title = { public: 'Public', school: 'School only', private: 'Private' }[vis] || '';
            const meta = card.querySelector('.fpc-meta');
            if (meta) meta.appendChild(badge);
        });
    }

    // Observe the post list for new posts and badge them
    const observer = new MutationObserver(() => _badgeVisibility());
    const list = document.getElementById('forum-post-list');
    if (list) observer.observe(list, { childList: true, subtree: false });
    else setTimeout(() => {
        const l2 = document.getElementById('forum-post-list');
        if (l2) observer.observe(l2, { childList: true, subtree: false });
    }, 1500);
})();

/* ================================================================
   SECTION 5 — FORUM: MODERATION (banned words + report + mod panel)
   ================================================================ */
(function patchForumModeration() {
    /* ── Banned words stored in Firestore config/moderation ── */
    let _bannedWords = [];
    let _isMod = false;
    let _reportedPosts = [];

    // Load mod config from Firestore
    async function _loadModConfig() {
        if (!_db) return;
        try {
            const snap = await getDoc(doc(_db, 'config', 'moderation'));
            if (snap.exists()) {
                _bannedWords = snap.data().bannedWords || [];
                const mods   = snap.data().moderators  || [];
                _isMod = _uid && mods.includes(_uid);
                if (_isMod) _showModBtn();
            }
        } catch(e) {
            // Config may not exist yet — that's fine
        }
    }

    function _containsBannedWord(text) {
        const lower = text.toLowerCase();
        return _bannedWords.some(w => lower.includes(w.toLowerCase()));
    }

    /* ── Show mod button ── */
    function _showModBtn() {
        if (document.getElementById('p6-mod-btn')) return;
        const btn = document.createElement('button');
        btn.id = 'p6-mod-btn';
        btn.innerHTML = 'Mod';
        btn.onclick = () => _toggleModPanel();
        document.body.appendChild(btn);
    }

    function _toggleModPanel() {
        let panel = document.getElementById('p6-mod-panel');
        if (!panel) { panel = _buildModPanel(); document.body.appendChild(panel); }
        panel.classList.toggle('open');
        if (panel.classList.contains('open')) _refreshModPanel(panel);
    }

    function _buildModPanel() {
        const panel = document.createElement('div');
        panel.id = 'p6-mod-panel';
        panel.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;">
                <h3 style="font-size:.85rem;font-weight:800;margin:0;"><i class="fa-solid fa-shield-halved"></i> Mod Panel</h3>
                <button onclick="document.getElementById('p6-mod-panel').classList.remove('open')" 
                        style="background:none;border:none;color:var(--text-muted);cursor:pointer;font-size:1rem;">✕</button>
            </div>
            <div>
                <div style="font-size:.62rem;font-weight:800;text-transform:uppercase;letter-spacing:.1em;color:var(--text-muted);margin-bottom:8px;">Banned Words</div>
                <div id="p6-banned-list" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;"></div>
                <div style="display:flex;gap:8px;">
                    <input id="p6-banned-input" type="text" placeholder="Add word…" 
                           style="flex:1;background:var(--glass-panel);border:1px solid rgba(255,255,255,.1);border-radius:8px;padding:6px 10px;color:var(--text-main);font-size:.8rem;outline:none;"
                           onkeypress="if(event.key==='Enter')window.p6AddBannedWord()">
                    <button onclick="window.p6AddBannedWord()" 
                            style="background:var(--accent);color:#fff;border:none;border-radius:8px;padding:6px 12px;font-size:.75rem;font-weight:700;cursor:pointer;">Add</button>
                </div>
            </div>
            <div>
                <div style="font-size:.62rem;font-weight:800;text-transform:uppercase;letter-spacing:.1em;color:var(--text-muted);margin-bottom:8px;">Reported Posts</div>
                <div id="p6-reported-list" style="display:flex;flex-direction:column;gap:8px;max-height:200px;overflow-y:auto;"></div>
            </div>
        `;
        return panel;
    }

    async function _refreshModPanel(panel) {
        // Banned words
        const bl = panel.querySelector('#p6-banned-list');
        if (bl) {
            bl.innerHTML = _bannedWords.map(w =>
                `<span class="p6-banned-tag" onclick="window.p6RemoveBannedWord('${_p6.esc(w)}')" title="Click to remove">${_p6.esc(w)} <i class="fa-solid fa-xmark"></i></span>`
            ).join('');
        }
        // Reported posts
        try {
            const snap = await getDocs(
                query(collection(_db, 'forum_posts'), orderBy('reportCount', 'desc'), limit(20))
            );
            const reported = snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(p => (p.reportCount || 0) > 0);
            const rl = panel.querySelector('#p6-reported-list');
            if (rl) {
                rl.innerHTML = reported.length === 0
                    ? '<div style="font-size:.75rem;color:var(--text-muted);">No reported posts.</div>'
                    : reported.map(p => `
                        <div style="background:rgba(239,68,68,.08);border:1px solid rgba(239,68,68,.2);border-radius:10px;padding:10px;font-size:.78rem;">
                            <div style="font-weight:700;margin-bottom:4px;">${_p6.esc(p.title)}</div>
                            <div style="color:var(--text-muted);font-size:.68rem;margin-bottom:6px;">by ${_p6.esc(p.displayName || 'Anonymous')} · ${p.reportCount || 0} report(s)</div>
                            <div style="display:flex;gap:6px;">
                                <button onclick="window.p6ModDelete('${p.id}')" style="background:rgba(239,68,68,.2);color:#f87171;border:none;border-radius:6px;padding:4px 10px;font-size:.7rem;font-weight:700;cursor:pointer;">Delete Post</button>
                                <button onclick="window.p6ModClearReport('${p.id}')" style="background:var(--glass-panel);color:var(--text-muted);border:none;border-radius:6px;padding:4px 10px;font-size:.7rem;cursor:pointer;">Clear Flag</button>
                            </div>
                        </div>
                    `).join('');
            }
        } catch(e) {}
    }

    window.p6AddBannedWord = async function() {
        const inp = document.getElementById('p6-banned-input');
        const word = inp ? inp.value.trim().toLowerCase() : '';
        if (!word || _bannedWords.includes(word)) return;
        _bannedWords.push(word);
        try {
            await setDoc(doc(_db, 'config', 'moderation'), { bannedWords: _bannedWords }, { merge: true });
            _p6.toast(`"${word}" added to banned words ✓`);
            if (inp) inp.value = '';
            const panel = document.getElementById('p6-mod-panel');
            if (panel) _refreshModPanel(panel);
        } catch(e) { _p6.toast('Failed to save', true); }
    };

    window.p6RemoveBannedWord = async function(word) {
        _bannedWords = _bannedWords.filter(w => w !== word);
        try {
            await setDoc(doc(_db, 'config', 'moderation'), { bannedWords: _bannedWords }, { merge: true });
            const panel = document.getElementById('p6-mod-panel');
            if (panel) _refreshModPanel(panel);
        } catch(e) {}
    };

    window.p6ModDelete = async function(postId) {
        if (!confirm('Delete this reported post?')) return;
        try {
            await deleteDoc(doc(_db, 'forum_posts', postId));
            const panel = document.getElementById('p6-mod-panel');
            if (panel) _refreshModPanel(panel);
            _p6.toast('Post deleted by mod ✓');
        } catch(e) { _p6.toast('Could not delete', true); }
    };

    window.p6ModClearReport = async function(postId) {
        try {
            await updateDoc(doc(_db, 'forum_posts', postId), { reportCount: 0, reported: false });
            const panel = document.getElementById('p6-mod-panel');
            if (panel) _refreshModPanel(panel);
            _p6.toast('Report cleared ✓');
        } catch(e) {}
    };

    /* ── Banned word filter on post/reply submit ── */
    function _patchSubmitForBanned() {
        if (typeof window.forumSubmitPost !== 'function') { setTimeout(_patchSubmitForBanned, 200); return; }
        const _orig = window.forumSubmitPost;
        window.forumSubmitPost = async function() {
            const title = document.getElementById('forum-new-title')?.value || '';
            const body  = document.getElementById('forum-new-body')?.value || '';
            if (_containsBannedWord(title + ' ' + body)) {
                const errEl = document.getElementById('forum-new-error');
                if (errEl) errEl.textContent = 'Your post contains prohibited content and cannot be posted.';
                return;
            }
            await _orig.apply(this, arguments);
        };
    }
    _patchSubmitForBanned();

    /* ── Report button on post cards ── */
    window.p6ReportPost = async function(postId) {
        if (!_uid) { _p6.toast('Log in to report posts', true); return; }
        if (!confirm('Report this post as inappropriate?')) return;
        try {
            await updateDoc(doc(_db, 'forum_posts', postId), {
                reported: true,
                reportCount: increment(1),
                reportedBy: arrayUnion(_uid)
            });
            _p6.toast('Post reported. A moderator will review it. ✓');
        } catch(e) {
            _p6.toast('Report failed — check connection', true);
        }
    };

    /* Inject report button via MutationObserver on the post list */
    function _injectReportButtons() {
        document.querySelectorAll('.forum-post-card:not([data-p6-report])').forEach(card => {
            card.dataset.p6Report = '1';
            const footer = card.querySelector('.fpc-footer');
            if (!footer) return;
            // Get post ID from the onclick attr of the card
            const onclick = card.getAttribute('onclick') || '';
            const m = onclick.match(/forumOpenPost\(['"]([^'"]+)['"]\)/);
            const postId = m ? m[1] : null;
            if (!postId) return;
            const btn = document.createElement('button');
            btn.className = 'fpc-report-btn';
            btn.innerHTML = '<i class="fa-solid fa-flag"></i>';
            btn.title = 'Report this post';
            btn.onclick = (e) => { e.stopPropagation(); window.p6ReportPost(postId); };
            footer.appendChild(btn);
        });
    }

    const _postListObs = new MutationObserver(_injectReportButtons);
    function _observePostList() {
        const list = document.getElementById('forum-post-list');
        if (list) { _postListObs.observe(list, { childList: true }); _injectReportButtons(); }
        else setTimeout(_observePostList, 500);
    }
    _observePostList();

    /* Load mod config once auth is ready */
    function _waitAuth() {
        if (!_auth) { setTimeout(_waitAuth, 200); return; }
        onAuthStateChanged(_auth, u => {
            if (u) {
                _uid = u.uid;
                _loadModConfig();
            }
        });
    }
    _waitAuth();

    /* Also show mod button if window.P6_ADMIN_UID is set to current UID */
    setTimeout(() => {
        if (window.P6_ADMIN_UID && _uid && window.P6_ADMIN_UID === _uid) {
            _isMod = true;
            _showModBtn();
        }
    }, 2000);
})();

/* ================================================================
   SECTION 6 — NOTES: CHECKBOX ROBUSTNESS FIX
   Additional fix on top of the existing patch in script.js
   ================================================================ */
(function patchNotesCheckboxes() {
    // Listen for clicks on checkboxes in the editor (handles dynamic insertion)
    document.addEventListener('click', function(e) {
        const cb = e.target;
        if (cb.tagName !== 'INPUT' || cb.type !== 'checkbox') return;
        const editor = document.getElementById('note-editor');
        if (!editor || !editor.contains(cb)) return;
        // Sync data-checked attributes
        const row = cb.closest('.note-cb-row');
        if (row) {
            row.dataset.checked = cb.checked ? 'true' : 'false';
            row.classList.toggle('cb-checked', cb.checked);
        }
        setTimeout(() => { if (typeof window.saveNote === 'function') window.saveNote(); }, 30);
    });
})();

/* ================================================================
   SECTION 7 — NOTES: IMPROVED STICKER PANEL
   Replaces/enhances the sticker panel with overflow-scrollable grid
   ================================================================ */
(function patchStickerPanel() {
    const STICKERS = [
        'fa-star','fa-fire','fa-circle-check','fa-circle-xmark','fa-lightbulb','fa-thumbtack','fa-bullseye','fa-rocket',
        'fa-dumbbell','fa-brain','fa-book','fa-pencil','fa-pen-to-square','fa-magnifying-glass','fa-bolt','fa-champagne-glasses',
        'fa-face-smile','fa-face-smile','fa-circle-question','fa-face-grin-beam-sweat','fa-face-laugh-beam','fa-face-grin-stars','fa-hands','fa-thumbs-up',
        'fa-heart','fa-heart','fa-heart','fa-heart','fa-heart','fa-heart','fa-heart','fa-heart',
        'fa-star','fa-rainbow','fa-sun','fa-moon','fa-bolt','fa-snowflake','fa-water','fa-spa',
        'fa-trophy','fa-medal','fa-medal','fa-medal','fa-medal','fa-medal','fa-tent','fa-palette',
        'fa-chart-simple','fa-chart-line','fa-arrow-trend-down','fa-calendar-days','fa-calendar-days','fa-clock','fa-clock','fa-calendar',
        'fa-bell','fa-comment','fa-bullhorn','fa-bullhorn','fa-volume-high','fa-volume-xmark','fa-bell-slash','fa-comment-dots',
        'fa-apple-whole','fa-lemon','fa-lemon','fa-apple-whole','fa-apple-whole','fa-pizza-slice','fa-mug-hot','fa-mug-saucer',
        'fa-music','fa-music','fa-guitar','fa-keyboard','fa-music','fa-music','fa-drum','fa-microphone',
        'fa-desktop','fa-mobile-screen','fa-laptop','⌨️','fa-computer-mouse','fa-satellite-dish','fa-battery-full','fa-floppy-disk',
        'fa-plane','fa-car','fa-train','fa-sailboat','fa-bicycle','fa-motorcycle','fa-taxi','fa-rocket',
        'fa-house','fa-school','fa-building','fa-landmark','fa-tower-observation','fa-torii-gate','fa-bridge','fa-city',
        'fa-paw','fa-paw','fa-paw','fa-paw','fa-paw','fa-paw','fa-paw','fa-horse',
        'fa-spa','fa-sun','fa-spa','fa-spa','fa-leaf','fa-clover','fa-seedling','fa-tree',
    ];

    window.toggleStickerPanel = function() {
        // Remove existing panel if open
        const existing = document.getElementById('p6-sticker-panel');
        if (existing) { existing.remove(); return; }

        const editor = document.getElementById('note-editor');
        const toolbar = document.querySelector('[onclick*="toggleStickerPanel"]')
                     || document.querySelector('#note-toolbar');
        if (!editor) return;

        const panel = document.createElement('div');
        panel.id = 'p6-sticker-panel';
        panel.className = 'p6-sticker-panel';

        panel.innerHTML = STICKERS.map(s =>
            `<button class="p6-sticker-btn" onclick="window.insertSticker('${s}')" type="button">${s}</button>`
        ).join('');

        // Position near the toolbar or near editor
        const ref = toolbar || editor;
        const rect = ref.getBoundingClientRect();
        panel.style.top  = (rect.bottom + window.scrollY + 6) + 'px';
        panel.style.left = Math.min(rect.left, window.innerWidth - 300) + 'px';
        panel.style.position = 'fixed';
        panel.style.top  = (rect.bottom + 6) + 'px';
        panel.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - 300)) + 'px';
        document.body.appendChild(panel);

        // Close on outside click
        setTimeout(() => {
            document.addEventListener('click', function _close(e) {
                if (!panel.contains(e.target) && !e.target.closest('[onclick*="toggleStickerPanel"]')) {
                    panel.remove();
                    document.removeEventListener('click', _close);
                }
            });
        }, 0);
    };

    window.insertSticker = function(emoji) {
        const editor = document.getElementById('note-editor');
        if (!editor) return;
        editor.focus();
        document.execCommand('insertText', false, emoji + ' ');
        if (typeof window.saveNote === 'function') setTimeout(window.saveNote, 50);
        // Close panel
        const panel = document.getElementById('p6-sticker-panel');
        if (panel) panel.remove();
    };
})();

/* ================================================================
   SECTION 8 — FORMULA SHEETS: PREVIEW ONLY AFTER TYPING
   ================================================================ */
(function patchFormulaPreview() {
    function _patchOpenModal() {
        if (typeof window.openModal !== 'function') { setTimeout(_patchOpenModal, 200); return; }
        const _orig = window.openModal;
        window.openModal = function(id) {
            _orig.apply(this, arguments);
            if (id !== 'modal-formula') return;

            // Clear preview on modal open so it doesn't show stale content
            setTimeout(() => {
                const preview = document.getElementById('formula-modal-preview');
                if (preview) {
                    preview.innerHTML = '<span style="color:var(--text-muted);font-size:.75rem;">Start typing to preview…</span>';
                    preview.style.opacity = '0.5';
                }

                // Attach debounced preview to the formula input
                const inp = document.getElementById('formula-modal-formula');
                if (!inp || inp.dataset.p6Preview) return;
                inp.dataset.p6Preview = '1';

                let _pt;
                inp.addEventListener('input', () => {
                    clearTimeout(_pt);
                    _pt = setTimeout(() => {
                        const val = inp.value.trim();
                        if (!val) {
                            if (preview) {
                                preview.innerHTML = '<span style="color:var(--text-muted);font-size:.75rem;">Start typing to preview…</span>';
                                preview.style.opacity = '0.5';
                            }
                            return;
                        }
                        if (preview) {
                            preview.style.opacity = '1';
                            // Try KaTeX render
                            if (window.katex) {
                                try {
                                    preview.innerHTML = window.katex.renderToString(val, { throwOnError: false, displayMode: true });
                                } catch(e) {
                                    preview.textContent = val;
                                }
                            } else if (window.renderMathInElement) {
                                preview.textContent = val;
                                window.renderMathInElement(preview, { delimiters: [
                                    {left:'$$',right:'$$',display:true},
                                    {left:'$',right:'$',display:false},
                                ], throwOnError: false });
                            } else {
                                preview.textContent = val;
                            }
                        }
                    }, 300);
                });
            }, 60);
        };
    }
    _patchOpenModal();
})();

/* ================================================================
   SECTION 9 — MUSIC: EDIT BUTTON on custom stations + VIDEO TOGGLE
   ================================================================ */
(function patchMusic() {
    /* ── A. Add edit button to custom station cards ── */
    function _patchCustomGrid() {
        if (typeof window.renderMusicCustomGrid === 'undefined') { setTimeout(_patchCustomGrid, 300); return; }
        const _orig = window.renderMusicCustomGrid;
        window.renderMusicCustomGrid = function() {
            _orig.apply(this, arguments);
            // Inject edit buttons into each custom card
            const grid = document.getElementById('music-custom-grid');
            if (!grid) return;
            grid.querySelectorAll('.music-card:not([data-p6-edit])').forEach(card => {
                card.dataset.p6Edit = '1';
                // Get the station id from the onclick attribute of the play button
                const onclick = card.getAttribute('onclick') || '';
                const m = onclick.match(/musicPlay\(['"]([^'"]+)['"]/);
                const stationId = m ? m[1] : null;
                if (!stationId) return;

                const editBtn = document.createElement('button');
                editBtn.className = 'mc-edit-btn';
                editBtn.title = 'Edit station';
                editBtn.innerHTML = '<i class="fa-solid fa-pencil"></i>';
                editBtn.onclick = (e) => {
                    e.stopPropagation();
                    if (typeof window.musicOpenCustomModal === 'function') {
                        window.musicOpenCustomModal(stationId);
                    }
                };

                // Insert before the delete button
                const delBtn = card.querySelector('.mc-delete-btn');
                if (delBtn) card.insertBefore(editBtn, delBtn);
                else card.appendChild(editBtn);
            });
        };
        // Re-render immediately to apply
        window.renderMusicCustomGrid();
    }
    setTimeout(_patchCustomGrid, 600);

    /* ── B. Video feed toggle ── */
    function _injectVideoToggle() {
        const musicView = document.getElementById('view-music');
        if (!musicView || document.getElementById('p6-video-toggle')) return;

        // Create video container that shows the iframe
        const wrap = document.createElement('div');
        wrap.id = 'p6-music-video-wrap';
        wrap.innerHTML = '<div style="position:relative;width:100%;height:100%;"></div>';

        // Insert before the now-playing bar or at top of music view
        const nowBar = document.getElementById('music-now-bar');
        if (nowBar) nowBar.insertAdjacentElement('beforebegin', wrap);
        else musicView.insertAdjacentElement('afterbegin', wrap);

        // Add toggle button to the now-bar controls
        function _injectToggleBtn() {
            const controls = document.querySelector('#music-now-bar .mnb-controls');
            if (!controls || document.getElementById('p6-video-toggle')) return;

            const btn = document.createElement('button');
            btn.id = 'p6-video-toggle';
            btn.className = 'mnb-btn p6-video-toggle-btn';
            btn.title = 'Toggle video feed';
            btn.innerHTML = '<i class="fa-solid fa-video"></i>';
            btn.onclick = function() {
                const showing = wrap.classList.toggle('visible');
                btn.classList.toggle('active', showing);
                btn.innerHTML = showing
                    ? '<i class="fa-solid fa-video-slash"></i>'
                    : '<i class="fa-solid fa-video"></i>';

                if (showing) {
                    // Clone current iframe into the video wrap
                    const origFrame = document.getElementById('music-player-frame');
                    const existingClone = wrap.querySelector('iframe');
                    if (existingClone) existingClone.remove();
                    if (origFrame && origFrame.src) {
                        const clone = document.createElement('iframe');
                        clone.src = origFrame.src;
                        clone.allow = 'autoplay; fullscreen';
                        clone.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;border:none;';
                        wrap.querySelector('div').appendChild(clone);
                    }
                }
            };
            controls.insertBefore(btn, controls.firstChild);
        }

        // Observe now-bar visibility changes
        const obs = new MutationObserver(() => {
            const bar = document.getElementById('music-now-bar');
            if (bar && !bar.classList.contains('hidden')) _injectToggleBtn();
        });
        const bar = document.getElementById('music-now-bar');
        if (bar) obs.observe(bar, { attributes: true, attributeFilter: ['class'] });
        // Also try immediately
        setTimeout(_injectToggleBtn, 500);

        // Sync video when a new track starts
        const origPlay = window.musicPlay;
        if (origPlay) {
            window.musicPlay = function() {
                origPlay.apply(this, arguments);
                // If video is showing, update its src
                setTimeout(() => {
                    if (wrap.classList.contains('visible')) {
                        const origFrame = document.getElementById('music-player-frame');
                        const clone = wrap.querySelector('iframe');
                        if (origFrame && clone) clone.src = origFrame.src;
                        else if (origFrame && !clone) {
                            const nc = document.createElement('iframe');
                            nc.src = origFrame.src;
                            nc.allow = 'autoplay; fullscreen';
                            nc.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;border:none;';
                            wrap.querySelector('div').appendChild(nc);
                        }
                    }
                    _injectToggleBtn();
                }, 200);
            };
        }
    }

    function _waitMusicView() {
        const mv = document.getElementById('view-music');
        if (mv) _injectVideoToggle();
        else setTimeout(_waitMusicView, 400);
    }
    _waitMusicView();

    // Also inject when switching to music tab
    function _patchSwitchTabMusic() {
        if (typeof window.switchTab !== 'function') { setTimeout(_patchSwitchTabMusic, 200); return; }
        const _orig = window.switchTab;
        window.switchTab = function(name) {
            _orig.apply(this, arguments);
            if (name === 'music') setTimeout(_injectVideoToggle, 150);
        };
    }
    _patchSwitchTabMusic();
})();

/* ================================================================
   SECTION 10 — CALENDAR: EDITABLE EVENTS + MORE SETTINGS
   ================================================================ */
(function patchCalendarEvents() {
    /* Override openEventModal to add edit capability and description field */
    function _patch() {
        if (typeof window.openEventModal !== 'function') { setTimeout(_patch, 200); return; }
        const _orig = window.openEventModal;

        window.openEventModal = function(dateKey) {
            _orig.apply(this, arguments);
            // Enhance the event list with edit buttons
            setTimeout(() => _enhanceEventList(dateKey), 50);
        };

        function _enhanceEventList(dateKey) {
            const list = document.getElementById('event-list-day');
            if (!list) return;

            // Re-render with edit buttons
            let evs = [];
            try {
                // Access calEvents from window (it's a var in script.js)
                evs = (window.calEvents && window.calEvents[dateKey]) ? window.calEvents[dateKey] : [];
            } catch(e) {}

            list.innerHTML = '';
            evs.forEach((ev, idx) => {
                const row = document.createElement('div');
                row.style.cssText = 'border-bottom: 1px solid rgba(255,255,255,.07); padding: 6px 0;';
                row.innerHTML = `
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <div style="flex:1;min-width:0;">
                            <div style="font-size:.85rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                                <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${ev.color||'var(--accent)'};margin-right:6px;"></span>
                                ${_p6.esc(ev.title)}
                            </div>
                            ${ev.time ? `<div style="font-size:.68rem;color:var(--text-muted);margin-top:2px;"><i class="fa-solid fa-clock"></i> ${ev.time}</div>` : ''}
                            ${ev.description ? `<div style="font-size:.7rem;color:var(--text-muted);margin-top:2px;font-style:italic;">${_p6.esc(ev.description)}</div>` : ''}
                        </div>
                        <div style="display:flex;gap:4px;flex-shrink:0;">
                            <button class="event-edit-btn" onclick="window.p6EditEvent('${dateKey}',${idx})" title="Edit">
                                <i class="fa-solid fa-pencil"></i>
                            </button>
                            <button class="event-edit-btn" onclick="delEv('${dateKey}',${idx})" title="Delete" style="color:var(--text-muted);">
                                <i class="fa-solid fa-trash"></i>
                            </button>
                        </div>
                    </div>
                    <div id="p6-event-edit-${dateKey}-${idx}" style="display:none;"></div>
                `;
                list.appendChild(row);
            });

            // Also add description field to the Add Event form if not already there
            _injectDescriptionField();
        }

        function _injectDescriptionField() {
            const timeInp = document.getElementById('event-time');
            if (!timeInp || document.getElementById('event-description')) return;
            const descInp = document.createElement('input');
            descInp.id = 'event-description';
            descInp.type = 'text';
            descInp.placeholder = 'Description (optional)…';
            descInp.className = 'bare-input w-full text-sm';
            descInp.style.marginTop = '8px';
            timeInp.insertAdjacentElement('afterend', descInp);
        }

        window.p6EditEvent = function(dateKey, idx) {
            const formId = `p6-event-edit-${dateKey}-${idx}`;
            const form   = document.getElementById(formId);
            if (!form) return;

            // Toggle
            if (form.style.display !== 'none' && form.innerHTML) {
                form.style.display = 'none';
                form.innerHTML = '';
                return;
            }

            const evs = (window.calEvents && window.calEvents[dateKey]) ? window.calEvents[dateKey] : [];
            const ev  = evs[idx];
            if (!ev) return;

            form.style.display = 'block';
            form.innerHTML = `
                <div class="p6-event-edit-form">
                    <input id="p6-ev-title-${idx}" type="text" value="${_p6.esc(ev.title)}" placeholder="Event title">
                    <input id="p6-ev-time-${idx}"  type="time" value="${ev.time || ''}">
                    <input id="p6-ev-desc-${idx}"  type="text" value="${_p6.esc(ev.description || '')}" placeholder="Description (optional)…">
                    <div style="display:flex;align-items:center;gap:8px;font-size:.75rem;color:var(--text-muted);">
                        <label>Color:</label>
                        <input type="color" id="p6-ev-color-${idx}" value="${ev.color || '#3b82f6'}" 
                               style="width:28px;height:28px;border-radius:6px;border:none;cursor:pointer;padding:0;">
                    </div>
                    <div class="p6-event-edit-btns">
                        <button class="save-btn" onclick="window.p6SaveEditedEvent('${dateKey}',${idx})">Save</button>
                        <button class="cancel-btn" onclick="document.getElementById('${formId}').style.display='none'">Cancel</button>
                    </div>
                </div>
            `;
        };

        window.p6SaveEditedEvent = function(dateKey, idx) {
            if (!window.calEvents || !window.calEvents[dateKey]) return;
            const ev = window.calEvents[dateKey][idx];
            if (!ev) return;

            const titleInp = document.getElementById(`p6-ev-title-${idx}`);
            const timeInp  = document.getElementById(`p6-ev-time-${idx}`);
            const descInp  = document.getElementById(`p6-ev-desc-${idx}`);
            const colorInp = document.getElementById(`p6-ev-color-${idx}`);

            if (titleInp) ev.title       = titleInp.value.trim() || ev.title;
            if (timeInp)  ev.time        = timeInp.value;
            if (descInp)  ev.description = descInp.value.trim();
            if (colorInp) ev.color       = colorInp.value;

            if (typeof window.DB !== 'undefined') {
                window.DB.set('os_events', window.calEvents);
            } else {
                try { localStorage.setItem('os_events', JSON.stringify(window.calEvents)); } catch(e) {}
            }

            _p6.toast('Event updated ✓');
            // Re-open to refresh the list
            window.openEventModal(dateKey);
            if (typeof window.renderCalendar === 'function') window.renderCalendar();
            if (typeof window.updateDashWidgets === 'function') window.updateDashWidgets();
        };
    }

    _patch();

    /* Also patch saveCalEvent to include description */
    function _patchSaveCalEvent() {
        if (typeof window.saveCalEvent !== 'function') { setTimeout(_patchSaveCalEvent, 200); return; }
        const _orig = window.saveCalEvent;
        window.saveCalEvent = function() {
            // Inject description before calling original
            const descEl = document.getElementById('event-description');
            const inp    = document.getElementById('event-input');
            if (descEl && inp) {
                // We need to handle this — patch the calEvents object after save
                const k = inp.dataset.date;
                const desc = descEl.value.trim();
                _orig.apply(this, arguments);
                // After original saves, add description to the last added event
                setTimeout(() => {
                    if (desc && k && window.calEvents && window.calEvents[k]) {
                        const evs = window.calEvents[k];
                        if (evs.length > 0) {
                            evs[evs.length - 1].description = desc;
                            if (typeof window.DB !== 'undefined') window.DB.set('os_events', window.calEvents);
                        }
                    }
                    if (descEl) descEl.value = '';
                }, 50);
            } else {
                _orig.apply(this, arguments);
            }
        };
    }
    _patchSaveCalEvent();
})();

/* ================================================================
   SECTION 11 — DASHBOARD: SCROLLABILITY FIX
   ================================================================ */
(function patchDashboardScroll() {
    function _fix() {
        const main = document.getElementById('main-scroll');
        const dash = document.getElementById('view-dashboard');
        if (main) {
            main.style.overflowY = 'auto';
            main.style.height    = '100%';
        }
        if (dash) {
            dash.style.overflowY  = 'visible';
            dash.style.maxHeight  = 'none';
            dash.style.paddingBottom = '40px';
        }
    }
    _fix();
    // Reapply when dashboard tab activates
    function _patchST() {
        if (typeof window.switchTab !== 'function') { setTimeout(_patchST, 200); return; }
        const _orig = window.switchTab;
        window.switchTab = function(name) {
            _orig.apply(this, arguments);
            if (name === 'dashboard') setTimeout(_fix, 30);
        };
    }
    _patchST();
})();

/* ================================================================
   SECTION 12 — MOBILE: NAV BAR ALWAYS VISIBLE AFTER LOGIN
   Add Music, Forum, Formulas to mobile "More" drawer
   ================================================================ */
(function patchMobileNav() {
    // Ensure #mobile-nav is hidden on desktop, shown on mobile
    _p6.css(`
        #mobile-nav { display: none; }
        @media (max-width: 768px) { #mobile-nav { display: block !important; } }
        #mob-more-drawer { display: none; }
        #mob-more-drawer.open { display: flex !important; }
    `);

    // Add missing tabs to the mobile drawer
    function _enhanceMobileDrawer() {
        const drawer = document.getElementById('mob-more-drawer');
        if (!drawer || drawer.dataset.p6Enhanced) return;
        drawer.dataset.p6Enhanced = '1';

        // Add Music, Forum, Formulas if missing
        const tools = drawer.querySelector('.mbd-tools');
        if (tools) {
            const extraTabs = [
                { id: 'music',    icon: 'fa-music',            color: '#8b5cf6', label: 'Music' },
                { id: 'forum',    icon: 'fa-comments',         color: '#3b82f6', label: 'Forum' },
                { id: 'formulas', icon: 'fa-square-root-alt',  color: '#06b6d4', label: 'Formulas' },
            ];
            extraTabs.forEach(tab => {
                if (document.getElementById('mob-btn-' + tab.id)) return; // already exists
                const btn = document.createElement('button');
                btn.className = 'mbd-tool';
                btn.id = 'mob-btn-' + tab.id;
                btn.style.cssText = `--c:${tab.color}`;
                btn.innerHTML = `<i class="fa-solid ${tab.icon} mbd-tool-icon"></i><span class="mbd-tool-name">${tab.label}</span>`;
                btn.onclick = () => { window.switchTab && window.switchTab(tab.id); window.closeMobMenu && window.closeMobMenu(); };
                tools.appendChild(btn);
            });
        }
    }

    // Apply once DOM is ready
    setTimeout(_enhanceMobileDrawer, 600);

    // Patch switchTab to update mobile nav active state for all tabs
    function _patchST() {
        if (typeof window.switchTab !== 'function') { setTimeout(_patchST, 200); return; }
        const _orig = window.switchTab;
        window.switchTab = function(name) {
            _orig.apply(this, arguments);
            // Update active state for drawer tabs too
            document.querySelectorAll('.mbd-tool, .mbd-feat').forEach(btn => {
                const tabId = btn.id ? btn.id.replace('mob-btn-', '') : null;
                if (tabId) btn.classList.toggle('active', tabId === name);
            });
            _enhanceMobileDrawer();
        };
    }
    _patchST();
})();

/* ================================================================
   SECTION 13 — POMODORO: SOUND TOGGLE LIGHT MODE FIX
   Also run a CSS polyfill in JS in case CSS vars don't cascade
   ================================================================ */
(function patchPomoSoundToggle() {
    function _fixDot() {
        const dot = document.getElementById('timer-sound-dot');
        if (!dot) return;
        // Check if we're in light mode
        const isLight = document.body.classList.contains('theme-light')
            || document.documentElement.dataset.theme === 'light'
            || getComputedStyle(document.body).getPropertyValue('--bg-color').trim().startsWith('#f')
            || getComputedStyle(document.body).backgroundColor === 'rgb(255, 255, 255)';
        dot.style.background = isLight ? '#1e293b' : '#ffffff';
    }

    // Run on load and when theme changes
    setTimeout(_fixDot, 500);
    // Patch toggleTheme
    function _patchTheme() {
        if (typeof window.toggleTheme !== 'function') { setTimeout(_patchTheme, 200); return; }
        const _orig = window.toggleTheme;
        window.toggleTheme = function() {
            _orig.apply(this, arguments);
            setTimeout(_fixDot, 50);
        };
    }
    _patchTheme();
})();

/* ================================================================
   FINAL: Ensure mobile nav is shown immediately when app initialises
   ================================================================ */
(function ensureMobileNav() {
    function _show() {
        const nav = document.getElementById('mobile-nav');
        if (!nav) return;
        // Only force-show on mobile viewports
        if (window.innerWidth <= 768) {
            nav.style.display = 'block';
        }
    }

    // Override initApp to also show nav
    function _patch() {
        if (typeof window.initApp !== 'function') { setTimeout(_patch, 200); return; }
        const _orig = window.initApp;
        window.initApp = function() {
            _orig.apply(this, arguments);
            setTimeout(_show, 100);
        };
    }
    _patch();

    // Also fire on load
    window.addEventListener('resize', _show);
    setTimeout(_show, 800);
})();


})();

(() => {
/* ================================================================
   StudentOS — grades-forum-core.js   v1.0
   ---------------------------------------------------------------
   Targeted fixes only (everything else from patches6 still works):

   1.  Forum banned-word filter — clear red error + toast, no silent fail
   2.  Forum replies to replies — PROPERLY wired to #ft-replies-list
       (patches6 was watching the wrong DOM element)
   3.  Offline mode — real localStorage persistence with one-line
       script.js helper; full fallback if that line isn't added
   4.  Notes stickers — compact 32-sticker popover, exact click-only
   5.  Formula preview — never shows before typing (clears KaTeX
       auto-render from grades-forum-core.js too)
   6.  Music — edit AND delete for ALL stations (presets + custom)
       via localStorage overrides; "Restore defaults" button included

   Add AFTER grades-forum-core.js in index.html:
   <script type="module" src="grades-forum-core.js"></script>

    For offline mode between page reloads, add this ONE LINE to
   script.js right after the DB definition (around line 59):
       window.DB = DB;
   ================================================================ */




let _auth, _db, _uid = null, _uname = 'Student';
(function _boot() {
    const apps = getApps();
    if (!apps.length) { setTimeout(_boot, 150); return; }
    _auth = getAuth(apps[0]);
    _db   = getFirestore(apps[0]);
    onAuthStateChanged(_auth, u => {
        _uid   = u ? u.uid   : null;
        _uname = u ? (u.displayName || u.email?.split('@')[0] || 'Student') : 'Student';
    });
})();

/* ── shared helpers ── */
const _p7 = {
    css(txt) {
        const s = document.createElement('style'); s.textContent = txt;
        document.head.appendChild(s);
    },
    toast(msg, err = false) {
        const t = document.getElementById('sos-toast'); if (!t) return;
        t.textContent = msg; t.style.background = err ? '#ef4444' : '';
        t.classList.add('show');
        setTimeout(() => { t.classList.remove('show'); t.style.background = ''; }, 3000);
    },
    esc(s) { const d = document.createElement('div'); d.textContent = s||''; return d.innerHTML; },
    lsGet(k, def) { try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : def; } catch { return def; } },
    lsSet(k, v)   { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

/* ================================================================
   CSS — only new rules, no conflicts with patches6
   ================================================================ */
_p7.css(`

/* Banned word error — always visible, hard red */
#forum-new-error.p7-banned {
    color: #f87171 !important;
    background: rgba(239,68,68,.12) !important;
    border: 1px solid rgba(239,68,68,.3) !important;
    border-radius: 10px !important;
    padding: 8px 12px !important;
    font-size: .78rem !important;
    font-weight: 600 !important;
    display: block !important;
    margin-bottom: 10px;
    animation: p7shake .3s ease;
}
@keyframes p7shake {
    0%,100%{transform:translateX(0)}
    25%{transform:translateX(-6px)}
    75%{transform:translateX(6px)}
}

/* Reply-to buttons on individual replies */
.ft-reply-meta-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 4px;
    flex-wrap: wrap;
}
.p7-reply-btn {
    background: none;
    border: none;
    font-size: .65rem;
    font-weight: 700;
    color: var(--text-muted);
    cursor: pointer;
    padding: 2px 7px;
    border-radius: 6px;
    transition: color .12s, background .12s;
    display: inline-flex;
    align-items: center;
    gap: 4px;
}
.p7-reply-btn:hover { color: var(--accent); background: rgba(59,130,246,.1); }
.p7-nested-badge {
    font-size: .6rem;
    font-weight: 800;
    padding: 2px 7px;
    border-radius: 99px;
    background: rgba(59,130,246,.1);
    color: #60a5fa;
    white-space: nowrap;
}
.ft-reply.is-nested {
    margin-left: 28px;
    border-left: 2px solid rgba(255,255,255,.08);
    padding-left: 12px;
    margin-top: 4px;
}
.p7-reply-indicator {
    font-size: .65rem;
    color: var(--accent);
    display: flex;
    align-items: center;
    gap: 4px;
    margin-bottom: 6px;
    padding: 4px 10px;
    background: rgba(59,130,246,.08);
    border-radius: 8px;
    border-left: 2px solid var(--accent);
}
.p7-reply-indicator button {
    background: none;
    border: none;
    color: var(--text-muted);
    font-size: .65rem;
    cursor: pointer;
    padding: 0 4px;
    border-radius: 4px;
    margin-left: 4px;
    transition: color .12s;
}
.p7-reply-indicator button:hover { color: #f87171; }

/* Sticker panel — compact 8-column popover */
#p7-sticker-panel {
    position: fixed;
    z-index: 9999;
    background: var(--bg-color);
    border: 1px solid rgba(255,255,255,.13);
    border-radius: 18px;
    padding: 12px;
    box-shadow: 0 12px 40px rgba(0,0,0,.5);
    animation: p7stkIn .15s ease-out;
    width: 256px;
}
@keyframes p7stkIn {
    from { opacity: 0; transform: translateY(-5px) scale(.97); }
    to   { opacity: 1; transform: translateY(0) scale(1); }
}
.p7-stk-cats {
    display: flex;
    gap: 4px;
    margin-bottom: 8px;
    flex-wrap: wrap;
}
.p7-stk-cat {
    font-size: .58rem;
    font-weight: 800;
    padding: 2px 8px;
    border-radius: 6px;
    background: rgba(255,255,255,.06);
    color: var(--text-muted);
    border: none;
    cursor: pointer;
    transition: all .1s;
    letter-spacing: .03em;
    text-transform: uppercase;
}
.p7-stk-cat.active { background: var(--accent); color: #fff; }
.p7-stk-grid {
    display: grid;
    grid-template-columns: repeat(8, 1fr);
    gap: 2px;
}
.p7-stk-btn {
    font-size: 1.2rem;
    background: none;
    border: none;
    cursor: pointer;
    border-radius: 7px;
    padding: 3px 2px;
    line-height: 1.3;
    transition: background .08s, transform .08s;
    text-align: center;
}
.p7-stk-btn:hover { background: var(--glass-hover); transform: scale(1.18); }

/* Music: edit/delete buttons on all station cards */
.p7-mc-actions {
    display: flex;
    gap: 4px;
    flex-shrink: 0;
    opacity: 0;
    transition: opacity .15s;
}
.music-card:hover .p7-mc-actions { opacity: 1; }
.p7-mc-action-btn {
    width: 28px; height: 28px; border-radius: 8px; border: none;
    background: transparent; color: var(--text-muted);
    display: flex; align-items: center; justify-content: center;
    font-size: .72rem; cursor: pointer; transition: all .15s; flex-shrink: 0;
}
.p7-mc-action-btn.edit:hover  { background: rgba(59,130,246,.15);  color: #60a5fa; }
.p7-mc-action-btn.del:hover   { background: rgba(239,68,68,.15);   color: #f87171; }
.p7-mc-action-btn.restore:hover { background: rgba(34,197,94,.15); color: #4ade80; }

/* Preset-edit modal */
#p7-preset-modal {
    position: fixed;
    inset: 0;
    z-index: 400;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(0,0,0,.6);
    backdrop-filter: blur(6px);
    animation: p7fadeIn .15s ease;
}
@keyframes p7fadeIn { from{opacity:0} to{opacity:1} }
.p7-preset-modal-box {
    background: var(--bg-color);
    border: 1px solid rgba(255,255,255,.13);
    border-radius: 22px;
    padding: 28px;
    width: 380px;
    max-width: calc(100vw - 32px);
    box-shadow: 0 16px 60px rgba(0,0,0,.55);
}
.p7-preset-modal-box h3 { font-size: .9rem; font-weight: 800; margin: 0 0 18px; }
.p7-pfield { margin-bottom: 14px; }
.p7-pfield label {
    display: block;
    font-size: .6rem;
    font-weight: 800;
    letter-spacing: .1em;
    text-transform: uppercase;
    color: var(--text-muted);
    margin-bottom: 5px;
}
.p7-pfield input {
    width: 100%;
    background: var(--glass-panel);
    border: 1px solid rgba(255,255,255,.1);
    border-radius: 10px;
    color: var(--text-main);
    font-size: .82rem;
    padding: 8px 12px;
    outline: none;
    box-sizing: border-box;
    font-family: inherit;
    transition: border-color .15s;
}
.p7-pfield input:focus { border-color: var(--accent); }
.p7-pbtns { display: flex; gap: 8px; margin-top: 20px; }
.p7-pbtns button {
    flex: 1; padding: 9px; border: none; border-radius: 12px;
    font-size: .8rem; font-weight: 700; cursor: pointer; transition: opacity .12s;
}
.p7-pbtns .p7-save  { background: var(--accent); color: #fff; }
.p7-pbtns .p7-cancel { background: var(--glass-hover); color: var(--text-muted); }
.p7-pbtns button:hover { opacity: .85; }

/* Music restore-defaults button */
.p7-restore-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: .7rem;
    font-weight: 700;
    color: var(--text-muted);
    background: none;
    border: none;
    cursor: pointer;
    padding: 4px 8px;
    border-radius: 8px;
    transition: color .12s, background .12s;
    margin-top: 4px;
}
.p7-restore-btn:hover { color: #4ade80; background: rgba(34,197,94,.1); }



`);

/* ================================================================
   FIX 1 — BANNED WORD ERROR  (clear, visible, with toast)
   ================================================================ */
(function fixBannedWordError() {
    // Wait for the Section 5 of patches6 to have set up forumSubmitPost,
    // then wrap it again to improve the error UX
    function _patch() {
        const orig = window.forumSubmitPost;
        if (!orig || orig._p7BannedFixed) { setTimeout(_patch, 300); return; }

        window.forumSubmitPost = async function() {
            const title  = document.getElementById('forum-new-title')?.value || '';
            const body   = document.getElementById('forum-new-body')?.value  || '';
            const errEl  = document.getElementById('forum-new-error');

            // Load banned words from patches6 or localStorage
            const bannedWords = window._p7_getbanned?.() || [];

            const combined = (title + ' ' + body).toLowerCase();
            const hit = bannedWords.find(w => w && combined.includes(w.toLowerCase()));

            if (hit) {
                if (errEl) {
                    errEl.textContent = `Your post contains a prohibited word ("${hit}") and cannot be posted.`;
                    errEl.className = 'p7-banned';          // triggers shake animation
                    // Auto-clear after 5 s
                    clearTimeout(errEl._p7t);
                    errEl._p7t = setTimeout(() => {
                        errEl.className = '';
                        errEl.textContent = '';
                    }, 5000);
                }
                _p7.toast(`Blocked: post contains a prohibited word.`, true);
                // Highlight offending field
                const titleEl = document.getElementById('forum-new-title');
                const bodyEl  = document.getElementById('forum-new-body');
                const inTitle = title.toLowerCase().includes(hit.toLowerCase());
                const el = inTitle ? titleEl : bodyEl;
                if (el) { el.style.borderColor = '#ef4444'; setTimeout(() => { el.style.borderColor = ''; }, 3000); }
                return;
            }

            // No banned word — call the real function
            await orig.apply(this, arguments);
        };
        window.forumSubmitPost._p7BannedFixed = true;
    }
    setTimeout(_patch, 800);   // wait for patches6 section 5 to load first

    // Expose a getter so the patch above can read banned words from patches6's closure
    // (patches6 stores them in its own closure; we store a copy in localStorage too)
    window._p7_syncBanned = function(words) {
        _p7.lsSet('_p7_banned_words', words);
    };
    window._p7_getbanned = function() {
        return _p7.lsGet('_p7_banned_words', []);
    };

    // Sync when patches6 saves banned words (p6AddBannedWord)
    const origAdd = window.p6AddBannedWord;
    if (origAdd) {
        window.p6AddBannedWord = async function() {
            await origAdd.apply(this, arguments);
            // After save, re-sync from Firestore config (patches6 already does this,
            // but we also save to localStorage for the banned-check above)
            setTimeout(() => {
                const bl = document.getElementById('p6-banned-list');
                if (bl) {
                    const words = Array.from(bl.querySelectorAll('.p6-banned-tag'))
                        .map(t => t.textContent.replace(/\s*✕\s*$/, '').trim())
                        .filter(Boolean);
                    window._p7_syncBanned(words);
                }
            }, 500);
        };
    }

    // Intercept reply submit for banned words too
    function _patchReply() {
        const orig = window.forumSubmitReply;
        if (!orig || orig._p7BannedFixed) { setTimeout(_patchReply, 500); return; }
        window.forumSubmitReply = async function() {
            const body = document.getElementById('forum-reply-input')?.value || '';
            const bannedWords = window._p7_getbanned?.() || [];
            const hit = bannedWords.find(w => w && body.toLowerCase().includes(w.toLowerCase()));
            if (hit) {
                const errEl = document.getElementById('forum-reply-error');
                if (errEl) {
                    errEl.textContent = `Reply contains a prohibited word ("${hit}").`;
                    errEl.style.color = '#f87171';
                    setTimeout(() => { errEl.textContent = ''; errEl.style.color = ''; }, 4000);
                }
                _p7.toast(`Blocked: reply contains a prohibited word.`, true);
                return;
            }
            await orig.apply(this, arguments);
        };
        window.forumSubmitReply._p7BannedFixed = true;
    }
    setTimeout(_patchReply, 900);
})();

/* ================================================================
   FIX 2 — FORUM REPLIES TO REPLIES  (correct element: #ft-replies-list)
   ================================================================ */
(function fixForumNestedReplies() {

    let _postId   = null;
    let _replyTo  = null;   // { id, name } of the reply being replied to
    let _observer = null;

    /* ── Public: start replying to a specific reply ── */
    window.p7ReplyTo = function(replyId, replyName) {
        _replyTo = { id: replyId, name: replyName };
        const inp = document.getElementById('forum-reply-input');
        if (inp) {
            inp.placeholder = `Replying to ${replyName}…`;
            inp.focus();
        }
        _showReplyIndicator(replyName);
    };

    window.p7CancelReplyTo = function() {
        _replyTo = null;
        const inp = document.getElementById('forum-reply-input');
        if (inp) inp.placeholder = 'Write a reply… (Ctrl+Enter to submit)';
        const ind = document.getElementById('p7-reply-indicator');
        if (ind) ind.remove();
    };

    function _showReplyIndicator(name) {
        let ind = document.getElementById('p7-reply-indicator');
        if (!ind) {
            ind = document.createElement('div');
            ind.id = 'p7-reply-indicator';
            ind.className = 'p7-reply-indicator';
            const replyBox = document.querySelector('.ft-reply-box');
            if (replyBox) replyBox.insertAdjacentElement('afterbegin', ind);
        }
        ind.innerHTML = `<i class="fa-solid fa-reply fa-flip-horizontal"></i>
            Replying to <b>${_p7.esc(name)}</b>
            <button onclick="p7CancelReplyTo()"><i class="fa-solid fa-xmark"></i> Cancel</button>`;
    }

    /* ── Patch forumOpenPost to capture post ID and start observer ── */
    function _patchOpenPost() {
        const orig = window.forumOpenPost;
        if (!orig || orig._p7Patched) { setTimeout(_patchOpenPost, 200); return; }
        window.forumOpenPost = async function(postId) {
            _postId  = postId;
            _replyTo = null;
            await orig.apply(this, arguments);
            _startObserver(postId);
        };
        window.forumOpenPost._p7Patched = true;
    }
    setTimeout(_patchOpenPost, 400);

    /* ── Patch forumCloseThread to stop observer ── */
    function _patchClose() {
        const orig = window.forumCloseThread;
        if (!orig || orig._p7Patched) { setTimeout(_patchClose, 300); return; }
        window.forumCloseThread = function() {
            _stopObserver();
            _postId  = null;
            _replyTo = null;
            orig.apply(this, arguments);
        };
        window.forumCloseThread._p7Patched = true;
    }
    setTimeout(_patchClose, 400);

    /* ── MutationObserver watches #ft-replies-list for Firestore re-renders ── */
    function _startObserver(postId) {
        _stopObserver();
        function _tryAttach() {
            const el = document.getElementById('ft-replies-list');
            if (!el) { setTimeout(_tryAttach, 100); return; }
            _observer = new MutationObserver(() => _injectReplyButtons(postId));
            _observer.observe(el, { childList: true });
            // Run immediately in case already populated
            _injectReplyButtons(postId);
        }
        setTimeout(_tryAttach, 150);
    }

    function _stopObserver() {
        if (_observer) { _observer.disconnect(); _observer = null; }
    }

    /* ── Inject "↩ Reply" buttons on each .ft-reply row ── */
    function _injectReplyButtons(postId) {
        const list = document.getElementById('ft-replies-list');
        if (!list) return;

        // Add nested indentation for replies that have parentReplyId
        list.querySelectorAll('.ft-reply:not([data-p7-reply-btn])').forEach(row => {
            row.dataset.p7ReplyBtn = '1';

            // Get reply ID from the delete button's onclick if possible
            const delBtn = row.querySelector('.ft-reply-delete');
            let replyId  = null;
            if (delBtn) {
                const m = delBtn.getAttribute('onclick')?.match(/forumDeleteReply\('[^']+','([^']+)'\)/);
                if (m) replyId = m[1];
            }
            if (!replyId) return;

            // Get author name
            const authorEl = row.querySelector('.fpc-author');
            const author   = authorEl ? authorEl.textContent.trim() : 'User';

            // Add reply button after the body
            const body = row.querySelector('.ft-reply-body');
            if (!body) return;
            const metaRow = document.createElement('div');
            metaRow.className = 'ft-reply-meta-row';
            metaRow.innerHTML = `<button class="p7-reply-btn"
                onclick="p7ReplyTo('${replyId.replace(/'/g,"\\'")}','${author.replace(/'/g,"\\'")}')">
                <i class="fa-solid fa-reply fa-flip-horizontal"></i> Reply
            </button>`;
            body.insertAdjacentElement('afterend', metaRow);
        });

        // Add nested class to replies that have parentReplyId data
        list.querySelectorAll('.ft-reply[data-parent-id]:not(.is-nested)').forEach(row => {
            row.classList.add('is-nested');
        });
    }

    /* ── Patch forumSubmitReply to include parentReplyId ── */
    function _patchSubmit() {
        const orig = window.forumSubmitReply;
        if (!orig || orig._p7Nested) { setTimeout(_patchSubmit, 300); return; }

        window.forumSubmitReply = async function() {
            // If no nested reply state, use original
            if (!_replyTo || !_postId || !_db) { return orig.apply(this, arguments); }

            const bodyEl = document.getElementById('forum-reply-input');
            const errEl  = document.getElementById('forum-reply-error');
            const btn    = document.getElementById('forum-reply-btn');
            const body   = bodyEl?.value.trim() || '';

            if (!body) {
                if (errEl) { errEl.textContent = 'Write your reply first.'; errEl.style.color = '#f87171'; }
                return;
            }
            if (errEl) { errEl.textContent = ''; errEl.style.color = ''; }
            if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>'; }

            try {
                await addDoc(
                    collection(_db, 'forum_posts', _postId, 'replies'),
                    {
                        uid:           _uid,
                        displayName:   _uname,
                        body,
                        parentReplyId: _replyTo.id,
                        isAnswer:      false,
                        createdAt:     serverTimestamp()
                    }
                );
                // Silent counter increment
                try { await (await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js'))
                    .updateDoc(doc(_db, 'forum_posts', _postId), { replyCount: increment(1) }); } catch {}

                if (bodyEl) bodyEl.value = '';
                window.p7CancelReplyTo();
                _p7.toast('Reply posted ✓');
            } catch(e) {
                if (errEl) { errEl.textContent = 'Reply failed — check connection.'; errEl.style.color = '#f87171'; }
                console.error('[p7] nested reply:', e);
            }
            if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-reply"></i> Reply'; }
        };
        window.forumSubmitReply._p7Nested = true;
    }
    setTimeout(_patchSubmit, 600);

})();

/* ================================================================
   FIX 3 — OFFLINE MODE  (localStorage persistence)
   ================================================================ */
(function fixOfflineMode() {

    /* Strategy:
       a) If window.DB was exported (user added `window.DB = DB` to script.js):
          — On offline button click: hydrate the real DB from localStorage,
            then initApp re-reads all vars from the now-populated cache.
       b) If window.DB is NOT exported (user didn't add the line):
          — Patch every major window-exported save function to also
            write to localStorage as a side effect. Data persists.
          — On next offline session, patch initApp to load localStorage
            data by injecting it after the app starts via re-calling
            all render functions from a patched state.
    */

    const LS_KEYS = [
        'os_tasks','os_notes','os_decks','os_goals','os_events',
        'os_subjects','os_links','os_streak','os_card_stats',
        'os_deck_groups','os_note_groups','os_quick_note',
        'os_pomo_times','os_pomo_today','os_widgets',
    ];

    let _offline = false;

    /* ── Read all offline data from localStorage ── */
    function _loadFromLS() {
        const data = {};
        LS_KEYS.forEach(k => {
            const v = _p7.lsGet(k, null);
            if (v !== null) data[k] = v;
        });
        return Object.keys(data).length > 0 ? data : null;
    }

    /* ── Try to hydrate the real DB if exported ── */
    function _hydrateRealDB(data) {
        if (window.DB && typeof window.DB._hydrate === 'function') {
            window.DB._hydrate(data);
            return true;
        }
        return false;
    }

    /* ── Fallback: patch save functions to also write to localStorage ── */
    function _patchSaveFunctions() {
        // Patch DB.set if accessible
        if (window.DB && typeof window.DB.set === 'function') {
            const origSet = window.DB.set.bind(window.DB);
            window.DB.set = function(key, val) {
                origSet(key, val);
                if (_offline) _p7.lsSet(key, val);
            };
            return;
        }

        // Fallback: wrap individual exported save functions
        const saveWrappers = {
            saveNote: () => {
                const notes = _p7.lsGet('os_notes', []);
                const editor = document.getElementById('note-editor');
                const titleEl = document.getElementById('note-title');
                if (!editor) return;
                // Find active note ID from the sidebar selection
                const active = document.querySelector('.note-item.active');
                const id = active ? parseInt(active.dataset.noteId) : null;
                if (id) {
                    const idx = notes.findIndex(n => n.id === id);
                    if (idx >= 0) {
                        notes[idx].body  = editor.innerHTML;
                        notes[idx].title = titleEl ? titleEl.value : notes[idx].title;
                        _p7.lsSet('os_notes', notes);
                    }
                }
            },
            addTask: () => {
                // Read tasks from rendered list (best effort)
                setTimeout(() => {
                    const rows = document.querySelectorAll('[id^="task-row-"]');
                    const tasks = Array.from(rows).map(r => {
                        const id = parseInt(r.id.replace('task-row-', ''));
                        const text = r.querySelector('.task-text, .task-label')?.textContent?.trim() || '';
                        return { id, text, done: false };
                    }).filter(t => t.id && t.text);
                    if (tasks.length > 0) _p7.lsSet('os_tasks', tasks);
                }, 100);
            },
        };

        // Wrap saveNote
        const origSaveNote = window.saveNote;
        if (origSaveNote && !origSaveNote._p7ls) {
            window.saveNote = function() {
                origSaveNote.apply(this, arguments);
                if (_offline) saveWrappers.saveNote();
            };
            window.saveNote._p7ls = true;
        }

        // Wrap addTask
        const origAddTask = window.addTask;
        if (origAddTask && !origAddTask._p7ls) {
            window.addTask = function() {
                origAddTask.apply(this, arguments);
                if (_offline) setTimeout(() => saveWrappers.addTask(), 200);
            };
            window.addTask._p7ls = true;
        }

        // Generic: DB.set calls within grades-forum-core.js (_fSet) already write to localStorage
        // So music, formulas, exam countdown data already persists offline — no extra work needed
    }

    /* ── Patch initApp for offline pre-load ── */
    function _patchInitApp() {
        const orig = window.initApp;
        if (!orig || orig._p7Patched) { setTimeout(_patchInitApp, 200); return; }
        window.initApp = function() {
            if (_offline) {
                // Step 1: Try to hydrate real DB from localStorage
                const saved = _loadFromLS();
                if (saved) {
                    _hydrateRealDB(saved);
                }
            }
            // Step 2: Run original initApp (reads from DB.get — now populated if hydrated)
            orig.apply(this, arguments);
            // Step 3: Patch save functions
            if (_offline) {
                setTimeout(_patchSaveFunctions, 300);
                _showOfflineBanner();
            }
        };
        window.initApp._p7Patched = true;
    }
    _patchInitApp();

    /* ── Intercept offline button click ── */
    function _watchOfflineBtn() {
        // The button may not exist yet, poll for it
        const overlay = document.getElementById('login-overlay');
        if (!overlay) { setTimeout(_watchOfflineBtn, 300); return; }

        // Find the button by its text content since onclick attr varies
        const allBtns = overlay.querySelectorAll('button');
        const btn = Array.from(allBtns).find(b =>
            b.textContent.includes('offline') || b.textContent.includes('Offline')
        );
        if (!btn) { setTimeout(_watchOfflineBtn, 300); return; }
        if (btn.dataset.p7) return;
        btn.dataset.p7 = '1';

        // Wrap the button's click
        const origOnClick = btn.onclick;
        btn.onclick = null;
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            _offline = true;
            window._p7_offline = true;

            // Pre-load localStorage data into DB if possible
            const saved = _loadFromLS();
            if (saved) _hydrateRealDB(saved);

            // Call the original onclick behaviour
            if (origOnClick) origOnClick.call(btn, e);
            else {
                // Fallback: do what the button normally does
                const login = document.getElementById('login-overlay');
                if (login) login.classList.add('hidden');
                if (typeof window.initApp === 'function') window.initApp();
            }
        });
    }
    _watchOfflineBtn();



    /* ── Periodic localStorage snapshot (within session) ── */
    setInterval(() => {
        if (!_offline) return;
        // Save anything DB-backed if window.DB exists
        if (window.DB && typeof window.DB.get === 'function') {
            LS_KEYS.forEach(k => {
                const v = window.DB.get(k, null);
                if (v !== null) _p7.lsSet(k, v);
            });
        }
    }, 8000);

})();

/* ================================================================
   FIX 4 — NOTES STICKERS  (compact 32-sticker popover, click only)
   ================================================================ */
(function fixStickerPanel() {

    const STICKER_CATS = {
        'Study':   ['fa-star','fa-fire','fa-lightbulb','fa-thumbtack','fa-bullseye','fa-rocket','fa-book','fa-circle-check'],
        'Faces':   ['fa-face-smile','fa-face-smile','fa-circle-question','fa-face-grin-stars','fa-face-laugh-beam','fa-hands','fa-thumbs-up','fa-heart'],
        'Nature':  ['fa-spa','fa-sun','fa-leaf','fa-clover','fa-sun','fa-moon','fa-bolt','fa-water'],
        'Objects': ['fa-pen-to-square','fa-clock','fa-bell','fa-comment','fa-chart-simple','fa-trophy','fa-music','fa-palette'],
    };

    // Override toggleStickerPanel from patches6 with a better version
    window.toggleStickerPanel = function(triggerEl) {
        // Close if already open
        const existing = document.getElementById('p7-sticker-panel');
        if (existing) { existing.remove(); return; }

        const panel = document.createElement('div');
        panel.id = 'p7-sticker-panel';

        let _activeCat = 'Study';

        function _renderPanel() {
            const cats = Object.keys(STICKER_CATS);
            panel.innerHTML = `
                <div class="p7-stk-cats">
                    ${cats.map(c => `<button class="p7-stk-cat${c === _activeCat ? ' active' : ''}"
                        onclick="window._p7StickerCat('${c}')">${c}</button>`).join('')}
                </div>
                <div class="p7-stk-grid" id="p7-stk-grid">
                    ${STICKER_CATS[_activeCat].map(s =>
                        `<button class="p7-stk-btn" onclick="window.insertSticker('${s}')" type="button" title="Insert ${s}">${s}</button>`
                    ).join('')}
                </div>`;
        }

        window._p7StickerCat = function(cat) {
            _activeCat = cat;
            _renderPanel();
        };

        _renderPanel();

        // Position near the trigger button or toolbar
        const ref = triggerEl instanceof Element
            ? triggerEl
            : (document.querySelector('[onclick*="toggleStickerPanel"]') || document.getElementById('note-toolbar'));
        if (ref) {
            const r = ref.getBoundingClientRect();
            panel.style.top  = (r.bottom + 6)  + 'px';
            panel.style.left = Math.max(8, Math.min(r.left, window.innerWidth - 272)) + 'px';
        } else {
            panel.style.top  = '120px';
            panel.style.left = '20px';
        }

        document.body.appendChild(panel);

        // Close on outside click
        setTimeout(() => {
            function _close(e) {
                if (!panel.contains(e.target) && !e.target.closest('[onclick*="toggleStickerPanel"]')) {
                    panel.remove();
                    document.removeEventListener('click', _close);
                    delete window._p7StickerCat;
                }
            }
            document.addEventListener('click', _close);
        }, 10);
    };

    window.insertSticker = function(emoji) {
        const editor = document.getElementById('note-editor');
        if (!editor) return;
        editor.focus();
        // Use execCommand if possible, otherwise insert at cursor
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0 && editor.contains(sel.getRangeAt(0).commonAncestorContainer)) {
            document.execCommand('insertText', false, emoji + '\u00A0');
        } else {
            editor.innerHTML += emoji + '\u00A0';
        }
        if (typeof window.saveNote === 'function') setTimeout(window.saveNote, 60);
        const p = document.getElementById('p7-sticker-panel');
        if (p) p.remove();
    };

    // Remove any sticker panels that may have been opened by patches6
    document.addEventListener('click', e => {
        const p6 = document.getElementById('p6-sticker-panel');
        if (p6) p6.remove();
    }, { once: false });

})();



/* ================================================================
   FIX 6 — MUSIC: EDIT + DELETE ALL STATIONS (presets + custom)
   ================================================================ */
(function fixMusicAllEdit() {

    /* ── Preset overrides stored in localStorage ── */
    // Format: { lofi: { label:'...', url:'...', hidden: false }, jazz: { hidden: true }, ... }
    const OVERRIDE_KEY = 'os_music_preset_overrides';

    function _getOverrides() { return _p7.lsGet(OVERRIDE_KEY, {}); }
    function _setOverrides(o) { _p7.lsSet(OVERRIDE_KEY, o); }

    function _getPresets() {
        // Re-construct the effective preset list with overrides applied
        // We can't directly access grades-forum-core.js PRESETS (module scope) so we
        // store the originals on first render and apply overrides
        const ORIG = window._p7_origPresets || [];
        const overrides = _getOverrides();
        return ORIG
            .filter(p => !overrides[p.id]?.hidden)
            .map(p => {
                const ov = overrides[p.id] || {};
                return { ...p, label: ov.label || p.label, url: ov.url || p.url };
            });
    }

    /* ── Patch renderMusicGrid to store originals + add edit/delete buttons ── */
    function _patchRenderGrid() {
        const orig = window.renderMusicGrid;
        if (!orig || orig._p7Fixed) { setTimeout(_patchRenderGrid, 300); return; }

        window.renderMusicGrid = function() {
            // Run original first to get the grid
            orig.apply(this, arguments);

            const grid = document.getElementById('music-grid');
            if (!grid) return;

            // Capture original preset data from the rendered cards on first run
            if (!window._p7_origPresets || window._p7_origPresets.length === 0) {
                _captureOrigPresets(grid);
            }

            // Now re-render with overrides applied and action buttons added
            _renderGridWithActions(grid);
        };
        window.renderMusicGrid._p7Fixed = true;
    }

    function _captureOrigPresets(grid) {
        // Extract id, label, url, icon, color from each rendered card
        // We read these from the DOM since we can't access the module PRESETS
        const cards = Array.from(grid.querySelectorAll('.music-card'));
        window._p7_origPresets = cards.map(card => {
            const onclick = card.getAttribute('onclick') || '';
            const m = onclick.match(/musicPlay\(['"]([^'"]+)['"]\s*,\s*'preset'\)/);
            const id = m ? m[1] : null;
            const label = card.querySelector('.mc-label')?.textContent?.trim() || '';
            const iconEl = card.querySelector('.mc-icon i');
            const icon  = iconEl ? Array.from(iconEl.classList).find(c => c.startsWith('fa-') && c !== 'fa-solid') || 'fa-music' : 'fa-music';
            const color = card.style.getPropertyValue('--mc') || '#6b7280';
            return { id, label, icon, color, url: null };  // url will be captured via edit
        }).filter(p => p.id);
    }

    function _renderGridWithActions(grid) {
        const overrides = _getOverrides();

        grid.querySelectorAll('.music-card:not([data-p7-actions])').forEach(card => {
            card.dataset.p7Actions = '1';

            const onclick = card.getAttribute('onclick') || '';
            const m = onclick.match(/musicPlay\(['"]([^'"]+)['"]/);
            const id = m ? m[1] : null;
            if (!id) return;

            const isHidden  = overrides[id]?.hidden;
            if (isHidden) { card.style.display = 'none'; return; }

            // Build actions container
            const actions = document.createElement('div');
            actions.className = 'p7-mc-actions';
            actions.innerHTML = `
                <button class="p7-mc-action-btn edit" title="Edit station"
                        onclick="event.stopPropagation();window.p7EditPreset('${id}')">
                    <i class="fa-solid fa-pencil"></i>
                </button>
                <button class="p7-mc-action-btn del" title="Hide station"
                        onclick="event.stopPropagation();window.p7HidePreset('${id}')">
                    <i class="fa-solid fa-eye-slash"></i>
                </button>`;

            // Insert before the play button
            const playBtn = card.querySelector('.mc-play-btn');
            if (playBtn) card.insertBefore(actions, playBtn);
            else card.appendChild(actions);
        });

        // Show "Restore defaults" button if any presets are hidden/overridden
        const hasOverrides = Object.keys(overrides).length > 0;
        let restoreBtn = document.getElementById('p7-restore-presets');
        if (hasOverrides && !restoreBtn) {
            restoreBtn = document.createElement('button');
            restoreBtn.id = 'p7-restore-presets';
            restoreBtn.className = 'p7-restore-btn';
            restoreBtn.innerHTML = '<i class="fa-solid fa-rotate-left"></i> Restore default stations';
            restoreBtn.onclick = window.p7RestorePresets;
            const label = document.querySelector('.music-section-label');
            if (label) label.insertAdjacentElement('afterend', restoreBtn);
        } else if (!hasOverrides && restoreBtn) {
            restoreBtn.remove();
        }
    }

    /* ── Patch renderMusicCustomGrid to add edit buttons ── */
    function _patchCustomGrid() {
        const orig = window.renderMusicCustomGrid;
        if (!orig || orig._p7Fixed) { setTimeout(_patchCustomGrid, 300); return; }

        window.renderMusicCustomGrid = function() {
            orig.apply(this, arguments);
            const grid = document.getElementById('music-custom-grid');
            if (!grid) return;

            grid.querySelectorAll('.music-card:not([data-p7-actions])').forEach(card => {
                card.dataset.p7Actions = '1';
                const onclick = card.getAttribute('onclick') || '';
                const m = onclick.match(/musicPlay\(['"]([^'"]+)['"]/);
                const id = m ? m[1] : null;
                if (!id) return;

                const actions = document.createElement('div');
                actions.className = 'p7-mc-actions';
                actions.innerHTML = `
                    <button class="p7-mc-action-btn edit" title="Edit station"
                            onclick="event.stopPropagation();window.musicOpenCustomModal('${id}')">
                        <i class="fa-solid fa-pencil"></i>
                    </button>
                    <button class="p7-mc-action-btn del" title="Delete station"
                            onclick="event.stopPropagation();window.musicDeleteCustom('${id}')">
                        <i class="fa-solid fa-trash"></i>
                    </button>`;

                const playBtn = card.querySelector('.mc-play-btn');
                const delBtn  = card.querySelector('.mc-delete-btn');
                if (delBtn) delBtn.remove();    // remove old delete btn
                if (playBtn) card.insertBefore(actions, playBtn);
                else card.appendChild(actions);
            });
        };
        window.renderMusicCustomGrid._p7Fixed = true;
    }

    /* ── Hide (soft-delete) a preset ── */
    window.p7HidePreset = function(id) {
        if (!confirm('Hide this station? You can restore it later.')) return;
        const o = _getOverrides();
        o[id] = { ...(o[id] || {}), hidden: true };
        _setOverrides(o);
        _p7.toast('Station hidden. Use "Restore" to bring it back.');
        if (typeof window.renderMusicGrid === 'function') window.renderMusicGrid();
    };

    window.p7RestorePresets = function() {
        if (!confirm('Restore all default stations? Custom edits will be lost.')) return;
        _setOverrides({});
        _p7.toast('Default stations restored ✓');
        if (typeof window.renderMusicGrid === 'function') window.renderMusicGrid();
    };

    /* ── Edit preset via a nice modal ── */
    window.p7EditPreset = function(id) {
        // Get current effective values
        const overrides = _getOverrides();
        const ov = overrides[id] || {};

        // Try to find original label from the DOM or our captured list
        const origPreset = (window._p7_origPresets || []).find(p => p.id === id);
        const currentLabel = ov.label || origPreset?.label || id;
        const currentUrl   = ov.url   || '';  // originals not captured until first edit

        // Build modal
        let modal = document.getElementById('p7-preset-modal');
        if (modal) modal.remove();
        modal = document.createElement('div');
        modal.id = 'p7-preset-modal';
        modal.innerHTML = `
            <div class="p7-preset-modal-box">
                <h3><i class="fa-solid fa-pencil"></i> Edit Station</h3>
                <div class="p7-pfield">
                    <label>Station Name</label>
                    <input id="p7-pe-name" type="text" value="${_p7.esc(currentLabel)}" placeholder="Station name…">
                </div>
                <div class="p7-pfield">
                    <label>YouTube or SoundCloud URL</label>
                    <input id="p7-pe-url" type="url" value="${_p7.esc(currentUrl)}" placeholder="Leave blank to keep original URL…">
                </div>
                <div class="p7-pbtns">
                    <button class="p7-save" onclick="window.p7SavePresetEdit('${id}')">Save</button>
                    <button class="p7-cancel" onclick="document.getElementById('p7-preset-modal')?.remove()">Cancel</button>
                </div>
            </div>`;
        // Close on backdrop click
        modal.addEventListener('click', e => {
            if (e.target === modal) modal.remove();
        });
        document.body.appendChild(modal);
        setTimeout(() => document.getElementById('p7-pe-name')?.focus(), 50);
    };

    window.p7SavePresetEdit = function(id) {
        const nameEl = document.getElementById('p7-pe-name');
        const urlEl  = document.getElementById('p7-pe-url');
        const name   = nameEl?.value.trim() || '';
        const rawUrl = urlEl?.value.trim()  || '';

        if (!name) { _p7.toast('Please enter a station name.', true); return; }

        // Convert URL to embed format (same logic as grades-forum-core.js)
        let embedUrl = rawUrl;
        if (rawUrl) {
            const yt = rawUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/);
            if (yt) embedUrl = `https://www.youtube.com/embed/${yt[1]}?autoplay=1&controls=1`;
            else if (rawUrl.includes('soundcloud.com'))
                embedUrl = `https://w.soundcloud.com/player/?url=${encodeURIComponent(rawUrl)}&auto_play=true`;
        }

        const overrides = _getOverrides();
        overrides[id] = { ...(overrides[id] || {}), label: name, ...(embedUrl ? { url: embedUrl } : {}) };
        _setOverrides(overrides);

        document.getElementById('p7-preset-modal')?.remove();
        _p7.toast('Station updated ✓');

        // Re-render music grid with updated label/url
        if (typeof window.renderMusicGrid === 'function') window.renderMusicGrid();
    };

    /* ── Apply patches on tab switch ── */
    function _patchMusicTabSwitch() {
        const orig = window.switchTab;
        if (!orig || orig._p7MusicFixed) { setTimeout(_patchMusicTabSwitch, 300); return; }
        window.switchTab = function(name) {
            orig.apply(this, arguments);
            if (name === 'music') {
                setTimeout(() => {
                    if (typeof window.renderMusicGrid === 'function')       window.renderMusicGrid();
                    if (typeof window.renderMusicCustomGrid === 'function') window.renderMusicCustomGrid();
                }, 200);
            }
        };
        window.switchTab._p7MusicFixed = true;
    }

    /* ── Wire everything up ── */
    setTimeout(() => {
        _patchRenderGrid();
        _patchCustomGrid();
        _patchMusicTabSwitch();
        // Initial render if music tab is already active
        setTimeout(() => {
            if (typeof window.renderMusicGrid       === 'function') window.renderMusicGrid();
            if (typeof window.renderMusicCustomGrid === 'function') window.renderMusicCustomGrid();
        }, 700);
    }, 500);

})();


})();

(() => {
/* ================================================================
   StudentOS — grades-forum-core.js   v2
   ---------------------------------------------------------------
   Five surgical fixes (improved in v2):

   1. Formula preview  — clears KaTeX div on open so preview never
      shows before you type; live render 260ms after each keystroke
   2. Forum nested reply visual — hard indent right with blue
      left-border thread line + "Replying to NAME" quote header
   3. Sticker categories — mousedown+stopPropagation so switching
      category no longer accidentally closes the picker
   4. localStorage offline mode — saves on EVERY DB.set call AND
      every 2 seconds via interval; restores on next offline session
   5. Banned words — loads list from Firestore, shows a big shaking
      red error box AND a toast when a word is blocked

   Add after grades-forum-core.js:
   <script type="module" src="grades-forum-core.js"></script>
   ================================================================ */




let _auth, _db, _uid = null;
(function _boot() {
    const apps = getApps();
    if (!apps.length) { setTimeout(_boot, 150); return; }
    _auth = getAuth(apps[0]);
    _db   = getFirestore(apps[0]);
    onAuthStateChanged(_auth, u => { _uid = u ? u.uid : null; });
})();

/* helpers */
function _css(txt) {
    const s = document.createElement('style');
    s.textContent = txt;
    document.head.appendChild(s);
}
function _toast(msg, err) {
    const t = document.getElementById('sos-toast');
    if (!t) return;
    t.textContent = msg;
    t.style.background = err ? '#ef4444' : '';
    t.classList.add('show');
    setTimeout(() => { t.classList.remove('show'); t.style.background = ''; }, 3400);
}
function _esc(s) {
    const d = document.createElement('div');
    d.textContent = s || '';
    return d.innerHTML;
}
function _lsGet(k, def) {
    try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : def; }
    catch (e) { return def; }
}
function _lsSet(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
}

/* ================================================================
   CSS  (all fixes in one block)
   ================================================================ */
_css([
/* Formula: keep preview below the input */
'#formula-modal-preview, #katex-preview {',
'    order: 99 !important;',
'    margin-top: 12px !important;',
'    margin-bottom: 0 !important;',
'}',

/* Nested reply: strong visual indent */
'#ft-replies-list .ft-reply.p8-is-nested {',
'    margin-left: 32px !important;',
'    padding-left: 14px !important;',
'    border-left: 3px solid var(--accent) !important;',
'    border-radius: 0 12px 12px 0 !important;',
'    margin-top: 4px !important;',
'    background: rgba(59,130,246,.03) !important;',
'    position: relative;',
'}',

'#ft-replies-list .ft-reply.p8-is-nested::before {',
'    content: "";',
'    position: absolute;',
'    left: -3px; top: 0; bottom: 0; width: 3px;',
'    background: linear-gradient(to bottom, var(--accent) 0%, rgba(59,130,246,.2) 100%);',
'    border-radius: 3px;',
'}',

'.p8-quote-bar {',
'    display: flex;',
'    align-items: center;',
'    gap: 6px;',
'    font-size: .63rem;',
'    font-weight: 700;',
'    color: var(--accent);',
'    margin-bottom: 8px;',
'    padding: 4px 10px;',
'    background: rgba(59,130,246,.09);',
'    border-radius: 6px;',
'    width: fit-content;',
'}',
'.p8-quote-bar i { font-size: .58rem; opacity: .8; }',
'.p8-quote-bar strong { font-weight: 800; }',

/* Banned word error box */
'#forum-new-error.p8-err {',
'    display: block !important;',
'    background: rgba(239,68,68,.13) !important;',
'    border: 1px solid rgba(239,68,68,.4) !important;',
'    border-radius: 10px !important;',
'    color: #fca5a5 !important;',
'    font-size: .8rem !important;',
'    font-weight: 600 !important;',
'    padding: 10px 14px !important;',
'    margin-bottom: 12px !important;',
'    line-height: 1.45 !important;',
'    animation: p8shake .3s ease !important;',
'}',
'@keyframes p8shake {',
'    0%,100% { transform: translateX(0); }',
'    20%      { transform: translateX(-8px); }',
'    60%      { transform: translateX(8px); }',
'    80%      { transform: translateX(-4px); }',
'}',

/* Offline badge */
'#p8-offline-badge {',
'    position: fixed;',
'    top: 12px; left: 50%; transform: translateX(-50%);',
'    z-index: 9000;',
'    background: rgba(245,158,11,.16);',
'    border: 1px solid rgba(245,158,11,.38);',
'    border-radius: 20px;',
'    padding: 5px 16px;',
'    font-size: .7rem; font-weight: 700; color: #fbbf24;',
'    display: flex; align-items: center; gap: 7px;',
'    pointer-events: none;',
'    backdrop-filter: blur(10px);',
'    white-space: nowrap;',
'}',
].join('\n'));

/* ================================================================
   FIX 1 — FORMULA PREVIEW
   Root cause: patches5 moves #katex-preview above the textarea and
   it re-renders the previous formula on every open.
   ================================================================ */
(function fixFormulaPreview() {

    var PLACEHOLDER =
        '<div style="font-size:.72rem;color:var(--text-muted);' +
        'font-style:italic;padding:6px 2px;text-align:center;">' +
        'Start typing a formula to see preview...</div>';

    function _getEl() {
        return document.getElementById('formula-modal-preview') ||
               document.getElementById('katex-preview');
    }

    function _wipe() {
        var el = _getEl();
        if (!el) return;
        el.innerHTML = PLACEHOLDER;
        el.style.opacity = '0.5';
        el.querySelectorAll('.katex, .katex-display, .katex-html').forEach(function(n) { n.remove(); });
    }

    function _attachInput() {
        var inp = document.getElementById('formula-modal-formula');
        if (!inp || inp.dataset.p8live) return;
        inp.dataset.p8live = '1';

        var _t;
        inp.addEventListener('input', function () {
            clearTimeout(_t);
            var val = this.value.trim();
            var el  = _getEl();
            if (!el) return;

            if (!val) { _wipe(); return; }

            el.style.opacity = '1';
            _t = setTimeout(function() {
                if (window.katex) {
                    try {
                        el.innerHTML = window.katex.renderToString(val, {
                            throwOnError: false,
                            displayMode: true,
                        });
                    } catch (e) { el.textContent = val; }
                } else if (window.renderMathInElement) {
                    el.textContent = val;
                    try {
                        window.renderMathInElement(el, {
                            delimiters: [
                                { left: '$$', right: '$$', display: true },
                                { left: '$',  right: '$',  display: false },
                            ],
                            throwOnError: false,
                        });
                    } catch (e) { el.textContent = val; }
                } else {
                    el.textContent = val;
                }
            }, 260);
        });
    }

    function _patchFOM() {
        var orig = window.formulaOpenModal;
        if (!orig || orig._p8) { setTimeout(_patchFOM, 200); return; }
        window.formulaOpenModal = function(editId) {
            orig.apply(this, arguments);
            if (!editId) {
                _wipe();
                setTimeout(_wipe,  50);
                setTimeout(_wipe, 180);
                setTimeout(_wipe, 500);
            }
            setTimeout(_attachInput, 80);
        };
        window.formulaOpenModal._p8 = true;
    }

    function _patchOM() {
        var orig = window.openModal;
        if (!orig || orig._p8form) { setTimeout(_patchOM, 200); return; }
        window.openModal = function(id) {
            orig.apply(this, arguments);
            if (id !== 'modal-formula') return;
            var inp = document.getElementById('formula-modal-formula');
            if (!inp || !inp.value.trim()) {
                _wipe(); setTimeout(_wipe, 80); setTimeout(_wipe, 280);
            }
            setTimeout(_attachInput, 100);
        };
        window.openModal._p8form = true;
    }

    setTimeout(_patchFOM, 300);
    setTimeout(_patchOM,  400);
})();

/* ================================================================
   FIX 2 — NESTED REPLY VISUAL
   ================================================================ */
(function fixNestedReplyVisual() {

    var _postId = null;
    var _cache  = {};

    function _patchOpen() {
        var orig = window.forumOpenPost;
        if (!orig || orig._p8vis) { setTimeout(_patchOpen, 200); return; }
        window.forumOpenPost = async function(postId) {
            _postId = postId;
            await orig.apply(this, arguments);
            setTimeout(function() { _enhance(postId); }, 150);
            setTimeout(function() { _enhance(postId); }, 600);
        };
        window.forumOpenPost._p8vis = true;
    }
    setTimeout(_patchOpen, 400);

    function _patchClose() {
        var orig = window.forumCloseThread;
        if (!orig || orig._p8vis) { setTimeout(_patchClose, 200); return; }
        window.forumCloseThread = function() {
            _postId = null;
            orig.apply(this, arguments);
        };
        window.forumCloseThread._p8vis = true;
    }
    setTimeout(_patchClose, 400);

    var _obs = null;
    function _watchList() {
        var list = document.getElementById('ft-replies-list');
        if (!list) { setTimeout(_watchList, 400); return; }
        if (_obs) _obs.disconnect();
        _obs = new MutationObserver(function() { if (_postId) _enhance(_postId); });
        _obs.observe(list, { childList: true });
        _enhance(_postId);
    }
    setTimeout(_watchList, 900);

    async function _enhance(postId) {
        if (!postId || !_db) return;
        var list = document.getElementById('ft-replies-list');
        if (!list || !list.children.length) return;

        if (!_cache[postId]) {
            try {
                var fsModule = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js');
                var snap = await fsModule.getDocs(
                    fsModule.query(
                        fsModule.collection(_db, 'forum_posts', postId, 'replies'),
                        fsModule.orderBy('createdAt', 'asc')
                    )
                );
                var map = {};
                snap.docs.forEach(function(d) {
                    map[d.id] = {
                        parentReplyId: d.data().parentReplyId || null,
                        displayName:   d.data().displayName   || 'User',
                    };
                });
                _cache[postId] = map;
            } catch (e) { return; }
        }

        var map = _cache[postId];

        list.querySelectorAll('.ft-reply').forEach(function(row) {
            if (row.dataset.p8vis) return;
            row.dataset.p8vis = '1';

            var delBtn = row.querySelector('[onclick*="forumDeleteReply"]');
            if (!delBtn) return;
            var m = (delBtn.getAttribute('onclick') || '')
                      .match(/forumDeleteReply\('[^']+',\s*'([^']+)'\)/);
            if (!m) return;
            var replyId = m[1];

            var info = map[replyId];
            if (!info || !info.parentReplyId) return;

            var parentName = (map[info.parentReplyId] || {}).displayName || 'someone';

            row.classList.add('p8-is-nested');

            if (!row.querySelector('.p8-quote-bar')) {
                var bar = document.createElement('div');
                bar.className = 'p8-quote-bar';
                bar.innerHTML =
                    '<i class="fa-solid fa-reply fa-flip-horizontal"></i>' +
                    ' Replying to <strong>' + _esc(parentName) + '</strong>';
                var anchor = row.querySelector('.ft-reply-header') ||
                             row.querySelector('.ft-reply-body');
                if (anchor) row.insertBefore(bar, anchor);
                else row.prepend(bar);
            }
        });
    }

    document.addEventListener('click', function(e) {
        if (e.target.closest && e.target.closest('.ft-back')) { _cache = {}; }
    });
})();

/* ================================================================
   FIX 3 — STICKER PANEL CATEGORY SWITCH
   ================================================================ */
(function fixStickerPanel() {

    var CATS = {
        'Study':   ['star','fire','bulb','pin','target','rocket','books','check','brain','muscle','pencil','search'],
        '_emoji_Study':   ['fa-star', 'fa-fire', 'fa-lightbulb', 'fa-thumbtack', 'fa-bullseye', 'fa-rocket', 'fa-book', 'fa-circle-check', 'fa-brain', 'fa-dumbbell', 'fa-pencil', 'fa-magnifying-glass'],
        'Faces':   ['\uD83D\uDE0A','\uD83D\uDE0E','\uD83E\uDD14','\uD83E\uDD73','\uD83D\uDE02','\uD83D\uDE4C','\uD83D\uDC4D','\u2764\uFE0F','\uD83D\uDCAF','\uD83E\uDD29','\uD83D\uDE05','\uD83E\uDEB6'],
        'Nature':  ['\uD83C\uDF38','\uD83C\uDF3B','\uD83C\uDF3F','\uD83C\uDF40','\u2600\uFE0F','\uD83C\uDF19','\u26A1','\uD83C\uDF0A','\uD83C\uDF08','\u2744\uFE0F','\uD83C\uDF3A','\uD83E\uDD8B'],
        'Things':  ['\u23F0','\uD83D\uDD14','\uD83D\uDCCA','\uD83C\uDFC6','\uD83C\uDFB5','\uD83C\uDFA8','\uD83D\uDCF1','\uD83D\uDCBB','\uD83C\uDFAF','\uD83D\uDCC5','\uD83D\uDCAC','\uD83C\uDF89'],
    };

    var STICKERS = {
        'Study':  CATS['_emoji_Study'],
        'Faces':  CATS['Faces'],
        'Nature': CATS['Nature'],
        'Things': CATS['Things'],
    };

    window.toggleStickerPanel = function(triggerEl) {
        var ids = ['p8-sticker-panel','p7-sticker-panel','p6-sticker-panel'];
        var hadOpen = ids.some(function(id) { return !!document.getElementById(id); });
        ids.forEach(function(id) { document.getElementById(id) && document.getElementById(id).remove(); });
        if (hadOpen) return;

        var activeCat = 'Study';

        var panel = document.createElement('div');
        panel.id = 'p8-sticker-panel';
        panel.style.cssText =
            'position:fixed;z-index:9999;' +
            'background:var(--bg-color);' +
            'border:1px solid rgba(255,255,255,.13);' +
            'border-radius:18px;padding:12px;' +
            'box-shadow:0 12px 40px rgba(0,0,0,.5);' +
            'width:264px;';

        function _draw() {
            var cats = Object.keys(STICKERS);
            var tabsHTML = cats.map(function(c) {
                var isActive = c === activeCat;
                return '<button style="font-size:.58rem;font-weight:800;' +
                    'padding:3px 9px;border-radius:6px;' +
                    'background:' + (isActive ? 'var(--accent)' : 'rgba(255,255,255,.06)') + ';' +
                    'color:'      + (isActive ? '#fff'          : 'var(--text-muted)') + ';' +
                    'border:none;cursor:pointer;letter-spacing:.03em;text-transform:uppercase;"' +
                    ' onmousedown="event.stopPropagation();event.preventDefault();' +
                    'window._p8Cat(\'' + c + '\')">' + c + '</button>';
            }).join('');

            var sticks = STICKERS[activeCat] || [];
            var gridHTML = sticks.map(function(s) {
                var safe = s.replace(/'/g, "\\'");
                return '<button style="font-size:1.2rem;background:none;border:none;' +
                    'cursor:pointer;border-radius:7px;padding:3px 0;line-height:1.3;"' +
                    ' onmouseenter="this.style.background=\'var(--glass-hover)\'"' +
                    ' onmouseleave="this.style.background=\'none\'"' +
                    ' onmousedown="event.stopPropagation();event.preventDefault();' +
                    'window.insertSticker(\'' + safe + '\')">' + (window.sosIconHtml ? window.sosIconHtml(s) : s) + '</button>';
            }).join('');

            panel.innerHTML =
                '<div style="display:flex;gap:4px;margin-bottom:9px;flex-wrap:wrap;">' +
                tabsHTML + '</div>' +
                '<div style="display:grid;grid-template-columns:repeat(8,1fr);gap:2px;">' +
                gridHTML + '</div>';
        }

        window._p8Cat = function(cat) { activeCat = cat; _draw(); };
        _draw();

        var ref = (triggerEl instanceof Element)
            ? triggerEl
            : document.querySelector('[onclick*="toggleStickerPanel"]') ||
              document.getElementById('note-toolbar');
        if (ref) {
            var r = ref.getBoundingClientRect();
            panel.style.top  = Math.min(r.bottom + 6, window.innerHeight - 220) + 'px';
            panel.style.left = Math.max(8, Math.min(r.left, window.innerWidth - 276)) + 'px';
        } else {
            panel.style.top  = '120px';
            panel.style.left = '20px';
        }

        document.body.appendChild(panel);

        setTimeout(function() {
            function _close(e) {
                var el = e.target;
                while (el) {
                    if (el.id === 'p8-sticker-panel') return;
                    el = el.parentElement;
                }
                document.getElementById('p8-sticker-panel') && document.getElementById('p8-sticker-panel').remove();
                document.removeEventListener('mousedown', _close);
                delete window._p8Cat;
            }
            document.addEventListener('mousedown', _close);
        }, 10);
    };

    window.insertSticker = function(emoji) {
        ['p8-sticker-panel','p7-sticker-panel','p6-sticker-panel'].forEach(function(id) {
            document.getElementById(id) && document.getElementById(id).remove();
        });
        var editor = document.getElementById('note-editor');
        if (!editor) return;
        editor.focus();
        var sel = window.getSelection();
        if (sel && sel.rangeCount > 0 &&
            editor.contains(sel.getRangeAt(0).commonAncestorContainer)) {
            if (/^fa-[a-z0-9-]+$/.test(emoji) && window.sosIconHtml) document.execCommand('insertHTML', false, window.sosIconHtml(emoji) + '&nbsp;');
            else document.execCommand('insertText', false, emoji + '\u00A0');
        } else {
            editor.innerHTML += ((/^fa-[a-z0-9-]+$/.test(emoji) && window.sosIconHtml) ? window.sosIconHtml(emoji) : emoji) + '\u00A0';
        }
        setTimeout(function() { if (window.saveNote) window.saveNote(); }, 60);
    };

    setInterval(function() {
        document.getElementById('p6-sticker-panel') && document.getElementById('p6-sticker-panel').remove();
        document.getElementById('p7-sticker-panel') && document.getElementById('p7-sticker-panel').remove();
    }, 1500);
})();

/* ================================================================
   FIX 4 — OFFLINE LOCALSTORAGE PERSISTENCE
   ================================================================ */
(function fixOfflinePersistence() {

    var _offline = false;

    var LS_KEYS = [
        'os_tasks','os_notes','os_decks','os_goals','os_events',
        'os_subjects','os_links','os_streak','os_card_stats',
        'os_deck_groups','os_note_groups','os_quick_note',
        'os_pomo_times','os_pomo_today','os_widgets',
        'os_theme','os_accent','os_font_scale','os_name',
        'os_formulas','os_exams','os_music_custom','os_clock_color',
    ];

    /* Wrap DB.set so every write also goes to localStorage */
    function _wrapDB() {
        if (!window.DB || typeof window.DB.set !== 'function' || window.DB._p8wrapped) {
            setTimeout(_wrapDB, 250);
            return;
        }
        window.DB._p8wrapped = true;
        var origSet = window.DB.set.bind(window.DB);
        window.DB.set = function(key, val) {
            origSet(key, val);
            _lsSet(key, val);   /* always mirror — works for both online and offline */
        };

    }
    _wrapDB();

    /* 2-second interval full snapshot */
    setInterval(function() {
        if (!window.DB || typeof window.DB.get !== 'function') return;
        LS_KEYS.forEach(function(k) {
            var v = window.DB.get(k, null);
            if (v !== null) _lsSet(k, v);
        });
    }, 2000);

    /* Intercept offline button */
    function _watchBtn() {
        var overlay = document.getElementById('login-overlay');
        if (!overlay) { setTimeout(_watchBtn, 300); return; }
        var btns = Array.from(overlay.querySelectorAll('button'));
        var btn = btns.find(function(b) { return /offline/i.test(b.textContent); });
        if (!btn || btn.dataset.p8off) { setTimeout(_watchBtn, 400); return; }
        btn.dataset.p8off = '1';

        btn.addEventListener('click', function() {
            _offline = true;
            window._p8_offline = true;
            window._p6_offlineMode = true;

            setTimeout(function() {
                if (window.DB && typeof window.DB._hydrate === 'function') {
                    var data = {};
                    LS_KEYS.forEach(function(k) {
                        var v = _lsGet(k, null);
                        if (v !== null) data[k] = v;
                    });
                    if (Object.keys(data).length > 0) {
                        window.DB._hydrate(data);

                    }
                }
                _showBadge();
            }, 200);
        }, { once: true });
    }
    _watchBtn();

    function _patchInitApp() {
        var orig = window.initApp;
        if (!orig || orig._p8off) { setTimeout(_patchInitApp, 200); return; }
        window.initApp = function() {
            orig.apply(this, arguments);
            setTimeout(function() {
                if (!_uid) { _offline = true; window._p8_offline = true; _wrapDB(); }
            }, 1500);
        };
        window.initApp._p8off = true;
    }
    _patchInitApp();



    /* Developer tip */
    setTimeout(function() {
        if (!window.DB) {
            console.info('[StudentOS] For best offline support, add this to script.js after the DB definition:\n   window.DB = DB;');
        }
    }, 3000);
})();

/* ================================================================
   FIX 5 — BANNED WORDS: load from Firestore, unmissable error
   ================================================================ */
(function fixBannedWords() {

    var _banned = [];
    var _loaded = false;

    async function _loadBanned() {
        if (!_db || _loaded) return;
        try {
            var snap = await getDoc(doc(_db, 'config', 'moderation'));
            if (snap.exists()) {
                _banned = (snap.data().bannedWords || [])
                    .map(function(w) { return w.toLowerCase().trim(); })
                    .filter(Boolean);
                _lsSet('_p8_banned', _banned);
                _loaded = true;

            }
        } catch (e) {
            _banned = _lsGet('_p8_banned', []);
        }
    }

    var origAdd = window.p6AddBannedWord;
    if (origAdd) {
        window.p6AddBannedWord = async function() {
            await origAdd.apply(this, arguments);
            _loaded = false;
            setTimeout(_loadBanned, 300);
        };
    }

    function _hit(text) {
        var lower = (text || '').toLowerCase();
        return _banned.find(function(w) { return w && lower.includes(w); }) || null;
    }

    function _showPostError(word) {
        var errEl = document.getElementById('forum-new-error');
        if (errEl) {
            errEl.textContent =
                '\uD83D\uDEAB One or multiple words of this post are banned, please try again.' +
                ' (Word: "' + _esc(word) + '")';
            errEl.className = 'p8-err';
            errEl.style.cssText =
                'display:block!important;' +
                'background:rgba(239,68,68,.13)!important;' +
                'border:1px solid rgba(239,68,68,.4)!important;' +
                'border-radius:10px!important;' +
                'color:#fca5a5!important;' +
                'font-size:.8rem!important;' +
                'font-weight:600!important;' +
                'padding:10px 14px!important;' +
                'margin-bottom:12px!important;' +
                'animation:p8shake .3s ease!important;';
            clearTimeout(errEl._p8t);
            errEl._p8t = setTimeout(function() {
                errEl.className = '';
                errEl.style.cssText = '';
                errEl.textContent = '';
            }, 9000);
        }
        _toast('\uD83D\uDEAB Post blocked \u2014 "' + _esc(word) + '" is a banned word.', true);
    }

    function _patchPost() {
        var fn = window.forumSubmitPost;
        if (!fn || fn._p8bw) { setTimeout(_patchPost, 300); return; }
        window.forumSubmitPost = async function() {
            var title = (document.getElementById('forum-new-title') || {}).value || '';
            var body  = (document.getElementById('forum-new-body')  || {}).value || '';
            var word  = _hit(title + ' ' + body);
            if (word) { _showPostError(word); return; }
            await fn.apply(this, arguments);
        };
        window.forumSubmitPost._p8bw = true;
    }

    function _patchReply() {
        var fn = window.forumSubmitReply;
        if (!fn || fn._p8bw) { setTimeout(_patchReply, 400); return; }
        window.forumSubmitReply = async function() {
            var body = (document.getElementById('forum-reply-input') || {}).value || '';
            var word = _hit(body);
            if (word) {
                var errEl = document.getElementById('forum-reply-error');
                if (errEl) {
                    errEl.textContent = '\uD83D\uDEAB One or multiple words of this reply are banned ("' + _esc(word) + '").';
                    errEl.style.color = '#fca5a5';
                    errEl.style.fontWeight = '600';
                    setTimeout(function() {
                        errEl.textContent = '';
                        errEl.style.color = '';
                        errEl.style.fontWeight = '';
                    }, 7000);
                }
                _toast('\uD83D\uDEAB Reply blocked \u2014 "' + _esc(word) + '" is a banned word.', true);
                return;
            }
            await fn.apply(this, arguments);
        };
        window.forumSubmitReply._p8bw = true;
    }

    function _patchForumInit() {
        var orig = window.forumInit;
        if (!orig || orig._p8bw) { setTimeout(_patchForumInit, 300); return; }
        window.forumInit = function() {
            orig.apply(this, arguments);
            _loadBanned();
        };
        window.forumInit._p8bw = true;
    }

    setTimeout(_loadBanned,      600);
    setTimeout(_loadBanned,     2500);
    setTimeout(_patchPost,       700);
    setTimeout(_patchPost,      1800);
    setTimeout(_patchReply,      800);
    setTimeout(_patchReply,     1900);
    setTimeout(_patchForumInit,  900);
})();


})();

(() => {
/* ================================================================
   grades-forum-core.js — Banned word check for StudentOS forum
   ================================================================
   HOW IT WORKS:
   Uses a capturing click listener on the submit button — this runs
   BEFORE onclick, BEFORE any function wrapper, BEFORE everything.
   No function wrapping at all. Cannot be broken by other patches.

   Add to index.html LAST, after all other scripts:
   <script type="module" src="grades-forum-core.js"></script>
   ================================================================ */




/* ── Firebase ── */
var _db = null;
(function boot() {
    var apps = getApps();
    if (!apps.length) { setTimeout(boot, 150); return; }
    _db = getFirestore(apps[0]);
    loadBanned();
})();

/* ── Banned word list ── */
var BANNED = [];

async function loadBanned() {
    if (!_db) return;
    try {
        var snap = await getDoc(doc(_db, 'config', 'moderation'));
        if (snap.exists()) {
            BANNED = (snap.data().bannedWords || [])
                .map(function(w) { return w.toLowerCase().trim(); })
                .filter(Boolean);
            /* keep a local copy for offline */
            try { localStorage.setItem('_sos_banned', JSON.stringify(BANNED)); } catch(e) {}
        }
    } catch(e) {
        /* fallback to last known list */
        try { BANNED = JSON.parse(localStorage.getItem('_sos_banned') || '[]'); } catch(e2) {}
    }
}

/* reload when mod panel saves */
setInterval(function() {
    var bl = document.getElementById('p6-banned-list');
    if (!bl) return;
    var words = Array.from(bl.querySelectorAll('.p6-banned-tag'))
        .map(function(t) { return t.textContent.replace(/\s*✕\s*$/, '').trim().toLowerCase(); })
        .filter(Boolean);
    if (words.length > 0) BANNED = words;
}, 3000);

/* ── Check text ── */
function findBanned(text) {
    var lower = (text || '').toLowerCase();
    for (var i = 0; i < BANNED.length; i++) {
        if (BANNED[i] && lower.indexOf(BANNED[i]) !== -1) return BANNED[i];
    }
    return null;
}

/* ── Show error ── */
function showError(word) {
    /* 1. Show in the form error element */
    var errEl = document.getElementById('forum-new-error');
    if (errEl) {
        errEl.textContent =
            '\uD83D\uDEAB One or multiple words of this post are banned, please try again.' +
            ' (word: "' + word + '")';
        errEl.style.cssText =
            'display:block!important;' +
            'background:rgba(239,68,68,.15)!important;' +
            'border:1px solid rgba(239,68,68,.45)!important;' +
            'border-radius:10px!important;' +
            'color:#fca5a5!important;' +
            'font-size:.82rem!important;' +
            'font-weight:600!important;' +
            'padding:10px 14px!important;' +
            'margin-bottom:12px!important;' +
            'line-height:1.5!important;' +
            'box-shadow:0 0 0 3px rgba(239,68,68,.15)!important;';
        /* shake animation */
        errEl.animate([
            { transform: 'translateX(0)' },
            { transform: 'translateX(-8px)' },
            { transform: 'translateX(8px)' },
            { transform: 'translateX(-6px)' },
            { transform: 'translateX(0)' }
        ], { duration: 320, easing: 'ease' });

        clearTimeout(errEl._bt);
        errEl._bt = setTimeout(function() {
            errEl.textContent = '';
            errEl.style.cssText = '';
        }, 9000);
    }

    /* 2. Toast */
    var toast = document.getElementById('sos-toast');
    if (toast) {
        toast.textContent = '\uD83D\uDEAB Post blocked — "' + word + '" is a banned word.';
        toast.style.background = '#ef4444';
        toast.classList.add('show');
        setTimeout(function() {
            toast.classList.remove('show');
            toast.style.background = '';
        }, 4000);
    }
}

function showReplyError(word) {
    var errEl = document.getElementById('forum-reply-error');
    if (errEl) {
        errEl.textContent =
            '\uD83D\uDEAB Reply blocked — "' + word + '" is a banned word.';
        errEl.style.color = '#fca5a5';
        errEl.style.fontWeight = '600';
        errEl.style.fontSize = '.8rem';
        clearTimeout(errEl._bt);
        errEl._bt = setTimeout(function() {
            errEl.textContent = '';
            errEl.style.color = '';
            errEl.style.fontWeight = '';
        }, 7000);
    }
    var toast = document.getElementById('sos-toast');
    if (toast) {
        toast.textContent = '\uD83D\uDEAB Reply blocked — "' + word + '" is a banned word.';
        toast.style.background = '#ef4444';
        toast.classList.add('show');
        setTimeout(function() {
            toast.classList.remove('show');
            toast.style.background = '';
        }, 4000);
    }
}

/* ── Intercept submit button with CAPTURING click listener ──
   capture:true means this fires BEFORE the button's own onclick.
   We call event.stopImmediatePropagation() to prevent the post. */
function attachInterceptors() {
    /* Post submit button */
    var postBtn = document.getElementById('forum-submit-btn');
    if (postBtn && !postBtn.dataset.bannedHook) {
        postBtn.dataset.bannedHook = '1';
        postBtn.addEventListener('click', function(e) {
            var title = (document.getElementById('forum-new-title') || {}).value || '';
            var body  = (document.getElementById('forum-new-body')  || {}).value || '';
            var word  = findBanned(title + ' ' + body);
            if (word) {
                e.stopImmediatePropagation();
                e.preventDefault();
                showError(word);
            }
        }, true /* capturing */);
    }

    /* Reply submit button */
    var replyBtn = document.getElementById('forum-reply-btn');
    if (replyBtn && !replyBtn.dataset.bannedHook) {
        replyBtn.dataset.bannedHook = '1';
        replyBtn.addEventListener('click', function(e) {
            var body = (document.getElementById('forum-reply-input') || {}).value || '';
            var word = findBanned(body);
            if (word) {
                e.stopImmediatePropagation();
                e.preventDefault();
                showReplyError(word);
            }
        }, true);
    }

    /* Also intercept Ctrl+Enter on the textareas */
    var postBody = document.getElementById('forum-new-body');
    if (postBody && !postBody.dataset.bannedHook) {
        postBody.dataset.bannedHook = '1';
        postBody.addEventListener('keydown', function(e) {
            if (e.ctrlKey && e.key === 'Enter') {
                var title = (document.getElementById('forum-new-title') || {}).value || '';
                var word  = findBanned(title + ' ' + this.value);
                if (word) {
                    e.stopImmediatePropagation();
                    e.preventDefault();
                    showError(word);
                }
            }
        }, true);
    }

    var replyInput = document.getElementById('forum-reply-input');
    if (replyInput && !replyInput.dataset.bannedHook) {
        replyInput.dataset.bannedHook = '1';
        replyInput.addEventListener('keydown', function(e) {
            if (e.ctrlKey && e.key === 'Enter') {
                var word = findBanned(this.value);
                if (word) {
                    e.stopImmediatePropagation();
                    e.preventDefault();
                    showReplyError(word);
                }
            }
        }, true);
    }
}

/* Run now and whenever the forum tab opens */
setInterval(function() {
    var forumView = document.getElementById('view-forum');
    if (forumView && !forumView.classList.contains('hidden')) {
        attachInterceptors();
    }
}, 800);

/* Also re-hook when new post panel appears (it starts hidden) */
var _obs = new MutationObserver(function() { attachInterceptors(); });
var forumView = document.getElementById('view-forum');
if (forumView) {
    _obs.observe(forumView, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
} else {
    setTimeout(function() {
        var fv = document.getElementById('view-forum');
        if (fv) _obs.observe(fv, { childList: true, subtree: true });
    }, 1500);
}


})();

(() => {
/* ================================================================
   grades-forum-core.js — Offline localStorage persistence
   ================================================================
   SETUP — add ONE line to script.js right after the DB definition
   (around line 59, after the closing `})();` of the DB IIFE):

       window.DB = DB;

   Then add this script to index.html after all other scripts:
   <script type="module" src="grades-forum-core.js"></script>

   WHAT IT DOES:
   - Every 500ms: reads all data from window.DB and writes to localStorage
   - On offline button click: reads localStorage back into window.DB
   - Shows an amber banner while offline
   ================================================================ */

/* All keys that StudentOS stores in DB */
var KEYS = [
    'os_tasks', 'os_notes', 'os_decks', 'os_goals',
    'os_events', 'os_subjects', 'os_links', 'os_streak',
    'os_card_stats', 'os_deck_groups', 'os_note_groups',
    'os_quick_note', 'os_pomo_times', 'os_pomo_today',
    'os_widgets', 'os_theme', 'os_accent', 'os_font_scale',
    'os_name', 'os_formulas', 'os_exams', 'os_music_custom',
    'os_clock_color', 'os_bg_color', 'os_profile',
    'os_wb_boards', 'os_cal_urls', 'os_pomo_autobreak',
];

/* ── Helpers ── */
function lsSet(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch(e) {}
}
function lsGet(k, def) {
    try {
        var v = localStorage.getItem(k);
        return v !== null ? JSON.parse(v) : def;
    } catch(e) { return def; }
}

/* ── Save snapshot ── */
function saveAll() {
    if (!window.DB || typeof window.DB.get !== 'function') return;
    KEYS.forEach(function(k) {
        var v = window.DB.get(k, null);
        if (v !== null) lsSet(k, v);
    });
}

/* ── Restore from localStorage into DB ── */
function restoreAll() {
    if (!window.DB || typeof window.DB._hydrate !== 'function') return;
    var data = {};
    KEYS.forEach(function(k) {
        var v = lsGet(k, null);
        if (v !== null) data[k] = v;
    });
    var count = Object.keys(data).length;
    if (count > 0) {
        window.DB._hydrate(data);

    }
    return count;
}

/* ── Wrap DB.set so every write ALSO goes to localStorage ── */
function wrapDBset() {
    if (!window.DB || !window.DB.set || window.DB._lsWrapped) {
        setTimeout(wrapDBset, 300);
        return;
    }
    window.DB._lsWrapped = true;
    var orig = window.DB.set.bind(window.DB);
    window.DB.set = function(key, val) {
        orig(key, val);
        lsSet(key, val);
    };

}
wrapDBset();

/* ── 500ms interval snapshot ── */
setInterval(saveAll, 500);

/* ── Offline button: restore from localStorage ── */
function watchOfflineBtn() {
    var overlay = document.getElementById('login-overlay');
    if (!overlay) { setTimeout(watchOfflineBtn, 300); return; }

    var btn = Array.from(overlay.querySelectorAll('button')).find(function(b) {
        return /offline/i.test(b.textContent);
    });
    if (!btn || btn.dataset.lsHook) { setTimeout(watchOfflineBtn, 400); return; }
    btn.dataset.lsHook = '1';

    btn.addEventListener('click', function() {
        /* Wait for initApp to run, then restore */
        setTimeout(function() {
            var n = restoreAll();
            if (n > 0) {
                /* Re-render everything */
                if (typeof window.renderTasks      === 'function') window.renderTasks();
                if (typeof window.renderNotes      === 'function') window.renderNotes();
                if (typeof window.renderDecks      === 'function') window.renderDecks();
                if (typeof window.renderGrades     === 'function') window.renderGrades();
                if (typeof window.renderCalendar   === 'function') window.renderCalendar();
                if (typeof window.updateDashWidgets === 'function') window.updateDashWidgets();
            }
            showBanner(n);
        }, 600);
    }, { once: true });
}
watchOfflineBtn();

/* ── Amber banner ── */
function showBanner(keysRestored) {
    if (document.getElementById('ls-offline-banner')) return;
    var b = document.createElement('div');
    b.id = 'ls-offline-banner';
    var msg = keysRestored > 0
        ? '\u2601\uFE0F Offline \u2014 ' + keysRestored + ' data keys restored from last session'
        : '\u2601\uFE0F Offline \u2014 changes save to this browser';
    b.innerHTML = msg;
    b.style.cssText =
        'position:fixed;top:12px;left:50%;transform:translateX(-50%);' +
        'z-index:9999;background:rgba(245,158,11,.18);' +
        'border:1px solid rgba(245,158,11,.4);border-radius:20px;' +
        'padding:6px 18px;font-size:.72rem;font-weight:700;color:#fbbf24;' +
        'backdrop-filter:blur(10px);white-space:nowrap;pointer-events:none;' +
        'display:flex;align-items:center;gap:8px;';
    document.body.appendChild(b);
    /* Shrink to corner after 6 s, stays visible */
    setTimeout(function() {
        b.style.transition = 'all .5s ease';
        b.style.top  = '4px';
        b.style.fontSize = '.58rem';
        b.style.padding = '3px 10px';
        b.innerHTML = '\u2601\uFE0F Offline';
    }, 6000);
}

/* ── Tip in console if window.DB not exported ── */
setTimeout(function() {
    if (!window.DB) {
        console.warn(
            '[fix_localstorage] window.DB not found!\n' +
            'Add this ONE LINE to script.js, right after the DB closing })(); on line ~59:\n\n' +
            '   window.DB = DB;\n\n' +
            'Without it, localStorage persistence cannot work.'
        );
    }
}, 2500);


})();

(() => {
/* ================================================================
   grades-forum-core.js — Reddit / Threads-style nested replies
   ================================================================
   REPLACES the forum reply renderer entirely with a tree view:

   ┌─ Alice: "What is photosynthesis?"
   │    [↩ Reply]
   │
   ├─ Bob: "It's how plants make food from sunlight"
   │    [↩ Reply]
   │  └─ Alice: "Thanks! Does it need water?"
   │        [↩ Reply]
   │       └─ Bob: "Yes, water + CO2 + light = glucose"
   │             [↩ Reply]
   │
   └─ Carol: "Also check chapter 4"
        [↩ Reply]

   - Click "↩ Reply" under any reply → reply box pops up inline
   - Sub-replies are indented, have a coloured thread line, and show
     a "↩ to Bob" chip so you always know who they're replying to
   - All replies real-time via Firestore onSnapshot

   Add to index.html LAST, after all scripts:
   <script type="module" src="grades-forum-core.js"></script>
   ================================================================ */




/* ── Bootstrap Firebase ── */
var _db = null, _auth = null, _uid = null, _uname = 'Student';
(function boot() {
    var apps = getApps();
    if (!apps.length) { setTimeout(boot, 150); return; }
    _db   = getFirestore(apps[0]);
    _auth = getAuth(apps[0]);
    onAuthStateChanged(_auth, function(u) {
        _uid   = u ? u.uid  : null;
        _uname = u ? (u.displayName || u.email.split('@')[0] || 'Student') : 'Student';
    });
})();

/* ================================================================
   STYLES
   ================================================================ */
var _style = document.createElement('style');
_style.textContent = '\n' +
/* ── Thread container ── */
'.sr-thread { display:flex; flex-direction:column; gap:0; }\n' +

/* ── Single reply card ── */
'.sr-reply {\n' +
'    position: relative;\n' +
'    margin-bottom: 2px;\n' +
'}\n' +

/* ── Reply card inner box ── */
'.sr-card {\n' +
'    background: var(--glass-panel);\n' +
'    border: 1px solid rgba(255,255,255,.07);\n' +
'    border-radius: 14px;\n' +
'    padding: 12px 16px;\n' +
'    transition: border-color .15s;\n' +
'}\n' +
'.sr-card:hover { border-color: rgba(255,255,255,.14); }\n' +
'.sr-card.is-answer {\n' +
'    border-color: rgba(34,197,94,.3);\n' +
'    background: rgba(34,197,94,.04);\n' +
'}\n' +

/* ── Reply to chip (shows on sub-replies) ── */
'.sr-reply-to {\n' +
'    display: inline-flex;\n' +
'    align-items: center;\n' +
'    gap: 5px;\n' +
'    font-size: .62rem;\n' +
'    font-weight: 700;\n' +
'    color: var(--accent);\n' +
'    background: rgba(59,130,246,.1);\n' +
'    border-radius: 6px;\n' +
'    padding: 2px 8px;\n' +
'    margin-bottom: 8px;\n' +
'    width: fit-content;\n' +
'}\n' +
'.sr-reply-to i { font-size:.55rem; opacity:.8; }\n' +

/* ── Header row ── */
'.sr-header {\n' +
'    display: flex;\n' +
'    align-items: center;\n' +
'    gap: 8px;\n' +
'    margin-bottom: 7px;\n' +
'    flex-wrap: wrap;\n' +
'}\n' +
'.sr-author { font-size:.82rem; font-weight:700; }\n' +
'.sr-dot    { font-size:.5rem; color:var(--text-muted); }\n' +
'.sr-time   { font-size:.7rem; color:var(--text-muted); }\n' +
'.sr-answer-badge {\n' +
'    font-size:.6rem; font-weight:800;\n' +
'    padding:2px 8px; border-radius:99px;\n' +
'    background:rgba(34,197,94,.15); color:#22c55e;\n' +
'    display:flex; align-items:center; gap:4px;\n' +
'}\n' +
'.sr-del-btn {\n' +
'    margin-left:auto; background:none; border:none;\n' +
'    color:var(--text-muted); cursor:pointer;\n' +
'    font-size:.72rem; padding:2px 6px; border-radius:6px;\n' +
'    transition:color .12s, background .12s;\n' +
'}\n' +
'.sr-del-btn:hover { color:#ef4444; background:rgba(239,68,68,.1); }\n' +

/* ── Body text ── */
'.sr-body {\n' +
'    font-size:.88rem;\n' +
'    line-height:1.65;\n' +
'    color:var(--text-main);\n' +
'    margin-bottom:8px;\n' +
'    white-space:pre-wrap;\n' +
'    word-break:break-word;\n' +
'}\n' +

/* ── Action row (Reply button etc) ── */
'.sr-actions {\n' +
'    display:flex;\n' +
'    align-items:center;\n' +
'    gap:6px;\n' +
'    margin-top:2px;\n' +
'}\n' +
'.sr-reply-btn {\n' +
'    display:inline-flex;\n' +
'    align-items:center;\n' +
'    gap:4px;\n' +
'    background:none;\n' +
'    border:none;\n' +
'    color:var(--text-muted);\n' +
'    font-size:.72rem;\n' +
'    font-weight:700;\n' +
'    cursor:pointer;\n' +
'    padding:3px 8px;\n' +
'    border-radius:7px;\n' +
'    transition:color .12s, background .12s;\n' +
'}\n' +
'.sr-reply-btn:hover { color:var(--accent); background:rgba(59,130,246,.08); }\n' +
'.sr-reply-btn i { font-size:.65rem; }\n' +

/* ── Inline reply box ── */
'.sr-inline-box {\n' +
'    display:flex;\n' +
'    gap:8px;\n' +
'    align-items:flex-start;\n' +
'    margin-top:10px;\n' +
'    padding:10px;\n' +
'    background:rgba(255,255,255,.03);\n' +
'    border-radius:12px;\n' +
'    border:1px solid rgba(255,255,255,.08);\n' +
'}\n' +
'.sr-inline-box textarea {\n' +
'    flex:1;\n' +
'    background:transparent;\n' +
'    border:none;\n' +
'    outline:none;\n' +
'    color:var(--text-main);\n' +
'    font-size:.85rem;\n' +
'    font-family:inherit;\n' +
'    resize:none;\n' +
'    min-height:52px;\n' +
'    line-height:1.5;\n' +
'}\n' +
'.sr-inline-submit {\n' +
'    flex-shrink:0;\n' +
'    background:var(--accent);\n' +
'    border:none;\n' +
'    border-radius:10px;\n' +
'    color:#fff;\n' +
'    font-size:.75rem;\n' +
'    font-weight:700;\n' +
'    padding:7px 14px;\n' +
'    cursor:pointer;\n' +
'    transition:opacity .15s;\n' +
'    white-space:nowrap;\n' +
'}\n' +
'.sr-inline-submit:hover { opacity:.85; }\n' +
'.sr-inline-submit:disabled { opacity:.5; cursor:not-allowed; }\n' +

/* ── Children container — indented with thread line ── */
'.sr-children {\n' +
'    position:relative;\n' +
'    margin-left:24px;\n' +
'    margin-top:3px;\n' +
'    padding-left:16px;\n' +
'    display:flex;\n' +
'    flex-direction:column;\n' +
'    gap:0;\n' +
'}\n' +
/* The vertical thread line */
'.sr-children::before {\n' +
'    content:"";\n' +
'    position:absolute;\n' +
'    left:0; top:10px; bottom:10px;\n' +
'    width:2px;\n' +
'    background:rgba(59,130,246,.25);\n' +
'    border-radius:2px;\n' +
'}\n' +
'.sr-children:hover::before {\n' +
'    background:rgba(59,130,246,.5);\n' +
'}\n' +

/* Deep nesting — gets slightly more muted */
'.sr-children .sr-children::before {\n' +
'    background:rgba(139,92,246,.2);\n' +
'}\n' +
'.sr-children .sr-children:hover::before {\n' +
'    background:rgba(139,92,246,.4);\n' +
'}\n' +

/* Mobile */
'@media(max-width:600px){\n' +
'    .sr-children { margin-left:12px; padding-left:10px; }\n' +
'}\n';
document.head.appendChild(_style);

/* ================================================================
   STATE
   ================================================================ */
var _postId   = null;
var _unsub    = null;          /* Firestore onSnapshot unsub */
var _allReplies = [];          /* latest snapshot */
var _openBoxes  = {};          /* replyId -> true if inline box is open */

/* ================================================================
   HELPERS
   ================================================================ */
function esc(s) {
    var d = document.createElement('div');
    d.textContent = s || '';
    return d.innerHTML;
}
function ago(ts) {
    if (!ts) return '';
    var d   = ts.toDate ? ts.toDate() : new Date(ts);
    var sec = Math.floor((Date.now() - d) / 1000);
    if (sec < 60)    return sec + 's ago';
    if (sec < 3600)  return Math.floor(sec / 60) + 'm ago';
    if (sec < 86400) return Math.floor(sec / 3600) + 'h ago';
    return d.toLocaleDateString('en-GB', { day:'numeric', month:'short' });
}
function avatar(name, color) {
    return '<div class="forum-avatar" style="background:' + (color || '#6b7280') + ';flex-shrink:0;">' +
           esc((name || '?').slice(0,1).toUpperCase()) + '</div>';
}

/* ================================================================
   TREE BUILD
   ================================================================ */
function buildTree(replies) {
    /* Map id -> node */
    var nodes = {};
    replies.forEach(function(r) {
        nodes[r.id] = { r: r, children: [] };
    });
    /* Root nodes (no parent) and children */
    var roots = [];
    replies.forEach(function(r) {
        if (r.parentReplyId && nodes[r.parentReplyId]) {
            nodes[r.parentReplyId].children.push(nodes[r.id]);
        } else {
            roots.push(nodes[r.id]);
        }
    });
    return roots;
}

/* ================================================================
   RENDER TREE → HTML STRING
   ================================================================ */
function renderNode(node, depth, parentName) {
    var r    = node.r;
    var pid  = _postId;
    var isOwn = r.uid && r.uid === _uid;
    var aColor = r.isAnswer ? '#22c55e' : '#6b7280';

    /* "Replying to NAME" chip — only when it has a parent */
    var replyToChip = (r.parentReplyId && parentName)
        ? '<div class="sr-reply-to">' +
          '<i class="fa-solid fa-reply fa-flip-horizontal"></i>' +
          ' replying to <strong style="margin-left:2px;">' + esc(parentName) + '</strong>' +
          '</div>'
        : '';

    var deleteBtn = isOwn
        ? '<button class="sr-del-btn" title="Delete"' +
          ' onclick="window._srDeleteReply(\'' + esc(pid) + '\',\'' + esc(r.id) + '\')">' +
          '<i class="fa-solid fa-trash"></i></button>'
        : '';

    var answerBadge = r.isAnswer
        ? '<span class="sr-answer-badge"><i class="fa-solid fa-check"></i>Best answer</span>'
        : '';

    /* Inline reply box (rendered collapsed; toggled by JS) */
    var inlineBox =
        '<div class="sr-inline-box" id="srbox-' + r.id + '" style="display:none;">' +
        '<textarea id="srta-' + r.id + '" placeholder="Replying to ' +
            esc(r.displayName || 'Anonymous') + '… (Ctrl+Enter to send)"></textarea>' +
        '<button class="sr-inline-submit" id="srbtn-' + r.id + '"' +
        ' onclick="window._srSubmit(\'' + esc(pid) + '\',\'' + esc(r.id) + '\')">' +
        '<i class="fa-solid fa-paper-plane"></i> Reply</button>' +
        '</div>';

    /* Render children */
    var childrenHTML = '';
    if (node.children.length > 0) {
        var cName = r.displayName || 'Anonymous';
        childrenHTML =
            '<div class="sr-children">' +
            node.children.map(function(child) { return renderNode(child, depth + 1, cName); }).join('') +
            '</div>';
    }

    return '<div class="sr-reply" id="sr-' + r.id + '">' +
           '<div class="sr-card' + (r.isAnswer ? ' is-answer' : '') + '">' +
           replyToChip +
           '<div class="sr-header">' +
           avatar(r.displayName, aColor) +
           '<span class="sr-author">' + esc(r.displayName || 'Anonymous') + '</span>' +
           answerBadge +
           '<span class="sr-dot">•</span>' +
           '<span class="sr-time">' + ago(r.createdAt) + '</span>' +
           deleteBtn +
           '</div>' +
           '<div class="sr-body">' + esc(r.body).replace(/\n/g, '<br>') + '</div>' +
           '<div class="sr-actions">' +
           '<button class="sr-reply-btn" onclick="window._srToggleBox(\'' + esc(r.id) + '\')">' +
           '<i class="fa-solid fa-reply fa-flip-horizontal"></i> Reply</button>' +
           '</div>' +
           inlineBox +
           '</div>' +
           childrenHTML +
           '</div>';
}

/* ================================================================
   RENDER FULL REPLY SECTION
   ================================================================ */
function renderAll() {
    var el    = document.getElementById('ft-replies-list');
    var label = document.getElementById('ft-replies-label');
    if (!el) return;

    var count = _allReplies.length;
    if (label) label.textContent = count + (count === 1 ? ' Reply' : ' Replies');

    if (count === 0) {
        el.innerHTML = '<p class="ft-no-replies">No answers yet — be the first!</p>';
        return;
    }

    var roots = buildTree(_allReplies);
    el.innerHTML = '<div class="sr-thread">' +
        roots.map(function(n) { return renderNode(n, 0, ''); }).join('') +
        '</div>';

    /* Restore any open inline boxes */
    Object.keys(_openBoxes).forEach(function(rid) {
        var box = document.getElementById('srbox-' + rid);
        if (box) box.style.display = 'flex';
    });
}

/* ================================================================
   ACTIONS (exposed on window so onclick= attrs work)
   ================================================================ */

/* Toggle inline reply box */
window._srToggleBox = function(replyId) {
    var box = document.getElementById('srbox-' + replyId);
    if (!box) return;
    var isOpen = box.style.display !== 'none';
    /* Close all other boxes */
    Object.keys(_openBoxes).forEach(function(rid) {
        var b = document.getElementById('srbox-' + rid);
        if (b) b.style.display = 'none';
    });
    _openBoxes = {};
    if (!isOpen) {
        box.style.display = 'flex';
        _openBoxes[replyId] = true;
        var ta = document.getElementById('srta-' + replyId);
        if (ta) { ta.focus(); }
        /* Ctrl+Enter shortcut inside inline box */
        if (ta && !ta.dataset.srke) {
            ta.dataset.srke = '1';
            ta.addEventListener('keydown', function(e) {
                if (e.ctrlKey && e.key === 'Enter') {
                    window._srSubmit(_postId, replyId);
                }
            });
        }
    }
};

/* Submit an inline sub-reply */
window._srSubmit = async function(postId, parentReplyId) {
    if (!_uid) { alert('Please log in to reply.'); return; }
    var ta  = document.getElementById('srta-' + parentReplyId);
    var btn = document.getElementById('srbtn-' + parentReplyId);
    if (!ta) return;
    var body = ta.value.trim();
    if (!body) { ta.focus(); return; }

    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>'; }

    try {
        await addDoc(
            collection(_db, 'forum_posts', postId, 'replies'),
            {
                uid:           _uid,
                displayName:   _uname,
                body:          body,
                parentReplyId: parentReplyId,
                isAnswer:      false,
                createdAt:     serverTimestamp()
            }
        );
        /* Silent counter increment */
        try {
            await updateDoc(doc(_db, 'forum_posts', postId), { replyCount: increment(1) });
        } catch(e) {}

        ta.value = '';
        delete _openBoxes[parentReplyId];
        /* onSnapshot will re-render automatically */
    } catch(e) {
        console.error('[fix_subthreads] submit error:', e);
        alert('Reply failed — check your internet connection.');
    }

    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Reply'; }
};

/* Delete a reply */
window._srDeleteReply = async function(postId, replyId) {
    if (!confirm('Delete this reply?')) return;
    try {
        await deleteDoc(doc(_db, 'forum_posts', postId, 'replies', replyId));
        try {
            await updateDoc(doc(_db, 'forum_posts', postId), { replyCount: increment(-1) });
        } catch(e) {}
    } catch(e) {
        alert('Could not delete reply.');
        console.error('[fix_subthreads] delete error:', e);
    }
};

/* ================================================================
   OVERRIDE forumOpenPost — start our own Firestore listener
   ================================================================ */
function patchForumOpenPost() {
    var orig = window.forumOpenPost;
    if (!orig || orig._sr) { setTimeout(patchForumOpenPost, 200); return; }

    window.forumOpenPost = async function(postId) {
        /* Let grades-forum-core.js run to render the post header + HTML shell */
        _postId    = postId;
        _openBoxes = {};
        await orig.apply(this, arguments);

        /* grades-forum-core.js starts _listenReplies which renders flat.
           We start OUR listener a tick later and take over #ft-replies-list */
        setTimeout(function() { _startListener(postId); }, 100);
    };
    window.forumOpenPost._sr = true;
}
setTimeout(patchForumOpenPost, 300);

/* ================================================================
   OVERRIDE forumCloseThread — clean up our listener
   ================================================================ */
function patchForumClose() {
    var orig = window.forumCloseThread;
    if (!orig || orig._sr) { setTimeout(patchForumClose, 200); return; }
    window.forumCloseThread = function() {
        if (_unsub) { _unsub(); _unsub = null; }
        _postId     = null;
        _allReplies = [];
        _openBoxes  = {};
        orig.apply(this, arguments);
    };
    window.forumCloseThread._sr = true;
}
setTimeout(patchForumClose, 300);

/* ================================================================
   ALSO OVERRIDE the main reply box submit button
   so top-level replies use forumSubmitReply from grades-forum-core.js (no parent)
   and we don't need to touch that logic.
   ================================================================ */

/* ================================================================
   FIRESTORE LISTENER
   ================================================================ */
function _startListener(postId) {
    /* Kill previous listener (from grades-forum-core.js or from us) */
    if (_unsub) { _unsub(); _unsub = null; }

    var q = query(
        collection(_db, 'forum_posts', postId, 'replies'),
        orderBy('createdAt', 'asc')
    );

    _unsub = onSnapshot(q, function(snap) {
        _allReplies = snap.docs.map(function(d) {
            return Object.assign({ id: d.id }, d.data());
        });
        renderAll();
    }, function(err) {
        console.warn('[fix_subthreads] snapshot error:', err);
    });
}


})();
