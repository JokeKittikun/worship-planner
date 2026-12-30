import * as DB from './backend.js';
const MS=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'],MN=['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'],DN=['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์'];
const sd=d=>+d.slice(8)+' '+MS[d.slice(5,7)-1],dt=d=>{const[y,m,x]=d.split('-').map(Number);return new Date(y,m-1,x)},iso=x=>[x.getFullYear(),String(x.getMonth()+1).padStart(2,'0'),String(x.getDate()).padStart(2,'0')].join('-');
const daysOf=(a,b)=>{const o=[],x=dt(a);while(iso(x)<=b&&o.length<31){o.push([iso(x),DN[x.getDay()]+' '+sd(iso(x))]);x.setDate(x.getDate()+1)}return o};
let DAYS=[];
const SLOT=['เช้า','บ่าย','เย็น'];
const ROLE={leader:'ผู้นำนมัสการ',vocal:'นักร้อง',md:'หัวหน้านักดนตรี',keys:'คีย์บอร์ด',ac:'กีตาร์โปร่ง',el:'กีตาร์ไฟฟ้า',bass:'เบส',drum:'กลอง',extra:'อื่น ๆ / ร่ายรำ',slides:'ฉายเนื้อเพลง',outfit:'ชุดที่ใส่'};
const CREW={coord:'ผู้ประสานงาน',mixer:'คุมมิกเซอร์',sound:'ดูแลเสียงบนเวที',board:'คุมไฟเวที',hall:'คุมไฟห้องประชุม'};
const NEED=['leader','vocal','md','keys','ac','el','bass','drum','slides','outfit'];
const SEC=['ชื่นชม','นมัสการ','ถวายทรัพย์','ตอบสนอง'];
const GROUPS=['Worship Team','Choir','Orchestra','Sound Engineer','Sound Man','Microphone','Stage Lighting','Hall Lighting'];
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const nid=()=>'x'+crypto.randomUUID().replaceAll('-','').slice(0,16),clean=x=>x.replace(/#\s*\d+/g,'').trim().replace(/^พี่/,'').trim(),names=s=>(s||'').split('/').map(clean).filter(Boolean);
const BAND=['leader','vocal','md','keys','ac','el','bass','drum'];
// ---------- ข้อมูลร่วมกัน: raw = ล่าสุดจากเซิร์ฟเวอร์, base = ชุดที่หน้าจอใช้อยู่ก่อนแก้, S = ชุดที่หน้าจอแก้ไข
const COLL=['rounds','ev','people','bud'],TOP=['songs','camps','members'],ALLC=[...COLL,...TOP];
const S=Object.fromEntries(ALLC.map(c=>[c,[]]));S.camp=null;
let raw={},base={},subs=[],campSubs=[],st='load',user=null,me=null,active='',cid='',pend=false;
const all=()=>S.songs,can={admin:()=>me?.role==='admin',round:id=>me?.role==='admin'||me?.role==='lead'&&(me.rounds||[]).includes(id),some:()=>me?.role==='admin'||me?.role==='lead'&&S.rounds.some(r=>can.round(r.id)),ev:e=>can.admin()||can.round(e.r)};
const copy=x=>structuredClone(x),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const pathOf=(c,id)=>(COLL.includes(c)?`camps/${cid}/`:'')+c+'/'+id;
// กันค่าที่ผิดรูปแบบจากฐานข้อมูล ก่อนนำไปแสดง
const T=x=>/^[\d:]{0,5}(-[\d:]{0,5})?$/.test(x??'')?x??'':'',DT=x=>/^\d{4}-\d\d-\d\d$/.test(x)?x:'2000-01-01',NUM=x=>Number.isFinite(+x)?+x:0;
const IMG=x=>/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(x||'')?x:'';
const TIDY={rounds:r=>({...r,team:String(r.team||''),sc:T(r.sc)||'00:00-00:00',t:T(r.t)||'00:00-00:00',d:NUM(r.d),s:[0,1,2].includes(r.s)?r.s:0,set:(Array.isArray(r.set)?r.set:[]).map(s=>({...s,sec:SEC.includes(s.sec)?s.sec:SEC[0],t:String(s.t||''),media:Array.isArray(s.media)?s.media:[]}))}),
ev:e=>({...e,d:DT(e.d),t:T(e.t),n:String(e.n||'')}),songs:s=>({...s,n:String(s.n||''),c:SEC.includes(s.c)?s.c:SEC[0],u:String(s.u||'')}),bud:b=>({...b,p:NUM(b.p),q:NUM(b.q)}),people:p=>({...p,n:String(p.n||''),g:String(p.g||'')}),camps:c=>({...c,from:DT(c.from),to:DT(c.to),img:IMG(c.img)}),members:m=>({...m,rounds:Array.isArray(m.rounds)?m.rounds:[]})};
const okId=x=>/^[^"'<>&\s]+$/.test(x.id);
function apply(){for(const c of ALLC){S[c]=(raw[c]||[]).filter(okId).map(x=>TIDY[c](copy(x))).sort((a,b)=>(a.i??0)-(b.i??0)||(a.id<b.id?-1:1));base[c]=copy(S[c])}
 S.camp=S.camps.find(c=>c.id===cid)||null;if(S.camp){DAYS=daysOf(S.camp.from,S.camp.to);if(!mon)mon=S.camp.from.slice(0,7)}
 if(!P(who))who=(S.people.find(p=>p.n===me?.name)||S.people[0])?.id||''}
// ไม่เปลี่ยนหน้าจอระหว่างที่ผู้ใช้กำลังกรอกฟอร์มหรือพิมพ์อยู่
const busy=()=>$('#dlg').open||document.activeElement?.matches?.('#app input,#app select');
function sync(){if(busy()){pend=true;return}pend=false;apply();draw()}
const later=()=>setTimeout(()=>pend&&sync());
const fail=e=>{console.error(e);toast(e?.code==='permission-denied'?'คุณไม่มีสิทธิ์แก้ไขส่วนนี้ ยังไม่ได้บันทึก':'บันทึกไม่สำเร็จ ลองอีกครั้ง')};
function diff(){const ops=[];let clash=false,n=0;
 for(const c of ALLC){const was=new Map((base[c]||[]).map(x=>[x.id,x])),now=new Map((raw[c]||[]).map(x=>[x.id,x]));
  for(const x of S[c]){const b=was.get(x.id);was.delete(x.id);if(!b){x.i??=Date.now()+n++;const{id,...data}=x;ops.push({c,id,type:'set',data});continue}
   const data={};for(const k of new Set([...Object.keys(x),...Object.keys(b)]))if(k!=='id'&&!same(x[k],b[k]))data[k]=x[k];
   if(!Object.keys(data).length)continue;const r=now.get(x.id);
   if(!r||Object.keys(data).some(k=>!same(TIDY[c](copy(r))[k],b[k])))clash=true;ops.push({c,id:x.id,type:'update',data})}
  for(const id of was.keys())ops.push({c,id,type:'delete'})}
 return{ops,clash}}
function save(m){const{ops,clash}=diff();
 if(clash){apply();draw();toast('มีคนอื่นแก้ส่วนนี้พร้อมกัน ยังไม่ได้บันทึก ดูข้อมูลล่าสุดแล้วลองใหม่');return}
 if(ops.length){const list=ops.map(o=>({...o,path:pathOf(o.c,o.id),data:copy(o.data)}));
  for(const o of ops){const a=raw[o.c]??=[],k=a.findIndex(x=>x.id===o.id);if(o.type==='delete')a.splice(k,1);else if(o.type==='set')a.push({...copy(o.data),id:o.id});else a[k]={...a[k],...copy(o.data)}}
  DB.commit(list,me.name).catch(fail)}
 apply();draw();if(m)toast(navigator.onLine?m:m+' จะส่งให้ทีมเมื่อมีเน็ต')}
const P=id=>S.people.find(p=>p.id===id),gl=g=>GROUPS.includes(g)?g:R(g)?'ทีม '+R(g).team:'อื่น ๆ';
const duty=(p,r)=>{const twin=S.people.some(x=>x!==p&&x.n===p.n),crew=GROUPS.includes(p.g);return[...Object.keys(CREW),...BAND,'extra'].filter(k=>names(r[k]).includes(p.n)&&(!twin||(crew?k in CREW:r.id===p.g&&(k==='coord'||!(k in CREW)))))};
let who='',q='',cat='',tm;
const R=id=>S.rounds.find(r=>r.id===id);
const toast=m=>{$('#toast').textContent=en(m);clearTimeout(tm);tm=setTimeout(()=>$('#toast').textContent='',2600)};
const en=x=>String(x??'').replace(/(\d\d:\d\d)-(\d\d:\d\d)/g,'$1–$2'),tr=x=>esc(en(x));
const mins=t=>{const[h,m]=t.split(':');return h*60+ +m},span=t=>t.split('-').map(mins);
const over=(a,b)=>{const[x,y]=span(a),[u,v]=span(b);return y&&v&&x<v&&u<y};
const kind=r=>r.g?'รอบระดมพล':'รอบนมัสการ';
const byT=(a,b)=>mins(a.t.split('-')[0])-mins(b.t.split('-')[0]);

const miss=r=>r.show?[]:NEED.filter(k=>!r[k]);
const when=r=>(DAYS[r.d]?.[1]||'ยังไม่ระบุวัน')+' รอบ'+SLOT[r.s];
const httpOK=u=>/^https?:\/\//.test(u);
function issues(){const o=[];
 for(const r of S.rounds){
  if(r.formSc&&r.formSc!==r.sc)o.push({r,k:'เวลาไม่ตรง',x:`เวลาเช็กเสียง: ทีมเขียน ${r.formSc} แต่ตารางกลางเขียน ${r.sc}`,f:'sc',b:'ใช้ตามตารางกลาง'});
  if(r.formMix&&r.formMix!==r.mixer)o.push({r,k:'คนไม่ตรง',x:`คนคุมมิกเซอร์: ทีมเขียน ${r.formMix} แต่ตารางกลางเขียน ${r.mixer}`,f:'mix',b:'ใช้ตามตารางกลาง'});
  for(const e of S.ev)if(e.r===r.id&&e.d===DAYS[r.d]?.[0]&&(over(e.t,r.sc)||over(e.t,r.t)))o.push({r,k:'เวลาชน',x:`นัดซ้อม ${e.t} ชนกับเวลาเช็กเสียง ${r.sc}`,go:'stage',b:'ดูตาราง'});
 }
 for(const e of S.ev){if(e.f)o.push({r:R(e.r),k:'เวลาไม่ตรง',x:`ซ้อม ${sd(e.d)} ทีมเขียน ${e.f} แต่ตารางเวทีจองไว้ ${e.t}`,f:'ev'+e.id,b:'ใช้ตารางเวที'});
  for(const g of S.ev)if(g.id>e.id&&e.k==='s'&&g.k==='s'&&e.d===g.d&&over(e.t,g.t))o.push({r:R(e.r)||R(g.r),k:'เวทีชน',x:`วันที่ ${+e.d.slice(8)} จองเวที ${e.t} ทับกับ ${g.t}`,go:'stage',b:'ดูตาราง'})}
 const u={};for(const r of S.rounds)for(const s of r.set)if(s.sec==='ชื่นชม'||s.sec==='นมัสการ'){const p=pool(s);if(p)(u[p.n]??=new Set).add(r)}
 for(const n in u)if(u[n].size>1){const a=[...u[n]];o.push({r:a[1],k:'เพลงซ้ำ',x:`“${n}” อยู่ในรอบ ${a.map(r=>r.team).join(' และ ')}`,go:'round-'+a[1].id,b:'ดูเพลงในรอบ'})}
 for(const a of S.rounds)for(const b of S.rounds)if(a.d===b.d&&S.rounds.indexOf(a)<S.rounds.indexOf(b)&&[[a.sc,b.sc],[a.sc,b.t],[a.t,b.sc],[a.t,b.t]].some(x=>over(...x)))o.push({r:b,k:'เวลาชน',x:`เช็กเสียง ${b.sc} หรือเวลารอบ ${b.t} ชนกับ ${a.team} (เช็กเสียง ${a.sc}, เวลารอบ ${a.t})`,go:'round-'+b.id,b:'ดูรอบนี้'});
 for(const r of S.rounds){const m=miss(r);if(m.length)o.push({r,k:'ยังไม่ครบ',x:'ขาด '+m.map(k=>ROLE[k]).join(', '),go:'round-'+r.id,b:'ไปกรอก'})}
 return o}
const sq=x=>x.replace(/\s/g,''),pool=s=>all().find(p=>s.chord&&p.u===s.chord)||all().find(p=>p.n===s.t)||all().filter(p=>sq(s.t).startsWith(sq(p.n.split(/ [-(]/)[0]))).sort((a,b)=>sq(b.n.split(/ [-(]/)[0]).length-sq(a.n.split(/ [-(]/)[0]).length)[0];
const flow=f=>{if(!f)return'';const a=/[\/,>]/.test(f)?f.split(/[\/,>\n]+/):f.split(/\s+/);return'<div class="flow">'+a.map(x=>x.trim()).filter(Boolean).map(x=>`<span class="${/^\(?(c\b|c[x*(]|chorus)/i.test(x)?'c':/^(b\b|b[x*]|bri)/i.test(x)?'b':''}">${esc(x)}</span>`).join('')+'</div>'};
const issHTML=(a,own)=>`<ul class="iss">${a.map(i=>`<li><b>${own||!i.r?'':esc(i.r.team)+': '}${i.k}</b><span class="m">${tr(i.x)}</span>${i.f&&!can.round(i.r?.id)?'':`<button class="txt" data-${i.f?'fix="'+i.f+'" data-r="'+(i.r?.id||''):'go="'+i.go}">${i.b}</button>`}</li>`).join('')}</ul>`;
const fold=(t,b,c='')=>`<details class="${c}"><summary>${t}</summary><div class="bd">${b}</div></details>`;
const IC={home:'M4 11 12 4l8 7v9H4Z M10 20v-6h4v6',songs:'M9 18V6l11-2v12 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z M20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',stage:'M4 6h16v14H4Z M4 10h16 M8 3v5 M16 3v5',team:'M12 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z M2 20c0-4 3-6 6.500-6s6.500 2 6.500 6 M15 5a3.500 3.500 0 0 1 0 6.500 M18 14.500c2.500.8 4 2.700 4 5.500',account:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z M4 21c0-4.500 3.500-7 8-7s8 2.500 8 7',budget:'M3 7h18v12H3Z M3 7l12-4v4 M16 13h2'};
let mon='',sel='';let rt='songs',ro='';
const V={
home(){const is=issues(),bad=is.filter(i=>i.k!=='ยังไม่ครบ'),N=S.rounds.length||1,done=S.rounds.filter(r=>!is.some(i=>i.r===r)).length;return`<div class="hero">${S.camp.img?`<img class="cv" src="${S.camp.img}" alt="">`:''}<button class="cn" data-go="camps" aria-label="เลือกค่าย ตอนนี้ดู ${esc(S.camp.name)}">${esc(S.camp.name)}</button><h1>รอบทั้งหมด</h1><p>${campWhen()}${S.camp.place?' ที่'+esc(S.camp.place):''} · กดที่รอบเพื่อดูเพลงและทีม</p>${can.admin()?'<div class="ha"><button class="pri" data-act="round">เพิ่มรอบ</button><button class="gh" data-act="camp">ตั้งค่าค่าย</button></div>':''}<div class="pg">พร้อมแล้ว ${done} จาก ${S.rounds.length} รอบ<div><i style="width:${done/N*100}%"></i></div></div></div>${bad.length?fold(`<span><b class="bad">ข้อมูลไม่ตรงหรือซ้ำกัน ${bad.length} จุด</b> <span class="mut">กดเพื่อดู</span></span>`,issHTML(bad),'box'):''}${DAYS.map((d,i)=>`<section><h2>${d[1]}</h2><div class="card">${S.rounds.filter(r=>r.d===i).sort(byT).map(r=>{const n=is.filter(x=>x.r===r).length;return`<button class="rd" data-go="round-${r.id}"><span class="tm">${r.t.split('-')[0]}<small>รอบ${SLOT[r.s]}</small></span><span><b>${esc(r.team)}</b><span class="mut">${kind(r).slice(3)}${r.show?'':' · '+r.set.length+' เพลง'}</span></span><span class="pill ${n?'':'ok'}">${n?`ต้องเช็ก ${n} จุด`:'พร้อม'}</span></button>`}).join('')||'<p class="mut">ยังไม่มีรอบในวันนี้</p>'}</div></section>`).join('')}
`},
round(id){const r=R(id);if(!r)return V.home();if(ro!==id){ro=id;rt=r.show?'crew':'songs'}const is=issues().filter(i=>i.r===r),E=can.round(id);
const ln=(k,l)=>`<button class="ro" data-role="${k}" data-r="${id}" ${E?'':'disabled'}><span>${l}</span><span>${r[k]?k in CREW||BAND.includes(k)?r[k].split('/').map(x=>{const[n,m]=x.trim().split('#');return`<span class="mic">${esc(n)}${m?`<b>ไมค์ ${esc(m)}</b>`:''}</span>`}).join(''):esc(r[k]):'<span class="bad">ยังไม่ระบุ</span>'}</span></button>`;
const T={songs:()=>`${SEC.map(c=>{const a=r.set.map((s,i)=>[s,i]).filter(x=>x[0].sec===c);return a.length?`<section><h2>${c}</h2><div class="card">${a.map(([s,i])=>fold(`<span class="sg"><i><small>คีย์</small>${esc(s.key||'–')}</i><span><b>${esc(s.t)}</b>${s.bpm?`<span class="mut">ความเร็ว ${esc(s.bpm)} BPM</span>`:''}</span></span>`,`${s.flow?'<p class="mut">ลำดับท่อน (V ท่อนร้อง, Pre ก่อนฮุก, C ท่อนฮุก, B บริดจ์)</p>':''}${flow(s.flow)}${s.who?`<p>นำโดย ${esc(s.who)}</p>`:''}${s.note?`<p>${esc(s.note)}</p>`:''}<div class="lk">${s.media.filter(httpOK).map((u,n)=>`<a href="${esc(u)}" target="_blank" rel="noopener">ฟังเพลง${s.media.length>1?' '+(n+1):''}</a>`).join('')}${httpOK(s.chord)?`<a href="${esc(s.chord)}" target="_blank" rel="noopener">คอร์ดและเนื้อ</a>`:''}${E?`<button class="txt" data-act="edit" data-r="${id}" data-i="${i}">แก้ไข</button>`:''}${E&&r.set.slice(0,i).some(x=>x.sec===c)?`<button class="txt" data-act="up" data-r="${id}" data-i="${i}">เลื่อนขึ้น</button>`:''}${E&&r.set.slice(i+1).some(x=>x.sec===c)?`<button class="txt" data-act="down" data-r="${id}" data-i="${i}">เลื่อนลง</button>`:''}</div>`).replace('class="bd"','class="bd in2"')).join('')}</div></section>`:''}).join('')||'<section><div class="card"><p class="mut">ยังไม่มีเพลงในรอบนี้</p></div></section>'}${E?`<p><button data-act="add" data-r="${id}">เพิ่มเพลง</button></p>`:''}`,
team:()=>`<section>${E?'<p class="mut">กดที่บรรทัดเพื่อแก้ไข</p>':''}<div class="card">${Object.keys(ROLE).map(k=>ln(k,ROLE[k])).join('')}</div></section>`,
crew:()=>`<section><h2>เวลา</h2><div class="card"><div class="ro"><span>เช็กเสียง</span><span>${tr(r.sc)}</span></div><div class="ro"><span>เวลารอบ</span><span>${tr(r.t)}</span></div>${S.ev.filter(e=>e.r===id).map(e=>`<div class="ro"><span>${e.k==='m'||e.n&&!/^ซ้อม(บนเวที)?$/.test(e.n)?esc(e.n):'ซ้อม'} ${sd(e.d)}</span><span>${tr(e.t||'ไม่ระบุเวลา')}</span></div>`).join('')}</div></section><section><h2>ทีมเสียงและไฟ</h2><div class="card">${Object.keys(CREW).map(k=>ln(k,CREW[k])).join('')}</div></section>`,
eval:()=>`<section><h2>จุดดี</h2><div class="card"><p style="white-space:pre-line">${r.good?esc(r.good):'<span class="mut">ยังไม่มี</span>'}</p></div></section><section><h2>จุดที่พัฒนา</h2><div class="card"><p style="white-space:pre-line">${r.dev?esc(r.dev):'<span class="mut">ยังไม่มี</span>'}</p></div></section>${E?`<p><button data-act="eval" data-r="${id}">เขียนประเมิน</button></p>`:''}`};
return`<div class="hero"><a class="back" href="#home">ทุกรอบ</a><h1>${esc(r.team)}</h1><p>${kind(r)} · ${when(r)} เวลา ${tr(r.t)} น.</p>${r.theme&&r.theme!=='ระดมพล'?`<p>${esc(r.theme)}</p>`:''}<div class="ha">${r.set.length?`<button class="pri" data-act="live" data-r="${id}">เปิดโหมดขึ้นเวที</button>`:''}${E?`<button class="gh" data-act="round" data-r="${id}">แก้ไขรอบ</button>`:''}</div></div>${is.length?fold(`<span><b class="bad">ต้องเช็ก ${is.length} จุด</b> <span class="mut">กดเพื่อดู</span></span>`,issHTML(is,1),'box'):''}<div class="tabs">${(r.show?[['crew','เวลา'],['eval','ประเมิน']]:[['songs','เพลง'],['team','ทีม'],['crew','เวลา'],['eval','ประเมิน']]).map(([k,l])=>`<button data-rt="${k}" aria-pressed="${k===rt}">${l}</button>`).join('')}</div>${T[rt]()}${r.by&&r.at?`<p class="mut by">แก้ล่าสุดโดย ${esc(r.by)} ${sd(iso(new Date(r.at)))} ${new Date(r.at).toTimeString().slice(0,5)} น.</p>`:''}`},
songs(){return`<div class="head"><div><h1>คลังเพลง</h1><p class="mut">${all().length} เพลง ${team().length?'ค้นแล้วกดใส่ในรอบได้เลย':'ค้นชื่อเพลงได้เลย'}</p></div>${can.some()?'<button class="pri" data-act="song">เพิ่มเพลง</button>':''}</div><div class="fil"><input id="q" type="search" placeholder="ค้นชื่อเพลง ไทยหรืออังกฤษ" aria-label="ค้นเพลง" value="${esc(q)}"><select id="cat" aria-label="หมวด"><option value="">ทุกหมวด</option>${['ชื่นชม','นมัสการ','ตอบสนอง'].map(c=>`<option ${c===cat?'selected':''}>${c}</option>`).join('')}</select></div><div class="sl card" id="sl">${songList()}</div>`},
stage(){const m={},WD=['อา.','จ.','อ.','พ.','พฤ.','ศ.','ส.'];
S.ev.forEach(e=>(m[e.d]??=[]).push({t:e.t,s:e.k==='s',h:evName(e),a:`data-act="ev" data-i="${e.id}" ${can.ev(e)?'':'disabled'}`}));S.rounds.forEach(r=>DAYS[r.d]&&(m[DAYS[r.d][0]]??=[]).push({t:r.t,h:'รอบจริง '+r.team,x:1,a:`data-go="round-${r.id}"`}));const cd=k=>DAYS.some(d=>d[0]===k);
const[y,mo]=mon.split('-').map(Number),first=new Date(y,mo-1,1).getDay(),last=new Date(y,mo,0).getDate(),key=d=>mon+'-'+String(d).padStart(2,'0');
let g='<span></span>'.repeat(first);for(let d=1;d<=last;d++){const k=key(d),a=m[k]||[],camp=cd(k);g+=`<button data-day="${k}" class="${camp?'camp':a.length?'has':''}" aria-pressed="${k===sel}" aria-label="${d} ${MN[mo-1]} ${camp?'วันค่าย ':''}${a.length?a.length+' รายการ':'ว่าง'}">${d}<i>${a.some(e=>e.s)?'<u class="st"></u>':''}${a.some(e=>!e.s&&!e.x)?'<u></u>':''}</i></button>`}
const ks=sel?[sel]:Object.keys(m).filter(k=>k.startsWith(mon)).sort();
return`<div class="head"><div><h1>ตารางนัดหมาย</h1></div>${can.some()?'<button class="pri" data-act="ev">เพิ่มนัดหมาย</button>':''}</div><div class="card cal"><div class="mh"><button data-mon="-1" aria-label="เดือนก่อน"></button><h2>${MN[mo-1]} ${y}</h2><button data-mon="1" aria-label="เดือนถัดไป"></button></div><div class="cg">${WD.map(w=>`<b>${w}</b>`).join('')}${g}</div><p class="lg"><span><u class="st"></u>ใช้เวที</span><span><u></u>ประชุมหรือซ้อมที่อื่น</span><span><u class="cp"></u>วันค่าย</span></p></div>
<section><div class="row"><h2>${sel?'วันที่เลือก':'ทั้งเดือน'}</h2>${sel?'<button class="txt" data-day="">ดูทั้งเดือน</button>':''}</div><div class="card">${ks.map(k=>{const d=+k.slice(8);return`<div class="dy"><div class="tm ${cd(k)?'cp':''}"><small>${WD[new Date(y,mo-1,d).getDay()]}</small>${d}</div><div>${(m[k]||[]).sort((a,b)=>mins((a.t||'0:0').split('-')[0])-mins((b.t||'0:0').split('-')[0])).map(e=>`<button class="ev" ${e.a}><span>${tr(e.t||'ไม่ระบุเวลา')}</span><span>${e.x?'<b>':''}${esc(e.h)}${e.x?'</b>':''}</span></button>`).join('')||'<p class="mut">ว่าง ยังไม่มีนัดหมาย</p>'}</div></div>`}).join('')||'<p class="mut">เดือนนี้ยังไม่มีนัดหมาย</p>'}</div></section>`},
team(){const w=P(who)||S.people[0];if(!w)return`<div class="head"><div><h1>หน้าที่ของแต่ละคน</h1><p>ยังไม่มีรายชื่อ</p></div>${can.some()?'<button class="pri" data-act="person">เพิ่มคน</button>':''}</div>`;who=w.id;
const D=DAYS.map((d,i)=>[d[1],S.rounds.filter(r=>r.d===i).sort(byT).map(r=>[r,duty(w,r)]).filter(x=>x[1].length)]),n=D.reduce((a,d)=>a+d[1].length,0);
return`<div class="head"><div><h1>หน้าที่ของแต่ละคน</h1></div>${can.some()?'<button class="pri" data-act="person">เพิ่มคน</button>':''}</div><label for="who">เลือกชื่อ</label><select id="who">${pplOpts(who)}</select><div class="row"><p>${n?`${esc(w.n)}มีงาน ${n} รอบ`:`${esc(w.n)}ยังไม่ถูกจัดลงรอบไหน`}</p>${can.admin()?`<button class="txt" data-act="person" data-i="${who}">แก้ไขชื่อนี้</button>`:''}</div>${n?D.map(([d,a])=>`<section><h2>${d}</h2><div class="card">${a.map(([r,k])=>`<button class="rd du" data-go="round-${r.id}"><span class="tm">${r.sc.split('-')[0]}<small>มาถึง</small></span><span><b>${esc(r.team)}</b><span class="mut">${k.map(x=>CREW[x]||ROLE[x]).join(', ')}<br>รอบ${SLOT[r.s]} เริ่ม ${r.t.split('-')[0]} น.</span></span></button>`).join('')||'<p class="mut">ไม่มีงานวันนี้</p>'}</div></section>`).join(''):''}`},
budget(){const f=n=>n.toLocaleString('th-TH'),T=S.bud.reduce((a,b)=>a+b.p*b.q,0),A=S.bud.reduce((a,b)=>a+(+b.a||0),0);return`<div class="head"><div><h1>งบประมาณ</h1><p>ตั้งไว้ ${f(T)} บาท · ${A?`จ่ายจริงแล้ว ${f(A)} บาท ${A>T?'เกินงบ':'เหลือ'} ${f(Math.abs(T-A))} บาท`:'ยังไม่ได้บันทึกยอดจ่ายจริง'}</p></div>${can.admin()?'<button class="pri" data-act="item">เพิ่มรายการ</button>':''}</div><div class="card"><table><thead><tr><th>รายการ</th><th class="n">จำนวน</th><th class="n">งบ</th><th class="n" style="width:28%">จ่ายจริง</th></tr></thead><tbody>${S.bud.map((b,i)=>`<tr><td>${esc(b.n)}${can.admin()?`<br><button class="txt" data-act="item" data-i="${i}" aria-label="แก้ไข ${esc(b.n)}">แก้ไข</button>`:''}</td><td class="n">${b.q} ${esc(b.u)}</td><td class="n">${f(b.p*b.q)}</td><td><input class="n" id="a${i}" data-bud="${i}" type="number" min="0" inputmode="decimal" aria-label="จ่ายจริง ${esc(b.n)}" value="${esc(b.a)}" ${can.admin()?'':'disabled'}></td></tr>`).join('')||'<tr><td colspan="4">ยังไม่มีรายการ</td></tr>'}</tbody></table></div>`}};
function songList(){const a=[...all()].sort((a,b)=>(b.i>1e6)-(a.i>1e6)||(a.i>1e6?b.i-a.i:a.i-b.i)).filter(p=>(!cat||p.c===cat)&&p.n.toLowerCase().includes(q.toLowerCase()));return a.map(p=>{const u=S.rounds.filter(r=>r.set.some(s=>pool(s)?.n===p.n)).map(r=>r.team);return`<div><span><b>${esc(p.n)}</b><span class="mut">${p.c}${u.length?' · ใช้ใน '+esc(u.join(', ')):''}</span><span class="lk">${httpOK(p.m||'')?`<a href="${esc(p.m)}" target="_blank" rel="noopener">ฟังเพลง</a>`:''}${httpOK(p.u)?`<a href="${esc(p.u)}" target="_blank" rel="noopener">คอร์ดและเนื้อ</a>`:''}${can.admin()?`<button class="txt" data-act="song" data-i="${all().indexOf(p)}" aria-label="แก้ไข ${esc(p.n)}">แก้ไข</button>`:''}</span></span>${team().length?`<button data-act="use" data-i="${all().indexOf(p)}">ใส่ในรอบ</button>`:''}</div>`}).join('')||`<p class="mut">ไม่พบเพลงนี้ ลองคำที่สั้นลง หรือเพิ่มเข้าคลัง</p>${q&&can.some()?`<button class="txt" data-act="song" data-n="1">เพิ่ม “${esc(q)}”</button>`:''}`}
const NAV=[['home','รอบ'],['songs','เพลง'],['stage','ตาราง'],['team','ทีมงาน'],['budget','งบ'],['account','บัญชี']];
let shown='';
// ตัวอักษรแรกของชื่อ วางกึ่งกลางตามรูปตัวอักษรจริง ไม่ใช่ตามกล่องฟอนต์
const AF="700 42px Arial,Arimo,Thonburi,'Noto Sans Thai Looped',sans-serif",AC=document.createElement('canvas').getContext('2d');
function face(n){const c=(n.match(/[^\s\p{P}เแโใไ]/u)||[''])[0].toUpperCase();AC.font=AF;const m=AC.measureText(c);
return`<svg viewBox="0 0 100 100" aria-hidden="true"><text x="${(50-(m.actualBoundingBoxRight-m.actualBoundingBoxLeft)/2).toFixed(2)}" y="${(50+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2).toFixed(2)}" fill="currentColor" style="font:${AF}">${esc(c)}</text></svg>`}
// รูปโปรไฟล์ Google วางทับตัวอักษร ถ้าโหลดไม่ได้จะเห็นตัวอักษรแทน
const pic=()=>face(me.name)+(/^https:/.test(user.photo||'')?`<img src="${esc(user.photo)}" alt="" referrerpolicy="no-referrer">`:'');
document.addEventListener('error',e=>{if(e.target.matches?.('#me img,.av img'))e.target.remove()},true);
// เมนูที่รูปโปรไฟล์
function menu(on){const m=$('#mm');m.hidden=!on;$('#me').setAttribute('aria-expanded',!!on);if(on)m.innerHTML=`<p><b>${esc(me.name)}</b><span class="mut">${esc(user.email)}</span></p>${S.camp?'<button data-go="account">จัดการบัญชี</button>'+(can.admin()?'<button data-go="users">จัดการผู้ใช้</button>':''):''}<button class="red" data-gate="logout">ออกจากระบบ</button>`}
function draw(){const h=location.hash.slice(1)||'home',rd=h.startsWith('round-');document.body.dataset.st=st;const M=$('#me');M.innerHTML=me?`<i>${pic()}</i><span>${esc(me.name)}</span>`:'';M.setAttribute('aria-label','บัญชี '+(me?.name||''));menu(false);S.camp&&/^(account|users)$/.test(h)?M.setAttribute('aria-current','page'):M.removeAttribute('aria-current');
if(st!=='in'){$('#nav').innerHTML='';$('#app').innerHTML=GATE[st]();shown='';return}
if(!S.camp){$('#nav').innerHTML='';$('#app').innerHTML=V.setup();shown='';return}
const key=h+rt,open=shown===key?[...document.querySelectorAll('#app details')].map(e=>e.open):[];
$('#nav').innerHTML=NAV.map(([k,l])=>`<a href="#${k}" ${k===(rd||h==='camps'?'home':h==='users'?'account':h)?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[k]}"/></svg>${l}</a>`).join('');
$('#app').innerHTML=OLD()+(rd?V.round(h.slice(6)):(Object.hasOwn(V,h)&&!['round','setup'].includes(h)?V[h]:V.home)());
shown=h+rt;if(shown===key)document.querySelectorAll('#app details').forEach((e,i)=>e.open=!!open[i])}
// ย่อภาพให้เล็กก่อนเก็บ เพื่อให้เปิดเร็วและอยู่ในแผนฟรีของ Firebase
async function shrink(f){const u=URL.createObjectURL(f);try{const i=new Image;i.src=u;await i.decode();const w=800,h=450,k=Math.max(w/i.naturalWidth,h/i.naturalHeight),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(i,(w-i.naturalWidth*k)/2,(h-i.naturalHeight*k)/2,i.naturalWidth*k,i.naturalHeight*k);
let q=.82,x;do{x=c.toDataURL('image/jpeg',q);q-=.12}while(x.length>160000&&q>.2);return x}finally{URL.revokeObjectURL(u)}}
function picker(b){const v=b.querySelector('[type=hidden]'),i=b.querySelector('img'),l=b.querySelector('.up span'),f=b.querySelector('[type=file]'),x=b.querySelector('button'),e=b.querySelector('p'),ok=b.closest('form').querySelector('.pri');
const show=()=>{i.hidden=x.hidden=!v.value;if(v.value)i.src=v.value;else i.removeAttribute('src');l.textContent=v.value?'เปลี่ยนภาพ':'เลือกภาพ'};
f.onchange=async()=>{if(!f.files[0])return;e.textContent='';ok.disabled=true;try{v.value=await shrink(f.files[0])}catch{e.textContent='เปิดภาพนี้ไม่ได้ ลองภาพ JPG หรือ PNG'}ok.disabled=false;f.value='';show()};x.onclick=()=>{v.value='';show()};show()}
const thumb=c=>`<span class="th">${c.img?`<img src="${c.img}" alt="">`:face(c.name)}</span>`;
function form(title,fs,ok,del,err,okL='บันทึก'){const d=$('#dlg');d.innerHTML=`<form><h2>${esc(title)}</h2>${err?`<p class="${fs.length?'bad':'mut'}" role="alert">${tr(err)}</p>`:''}${fs.map(([k,l,v,t])=>`<div class="${/^time/.test(t)||k==='from'||k==='to'?'h':''}"><label for="f-${k}">${l}</label>${t?.checks?`<div class="ck" id="f-${k}">${t.checks.map(([a,b])=>`<label><input type="checkbox" value="${esc(a)}" ${v.includes(a)?'checked':''}>${esc(b)}</label>`).join('')||'<p class="mut">ยังไม่มีรอบ</p>'}</div>`:Array.isArray(t)?`<select id="f-${k}">${t.map(o=>`<option value="${esc(o[0])}" ${o[0]===v?'selected':''}>${esc(o[1])}</option>`).join('')}</select>`:t==='img'?`<div class="im"><input type="hidden" id="f-${k}" value="${esc(v||'')}"><img alt="ภาพที่เลือก"><label class="up"><span></span><input type="file" accept="image/*"></label><button type="button" class="txt red">เอาภาพออก</button><p class="bad" role="alert"></p></div>`:t==='area'?`<textarea id="f-${k}" rows="4">${esc(v)}</textarea>`:`<input id="f-${k}" type="${(t||'text').replace('?','')}" ${t==='number'?'step="any" min="0"':''} ${/^(date|time)$/.test(t)?'required':''} value="${esc(v)}">`}</div>`).join('')}<div class="row">${del?'<button type="button" id="del" class="red">ลบ</button>':''}<button type="button" id="no">ยกเลิก</button><button class="pri${/^(ลบ|เอาออก)/.test(okL)?' red':''}">${okL}</button></div></form>`;
d.querySelectorAll('.im').forEach(picker);$('#no').onclick=()=>d.close();if(del)$('#del').onclick=()=>{d.close();del()};d.querySelector('form').onsubmit=e=>{e.preventDefault();const o={};for(const[k,,,t]of fs)o[k]=t?.checks?[...d.querySelectorAll('#f-'+k+' :checked')].map(e=>e.value):$('#f-'+k).value.trim();d.close();ok(o)};d.showModal()}
const opts=a=>a.map(x=>[x,x]);
const put=(r,p,sec)=>{r.set.push({sec,t:p.n,key:p.k||'',bpm:p.b||'',flow:'',who:'',note:'',media:p.m?[p.m]:[],chord:p.u});r.set.sort((a,b)=>SEC.indexOf(a.sec)-SEC.indexOf(b.sec));save('เพิ่มเพลงในรอบ '+r.team+' แล้ว')};
const team=()=>S.rounds.filter(r=>!r.show&&can.round(r.id)).map(r=>[r.id,r.team]);
function live(r,i){const s=r.set[i],n=r.set[i+1],d=$('#live');d.innerHTML=`<p>${esc(r.team)} · ${s.sec} · เพลง ${i+1} จาก ${r.set.length}</p><h2>${esc(s.t)}</h2><div class="big"><div><small>คีย์</small>${esc(s.key||'–')}</div><div><small>ความเร็ว (BPM)</small>${esc(s.bpm||'–')}</div></div>${flow(s.flow)}<p>${n?'ต่อไป: '+esc(n.t)+(n.key?' (คีย์ '+esc(n.key)+')':''):'เพลงสุดท้าย'}</p><div class="row"><button id="lx">ออก</button><span><button id="lp" ${i?'':'disabled'}>ก่อนหน้า</button> <button id="ln" ${n?'':'disabled'}>ถัดไป</button></span></div>`;$('#lx').onclick=()=>d.close();$('#lp').onclick=()=>live(r,i-1);$('#ln').onclick=()=>live(r,i+1);d.onkeydown=e=>{if(e.key==='ArrowRight'&&n)live(r,i+1);if(e.key==='ArrowLeft'&&i)live(r,i-1)};if(!d.open)d.showModal()}
function roundForm(r,v,err){const e=r||{},[a,b]=(e.sc||'').split('-'),[c,d]=(e.t||'').split('-');
v=v||{team:e.team||'',kind:kind(e),d:String(e.d??0),a:a||'',b:b||'',c:c||'',e:d||'',theme:e.theme||''};
form(r?'แก้ไขรอบ':'เพิ่มรอบ',[['team','ชื่อทีม',v.team],['kind','ประเภท',v.kind,opts(['รอบนมัสการ','รอบระดมพล'])],['d','วัน',v.d,DAYS.map((x,i)=>[String(i),x[1]])],['a','เช็กเสียง เริ่ม',v.a,'time'],['b','เช็กเสียง ถึง',v.b,'time'],['c','เริ่มรอบ',v.c,'time'],['e','จบรอบ',v.e,'time'],['theme','หัวข้อ (ไม่บังคับ)',v.theme]],o=>{
const bad=!o.team?'ใส่ชื่อทีมก่อน':o.b<=o.a?'เวลาเช็กเสียงต้องจบหลังเวลาเริ่ม':o.e<=o.c?'เวลาจบรอบต้องอยู่หลังเวลาเริ่มรอบ':o.c<o.b?'เวลาเริ่มรอบต้องอยู่หลังเช็กเสียง':'';if(bad)return roundForm(r,o,bad);
const x=r||{id:nid(),set:[]},sc=o.a+'-'+o.b;if(r&&r.sc!==sc)delete x.formSc;Object.assign(x,{team:o.team,g:o.kind==='รอบระดมพล'?1:0,show:o.kind==='รอบระดมพล'&&x.show?1:0,d:+o.d,s:o.c<'12:00'?0:o.c<'17:00'?1:2,sc,t:o.c+'-'+o.e,theme:o.theme});if(!r)S.rounds.push(x);ro='';
const hit=issues().some(i=>i.k==='เวลาชน'&&i.go?.startsWith('round-')&&(i.r===x||i.x.includes(x.team)));save(hit?'บันทึกแล้ว แต่เวลาชนกับรอบอื่น':r?'บันทึกแล้ว':'เพิ่มรอบแล้ว');location.hash='round-'+x.id},
r&&can.admin()&&(()=>form('ลบรอบ '+r.team+'?',[],()=>{S.rounds=S.rounds.filter(x=>x!==r);S.ev=S.ev.filter(x=>x.r!==r.id);save('ลบรอบแล้ว');location.hash='home'},null,'เพลง ทีม และนัดซ้อมของรอบนี้จะถูกลบด้วย','ลบรอบ')),err)}
function songForm(x,v,err){const e=x||{};v=v||{n:e.n||'',c:e.c||'ชื่นชม',k:e.k||'',b:e.b||'',m:e.m||'',u:e.u||''};
form(x?'แก้ไขเพลง':'เพิ่มเพลงในคลัง',[['n','ชื่อเพลง',v.n],['c','หมวด',v.c,opts(['ชื่นชม','นมัสการ','ตอบสนอง'])],['k','คีย์ (ไม่บังคับ)',v.k],['b','ความเร็ว BPM (ไม่บังคับ)',v.b,'number'],['m','ลิงก์ฟังเพลง (ไม่บังคับ)',v.m],['u','ลิงก์คอร์ดและเนื้อ (ไม่บังคับ)',v.u]],o=>{
const lc=t=>sq(t).toLowerCase(),bad=!o.n?'ใส่ชื่อเพลงก่อน':(!x||lc(x.n)!==lc(o.n)||x.c!==o.c)&&all().some(p=>p!==x&&p.c===o.c&&lc(p.n)===lc(o.n))?'มีเพลงนี้ในหมวด'+o.c+'แล้ว':[o.m,o.u].some(l=>l&&!httpOK(l))?'ลิงก์ต้องขึ้นต้นด้วย https://':'';if(bad)return songForm(x,o,bad);
if(x){for(const r of S.rounds)for(const t of r.set)if(pool(t)===x){if(o.n!==x.n||!o.u)t.t=o.n;t.chord=o.u}Object.assign(x,o)}else{S.songs.push({id:nid(),...o});q='';cat=''}save(x?'บันทึกแล้ว':'เพิ่มเพลงในคลังแล้ว')},
x&&(()=>form('ลบเพลง '+x.n+'?',[],()=>{S.songs=S.songs.filter(p=>p!==x);save('ลบเพลงแล้ว')},null,'เพลงจะหายจากคลัง แต่รอบที่ใส่เพลงนี้ไว้แล้วจะยังอยู่','ลบเพลง')),err)}
function move(d,by){const s=R(d.r).set,i=+d.i;let j=i+by;while(s[j]&&s[j].sec!==s[i].sec)j+=by;if(!s[j])return;[s[j],s[i]]=[s[i],s[j]];document.querySelectorAll('#app details').forEach(e=>e.open=false);save();const b=$(`[data-act="edit"][data-i="${j}"]`);b.closest('details').open=true;(b.parentNode.querySelector(`[data-act="${d.act}"]`)||b).focus()}
const KIND=[['s','ใช้เวที'],['p','ซ้อมที่อื่น'],['m','ประชุมหรืองานอื่น']],plain=n=>!n||/^ซ้อม(บนเวที)?$/.test(n);
const evName=e=>{const t=R(e.r)?.team;return t&&plain(e.n)?(e.k==='s'?'ซ้อมบนเวที ':e.k==='p'?'ซ้อม ':'')+t:(e.n||'ซ้อม')+(t?' · '+t:'')+(e.k==='s'?' (ใช้เวที)':'')};
function evForm(x,v,err){const e=x||{},[a,b]=(e.t||'').split('-');v=v||{k:e.k||'s',r:x?e.r||'':team()[0]?.[0]||'',n:plain(e.n)?'':e.n,d:e.d||sel||mon+'-01',a:x?a||'':'17:00',b:x?b||'':'18:30'};
form(x?'แก้ไขนัดหมาย':'เพิ่มนัดหมาย',[['k','ประเภท',v.k,KIND],['r','ทีม',v.r,[...(can.admin()?[['','ไม่ระบุทีม']]:[]),...S.rounds.filter(r=>can.round(r.id)).map(r=>[r.id,r.team])]],['n','ชื่องานและสถานที่ (ถ้าไม่ใช่การซ้อม)',v.n],['d','วันที่',v.d,'date'],['a','เริ่ม (ไม่บังคับ)',v.a,'time?'],['b','ถึง (ไม่บังคับ)',v.b,'time?']],o=>{
const t=o.a+(o.b?'-'+o.b:'');let bad=!o.r&&!o.n?'เลือกทีมหรือใส่ชื่องานก่อน':o.k==='m'&&!o.n?'ใส่ชื่องานก่อน':o.k==='s'&&(!o.a||!o.b)?'จองเวทีต้องใส่เวลาเริ่มและจบ':o.b&&!o.a?'ใส่เวลาเริ่มก่อน':o.b&&o.b<=o.a?'เวลาจบต้องอยู่หลังเวลาเริ่ม':'';
if(!bad&&o.k==='s'){const c=S.ev.find(y=>y!==x&&y.k==='s'&&y.d===o.d&&over(y.t,t)),g=S.rounds.find(r=>DAYS[r.d]?.[0]===o.d&&(over(r.sc,t)||over(r.t,t)));bad=c?`เวทีไม่ว่าง ${c.t} (${evName(c)})`:g?`เวทีไม่ว่าง ทีม ${g.team} เช็กเสียง ${g.sc} และขึ้นรอบ ${g.t}`:''}
if(bad)return evForm(x,o,bad);
const y=x||{id:nid()};if(y.t!==t||y.d!==o.d)delete y.f;Object.assign(y,{k:o.k,r:o.r||undefined,n:o.n||(o.k==='s'?'ซ้อมบนเวที':'ซ้อม'),d:o.d,t});if(!x)S.ev.push(y);mon=o.d.slice(0,7);if(sel||!x)sel=o.d;save(x?'บันทึกแล้ว':'เพิ่มนัดหมายแล้ว')},
x&&(()=>form('ลบนัดหมายนี้?',[],()=>{S.ev=S.ev.filter(y=>y!==x);save('ลบนัดหมายแล้ว')},null,`${evName(x)} วันที่ ${sd(x.d)} ${x.t}`,'ลบนัดหมาย')),err)}
function itemForm(x,v,err){const e=x||{};v=v||{n:e.n||'',p:e.p??'',q:e.q??1,u:e.u||'ชิ้น'};
form(x?'แก้ไขรายการ':'เพิ่มรายการ',[['n','รายการ',v.n],['p','ราคาต่อหน่วย (บาท)',v.p,'number'],['q','จำนวน',v.q,'number'],['u','หน่วย',v.u]],o=>{const bad=!o.n?'ใส่ชื่อรายการก่อน':!(+o.q>0)?'จำนวนต้องมากกว่า 0':'';if(bad)return itemForm(x,o,bad);
const y=x||{id:nid(),a:''};Object.assign(y,{n:o.n,p:+o.p||0,q:+o.q,u:o.u});if(!x)S.bud.push(y);save(x?'บันทึกแล้ว':'เพิ่มแล้ว')},
x&&(()=>form('ลบ '+x.n+'?',[],()=>{S.bud=S.bud.filter(y=>y!==x);save('ลบรายการแล้ว')},null,x.a?`ยอดจ่ายจริง ${x.a} บาทของรายการนี้จะหายไปด้วย`:'รายการนี้จะหายจากงบ','ลบรายการ')),err)}
const campWhen=(c=S.camp)=>{const a=dt(c.from),b=dt(c.to),y=b.getFullYear();return c.from===c.to?`${a.getDate()} ${MN[a.getMonth()]} ${y}`:c.from.slice(0,7)===c.to.slice(0,7)?`${a.getDate()}–${b.getDate()} ${MN[b.getMonth()]} ${y}`:`${sd(c.from)}${a.getFullYear()!==y?' '+a.getFullYear():''} – ${sd(c.to)} ${y}`};
function campForm(v,err){v=v||S.camp;form('ตั้งค่าค่าย',[['name','ชื่อค่าย',v.name],['from','วันแรก',v.from,'date'],['to','วันสุดท้าย',v.to,'date'],['place','สถานที่ (ไม่บังคับ)',v.place],['img','ภาพประจำค่าย (ไม่บังคับ)',v.img,'img']],o=>{
const n=o.to<o.from?0:daysOf(o.from,o.to).length,lost=S.rounds.filter(r=>r.d>=n),bad=!o.name?'ใส่ชื่อค่ายก่อน':!n?'วันสุดท้ายต้องไม่อยู่ก่อนวันแรก':n>14?'ค่ายยาวได้ไม่เกิน 14 วัน':lost.length?`มีรอบอยู่ในวันที่จะหายไป: ${lost.map(r=>r.team).join(', ')} ย้ายวันหรือลบรอบก่อน`:'';if(bad)return campForm(o,bad);
Object.assign(S.camp,o);DAYS=daysOf(o.from,o.to);mon=o.from.slice(0,7);sel='';save('บันทึกแล้ว')},null,err)}
const groups=()=>[...GROUPS,...S.rounds.filter(r=>!r.show||S.people.some(p=>p.g===r.id)).map(r=>r.id)];
function pplOpts(cur,first){const g=groups(),o=first?[first,...g.filter(x=>x!==first)]:g,h=(l,a)=>a.length?`<optgroup label="${esc(l)}">${a.map(p=>`<option value="${p.id}" ${p.id===cur?'selected':''}>${esc(p.n)}</option>`).join('')}</optgroup>`:'';return o.map(x=>h(gl(x),S.people.filter(p=>p.g===x))).join('')+h('อื่น ๆ',S.people.filter(p=>!g.includes(p.g)))}
function rename(p,n){for(const r of S.rounds)for(const k of duty(p,r))r[k]=r[k].split('/').map(x=>x.trim()).map(x=>clean(x)===p.n?n+(x.match(/#\s*\d+/)?.[0]||''):x).filter((x,i,a)=>a.findIndex(y=>clean(y)===clean(x))===i).join(' / ')}
function personForm(x,v,err){const gs=groups().filter(g=>can.admin()||can.round(g));v=v||{n:x?.n||'',g:x?.g||gs[0]};if(!gs.includes(v.g))gs.push(v.g);
form(x?'แก้ไขชื่อ':'เพิ่มคน',[['n','ชื่อที่ใช้เรียก',v.n],['g','กลุ่มหรือทีม',v.g,gs.map(g=>[g,gl(g)])]],o=>{const n=clean(o.n),bad=!n?'ใส่ชื่อก่อน':/[\/#]/.test(n)?'ชื่อต้องไม่มีเครื่องหมาย / หรือ #':'';if(bad)return personForm(x,o,bad);
const same=S.people.find(p=>p!==x&&p.n===n&&p.g===o.g);if(same&&!x)return personForm(x,o,'มีชื่อนี้ในกลุ่มนี้แล้ว');
if(same)return form('รวมเป็นคนเดียวกัน?',[],()=>{rename(x,n);S.people=S.people.filter(p=>p!==x);who=same.id;save('รวมชื่อแล้ว')},null,`มี “${n}” ในกลุ่มนี้อยู่แล้ว งานทั้งหมดของ “${x.n}” จะเปลี่ยนเป็นของ “${n}”`,'รวมชื่อ');
if(x){if(n!==x.n)rename(x,n);Object.assign(x,{n,g:o.g})}else{const y={id:nid(),n,g:o.g};S.people.push(y);who=y.id}save(x?'บันทึกแล้ว':'เพิ่มคนแล้ว')},
x&&(()=>{const c=S.rounds.filter(r=>duty(x,r).length).length;form('ลบ '+x.n+' จากรายชื่อ?',[],()=>{S.people=S.people.filter(p=>p!==x);save('ลบชื่อแล้ว')},null,c?`ยังมีงานอยู่ ${c} รอบ ชื่อในรอบจะยังอยู่จนกว่าจะแก้ในรอบนั้น`:'คนนี้ยังไม่มีงานในรอบไหน','ลบชื่อ')}),err)}
const CG={mixer:'Sound Engineer',sound:'Sound Man',board:'Stage Lighting',hall:'Hall Lighting'};
function pick(r,k,l){const d=$('#dlg'),mic=k==='leader'||k==='vocal',own=CG[k]||r.id,fresh=[];let a=(r[k]||'').split('/').map(x=>x.trim()).filter(Boolean).map(x=>({n:x.replace(/#\s*\d+/,'').trim(),m:x.match(/#\s*(\d+)/)?.[1]||''}));
const add=n=>{if(n==='ไม่มี')a=[];else a=a.filter(x=>x.n!=='ไม่มี');if(!a.some(x=>clean(x.n)===clean(n)))a.push({n,m:''})};
const show=f=>{d.innerHTML=`<form class="pk"><h2>${esc(l)} · ${esc(r.team)}</h2><ul>${a.map((x,i)=>`<li><b>${esc(x.n)}</b>${mic&&x.n!=='ไม่มี'?`<label>ไมค์ <input type="number" min="1" inputmode="numeric" data-m="${i}" value="${esc(x.m)}" aria-label="เลขไมค์ ${esc(x.n)}"></label>`:''}<button type="button" class="txt red" data-x="${i}" aria-label="เอา ${esc(x.n)} ออก">เอาออก</button></li>`).join('')||'<li class="mut">ยังไม่ได้เลือกใคร</li>'}</ul><div><label for="pk">เลือกจากรายชื่อ</label><select id="pk"><option value="">กดเพื่อเลือก</option><option value="-">ไม่มีตำแหน่งนี้ในรอบ</option>${pplOpts('',own)}</select></div><div><label for="pn">ชื่อใหม่ที่ยังไม่มีในรายชื่อ</label><div class="pn"><input id="pn" type="text"><button type="button" id="pa">เพิ่ม</button></div></div><p class="bad" id="pe" role="alert"></p><div class="row"><button type="button" id="no">ยกเลิก</button><button class="pri">บันทึก</button></div></form>`;
d.querySelectorAll('[data-m]').forEach(e=>e.oninput=()=>a[e.dataset.m].m=e.value);d.querySelectorAll('[data-x]').forEach(e=>e.onclick=()=>{a.splice(e.dataset.x,1);show('#pk')});
$('#pk').onchange=e=>{const v=e.target.value;if(v){add(v==='-'?'ไม่มี':P(v).n);show('#pk')}};
const nw=()=>{const n=clean($('#pn').value);if(!n)return true;if(/[\/#]/.test(n)){$('#pe').textContent='ใส่ทีละชื่อ และไม่ใช้เครื่องหมาย / หรือ #';return false}if(!S.people.some(p=>p.n===n)&&!fresh.includes(n))fresh.push(n);add(n);return true};
$('#pa').onclick=()=>{if($('#pn').value.trim()&&nw())show('#pn')};$('#pn').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#pa').click()}};
$('#no').onclick=()=>d.close();d.querySelector('form').onsubmit=e=>{e.preventDefault();if(!nw())return;fresh.filter(n=>a.some(x=>x.n===n)).forEach((n,i)=>S.people.push({id:nid(),n,g:can.admin()?own:r.id}));r[k]=a.map(x=>x.n+(x.m?'#'+x.m:'')).join(' / ');d.close();save('บันทึกแล้ว')};if(f)$(f).focus()};
show();if(!d.open)d.showModal()}
const RN={view:'ดูอย่างเดียว',lead:'หัวหน้าทีม',admin:'ผู้ดูแล'};
const ROLES=[['view','ดูอย่างเดียว'],['lead','หัวหน้าทีม แก้รอบของตัวเอง'],['admin','ผู้ดูแล แก้ได้ทุกอย่าง']];
const inApp=/\bLine\/|FBAN|FBAV|Instagram/i.test(navigator.userAgent);
const box=(h,p,b='')=>`<div class="gate"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="none" stroke="#1a4490" stroke-width="1.8"/><path d="M11.5 16 18 32.5 24 18.5 30 32.5 36.5 16" fill="none" stroke="#1a4490" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><h1>${h}</h1><p>${p}</p>${b}</div>`;
const GATE={load:()=>box('Worship Planner','กำลังเปิดข้อมูล…'),
 config:()=>box('ยังไม่ได้เชื่อมต่อ Firebase','ใส่ค่าโปรเจกต์ใน config.js ก่อน วิธีทำอยู่ใน README.md'),
 error:()=>box('เปิดข้อมูลไม่ได้','ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง','<button class="pri" data-gate="reload">ลองอีกครั้ง</button>'),
 out:()=>box('Worship Planner',inApp?'Google ไม่ให้เข้าสู่ระบบจากในแอปนี้ กดเมนูมุมจอแล้วเลือกเปิดใน Safari หรือ Chrome':'ตารางรอบ เพลง และทีมนมัสการ',inApp?'':'<button class="pri" data-gate="login">เข้าสู่ระบบด้วย Google</button>'),
 none:()=>box('ยังไม่มีสิทธิ์เข้าใช้',`ส่งอีเมลนี้ให้ผู้ดูแลเพื่อเพิ่มชื่อคุณ หน้านี้จะเปิดเองเมื่อเพิ่มแล้ว<br><b>${esc(user?.email)}</b>`,'<button data-gate="logout">ใช้บัญชีอื่น</button>')};
const DOOR={login:()=>DB.login().catch(e=>{if(!/popup-closed|cancelled/.test(e.code))toast(e.code==='auth/popup-blocked'?'เบราว์เซอร์ปิดหน้าต่าง Google ไว้ อนุญาตป๊อปอัปแล้วลองใหม่':e.code==='auth/unauthorized-domain'?'ยังไม่ได้เพิ่มที่อยู่เว็บนี้ใน Firebase':'เข้าสู่ระบบไม่สำเร็จ ลองอีกครั้ง')}),
 logout:()=>{location.hash='home';DB.logout()},reload:()=>location.reload()};
V.camps=()=>`<a class="back" href="#home">ทุกรอบ</a><div class="head"><div><h1>ค่ายทั้งหมด</h1><p class="mut">กดค่ายที่อยากดู คลังเพลงใช้ร่วมกันทุกค่าย</p></div>${can.admin()?'<button class="pri" data-act="newcamp">เริ่มค่ายใหม่</button>':''}</div><div class="card">${[...S.camps].sort((a,b)=>b.from.localeCompare(a.from)).map(c=>`<button class="rd du" data-act="opencamp" data-i="${c.id}">${thumb(c)}<span><b>${esc(c.name)}</b><span class="mut">${campWhen(c)}${c.place?' · '+esc(c.place):''}</span>${c.id===active||c.id===cid?`<span class="pls">${c.id===active?'<span class="pill ok">ค่ายปัจจุบัน</span>':''}${c.id===cid?'<span class="pill info">กำลังดู</span>':''}</span>`:''}</span></button>`).join('')}</div>`;
const OLD=()=>cid!==active?`<div class="old"><p>กำลังดู <b>${esc(S.camp.name)}</b> ซึ่งไม่ใช่ค่ายปัจจุบัน</p><div><button class="txt" data-act="opencamp" data-i="${active}">กลับค่ายปัจจุบัน</button>${can.admin()?'<button class="txt" data-act="setcamp">ใช้ค่ายนี้เป็นค่ายปัจจุบัน</button>':''}</div></div>`:'';
V.account=()=>{const mine=S.rounds.filter(r=>me.role==='lead'&&can.round(r.id)).sort((a,b)=>a.d-b.d||byT(a,b));
return`<div class="head"><h1>บัญชี</h1></div><div class="card pf"><span class="av">${pic()}</span><div><b>${esc(me.name)}</b><span class="mut">${esc(user.email)}</span><span class="pill info">${RN[me.role]||''}</span></div></div>
${me.role==='lead'?`<section><h2>รอบที่คุณดูแล</h2><div class="card">${mine.map(r=>`<button class="rd du" data-go="round-${r.id}"><span class="tm">${esc(r.t.split('-')[0])}<small>รอบ${SLOT[r.s]}</small></span><span><b>${esc(r.team)}</b><span class="mut">${DAYS[r.d]?.[1]||''}</span></span></button>`).join('')||'<p class="mut">ยังไม่มีรอบที่คุณดูแลในค่ายนี้</p>'}</div></section>`:''}
<div class="ha">${can.admin()?'<button data-go="users">จัดการผู้ใช้</button>':''}<button class="red" data-gate="logout">ออกจากระบบ</button></div>`};
V.users=()=>can.admin()?`<a class="back" href="#account">บัญชี</a><div class="head"><div><h1>ผู้ใช้</h1><p class="mut">เฉพาะคนในรายการนี้เข้าใช้ได้</p></div><button class="pri" data-act="user">เพิ่มผู้ใช้</button></div><div class="card">${S.members.map(m=>`<button class="rd nt" data-act="user" data-i="${esc(m.id)}" ${m.id===user.email?'disabled':''}><span><b>${esc(m.name)}${m.id===user.email?' (คุณ)':''}</b><span class="mut">${esc(m.id)}</span>${m.role==='lead'?`<span class="mut">ดูแล ${esc(m.rounds.map(id=>R(id)?.team).filter(Boolean).join(', '))||'ยังไม่ได้เลือกรอบในค่ายนี้'}</span>`:''}</span><span class="pill info">${RN[m.role]||''}</span></button>`).join('')}</div>`:V.home();
V.setup=()=>can.admin()?S.camps.length||!loaded()?GATE.load():box('เริ่มใช้งาน','เริ่มค่ายใหม่ หรือนำข้อมูลเดิมเข้ามาก่อน','<button class="pri" data-act="newcamp">เริ่มค่ายใหม่</button><label class="up">นำเข้าไฟล์ข้อมูลเดิม<input type="file" id="seed" accept=".json,application/json"></label>'):loaded()?box('ยังไม่มีข้อมูลค่าย','รอผู้ดูแลตั้งค่าค่ายก่อน'):GATE.load();
function userForm(x,v,err){v=v||{mail:x?.id||'',name:x?.name||'',role:x?.role||'view',rounds:x?.rounds||[]};
form(x?'แก้ไขผู้ใช้':'เพิ่มผู้ใช้',[...(x?[]:[['mail','อีเมล Google',v.mail,'email']]),['name','ชื่อที่ใช้เรียก',v.name],['role','สิทธิ์',v.role,ROLES],['rounds','รอบที่ดูแล (สำหรับหัวหน้าทีม)',v.rounds,{checks:S.rounds.map(r=>[r.id,r.team])}]],o=>{
const id=x?.id||o.mail.toLowerCase(),bad=!/^[^\s@\/"'<>&]+@[^\s@\/"'<>&]+\.[^\s@\/"'<>&]+$/.test(id)?'อีเมลไม่ถูกต้อง':!x&&S.members.some(m=>m.id===id)?'มีอีเมลนี้แล้ว':!o.name?'ใส่ชื่อก่อน':o.role==='lead'&&!o.rounds.length?'เลือกรอบที่ดูแลอย่างน้อย 1 รอบ':'';if(bad)return userForm(x,{mail:id,...o},bad);
const old=(x?.rounds||[]).filter(r=>!R(r)),y=x||{id};Object.assign(y,{name:o.name,role:o.role,rounds:[...old,...o.rounds]});if(!x)S.members.push(y);save(x?'บันทึกแล้ว':'เพิ่มผู้ใช้แล้ว')},
x&&(()=>form('เอา '+x.name+' ออก?',[],()=>{S.members=S.members.filter(m=>m!==x);save('เอาผู้ใช้ออกแล้ว')},null,'คนนี้จะเข้าใช้ไม่ได้อีก ข้อมูลที่เคยแก้ไว้ยังอยู่','เอาออก')),err)}
function newCampForm(v,err){v=v||{name:'',from:'',to:'',place:'',keep:'1'};
form('เริ่มค่ายใหม่',[['name','ชื่อค่าย',v.name],['from','วันแรก',v.from,'date'],['to','วันสุดท้าย',v.to,'date'],['place','สถานที่ (ไม่บังคับ)',v.place],['img','ภาพประจำค่าย (ไม่บังคับ)',v.img,'img'],...(S.camp?[['keep','รายชื่อทีมเสียง ไฟ และทีมกลาง',v.keep,[['1','คัดลอกจากค่ายนี้'],['','เริ่มใหม่ทั้งหมด']]]]:[])],o=>{
const n=o.to<o.from?0:daysOf(o.from,o.to).length,bad=!o.name?'ใส่ชื่อค่ายก่อน':!n?'วันสุดท้ายต้องไม่อยู่ก่อนวันแรก':n>14?'ค่ายยาวได้ไม่เกิน 14 วัน':'';if(bad)return newCampForm(o,bad);
const id=nid(),{keep,...camp}=o,ops=[{type:'set',path:'camps/'+id,data:{...camp,i:Date.now()}},{type:'set',path:'meta/app',data:{camp:id}}];
if(keep)S.people.filter(p=>GROUPS.includes(p.g)).forEach(p=>ops.push({type:'set',path:`camps/${id}/people/${nid()}`,data:{n:p.n,g:p.g,i:p.i}}));
DB.commit(ops,me.name).then(()=>toast('เริ่มค่ายใหม่แล้ว ค่ายเดิมยังเปิดดูได้')).catch(fail);localStorage.removeItem('bcw-camp');location.hash='home'},null,err)}
async function importFile(f){try{const o=JSON.parse(await f.text());if(o.format!=='worship-bc-1'||!o.camp||!Array.isArray(o.rounds))throw 0;const id=nid(),ops=[{type:'set',path:'camps/'+id,data:{...o.camp,i:0}},{type:'set',path:'meta/app',data:{camp:id}}];
for(const c of [...COLL,'songs'])for(const{id:x,...data}of o[c]||[])ops.push({type:'set',path:(c==='songs'?'':`camps/${id}/`)+c+'/'+x,data});
if(ops.length>500)throw 0;$('#seed').blur();toast('กำลังนำเข้า…');await DB.commit(ops,me.name);toast(`นำเข้าแล้ว ${ops.length-1} รายการ`)}catch(e){e?.code?fail(e):toast('ไฟล์นี้ใช้ไม่ได้ เลือกไฟล์ seed-2025.json')}}
const ACT={
newcamp(){newCampForm()},
opencamp(d){openCamp(d.i);location.hash='home';if(loaded())sync()},
setcamp(){form('ใช้ '+S.camp.name+' เป็นค่ายปัจจุบัน?',[],()=>DB.commit([{type:'set',path:'meta/app',data:{camp:cid}}],me.name).then(()=>toast('เปลี่ยนค่ายปัจจุบันแล้ว')).catch(fail),null,'ทุกคนที่เปิดระบบจะเห็นค่ายนี้ก่อน','ใช้ค่ายนี้')},user(d){userForm(d.i?S.members.find(m=>m.id===d.i):null)},
song(d){d.i!=null?songForm(all()[d.i]):songForm(null,d.n?{n:q,c:cat||'ชื่นชม',k:'',b:'',m:'',u:''}:null)},
round(d){roundForm(d.r?R(d.r):null)},
live(d){live(R(d.r),0)},
up(d){move(d,-1)},down(d){move(d,1)},
edit(d){const r=R(d.r),s=r.set[d.i];form(s.t,[['key','คีย์',s.key],['bpm','ความเร็ว (BPM)',s.bpm,'number'],['who','ผู้นำเพลง',s.who],['flow','ลำดับท่อน (คั่นด้วย /)',s.flow,'area'],['note','หมายเหตุ',s.note]],o=>{Object.assign(s,o);save('บันทึกแล้ว')},()=>form('ลบ '+s.t+' ออกจากรอบ?',[],()=>{r.set.splice(d.i,1);save('ลบเพลงออกจากรอบแล้ว')},null,'คีย์ ลำดับท่อน และหมายเหตุของเพลงนี้ในรอบจะหายไป เพลงในคลังยังอยู่','ลบเพลง'))},
add(d){form('เพิ่มเพลงจากคลัง',[['p','เพลง','0',all().map((p,i)=>[String(i),p.n+' · '+p.c])],['sec','ช่วง',all()[0]?.c,opts(SEC)]],o=>put(R(d.r),all()[o.p],o.sec));$('#f-p').onchange=e=>$('#f-sec').value=all()[e.target.value].c},
use(d){const p=all()[d.i];form(p.n,[['r','รอบ',team()[0]?.[0],team()],['sec','ช่วง',p.c,opts(SEC)]],o=>put(R(o.r),p,o.sec))},
eval(d){const r=R(d.r);form('ประเมินรอบ '+r.team,[['good','จุดดี',r.good,'area'],['dev','จุดที่พัฒนา',r.dev,'area']],o=>{Object.assign(r,o);save('บันทึกแล้ว')})},
ev(d){evForm(d.i!=null?S.ev.find(e=>e.id===d.i):null)},
item(d){itemForm(d.i!=null?S.bud[d.i]:null)},
camp(){campForm()},person(d){personForm(d.i?P(d.i):null)}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.go)location.hash=d.go;else if(d.act)ACT[d.act](d);else if(d.rt){rt=d.rt;draw()}
 else if(d.day!=null){sel=d.day===sel?'':d.day;draw();if(sel)$(`[data-day="${sel}"]`).focus()}
 else if(d.mon){const[y,m]=mon.split('-').map(Number),n=new Date(y,m-1+ +d.mon,1);mon=n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0');sel='';draw();$(`[data-mon="${d.mon}"]`).focus()}
 else if(d.role){const r=R(d.r),l=ROLE[d.role]||CREW[d.role];if(d.role in CREW||BAND.includes(d.role))pick(r,d.role,l);else form(l+' · '+r.team,[['v','ชื่อหรือรายละเอียด',r[d.role]]],o=>{r[d.role]=o.v;save('บันทึกแล้ว')})}
 else if(d.gate)DOOR[d.gate]();else if(d.fix){const r=R(d.r);if(d.fix==='sc')delete r.formSc;else if(d.fix==='mix')delete r.formMix;else delete S.ev.find(x=>'ev'+x.id===d.fix).f;save('ใช้ข้อมูลตารางกลางแล้ว')}});
document.addEventListener('input',e=>{if(e.target.id==='q'||e.target.id==='cat'){q=$('#q').value.trim();cat=$('#cat').value;$('#sl').innerHTML=songList()}});
document.addEventListener('change',e=>{const i=e.target.dataset.bud;if(e.target.id==='seed'&&e.target.files[0])importFile(e.target.files[0]);if(e.target.id==='who'){who=e.target.value;draw();$('#who').focus()}if(i!=null){S.bud[i].a=e.target.value;setTimeout(()=>save('บันทึกยอดแล้ว'))}});
addEventListener('hashchange',()=>{draw();scrollTo(0,0)});draw();
// ---------- เริ่มระบบ
const loaded=()=>raw.meta!==undefined&&raw.camps&&raw.songs&&(!cid||COLL.every(c=>raw[c]));
const stop=a=>{a.forEach(f=>f());a.length=0};
const lost=e=>{console.error(e);if(e?.code!=='permission-denied'){st='error';draw()}};
const put1=c=>x=>{raw[c]=x;if(loaded())sync()};
function openCamp(id){if(id===cid&&campSubs.length)return;stop(campSubs);COLL.forEach(c=>delete raw[c]);cid=id;mon='';sel='';who='';if(id!==active)localStorage.setItem('bcw-camp',id);else localStorage.removeItem('bcw-camp');
 if(id)COLL.forEach(c=>campSubs.push(DB.watch(`camps/${id}/${c}`,put1(c),lost)))}
function follow(){if(raw.meta===undefined||!raw.camps)return;active=raw.meta?.camp||'';const want=localStorage.getItem('bcw-camp');openCamp(raw.camps.some(c=>c.id===want)?want:active)}
function enter(){stop(subs);stop(campSubs);raw={};cid='';
 subs.push(DB.watchDoc('meta/app',x=>{const first=raw.meta===undefined,moved=!first&&x?.camp!==raw.meta?.camp;raw.meta=x;if(moved)localStorage.removeItem('bcw-camp');follow();if(loaded())sync()},lost),
  DB.watch('camps',x=>{raw.camps=x;follow();if(loaded())sync()},lost),DB.watch('songs',put1('songs'),lost));
 if(can.admin())subs.push(DB.watch('members',put1('members'),lost))}
let mine=null;
function onUser(u){user=u;mine?.();mine=null;stop(subs);stop(campSubs);me=null;if(!u){st='out';draw();return}
 st='load';draw();mine=DB.watchDoc('members/'+u.email,(m,cached)=>{if(!m){if(cached)return;me=null;stop(subs);stop(campSubs);$('#dlg').close();st='none';draw();return}
  const fresh=!me||me.role!==m.role;me=m;if(fresh){st='in';enter();if(!loaded()){$('#app').innerHTML=GATE.load()}}else sync()},e=>{console.error(e);st='error';draw()})}
$('#me').onclick=()=>{if(me)menu($('#mm').hidden)};
document.addEventListener('click',e=>{if(!e.target.closest('#me'))setTimeout(()=>menu(false))});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#mm').hidden){menu(false);$('#me').focus()}});
$('#dlg').addEventListener('close',later);document.addEventListener('focusout',later);
if(/\bLine\//.test(navigator.userAgent)&&!/openExternalBrowser=1/.test(location.search))location.replace(location.pathname+'?openExternalBrowser=1'+location.hash);
if(!DB.ready){st='config';draw()}else DB.init(onUser).catch(e=>{console.error(e);st='error';draw()});
