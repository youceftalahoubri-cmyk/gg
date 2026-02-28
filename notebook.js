/* ═══════════════════════════════════
   NOTEBOOK — JavaScript
   Split from single-file app for maintainability
═══════════════════════════════════ */

/* ═══════════════════════════════════════
   STATE
═══════════════════════════════════════ */
let S = { notebooks:[], curNb:null, curSec:null, curPg:null, mode:'type', theme:'light', recent:[] };
const KEY = 'notebook_v1';
function ld(){try{const d=localStorage.getItem(KEY);if(d)S={...S,...JSON.parse(d)};}catch(e){}}
function sv(){localStorage.setItem(KEY,JSON.stringify(S));}

/* nav history for back button */
const navHistory = [];
let curView = 'home';

/* ═══════════════════════════════════════
   CONSTANTS
═══════════════════════════════════════ */
const COVERS = ['cv-night','cv-sakura','cv-forest','cv-lav','cv-teal','cv-mid','cv-rose','cv-amber','cv-sky','cv-slate'];
const COVER_COLS = ['#1a3a7a','#f9c0d8','#1f7a4a','#a78bfa','#5eead4','#312e81','#fda4af','#fcd34d','#7dd3fc','#94a3b8'];
const EMOJIS = ['📒','📓','📔','📕','📗','📘','📙','🗒️','📋','✏️','🖊️','🎯','💡','🌟','🎨','🔬','💼','🏠','❤️','🌿','🎵','🏋️','✈️','🎭','💻','🔐','📊','🌙','☀️','🦋','🌺','🌊','⚡','🎪'];
const PCOLS = [
  {id:'white',l:'White',cls:'',c:'#fffef9'},
  {id:'cream',l:'Cream',cls:'cream',c:'#fdf8ee'},
  {id:'lav',l:'Lavender',cls:'lav-p',c:'#f5f3ff'},
  {id:'rose',l:'Rose',cls:'rose-p',c:'#fff0f4'},
  {id:'mint',l:'Mint',cls:'mint-p',c:'#f0faf8'},
  {id:'sky',l:'Sky Blue',cls:'sky-p',c:'#f0f7ff'},
  {id:'dark',l:'Night',cls:'dark-p',c:'#1e1e2e'},
];
const PRULES = [
  {id:'none',l:'Plain',r:''},
  {id:'lined',l:'Lined',r:'lined'},
  {id:'grid',l:'Grid',r:'grid'},
  {id:'dot',l:'Dot Grid',r:'dot'},
];
let selEm='📒', selCv=COVERS[3], editNbId=null, ctxPgId=null, curPC='lav', curPR='lined';

/* Drawing — canvas fix: never read 0-size imagedata */
let isDraw=false, lx=0, ly=0, penTool='pen', ps=3, pc='#2a2724', po=1;
let strokes=[];  // stored as ImageData objects
let cvs, c2d, cvsReady=false;

/* ═══════════════════════════════════════
   INIT
═══════════════════════════════════════ */
function init(){
  ld();
  if(!S.notebooks) S.notebooks=[];
  if(!S.recent) S.recent=[];

  if(S.notebooks.length===0){
    const n1=uid(),s1=uid(),p1=uid();
    S.notebooks.push({
      id:n1,name:'My Journal',emoji:'📒',cover:'cv-lav',cc:COVER_COLS[3],
      sections:[{id:s1,name:'General',pages:[{
        id:p1,title:'Welcome to Notebook 📖',
        content:`<h1>Welcome to Notebook 📖</h1><p>Your beautiful digital notebook is ready. Start writing, sketching, and organizing your thoughts.</p><ul><li><strong>Type</strong> rich text with beautiful formatting</li><li><strong>Draw</strong> with pen, pencil, marker &amp; highlighter</li><li><strong>Choose</strong> gorgeous paper styles — lined, grid, dot, colored</li><li><strong>Organize</strong> with notebooks, sections &amp; tags</li></ul><blockquote>The blank page is not your enemy — it's your canvas.</blockquote>`,
        tags:['welcome'],starred:false,paper:{c:'lav',r:'lined'},drawing:null,
        created:Date.now(),modified:Date.now()
      }]}],
      created:Date.now(),modified:Date.now()
    });
    S.curNb=n1; S.curSec=s1; sv();
  }

  if(S.theme==='dark') document.body.classList.add('dark');
  updateThemeUi();
  buildSpiral(); buildEmGrid(); buildSwatches(); buildPP();
  renderSb(); renderHome(); updateGreet();

  cvs = document.getElementById('cv-draw');
  c2d = cvs.getContext('2d');
  // Do NOT call resizeCvs here — wait until canvas is actually visible
  setupCvs();

  if(window.innerWidth<768) document.getElementById('mob-btn').style.display='flex';
  window.addEventListener('resize',()=>{
    if(window.innerWidth<768) document.getElementById('mob-btn').style.display='flex';
    if(S.mode!=='type' && cvsReady) safeResize();
  });
}

/* ═══════════════════════════════════════
   UTILS
═══════════════════════════════════════ */
function uid(){return Math.random().toString(36).slice(2,9)+Date.now().toString(36);}
function td(ts){return new Date(ts).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});}
function tsh(ts){const d=Date.now()-ts;if(d<86400000)return'Today';if(d<172800000)return'Yesterday';return new Date(ts).toLocaleDateString('en-US',{month:'short',day:'numeric'});}
function stHtml(h){const d=document.createElement('div');d.innerHTML=h;return d.textContent||'';}
function gNb(id){return S.notebooks.find(n=>n.id===id);}
function gSec(n,id){return n?.sections.find(s=>s.id===id);}
function gPg(s,id){return s?.pages.find(p=>p.id===id);}
function cNB(){return gNb(S.curNb);}
function cSEC(){return gSec(cNB(),S.curSec);}
function cPG(){return gPg(cSEC(),S.curPg);}

function toast(msg,ico='✅'){
  const el=document.createElement('div');
  el.className='toast';
  el.innerHTML=`<span>${ico}</span>${msg}`;
  document.getElementById('toasts').appendChild(el);
  setTimeout(()=>el.remove(),3000);
}

/* ═══════════════════════════════════════
   THEME — Day/Night
═══════════════════════════════════════ */
function toggleTheme(){
  S.theme=S.theme==='light'?'dark':'light';
  document.body.classList.toggle('dark',S.theme==='dark');
  updateThemeUi(); sv();
}
function updateThemeUi(){
  document.getElementById('dn-txt').textContent=S.theme==='dark'?'Night Mode':'Day Mode';
}

/* ═══════════════════════════════════════
   SMOOTH NAVIGATION + BACK BUTTON
═══════════════════════════════════════ */
function nav(viewId, sidebarEl, pushHistory=true){
  if(viewId===curView) return;

  // Animate out current
  const old=document.getElementById('v-'+curView);
  if(old){old.classList.remove('on');old.classList.add('exit');setTimeout(()=>old.classList.remove('exit'),300);}

  // Animate in new
  const nw=document.getElementById('v-'+viewId);
  if(nw){setTimeout(()=>{nw.classList.add('on');},20);}

  if(pushHistory && curView!==viewId) navHistory.push(curView);
  curView=viewId;

  // Update sidebar highlights
  document.querySelectorAll('.si').forEach(x=>x.classList.remove('on'));
  if(sidebarEl) sidebarEl.classList.add('on');

  // Back button
  updateBackBtn();

  // Breadcrumb
  updateCrumb(viewId);

  // Show/hide action buttons
  const inEd=viewId==='ed';
  document.getElementById('pp-btn').style.display=inEd?'flex':'none';
  document.getElementById('exp-btn').style.display=inEd?'flex':'none';

  if(viewId==='home') renderHome();
  if(viewId==='nb') renderNb();
  if(viewId==='search'){document.getElementById('srch-in').value='';document.getElementById('srch-res').innerHTML='';}
  closePP();
}

function updateBackBtn(){
  const btn=document.getElementById('back-btn');
  if(navHistory.length>0){
    btn.removeAttribute('data-hidden');
    btn.style.opacity='1';
    btn.style.pointerEvents='auto';
  } else {
    btn.setAttribute('data-hidden','');
    btn.style.opacity='0';
    btn.style.pointerEvents='none';
  }
}

function goBack(){
  if(navHistory.length===0) return;
  const prev=navHistory.pop();
  nav(prev, getSbEl(prev), false);
  updateBackBtn();
}

function getSbEl(v){
  if(v==='home') return document.getElementById('si-home');
  if(v==='search') return document.getElementById('si-search');
  return null;
}

function updateCrumb(v){
  const c=document.getElementById('crumb');
  const nb=cNB();
  const pg=cPG();

  if(v==='home'){
    c.innerHTML=`<span class="crumb-seg active">Home</span>`;
  } else if(v==='nb'){
    c.innerHTML=`<span class="crumb-seg" onclick="goBackToHome()">Home</span><span class="crumb-arr">›</span><span class="crumb-seg active">${nb?.name||'Notebook'}</span>`;
  } else if(v==='ed'){
    c.innerHTML=`<span class="crumb-seg" onclick="goBackToHome()">Home</span><span class="crumb-arr">›</span><span class="crumb-seg" onclick="goBackToNb()">${nb?.name||'Notebook'}</span><span class="crumb-arr">›</span><span class="crumb-seg active">${pg?.title||'Untitled'}</span>`;
  } else if(v==='search'){
    c.innerHTML=`<span class="crumb-seg active">Search</span>`;
  }
}

function goBackToHome(){nav('home',document.getElementById('si-home'));}
function goBackToNb(){nav('nb',null);}

function setCrumbDirect(v){updateCrumb(v);}

function toggleSb(){document.getElementById('sb').classList.toggle('col');}
function mobSb(){document.getElementById('sb').classList.toggle('mob');}

/* ═══════════════════════════════════════
   SIDEBAR
═══════════════════════════════════════ */
function nbSvgIcon(n){
  // Generate a tiny professional book SVG colored with the notebook's accent
  const c = n.cc||'#a78bfa';
  // Darken for spine
  const darken = (hex,pct)=>{
    const num=parseInt(hex.replace('#',''),16);
    const r=Math.max(0,((num>>16)&255)-pct),g=Math.max(0,((num>>8)&255)-pct),b=Math.max(0,(num&255)-pct);
    return '#'+[r,g,b].map(x=>x.toString(16).padStart(2,'0')).join('');
  };
  const spine=darken(c,40);
  return `<svg width="22" height="22" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0">
    <rect x="3" y="2" width="16" height="18" rx="2" fill="${c}" opacity=".9"/>
    <rect x="3" y="2" width="4" height="18" rx="1" fill="${spine}"/>
    <line x1="9" y1="7" x2="17" y2="7" stroke="rgba(255,255,255,.5)" stroke-width="1.2" stroke-linecap="round"/>
    <line x1="9" y1="10" x2="17" y2="10" stroke="rgba(255,255,255,.35)" stroke-width="1" stroke-linecap="round"/>
    <line x1="9" y1="13" x2="14" y2="13" stroke="rgba(255,255,255,.3)" stroke-width="1" stroke-linecap="round"/>
  </svg>`;
}

function renderSb(){
  const c=document.getElementById('sb-nbs'); c.innerHTML='';
  S.notebooks.forEach(n=>{
    const el=document.createElement('div');
    el.className='nb-ent'+(n.id===S.curNb?' on':'');
    el.innerHTML=`${nbSvgIcon(n)}<span class="nb-nm">${n.name}</span>`;
    el.onclick=()=>openNb(n.id);
    c.appendChild(el);
  });
}

/* ═══════════════════════════════════════
   HOME
═══════════════════════════════════════ */
function updateGreet(){
  const h=new Date().getHours();
  document.getElementById('g-t').textContent=h<12?'morning':h<17?'afternoon':'evening';
  document.getElementById('g-d').textContent=new Date().toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'});
}
function renderHome(){
  const g=document.getElementById('nb-grid'); g.innerHTML='';
  S.notebooks.forEach(n=>{
    const tot=n.sections.reduce((a,s)=>a+s.pages.length,0);
    const el=document.createElement('div'); el.className='nb-card';
    const coverContent = n.coverImg
      ? `<img class="nb-cover-img" src="${n.coverImg}">`
      : '';
    el.innerHTML=`<div class="nb-cover ${n.cover||'cv-lav'}">${coverContent}<span class="nb-badge">${tot} page${tot!==1?'s':''}</span><div class="nb-body"><div class="nb-name">${n.name}</div><div class="nb-meta">${td(n.modified)}</div></div></div>`;
    el.onclick=()=>openNb(n.id);
    g.appendChild(el);
  });
  const add=document.createElement('div'); add.className='nb-add';
  add.innerHTML=`<div class="nb-add-plus">＋</div>New Notebook`; add.onclick=openNbModal;
  g.appendChild(add);

  const rl=document.getElementById('rec-list'); rl.innerHTML='';
  if(!S.recent.length){
    rl.innerHTML=`<div class="empty"><div class="e-ico" style="font-size:32px">📄</div><div style="font-size:13px;color:var(--t3)">No recent pages yet</div></div>`;
    return;
  }
  S.recent.slice(0,6).forEach(ref=>{
    const n=gNb(ref.nbId); if(!n)return;
    const s=gSec(n,ref.secId); const p=gPg(s,ref.pgId); if(!p)return;
    const el=document.createElement('div'); el.className='rec-item';
    el.innerHTML=`<div class="rec-ico" style="background:${n.cc||'#a78bfa'}22">${n.emoji}</div><div class="rec-inf"><div class="rec-title">${p.title||'Untitled'}</div><div class="rec-meta">${n.name} · ${s.name}</div></div><div class="rec-date">${tsh(p.modified)}</div>`;
    el.onclick=()=>openPg(ref.nbId,ref.secId,ref.pgId);
    rl.appendChild(el);
  });
}

/* ═══════════════════════════════════════
   NOTEBOOKS
═══════════════════════════════════════ */
function openNbModal(){
  editNbId=null;
  document.getElementById('m-nb-t').textContent='New Notebook';
  document.getElementById('m-nb-n').value='';
  selEm='📒';selCv=COVERS[3];
  selCoverArtId=null; coverUploadDataUrl=null; coverTabActive='color';
  switchCTab('color');
  refEm();refSw();buildCoverArtGrid();
  openM('m-nb');
}
function openEditNbModal(){
  const n=cNB();if(!n)return;
  editNbId=n.id;
  document.getElementById('m-nb-t').textContent='Edit Notebook';
  document.getElementById('m-nb-n').value=n.name;
  selEm=n.emoji;selCv=n.cover||COVERS[3];
  selCoverArtId=null; coverUploadDataUrl=null; coverTabActive='color';
  switchCTab('color');
  refEm();refSw();buildCoverArtGrid();
  openM('m-nb');
}
function saveNb(){
  const nm=document.getElementById('m-nb-n').value.trim()||'Untitled';
  const ci=COVERS.indexOf(selCv);const cc=COVER_COLS[ci]||COVER_COLS[3];
  // Determine cover image override from art/upload
  let coverImg = null;
  if(coverTabActive==='art' && selCoverArtId){
    const ca = COVER_ARTS.find(x=>x.id===selCoverArtId);
    if(ca){ const blob='data:image/svg+xml;base64,'+btoa(unescape(encodeURIComponent(ca.svg))); coverImg=blob; }
  } else if(coverTabActive==='upload' && coverUploadDataUrl){
    coverImg = coverUploadDataUrl;
  }
  if(editNbId){
    const n=gNb(editNbId);
    Object.assign(n,{name:nm,emoji:selEm,cover:selCv,cc,coverImg,modified:Date.now()});
    toast('Notebook updated ✨');
  } else {
    const n={id:uid(),name:nm,emoji:selEm,cover:selCv,cc,coverImg,sections:[{id:uid(),name:'General',pages:[]}],created:Date.now(),modified:Date.now()};
    S.notebooks.push(n);toast('Notebook created 📒');
  }
  sv();renderSb();renderHome();closeM('m-nb');
}
function delNb(){if(!confirm(`Delete "${cNB()?.name}"?`))return;S.notebooks=S.notebooks.filter(n=>n.id!==S.curNb);S.curNb=S.notebooks[0]?.id||null;sv();renderSb();nav('home',document.getElementById('si-home'));toast('Deleted','🗑️');}
function openNb(id){
  S.curNb=id;const n=cNB();
  if(!n.sections.find(s=>s.id===S.curSec))S.curSec=n.sections[0]?.id;
  renderSb();nav('nb',null);
}

/* ═══════════════════════════════════════
   SECTIONS
═══════════════════════════════════════ */
function renderNb(){
  const n=cNB(); if(!n)return;
  const nbvEl = document.getElementById('nbv-em');
  // Apply same cover color/image as home card
  const inner = nbvEl.querySelector('.nbv-em-inner');
  // Remove old cover classes
  nbvEl.className.split(' ').filter(c=>c.startsWith('cv-')).forEach(c=>nbvEl.classList.remove(c));
  if(n.coverImg){
    nbvEl.style.background='';
    inner.innerHTML=`<img src="${n.coverImg}" style="width:100%;height:100%;object-fit:cover;display:block;">`;
  } else {
    nbvEl.classList.add(n.cover||'cv-lav');
    nbvEl.style.background='';
    inner.innerHTML='';
  }
  document.getElementById('nbv-t').textContent=n.name;
  const tot=n.sections.reduce((a,s)=>a+s.pages.length,0);
  document.getElementById('nbv-s').textContent=`${tot} page${tot!==1?'s':''} · ${td(n.modified)}`;
  const tabs=document.getElementById('sec-tabs'); tabs.innerHTML='';
  n.sections.forEach(s=>{
    const t=document.createElement('div'); t.className='sec-tab'+(s.id===S.curSec?' on':'');
    t.textContent=s.name; t.onclick=()=>{S.curSec=s.id;sv();renderNb();};
    t.ondblclick=()=>{const nm=prompt('Rename:',s.name);if(nm?.trim()){s.name=nm.trim();sv();renderNb();}};
    tabs.appendChild(t);
  });
  const a=document.createElement('button'); a.className='sec-add-btn'; a.textContent='＋'; a.title='Add section';
  a.onclick=()=>{const nm=prompt('Section name:','New Section');if(!nm?.trim())return;const s={id:uid(),name:nm.trim(),pages:[]};n.sections.push(s);S.curSec=s.id;sv();renderNb();};
  tabs.appendChild(a);
  renderPgs();
}

/* ═══════════════════════════════════════
   PAGES
═══════════════════════════════════════ */
function renderPgs(){
  const s=cSEC();
  const wrap=document.getElementById('pg-list-inner');
  const scroll=document.getElementById('pgs-scroll');
  wrap.innerHTML='';
  if(!s||!s.pages.length){
    wrap.className='pg-list-wrap';
    wrap.innerHTML=`<div class="empty"><div class="e-ico">📄</div><div class="e-title">No pages yet</div><div class="e-sub">Create your first page.</div></div>`;
    return;
  }
  if(pageViewMode==='grid'){
    wrap.className='pgs-grid-wrap';
    s.pages.forEach((p,i)=>{
      const el=document.createElement('div'); el.className='pg-card';
      const prev=stHtml(p.content||'').trim()||'';
      el.innerHTML=`
        <div class="pg-card-ruled"></div>
        <div class="pg-card-body">
          ${p.title?`<div class="pg-card-title">${p.title}</div>`:''}
          <div class="pg-card-preview">${prev.slice(0,320)}</div>
        </div>
        <div class="pg-card-foot">
          <span class="pg-card-num">${i+1}</span>
          <span class="pg-card-star${p.starred?' on':''}" onclick="event.stopPropagation();togStar('${p.id}')">★</span>
        </div>`;
      el.onclick=()=>openPg(S.curNb,S.curSec,p.id);
      el.oncontextmenu=e=>{e.preventDefault();showCtx(e,p.id);};
      wrap.appendChild(el);
    });
  } else {
    wrap.className='pg-list-wrap';
    s.pages.forEach(p=>{
      const el=document.createElement('div'); el.className='pg-row';
      el.innerHTML=`<div class="pg-ico">📄</div><div style="flex:1;min-width:0"><div class="pg-title">${p.title||'Untitled'}</div><div class="pg-prev">${stHtml(p.content||'').slice(0,80)||'Empty page'}</div></div><div class="pg-date">${tsh(p.modified)}</div><span class="pg-star${p.starred?' on':''}" onclick="event.stopPropagation();togStar('${p.id}')">⭐</span>`;
      el.onclick=()=>openPg(S.curNb,S.curSec,p.id);
      el.oncontextmenu=e=>{e.preventDefault();showCtx(e,p.id);};
      wrap.appendChild(el);
    });
  }
}
function createPg(){
  const s=cSEC(); if(!s)return;
  const p={id:uid(),title:'',content:'',tags:[],starred:false,hasTitle:true,paper:{c:'white',r:'lined'},drawing:null,created:Date.now(),modified:Date.now()};
  s.pages.push(p); S.curPg=p.id; sv();
  openPg(S.curNb,S.curSec,p.id);
}
function openPg(nbId,secId,pgId){
  S.curNb=nbId; S.curSec=secId; S.curPg=pgId;
  const p=cPG(); if(!p)return;
  S.recent=S.recent.filter(r=>r.pgId!==pgId);
  S.recent.unshift({nbId,secId,pgId});
  if(S.recent.length>10) S.recent.pop();

  document.getElementById('pg-ti').value=p.title||'';
  document.getElementById('pg-ed').innerHTML=p.content||'';
  renderTags(p);
  applyPaper(p.paper||{c:'white',r:'lined'});
  applyTitleState(p.hasTitle!==false);  // FIX 3

  // ── CANVAS FIX: only clear/load after view is visible ──
  cvsReady=false;
  setMode('type');
  nav('ed',null);
  updateCrumb('ed');

  // Give DOM time to render, THEN init canvas
  requestAnimationFrame(()=>{
    requestAnimationFrame(()=>{
      safeResize();
      cvsReady=true;
      strokes=[];
      if(p.drawing){
        const img=new Image();
        img.onload=()=>{
          if(cvs.width>0&&cvs.height>0) c2d.drawImage(img,0,0,cvs.width,cvs.height);
        };
        img.src=p.drawing;
      }
    });
  });
  sv();
}
function savePg(){const p=cPG();if(!p)return;p.title=document.getElementById('pg-ti').value;p.content=document.getElementById('pg-ed').innerHTML;p.modified=Date.now();const n=cNB();if(n)n.modified=Date.now();sv();toast('Saved 💾');}
let _at;
function autoSave(){clearTimeout(_at);_at=setTimeout(()=>{const p=cPG();if(!p)return;p.title=document.getElementById('pg-ti').value;p.content=document.getElementById('pg-ed').innerHTML;p.modified=Date.now();sv();},1200);}
function togStar(id){const n=cNB();if(!n)return;let p;for(const s of n.sections){p=s.pages.find(x=>x.id===id);if(p)break;}if(!p)return;p.starred=!p.starred;sv();renderPgs();toast(p.starred?'Starred ⭐':'Unstarred');}

/* ═══════════════════════════════════════
   TAGS
═══════════════════════════════════════ */
function renderTags(p){
  const el=document.getElementById('tags-d'); el.innerHTML='';
  (p.tags||[]).forEach(t=>{
    const s=document.createElement('span'); s.className='ptag';
    s.innerHTML=`${t}<span class="ptag-x" onclick="rmTag('${t}')">✕</span>`;
    el.appendChild(s);
  });
}
function tagKey(e){if(e.key==='Enter'||e.key===','){e.preventDefault();const v=e.target.value.trim().replace(/,$/,'');if(!v)return;const p=cPG();if(!p)return;if(!p.tags)p.tags=[];if(!p.tags.includes(v))p.tags.push(v);e.target.value='';renderTags(p);sv();}}
function rmTag(t){const p=cPG();if(!p)return;p.tags=p.tags.filter(x=>x!==t);renderTags(p);sv();}

/* ═══════════════════════════════════════
   EDITOR
═══════════════════════════════════════ */
function exec(cmd,val){document.execCommand(cmd,false,val||null);document.getElementById('pg-ed').focus();}
function fmtBlk(v){document.execCommand('formatBlock',false,v);document.getElementById('pg-ed').focus();}
function chFont(v){document.getElementById('pg-ed').style.fontFamily=v;}
function chSz(v){exec('fontSize',3);document.getElementById('pg-ed').querySelectorAll('font[size="3"]').forEach(s=>{s.removeAttribute('size');s.style.fontSize=v;});}
function edKey(e){if(e.key==='Enter'&&e.shiftKey){e.preventDefault();exec('insertHTML','<br>');}clearTimeout(window._sk);window._sk=setTimeout(autoSave,600);}
function inTbl(){/* replaced by modal */}

/* ── Title toggle (FIX 3) ── */
function toggleTitle(){
  const p=cPG(); if(!p) return;
  p.hasTitle = p.hasTitle===false ? true : false; // toggle
  applyTitleState(p.hasTitle);
  sv();
}
function applyTitleState(show){
  const wrap=document.getElementById('pg-ti-wrap');
  const btn=document.getElementById('title-toggle-btn');
  if(wrap) wrap.style.display = (show===false) ? 'none' : '';
  if(btn){
    btn.style.background = (show===false) ? 'transparent' : '';
    btn.style.color = (show===false) ? 'var(--t3)' : '';
    btn.title = (show===false) ? 'Show title' : 'Hide title';
  }
  if(show!==false) setTimeout(()=>document.getElementById('pg-ti')?.focus(),50);
  else document.getElementById('pg-ed')?.focus();
}

/* ── Enter in title → jump to editor (FIX 4) ── */
function tiKey(e){
  if(e.key==='Enter'){
    e.preventDefault();
    document.getElementById('pg-ed').focus();
    // Place cursor at start of editor
    const ed=document.getElementById('pg-ed');
    const range=document.createRange();
    const sel=window.getSelection();
    range.setStart(ed,0); range.collapse(true);
    sel.removeAllRanges(); sel.addRange(range);
  }
  clearTimeout(window._sk); window._sk=setTimeout(autoSave,600);
}
function inCall(t){exec('insertHTML',`<div class="callout ${t}">${t==='info'?'💡':t==='tip'?'✅':'⚠️'} Your note here.</div><p></p>`);}
function inImg(){const i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=()=>{const f=i.files[0];const r=new FileReader();r.onload=e=>exec('insertHTML',`<img src="${e.target.result}" alt="">`);r.readAsDataURL(f);};i.click();}
function inChk(){exec('insertHTML','<ul style="list-style:none;padding-left:0"><li style="display:flex;align-items:flex-start;gap:8px;margin:3px 0"><input type="checkbox" style="margin-top:5px;accent-color:var(--accent)"> <span>Task item</span></li></ul><p></p>');}

/* ═══════════════════════════════════════
   MODE SWITCH
═══════════════════════════════════════ */
function setMode(m){
  S.mode=m;
  document.querySelectorAll('.mpill').forEach(b=>b.classList.remove('on'));
  const mid=m==='mixed'?'mp-mixed':'mp-'+m;
  const mel=document.getElementById(mid);if(mel)mel.classList.add('on');

  const ed=document.getElementById('pg-ed');
  const dc=document.getElementById('cv-draw');
  const pt=document.getElementById('pen-tb');

  if(m==='type'){
    ed.contentEditable='true'; dc.classList.remove('show'); pt.classList.remove('show');
  } else if(m==='draw'){
    ed.contentEditable='false'; dc.classList.add('show'); pt.classList.add('show');
    if(cvsReady) safeResize();
  } else { // mixed
    ed.contentEditable='true'; dc.classList.add('show'); pt.classList.add('show');
    if(cvsReady) safeResize();
  }
}

/* ═══════════════════════════════════════
   DRAWING — FIXED canvas IndexSizeError
═══════════════════════════════════════ */
function safeResize(){
  const p=document.getElementById('the-paper');
  const w=p.offsetWidth, h=p.offsetHeight;
  if(w<=0 || h<=0) return; // guard against 0-size

  // Save current drawing pixels before resize
  let saved=null;
  if(cvs.width>0 && cvs.height>0){
    try{ saved=c2d.getImageData(0,0,cvs.width,cvs.height); }catch(e){}
  }
  cvs.width=w; cvs.height=h;
  if(saved) try{ c2d.putImageData(saved,0,0); }catch(e){}

  // Reload saved drawing from page
  const pg=cPG();
  if(pg?.drawing){
    const img=new Image();
    img.onload=()=>{if(cvs.width>0&&cvs.height>0)c2d.drawImage(img,0,0,cvs.width,cvs.height);};
    img.src=pg.drawing;
  }
}

function buildSpiral(){
  const sp=document.getElementById('spiral'); sp.innerHTML='';
  for(let i=0;i<30;i++){const r=document.createElement('div');r.className='s-ring';sp.appendChild(r);}
}

function setupCvs(){
  cvs.addEventListener('pointerdown',sD);
  cvs.addEventListener('pointermove',dD);
  cvs.addEventListener('pointerup',eD);
  cvs.addEventListener('pointerleave',eD);
  cvs.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
}

function gPos(e){const r=cvs.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top];}
function gW(e){const p=e.pressure||.5;if(penTool==='marker')return ps*3.5;if(penTool==='hi')return ps*5;if(penTool==='pencil')return Math.max(1,ps*p*.8+Math.random());return ps*(0.5+p);}
function gC(){return penTool==='hi'?(pc==='#2a2724'||pc==='#000000'?'#fde68a':pc):pc;}

function sD(e){
  if(!cvs.classList.contains('show')||!cvsReady) return;
  if(cvs.width<=0||cvs.height<=0) return;
  isDraw=true;
  cvs.setPointerCapture(e.pointerId);
  const[x,y]=gPos(e); lx=x; ly=y;
  try{
    const snap=c2d.getImageData(0,0,cvs.width,cvs.height);
    strokes.push(snap);
    if(strokes.length>30) strokes.shift();
    if(shapeTool) snapShot=snap; // keep ref for live preview
  }catch(e2){}
}

function dD(e){
  if(!isDraw||cvs.width<=0||cvs.height<=0) return;
  const[x,y]=gPos(e);
  if(shapeTool && snapShot){
    // Restore snapshot then draw shape preview
    try{ c2d.putImageData(snapShot,0,0); }catch(er){}
    c2d.lineJoin='round'; c2d.lineCap='round';
    c2d.lineWidth=ps;
    c2d.strokeStyle=pc;
    c2d.globalAlpha=po;
    c2d.globalCompositeOperation='source-over';
    const w=x-lx, h=y-ly;
    c2d.beginPath();
    if(shapeTool==='line'){
      c2d.moveTo(lx,ly); c2d.lineTo(x,y); c2d.stroke();
    } else if(shapeTool==='arrow'){
      drawArrow(lx,ly,x,y);
    } else if(shapeTool==='rect'){
      c2d.strokeRect(lx,ly,w,h);
    } else if(shapeTool==='circle'){
      const rx=Math.abs(w)/2, ry=Math.abs(h)/2;
      c2d.ellipse(lx+w/2, ly+h/2, rx, ry, 0, 0, Math.PI*2);
      c2d.stroke();
    }
    return;
  }
  c2d.lineJoin='round'; c2d.lineCap='round';
  c2d.lineWidth=gW(e);
  c2d.strokeStyle=gC();
  c2d.globalAlpha=penTool==='hi'?.35:po;
  c2d.globalCompositeOperation=penTool==='eraser'?'destination-out':'source-over';
  c2d.beginPath(); c2d.moveTo(lx,ly); c2d.lineTo(x,y); c2d.stroke();
  lx=x; ly=y;
}

function drawArrow(x1,y1,x2,y2){
  const angle=Math.atan2(y2-y1,x2-x1);
  const hLen=Math.min(20,Math.hypot(x2-x1,y2-y1)*0.35);
  const hAngle=Math.PI/6;
  c2d.moveTo(x1,y1); c2d.lineTo(x2,y2); c2d.stroke();
  c2d.beginPath();
  c2d.moveTo(x2,y2);
  c2d.lineTo(x2-hLen*Math.cos(angle-hAngle), y2-hLen*Math.sin(angle-hAngle));
  c2d.moveTo(x2,y2);
  c2d.lineTo(x2-hLen*Math.cos(angle+hAngle), y2-hLen*Math.sin(angle+hAngle));
  c2d.stroke();
}

function eD(){
  if(!isDraw) return;
  isDraw=false; snapShot=null;
  c2d.globalCompositeOperation='source-over'; c2d.globalAlpha=1;
  if(cvs.width>0&&cvs.height>0){
    const p=cPG(); if(p){p.drawing=cvs.toDataURL();sv();}
  }
}

function setShape(t){
  shapeTool = (shapeTool===t) ? null : t;
  // Deactivate pen-type pills
  ['pen','pencil','marker','hi','eraser'].forEach(p=>{
    const el=document.getElementById('pt-'+p);
    if(el) el.classList.remove('on');
  });
  // Toggle shape pills
  ['line','arrow','rect','circle'].forEach(s=>{
    const el=document.getElementById('pt-'+s);
    if(el) el.classList.toggle('on', s===shapeTool);
  });
  if(shapeTool) penTool='shape';
  else { penTool='pen'; setPen('pen'); }
}

function setPen(t){
  penTool=t; shapeTool=null;
  document.querySelectorAll('.ppill').forEach(b=>b.classList.remove('on'));
  const el=document.getElementById('pt-'+t);
  if(el) el.classList.add('on');
  // Deactivate shape pills
  ['line','arrow','rect','circle'].forEach(s=>{
    const se=document.getElementById('pt-'+s);
    if(se) se.classList.remove('on');
  });
}
function undoDraw(){
  if(!strokes.length||cvs.width<=0||cvs.height<=0) return;
  try{c2d.putImageData(strokes.pop(),0,0);}catch(e){}
  const p=cPG(); if(p){p.drawing=cvs.toDataURL();sv();}
}
function clrDraw(){
  if(!confirm('Clear drawings?')) return;
  if(cvs.width>0&&cvs.height>0) c2d.clearRect(0,0,cvs.width,cvs.height);
  strokes=[];
  const p=cPG(); if(p){p.drawing=null;sv();}
}

/* ═══════════════════════════════════════
   PAPER PANEL
═══════════════════════════════════════ */
function buildPP(){
  const cc=document.getElementById('pp-cols'); cc.innerHTML='';
  PCOLS.forEach(p=>{
    const el=document.createElement('div'); el.className='pp-opt'+(p.id===curPC?' sel':''); el.id='ppc-'+p.id;
    el.innerHTML=`<div class="pp-prev" style="background:${p.c}"></div>${p.l}`;
    el.onclick=()=>{curPC=p.id;applyPaper({c:p.id,r:curPR});const pg=cPG();if(pg){pg.paper={c:p.id,r:curPR};sv();}};
    cc.appendChild(el);
  });
  const rc=document.getElementById('pp-rules'); rc.innerHTML='';
  PRULES.forEach(r=>{
    const el=document.createElement('div'); el.className='pp-opt'+(r.id===curPR?' sel':''); el.id='ppr-'+r.id;
    const ps2=r.id==='lined'?'background-image:repeating-linear-gradient(to bottom,transparent 0,transparent 5px,#b0c4d8 6px)':r.id==='grid'?'background-image:linear-gradient(#ccc 1px,transparent 1px),linear-gradient(90deg,#ccc 1px,transparent 1px);background-size:6px 6px':r.id==='dot'?'background-image:radial-gradient(circle,#999 1px,transparent 1px);background-size:5px 5px':'';
    el.innerHTML=`<div class="pp-prev" style="background:#fff;${ps2}"></div>${r.l}`;
    el.onclick=()=>{curPR=r.id;applyPaper({c:curPC,r:r.id});const pg=cPG();if(pg){pg.paper={c:curPC,r:r.id};sv();}};
    rc.appendChild(el);
  });
}
function applyPaper(p){
  const paper=document.getElementById('the-paper');
  const co=PCOLS.find(x=>x.id===p.c); const ru=PRULES.find(x=>x.id===p.r);
  paper.className='paper';
  paper.style.backgroundColor='';
  if(co?.cls) paper.classList.add(co.cls);
  if(ru?.r) paper.classList.add(ru.r);
  curPC=p.c; curPR=p.r;
  document.querySelectorAll('.pp-opt').forEach(el=>el.classList.remove('sel'));
  const ci=document.getElementById('ppc-'+p.c); if(ci)ci.classList.add('sel');
  const ri=document.getElementById('ppr-'+p.r); if(ri)ri.classList.add('sel');
}
function setCustBg(c){const p=document.getElementById('the-paper');p.className='paper';p.style.backgroundColor=c;}
function togglePP(){document.getElementById('pp-panel').classList.toggle('open');}
function closePP(){document.getElementById('pp-panel').classList.remove('open');}

/* ═══════════════════════════════════════
   SEARCH
═══════════════════════════════════════ */
function doSearch(q){
  const res=document.getElementById('srch-res');
  if(!q.trim()){res.innerHTML='';return;}
  const ql=q.toLowerCase(); let found=[];
  S.notebooks.forEach(n=>n.sections.forEach(s=>s.pages.forEach(p=>{
    if((p.title||'').toLowerCase().includes(ql)||stHtml(p.content||'').toLowerCase().includes(ql)||(p.tags||[]).some(t=>t.toLowerCase().includes(ql)))
      found.push({n,s,p});
  })));
  if(!found.length){res.innerHTML=`<div class="empty"><div class="e-ico">🔍</div><div class="e-title">No results</div><div class="e-sub">Nothing matches "${q}"</div></div>`;return;}
  res.innerHTML=`<div style="font-size:12px;color:var(--t3);margin-bottom:12px;font-weight:500">${found.length} result${found.length!==1?'s':''}</div>`;
  found.forEach(({n,s,p})=>{
    const el=document.createElement('div'); el.className='rec-item';
    el.innerHTML=`<div class="rec-ico" style="background:${n.cc||'#a78bfa'}22">${n.emoji}</div><div class="rec-inf"><div class="rec-title">${hl(p.title||'Untitled',ql)}</div><div class="rec-meta">${n.name} · ${s.name}</div><div style="font-size:12px;color:var(--t3);margin-top:2px">${hl(stHtml(p.content||'').slice(0,100),ql)}</div></div>`;
    el.onclick=()=>openPg(n.id,s.id,p.id); res.appendChild(el);
  });
}
function hl(t,q){return t.replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi'),m=>`<mark style="background:var(--lav100);color:var(--accent);border-radius:3px">${m}</mark>`);}

function showStar(){
  nav('search',null); document.getElementById('crumb').innerHTML=`<span class="crumb-seg active">⭐ Starred</span>`;
  const res=document.getElementById('srch-res'); res.innerHTML=''; let found=[];
  S.notebooks.forEach(n=>n.sections.forEach(s=>s.pages.filter(p=>p.starred).forEach(p=>found.push({n,s,p}))));
  if(!found.length){res.innerHTML=`<div class="empty"><div class="e-ico">⭐</div><div class="e-title">No starred pages</div></div>`;return;}
  found.forEach(({n,s,p})=>{
    const el=document.createElement('div');el.className='rec-item';
    el.innerHTML=`<div class="rec-ico" style="background:${n.cc||'#a78bfa'}22">${n.emoji}</div><div class="rec-inf"><div class="rec-title">${p.title||'Untitled'}</div><div class="rec-meta">${n.name} · ${s.name}</div></div>`;
    el.onclick=()=>openPg(n.id,s.id,p.id); res.appendChild(el);
  });
}
function showTrash(){
  nav('search',null); document.getElementById('crumb').innerHTML=`<span class="crumb-seg active">🗑️ Trash</span>`;
  document.getElementById('srch-res').innerHTML=`<div class="empty"><div class="e-ico">🗑️</div><div class="e-title">Trash is empty</div></div>`;
}

/* ═══════════════════════════════════════
   CONTEXT MENU
═══════════════════════════════════════ */
function showCtx(e,id){
  ctxPgId=id;const m=document.getElementById('ctx');
  m.style.left=e.clientX+'px'; m.style.top=Math.min(e.clientY,window.innerHeight-200)+'px';
  m.classList.add('open');
}
function ctxDo(act){
  const n=cNB(); let p,s;
  for(const x of(n?.sections||[])){p=x.pages.find(q=>q.id===ctxPgId);if(p){s=x;break;}}
  document.getElementById('ctx').classList.remove('open');
  if(!p)return;
  if(act==='open') openPg(n.id,s.id,p.id);
  if(act==='rename'){const nm=prompt('Rename:',p.title);if(nm?.trim()){p.title=nm.trim();sv();renderPgs();}}
  if(act==='star') togStar(p.id);
  if(act==='delete'){if(!confirm(`Delete "${p.title||'Untitled'}"?`))return;s.pages=s.pages.filter(x=>x.id!==ctxPgId);sv();renderPgs();toast('Deleted','🗑️');}
}
document.addEventListener('click',e=>{if(!e.target.closest('#ctx'))document.getElementById('ctx').classList.remove('open');});

/* ═══════════════════════════════════════
   EXPORT
═══════════════════════════════════════ */
function openExport(){openM('m-exp');}
function doExp(t){
  const p=cPG();if(!p)return;const ti=p.title||'untitled';closeM('m-exp');
  const toMd=h=>{let m=h;m=m.replace(/<h1[^>]*>(.*?)<\/h1>/gi,'# $1\n\n');m=m.replace(/<h2[^>]*>(.*?)<\/h2>/gi,'## $1\n\n');m=m.replace(/<h3[^>]*>(.*?)<\/h3>/gi,'### $1\n\n');m=m.replace(/<strong>(.*?)<\/strong>/gi,'**$1**');m=m.replace(/<em>(.*?)<\/em>/gi,'*$1*');m=m.replace(/<blockquote[^>]*>(.*?)<\/blockquote>/gis,'> $1\n\n');m=m.replace(/<li[^>]*>(.*?)<\/li>/gi,'- $1\n');m=m.replace(/<[^>]+>/g,'');m=m.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&nbsp;/g,' ');return m.trim();};
  const dl=(fn,ct,mt)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ct],{type:mt}));a.download=fn;a.click();};
  if(t==='txt')dl(ti+'.txt',stHtml(p.content||''),'text/plain');
  else if(t==='md')dl(ti+'.md','# '+ti+'\n\n'+toMd(p.content||''),'text/markdown');
  else if(t==='html')dl(ti+'.html',`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${ti}</title><style>body{font-family:Georgia,serif;max-width:760px;margin:60px auto;padding:0 32px;line-height:1.8;color:#2a2724}blockquote{border-left:3px solid #a78bfa;padding:8px 16px;background:#f5f3ff;font-style:italic}</style></head><body><h1>${ti}</h1>${p.content||''}</body></html>`,'text/html');
  else if(t==='print') window.print();
  toast('Exported 📤');
}

/* ═══════════════════════════════════════
   MODALS
═══════════════════════════════════════ */
function openM(id){document.getElementById(id).classList.add('open');}
function closeM(id){document.getElementById(id).classList.remove('open');}
document.querySelectorAll('.mbg').forEach(o=>o.addEventListener('click',e=>{if(e.target===o)o.classList.remove('open');}));
function buildEmGrid(){const g=document.getElementById('em-grid');g.innerHTML='';EMOJIS.forEach(em=>{const el=document.createElement('div');el.className='em-o';el.textContent=em;el.onclick=()=>{selEm=em;refEm();};g.appendChild(el);});}
function refEm(){document.querySelectorAll('.em-o').forEach(e=>e.classList.toggle('sel',e.textContent===selEm));}
function buildSwatches(){const g=document.getElementById('sw-row');g.innerHTML='';COVERS.forEach((c,i)=>{const el=document.createElement('div');el.className='sw';el.style.background=COVER_COLS[i];el.dataset.c=c;el.onclick=()=>{selCv=c;refSw();};g.appendChild(el);});}
function refSw(){document.querySelectorAll('.sw').forEach(s=>s.classList.toggle('sel',s.dataset.c===selCv));}


/* ══════════════════════════════════
   COVER ART DEFINITIONS
══════════════════════════════════ */
const COVER_ARTS = [
  {
    id:'leather-black', label:'Leather',
    svg:`<svg viewBox="0 0 90 120" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="lt1"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="4" result="noise"/><feColorMatrix type="saturate" values="0" in="noise" result="gray"/><feBlend in="SourceGraphic" in2="gray" mode="multiply" result="b"/><feComposite in="b" in2="SourceGraphic" operator="in"/></filter>
      </defs>
      <rect width="90" height="120" fill="#2a2a2a"/>
      <rect width="90" height="120" fill="url(#lp1)" opacity=".4" filter="url(#lt1)"/>
      <rect x="82" y="0" width="4" height="120" fill="#1a1a1a"/>
      <rect x="0" y="0" width="6" height="120" fill="#222"/>
    </svg>`
  },
  {
    id:'tan-travel', label:'Travel',
    svg:`<svg viewBox="0 0 90 120" xmlns="http://www.w3.org/2000/svg">
      <rect width="90" height="120" fill="#c8913a"/>
      <rect x="82" y="0" width="5" height="120" fill="#a87428"/>
      <rect x="0" y="0" width="7" height="120" fill="#b07f30"/>
      <g transform="translate(20,18) scale(0.5)" fill="none" stroke="#9a6b22" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M10 30 Q15 10 40 15 Q60 5 80 20 Q95 8 105 15"/>
        <path d="M5 50 Q20 35 50 40 Q75 30 95 45"/>
        <path d="M15 65 Q35 55 60 60 Q80 52 100 60"/>
        <path d="M20 80 Q45 70 70 75"/>
        <path d="M40 15 Q42 40 38 65"/>
        <path d="M80 20 Q78 45 75 70"/>
        <path d="M55 10 Q53 35 50 65"/>
        <path d="M105 15 Q100 35 95 55"/>
        <text x="55" y="8" font-size="12" fill="#9a6b22">✈</text>
      </g>
    </svg>`
  },
  {
    id:'linen-black', label:'Linen',
    svg:`<svg viewBox="0 0 90 120" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="linen1" width="3" height="3" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="3" y2="3" stroke="#2a2a2a" stroke-width=".4" opacity=".5"/>
          <line x1="3" y1="0" x2="0" y2="3" stroke="#2a2a2a" stroke-width=".4" opacity=".3"/>
        </pattern>
      </defs>
      <rect width="90" height="120" fill="#1a1a1a"/>
      <rect width="90" height="120" fill="url(#linen1)"/>
      <text x="45" y="42" font-family="Georgia,serif" font-size="9" fill="#c9a227" letter-spacing="3" text-anchor="middle" font-weight="bold">TAKE</text>
      <text x="45" y="55" font-family="Georgia,serif" font-size="9" fill="#c9a227" letter-spacing="3" text-anchor="middle" font-weight="bold">NOTE</text>
    </svg>`
  },
  {
    id:'vintage-gold', label:'Vintage',
    svg:`<svg viewBox="0 0 90 120" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="rib1" width="2" height="2" patternUnits="userSpaceOnUse">
          <rect width="2" height="2" fill="#111"/>
          <line x1="0" y1="0" x2="0" y2="2" stroke="#1e1e1e" stroke-width="1"/>
        </pattern>
      </defs>
      <rect width="90" height="120" fill="#111" />
      <rect width="90" height="120" fill="url(#rib1)"/>
      <rect x="4" y="4" width="82" height="112" rx="1" fill="none" stroke="#2a2a2a" stroke-width="1.5"/>
      <rect x="8" y="8" width="74" height="104" rx="1" fill="none" stroke="#1e1e1e" stroke-width=".8"/>
      <g transform="translate(25,42)" fill="#c9a227">
        <ellipse cx="20" cy="12" rx="10" ry="6" fill="none" stroke="#c9a227" stroke-width="1.5"/>
        <ellipse cx="20" cy="12" rx="5" ry="3" fill="#c9a227"/>
        <line x1="0" y1="12" x2="8" y2="12" stroke="#c9a227" stroke-width="1.5"/>
        <line x1="32" y1="12" x2="42" y2="8" stroke="#c9a227" stroke-width="1.5"/>
        <circle cx="43" cy="7" r="2.5" fill="#c9a227"/>
      </g>
    </svg>`
  },
  {
    id:'night-sky', label:'Night',
    svg:`<svg viewBox="0 0 90 120" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="ns1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1b3e"/><stop offset="1" stop-color="#1a0a2e"/></linearGradient></defs>
      <rect width="90" height="120" fill="url(#ns1)"/>
      <circle cx="20" cy="15" r=".8" fill="white" opacity=".9"/>
      <circle cx="45" cy="8" r=".6" fill="white" opacity=".8"/>
      <circle cx="70" cy="18" r=".9" fill="white" opacity=".9"/>
      <circle cx="35" cy="25" r=".5" fill="white" opacity=".7"/>
      <circle cx="60" cy="12" r=".7" fill="white" opacity=".85"/>
      <circle cx="15" cy="35" r=".6" fill="white" opacity=".6"/>
      <circle cx="80" cy="30" r=".8" fill="white" opacity=".8"/>
      <path d="M35 50 Q45 38 55 50" fill="#f0c040" opacity=".9"/>
      <path d="M32 50 Q45 35 58 50 Q45 47 32 50" fill="#f0c040"/>
      <rect x="86" y="0" width="4" height="120" fill="rgba(0,0,0,.3)"/>
    </svg>`
  },
  {
    id:'forest-green', label:'Forest',
    svg:`<svg viewBox="0 0 90 120" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="fg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#134e2e"/><stop offset="1" stop-color="#0d3520"/></linearGradient></defs>
      <rect width="90" height="120" fill="url(#fg1)"/>
      <g transform="translate(15,25)" fill="none" stroke="#1f7a4a" stroke-width="1.5" stroke-linecap="round">
        <path d="M30 60 L30 5"/>
        <path d="M30 40 L10 20"/>
        <path d="M30 30 L50 15"/>
        <path d="M30 50 L15 35"/>
        <path d="M30 35 L48 28"/>
        <path d="M30 20 L20 10"/>
        <path d="M30 25 L42 18"/>
      </g>
      <rect x="86" y="0" width="4" height="120" fill="rgba(0,0,0,.25)"/>
    </svg>`
  },
  {
    id:'rose-petal', label:'Rose',
    svg:`<svg viewBox="0 0 90 120" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="rp1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fde8f0"/><stop offset="1" stop-color="#f9c0d8"/></linearGradient></defs>
      <rect width="90" height="120" fill="url(#rp1)"/>
      <g transform="translate(25,20)" fill="none" stroke="#e8a0b8" stroke-width="1.2" stroke-linecap="round">
        <circle cx="20" cy="20" r="12"/>
        <circle cx="20" cy="20" r="8"/>
        <circle cx="20" cy="20" r="4"/>
        <path d="M20 8 Q28 14 20 20 Q12 14 20 8"/>
        <path d="M32 20 Q26 28 20 20 Q26 12 32 20"/>
        <path d="M20 32 Q12 26 20 20 Q28 26 20 32"/>
        <path d="M8 20 Q14 12 20 20 Q14 28 8 20"/>
        <line x1="20" y1="32" x2="20" y2="42" stroke="#c09090" stroke-width="1"/>
        <path d="M16 36 Q20 34 24 36" stroke="#c09090"/>
      </g>
      <rect x="86" y="0" width="4" height="120" fill="rgba(200,100,130,.2)"/>
    </svg>`
  },
  {
    id:'ocean-blue', label:'Ocean',
    svg:`<svg viewBox="0 0 90 120" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="ob1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c4a7a"/><stop offset="1" stop-color="#0a2a4a"/></linearGradient></defs>
      <rect width="90" height="120" fill="url(#ob1)"/>
      <path d="M0 70 Q22 62 45 70 Q68 78 90 70 L90 120 L0 120Z" fill="rgba(255,255,255,.06)"/>
      <path d="M0 80 Q22 72 45 80 Q68 88 90 80 L90 120 L0 120Z" fill="rgba(255,255,255,.06)"/>
      <path d="M0 90 Q22 82 45 90 Q68 98 90 90 L90 120 L0 120Z" fill="rgba(255,255,255,.08)"/>
      <circle cx="45" cy="35" r="14" fill="none" stroke="rgba(255,255,255,.2)" stroke-width="1.5"/>
      <path d="M36 35 Q45 25 54 35 Q45 38 36 35" fill="rgba(255,255,255,.15)"/>
      <rect x="86" y="0" width="4" height="120" fill="rgba(0,0,0,.2)"/>
    </svg>`
  },
];

let selCoverArtId = null;
let coverUploadDataUrl = null;
let coverTabActive = 'color';

function buildCoverArtGrid(){
  const g = document.getElementById('cover-art-grid'); if(!g) return;
  g.innerHTML = '';
  COVER_ARTS.forEach(ca => {
    const el = document.createElement('div');
    el.className = 'ca-item' + (selCoverArtId===ca.id?' sel':'');
    el.dataset.id = ca.id;
    el.innerHTML = ca.svg + `<div class="ca-label">${ca.label}</div>`;
    el.onclick = () => {
      selCoverArtId = ca.id;
      document.querySelectorAll('.ca-item').forEach(x=>x.classList.remove('sel'));
      el.classList.add('sel');
    };
    g.appendChild(el);
  });
}

function switchCTab(t){
  coverTabActive = t;
  ['color','art','upload'].forEach(x=>{
    document.getElementById('cp-'+x).classList.toggle('on', x===t);
    document.getElementById('ct-'+x).classList.toggle('on', x===t);
  });
}

function onCoverImgUpload(ev){
  const f = ev.target.files[0]; if(!f) return;
  const r = new FileReader();
  r.onload = e => {
    coverUploadDataUrl = e.target.result;
    const prev = document.getElementById('cover-upload-prev');
    prev.src = coverUploadDataUrl;
    prev.style.display = 'block';
  };
  r.readAsDataURL(f);
}

/* ══════════════════════════════════
   TABLE MODAL
══════════════════════════════════ */
let tblHovR=1, tblHovC=1;

function buildTblGrid(){
  const g = document.getElementById('tbl-hover-grid'); if(!g) return;
  g.innerHTML='';
  for(let r=1;r<=8;r++){
    for(let c=1;c<=10;c++){
      const el=document.createElement('div');
      el.className='thc';
      el.dataset.r=r; el.dataset.c=c;
      el.onmouseenter=()=>{ tblHovR=r; tblHovC=c; highlightTblGrid(); };
      el.onclick=()=>{ document.getElementById('tc-rows').value=r; document.getElementById('tc-cols').value=c; syncTblGrid(); };
      g.appendChild(el);
    }
  }
  g.style.gridTemplateColumns='repeat(10,20px)';
  g.style.gridTemplateRows='repeat(8,20px)';
}

function highlightTblGrid(){
  document.querySelectorAll('.thc').forEach(el=>{
    const r=+el.dataset.r, c=+el.dataset.c;
    el.classList.toggle('hi', r<=tblHovR && c<=tblHovC);
  });
  document.getElementById('tbl-lbl').textContent = tblHovC+' × '+tblHovR+' table';
  document.getElementById('tc-cols').value = tblHovC;
  document.getElementById('tc-rows').value = tblHovR;
}

function syncTblGrid(){
  tblHovC = Math.min(10, Math.max(1, +document.getElementById('tc-cols').value||1));
  tblHovR = Math.min(8, Math.max(1, +document.getElementById('tc-rows').value||1));
  highlightTblGrid();
}

function openTblModal(){ buildTblGrid(); tblHovR=3;tblHovC=3; syncTblGrid(); openM('m-tbl'); }

function doInsTbl(){
  const cols = +document.getElementById('tc-cols').value || 3;
  const rows = +document.getElementById('tc-rows').value || 3;
  const cw   = document.getElementById('tc-cw').value;
  const hdr  = document.getElementById('tc-hdr').value==='1';
  const brd  = document.getElementById('tc-brd').value;
  const brdStyle = brd==='none'?'none':`1px ${brd} var(--border2)`;
  const cwStyle  = cw==='auto'?'':'width:'+cw+';';

  let html = `<table style="width:100%;border-collapse:collapse;margin:8px 0">`;
  for(let r=0;r<rows;r++){
    html += '<tr>';
    for(let c=0;c<cols;c++){
      const tag = (r===0&&hdr)?'th':'td';
      const bg  = (r===0&&hdr)?'background:var(--lav50);':'';
      html += `<${tag} style="${cwStyle}border:${brdStyle};padding:8px 12px;font-size:14px;${bg}">${(r===0&&hdr)?'Column '+(c+1):''}</${tag}>`;
    }
    html += '</tr>';
  }
  html += '</table><p></p>';
  exec('insertHTML', html);
  closeM('m-tbl');
}

/* ══════════════════════════════════
   PAGE VIEW TOGGLE (list / grid)
══════════════════════════════════ */
let pageViewMode = 'list';

function setPageView(mode){
  pageViewMode = mode;
  document.getElementById('vt-list').classList.toggle('on', mode==='list');
  document.getElementById('vt-grid').classList.toggle('on', mode==='grid');
  renderPgs();
}

/* START */
init();
