import * as DB from './backend.js';
const MS=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'],MN=['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'],DN=['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์'];
const sd=d=>+d.slice(8)+' '+MS[d.slice(5,7)-1],dt=d=>{const[y,m,x]=d.split('-').map(Number);return new Date(y,m-1,x)},iso=x=>[x.getFullYear(),String(x.getMonth()+1).padStart(2,'0'),String(x.getDate()).padStart(2,'0')].join('-');
const daysOf=(a,b)=>{const o=[],x=dt(a);while(iso(x)<=b&&o.length<31){o.push([iso(x),DN[x.getDay()]+' '+sd(iso(x))]);x.setDate(x.getDate()+1)}return o};
let DAYS=[];
const SLOT=['เช้า','บ่าย','เย็น'];
const ROLE={leader:'ผู้นำนมัสการ',vocal:'นักร้อง',md:'หัวหน้านักดนตรี',keys:'คีย์บอร์ด',ac:'กีตาร์โปร่ง',el:'กีตาร์ไฟฟ้า',bass:'เบส',drum:'กลอง',extra:'อื่น ๆ / ร่ายรำ',slides:'ฉายเนื้อเพลง',outfit:'ชุดที่ใส่'};
const CREW={coord:'Coordinator',mixer:'Mixer',sound:'Monitor',mic:'Microphone',board:'Stage Lighting',hall:'Hall Lighting'};
const NEED=['leader','vocal','md','keys','ac','el','bass','drum','slides','outfit'];
const SEC=['ชื่นชม','นมัสการ','ถวายทรัพย์','ตอบสนอง'];
const GROUPS=['Worship Team','Mixer','Monitor','Microphone','Stage Lighting','Hall Lighting'];
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const nid=()=>'x'+crypto.randomUUID().replaceAll('-','').slice(0,16),clean=x=>x.replace(/#\s*\d+/g,'').trim().replace(/^พี่/,'').trim(),names=s=>(s||'').split('/').map(clean).filter(Boolean);
const BAND=['leader','vocal','md','keys','ac','el','bass','drum'];
// ---------- ข้อมูลร่วมกัน: raw = ล่าสุดจากเซิร์ฟเวอร์, base = ชุดที่หน้าจอใช้อยู่ก่อนแก้, S = ชุดที่หน้าจอแก้ไข
const COLL=['rounds','ev','people','bud'],TOP=['songs','camps','members'],ALLC=[...COLL,...TOP];
const S=Object.fromEntries(ALLC.map(c=>[c,[]]));S.camp=null;
let raw={},base={},subs=[],campSubs=[],st='load',user=null,me=null,cid='',pend=false;
const all=()=>S.songs,can={admin:()=>me?.role==='admin',round:id=>me?.role==='admin'||me?.role==='lead'&&(me.rounds||[]).includes(id),some:()=>me?.role==='admin'||me?.role==='lead'&&S.rounds.some(r=>can.round(r.id)),ev:e=>can.admin()||can.round(e.r)};
const copy=x=>structuredClone(x),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const pathOf=(c,id)=>(COLL.includes(c)?`camps/${cid}/`:'')+c+'/'+id;
// กันค่าที่ผิดรูปแบบจากฐานข้อมูล ก่อนนำไปแสดง
const T=x=>/^[\d:]{0,5}(-[\d:]{0,5})?$/.test(x??'')?x??'':'',DT=x=>/^\d{4}-\d\d-\d\d$/.test(x)?x:'2000-01-01',NUM=x=>Number.isFinite(+x)?+x:0;
const IMG=x=>/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(x||'')?x:'';
const LK=['mic','board','hall'];
const GEAR='<svg class="pl gr" viewBox="0 0 24 24" aria-hidden="true"><path d="M10.4 5.2 10.5 2.5 13.5 2.5 13.6 5.2 15.7 6.1 17.6 4.2 19.8 6.4 17.9 8.3 18.8 10.4 21.5 10.5 21.5 13.5 18.8 13.6 17.9 15.7 19.8 17.6 17.6 19.8 15.7 17.9 13.6 18.8 13.5 21.5 10.5 21.5 10.4 18.8 8.3 17.9 6.4 19.8 4.2 17.6 6.1 15.7 5.2 13.6 2.5 13.5 2.5 10.5 5.2 10.4 6.1 8.3 4.2 6.4 6.4 4.2 8.3 6.1Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"/></svg>';
const PL='<svg class="pl" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const addRound=(d,i)=>can.admin()?`<button class="add" data-act="round" data-d="${i}" aria-label="เพิ่มรอบวัน${d[1]}">${PL}เพิ่มรอบ</button>`:'';
const LIGHT=x=>Object.fromEntries(Object.entries(x&&typeof x==='object'?x:{}).filter(([k,v])=>/^\d+-[0-2]$/.test(k)&&v).sort(([a],[b])=>a<b?-1:1).map(([k,v])=>[k,Object.fromEntries(LK.filter(l=>v[l]!=null).map(l=>[l,String(v[l])]))]));
const OLDG={'Sound Engineer':'Mixer','Sound Man':'Monitor'}; // ชื่อกลุ่มเดิมในข้อมูลที่บันทึกไว้
const TIDY={rounds:r=>({...r,team:String(r.team||''),sc:T(r.sc)||'00:00-00:00',t:T(r.t)||'00:00-00:00',d:NUM(r.d),s:[0,1,2].includes(r.s)?r.s:0,set:(Array.isArray(r.set)?r.set:[]).map(s=>({...s,sec:SEC.includes(s.sec)?s.sec:SEC[0],t:String(s.t||''),media:Array.isArray(s.media)?s.media:[]}))}),
ev:e=>({...e,d:DT(e.d),t:T(e.t),n:String(e.n||''),u:String(e.u||''),note:String(e.note||'')}),songs:s=>({...s,n:String(s.n||''),c:SEC.includes(s.c)?s.c:SEC[0],u:String(s.u||'')}),bud:b=>({...b,p:NUM(b.p),q:NUM(b.q)}),people:p=>({...p,n:String(p.n||''),g:OLDG[p.g]||String(p.g||'')}),camps:c=>({...c,from:DT(c.from),to:DT(c.to),img:IMG(c.img),shift:LIGHT(c.shift)}),members:m=>({...m,rounds:Array.isArray(m.rounds)?m.rounds:[]})};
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
// Microphone และ Lighting ดูแลทั้งช่วง เก็บใน camps/{id}.shift เป็น { 'วัน-ช่วง': { mic, board, hall } } ถ้ายังไม่เคยจัด ใช้ชื่อที่เคยใส่ไว้ในรอบของช่วงนั้น
const lit=(d,s,k)=>S.camp.shift[d+'-'+s]?.[k]??[...new Set(S.rounds.filter(r=>r.d===d&&r.s===s).flatMap(r=>(r[k]||'').split('/').map(x=>x.trim()).filter(Boolean)))].join(' / ');
const slots=()=>DAYS.flatMap((_,d)=>[0,1,2].map(s=>[d,s])),slotName=(d,s)=>DAYS[d][1].split(' ')[0]+SLOT[s];
const litBy=p=>S.people.some(x=>x!==p&&x.n===p.n)&&!GROUPS.includes(p.g)?[]:slots().map(([d,s])=>[d,s,LK.filter(k=>names(lit(d,s,k)).includes(p.n))]).filter(x=>x[2].length);
const duty=(p,r)=>{const twin=S.people.some(x=>x!==p&&x.n===p.n),crew=GROUPS.includes(p.g);return[...Object.keys(CREW),...BAND,'extra'].filter(k=>!LK.includes(k)&&names(r[k]).includes(p.n)&&(!twin||(crew?k in CREW:r.id===p.g&&(k==='coord'||!(k in CREW)))))};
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
// ---------- Media Reference: เปิดเป็นจอเล็กในเว็บ ลากย้ายได้ และเล่นต่อเมื่อเปลี่ยนหน้า
const urls=m=>[...new Set(String(m||'').split(/\s+/).filter(httpOK))];
function embed(u){let x;try{x=new URL(u)}catch{return null}const h=x.hostname.replace(/^(www|m|music)\./,''),p=x.pathname,g=k=>x.searchParams.get(k)||'';let m;
if(h==='youtu.be'||h==='youtube.com'||h==='youtube-nocookie.com'){const v=h==='youtu.be'?p.slice(1).split('/')[0]:g('v')||(p.match(/^\/(?:shorts|live|embed)\/([\w-]+)/)||[])[1]||'',l=g('list'),t=(g('t')||g('start')).match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/),s=t?(t[1]||0)*3600+(t[2]||0)*60+ +(t[3]||0):0,o='autoplay=1&playsinline=1&rel=0'+(s?'&start='+s:'');
return/^[\w-]{11}$/.test(v)?{src:`https://www.youtube-nocookie.com/embed/${v}?${o}`,by:'YouTube'}:/^[\w-]+$/.test(l)?{src:`https://www.youtube-nocookie.com/embed/videoseries?list=${l}&${o}`,by:'YouTube'}:null}
if(h==='open.spotify.com'&&(m=p.match(/^\/(?:intl-\w+\/)?(track|album|playlist|episode)\/(\w+)/)))return{src:`https://open.spotify.com/embed/${m[1]}/${m[2]}`,by:'Spotify',h:152};
if(h==='vimeo.com'&&(m=p.match(/^\/(\d+)/)))return{src:'https://player.vimeo.com/video/'+m[1]+'?autoplay=1',by:'Vimeo'};
if(h==='drive.google.com'&&(m=p.match(/^\/file\/d\/([\w-]+)/)))return{src:`https://drive.google.com/file/d/${m[1]}/preview`,by:'Google Drive'};
if(h==='soundcloud.com'&&p.length>1)return{src:'https://w.soundcloud.com/player/?auto_play=true&url='+encodeURIComponent(u),by:'SoundCloud',h:166};
if(x.protocol==='https:'&&(m=p.match(/\.(mp3|m4a|wav|ogg|mp4|webm)$/i)))return{src:u,by:'ไฟล์ต้นฉบับ',tag:/mp4|webm/i.test(m[1])?'video':'audio',h:/mp4|webm/i.test(m[1])?0:54};
return null}
const PLAY='<svg class="pl" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.500-6.500z"/></svg>';
const refs=(a,t)=>a.map((u,i)=>{const l='Media Reference'+(a.length>1?' '+(i+1):'');return embed(u)?`<button class="txt" data-act="pip" data-u="${esc(u)}" data-n="${esc(t)}">${PLAY}${l}</button>`:`<a href="${esc(u)}" target="_blank" rel="noopener">${l}</a>`}).join('');
const pip={x:null,y:null,u:''};
function place(x,y){const e=$('#pip'),n=$('#nav').getBoundingClientRect().top||innerHeight,g=8;pip.x=Math.min(Math.max(g,x),Math.max(g,innerWidth-e.offsetWidth-g));pip.y=Math.min(Math.max(g,y),Math.max(g,n-e.offsetHeight-g));e.style.left=pip.x+'px';e.style.top=pip.y+'px'}
function openPip(u,t){const m=embed(u),e=$('#pip');if(!m)return;if(pip.u!==u||e.hidden){pip.u=u;
e.innerHTML=`<div class="bar" tabindex="0" role="group" aria-label="ลากเพื่อย้ายจอเล็ก หรือกดปุ่มลูกศร"><i aria-hidden="true"></i><b>${esc(t)}</b><a href="${esc(u)}" target="_blank" rel="noopener" aria-label="เปิดใน ${m.by}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5h5v5M19 5l-8 8M17 14v5H5V7h5"/></svg></a><button data-act="unpip" aria-label="ปิดจอเล็ก"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>${m.tag?`<${m.tag} src="${esc(m.src)}" controls autoplay playsinline></${m.tag}>`:`<iframe src="${esc(m.src)}" title="${esc(t)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`}`;
e.style.setProperty('--h',m.h?m.h+'px':'auto');e.hidden=false}
place(pip.x??innerWidth,pip.y??innerHeight)}
function closePip(){const e=$('#pip');e.hidden=true;e.innerHTML='';pip.u=''}
$('#pip').addEventListener('pointerdown',e=>{const b=e.target.closest('.bar');if(!b||e.button||e.target.closest('a,button'))return;const dx=e.clientX-pip.x,dy=e.clientY-pip.y,p=$('#pip');b.setPointerCapture(e.pointerId);p.classList.add('mv');
const go=v=>place(v.clientX-dx,v.clientY-dy),end=()=>{p.classList.remove('mv');b.removeEventListener('pointermove',go);b.removeEventListener('lostpointercapture',end)};b.addEventListener('pointermove',go);b.addEventListener('lostpointercapture',end)});
$('#pip').addEventListener('keydown',e=>{const k={ArrowLeft:[-24,0],ArrowRight:[24,0],ArrowUp:[0,-24],ArrowDown:[0,24]}[e.key];if(k&&e.target.matches('.bar')){e.preventDefault();place(pip.x+k[0],pip.y+k[1])}if(e.key==='Escape')closePip()});
addEventListener('resize',()=>{if(!$('#pip').hidden)place(pip.x,pip.y)});
function issues(){const o=[];
 for(const r of S.rounds){
  if(r.formSc&&r.formSc!==r.sc)o.push({r,k:'เวลาไม่ตรง',x:`เวลาเช็กเสียง: ทีมเขียน ${r.formSc} แต่ตารางกลางเขียน ${r.sc}`,f:'sc',b:'ใช้ตามตารางกลาง'});
  if(r.formMix&&r.formMix!==r.mixer)o.push({r,k:'คนไม่ตรง',x:`Mixer: ทีมเขียน ${r.formMix} แต่ตารางกลางเขียน ${r.mixer}`,f:'mix',b:'ใช้ตามตารางกลาง'});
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
home(){const is=issues(),bad=is.filter(i=>i.k!=='ยังไม่ครบ');return`<div class="hero">${S.camp.img?`<img class="cv" src="${S.camp.img}" alt="">`:''}<div class="ht"><a class="back" href="#camps">ทุกค่าย</a>${can.admin()?'<button class="gh" data-act="camp" aria-label="ตั้งค่าค่าย">'+GEAR+'ตั้งค่า</button>':''}</div><h1>${esc(S.camp.name)}</h1><p>${campWhen()}${S.camp.place?' ที่'+esc(S.camp.place):''}</p></div>${bad.length?fold(`<span><b class="bad">ข้อมูลไม่ตรงหรือซ้ำกัน ${bad.length} จุด</b> <span class="mut">กดเพื่อดู</span></span>`,issHTML(bad),'box'):''}${DAYS.map((d,i)=>`<section><h2>${d[1]}</h2><div class="card day">${S.rounds.filter(r=>r.d===i).sort(byT).map(r=>{const n=is.filter(x=>x.r===r).length;return`<button class="rd" data-go="round-${r.id}"><span class="tm">${r.t.split('-')[0]}<small>รอบ${SLOT[r.s]}</small></span><span><b>${esc(r.team)}</b><span class="mut">${kind(r).slice(3)}${r.show?'':' · '+r.set.length+' เพลง'}</span></span><span class="pill ${n?'':'ok'}">${n?`ต้องเช็ก ${n} จุด`:'พร้อม'}</span></button>`}).join('')||'<p class="mut">ยังไม่มีรอบในวันนี้</p>'}${addRound(d,i)}</div></section>`).join('')}
`},
round(id){const r=R(id);if(!r)return V.home();if(ro!==id){ro=id;rt=r.show?'crew':'songs'}const is=issues().filter(i=>i.r===r),E=can.round(id);
const ln=(k,l)=>`<button class="ro" data-role="${k}" data-r="${id}" ${E?'':'disabled'}><span>${l}</span><span>${r[k]?k in CREW||BAND.includes(k)?r[k].split('/').map(x=>{const[n,m]=x.trim().split('#');return`<span class="mic">${esc(n)}${m?`<b>ไมค์ ${esc(m)}</b>`:''}</span>`}).join(''):esc(r[k]):'<span class="bad">ยังไม่ระบุ</span>'}</span></button>`;
const T={songs:()=>`${SEC.map(c=>{const a=r.set.map((s,i)=>[s,i]).filter(x=>x[0].sec===c);return a.length?`<section><h2>${c}</h2><div class="card">${a.map(([s,i])=>fold(`<span class="sg"><i><small>คีย์</small>${esc(s.key||'–')}</i><span><b>${esc(s.t)}</b>${s.bpm?`<span class="mut">ความเร็ว ${esc(s.bpm)} BPM</span>`:''}</span></span>`,`${s.flow?'<p class="mut">ลำดับท่อน (V ท่อนร้อง, Pre ก่อนฮุก, C ท่อนฮุก, B บริดจ์)</p>':''}${flow(s.flow)}${s.who?`<p>นำโดย ${esc(s.who)}</p>`:''}${s.note?`<p>${esc(s.note)}</p>`:''}<div class="lk">${refs(s.media.filter(httpOK),s.t)}${httpOK(s.chord)?`<a href="${esc(s.chord)}" target="_blank" rel="noopener">คอร์ดและเนื้อ</a>`:''}${E?`<button class="txt" data-act="edit" data-r="${id}" data-i="${i}">แก้ไข</button>`:''}${E&&r.set.slice(0,i).some(x=>x.sec===c)?`<button class="txt" data-act="up" data-r="${id}" data-i="${i}">เลื่อนขึ้น</button>`:''}${E&&r.set.slice(i+1).some(x=>x.sec===c)?`<button class="txt" data-act="down" data-r="${id}" data-i="${i}">เลื่อนลง</button>`:''}</div>`).replace('class="bd"','class="bd in2"')).join('')}</div></section>`:''}).join('')||'<section><div class="card"><p class="mut">ยังไม่มีเพลงในรอบนี้</p></div></section>'}${E?`<p><button data-act="add" data-r="${id}">${PL}เพิ่มเพลง</button></p>`:''}`,
team:()=>`<section>${E?'<p class="mut">กดที่บรรทัดเพื่อแก้ไข</p>':''}<div class="card">${Object.keys(ROLE).map(k=>ln(k,ROLE[k])).join('')}</div></section>`,
crew:()=>`<section><h2>เวลา</h2><div class="card"><div class="ro"><span>เช็กเสียง</span><span>${tr(r.sc)}</span></div><div class="ro"><span>เวลารอบ</span><span>${tr(r.t)}</span></div>${S.ev.filter(e=>e.r===id).map(e=>`<div class="ro"><span>${e.k==='m'||e.n&&!/^ซ้อม(บนเวที)?$/.test(e.n)?esc(e.n):'ซ้อม'} ${sd(e.d)}</span><span>${tr(e.t||'ไม่ระบุเวลา')}${evMore(e)}</span></div>`).join('')}</div></section><section><h2>ทีมเสียงและประสานงาน</h2><div class="card">${Object.keys(CREW).filter(k=>!LK.includes(k)).map(k=>ln(k,CREW[k])).join('')}</div></section>${DAYS[r.d]?`<section><h2>ทีมที่ดูแลทั้งช่วง${SLOT[r.s]}</h2><div class="card">${litRows(r.d,r.s)}</div></section>`:''}`,
eval:()=>`<section><h2>จุดดี</h2><div class="card"><p style="white-space:pre-line">${r.good?esc(r.good):'<span class="mut">ยังไม่มี</span>'}</p></div></section><section><h2>จุดที่พัฒนา</h2><div class="card"><p style="white-space:pre-line">${r.dev?esc(r.dev):'<span class="mut">ยังไม่มี</span>'}</p></div></section>${E?`<p><button data-act="eval" data-r="${id}">เขียนประเมิน</button></p>`:''}`};
return`<div class="hero"><a class="back" href="#home">ทุกรอบ</a><h1>${esc(r.team)}</h1><p>${kind(r)} · ${when(r)} เวลา ${tr(r.t)} น.</p>${r.theme&&r.theme!=='ระดมพล'?`<p>${esc(r.theme)}</p>`:''}<div class="ha">${r.set.length?`<button class="pri" data-act="live" data-r="${id}">เปิดโหมดขึ้นเวที</button>`:''}${E?`<button class="gh" data-act="round" data-r="${id}">แก้ไขรอบ</button>`:''}</div></div>${is.length?fold(`<span><b class="bad">ต้องเช็ก ${is.length} จุด</b> <span class="mut">กดเพื่อดู</span></span>`,issHTML(is,1),'box'):''}<div class="tabs">${(r.show?[['crew','เวลา'],['eval','ประเมิน']]:[['songs','เพลง'],['team','ทีม'],['crew','เวลา'],['eval','ประเมิน']]).map(([k,l])=>`<button data-rt="${k}" aria-pressed="${k===rt}">${l}</button>`).join('')}</div>${T[rt]()}${r.by&&r.at?`<p class="mut by">แก้ล่าสุดโดย ${esc(r.by)} ${sd(iso(new Date(r.at)))} ${new Date(r.at).toTimeString().slice(0,5)} น.</p>`:''}`},
songs(){return`<div class="head"><div><h1>คลังเพลง</h1><p class="mut">ทั้งหมด ${all().length} เพลง</p></div>${can.some()?'<button class="pri" data-act="song">'+PL+'เพิ่มเพลง</button>':''}</div><div class="fil"><input id="q" type="search" placeholder="ค้นชื่อเพลง ไทยหรืออังกฤษ" aria-label="ค้นเพลง" value="${esc(q)}"><select id="cat" aria-label="หมวด"><option value="">ทุกหมวด</option>${['ชื่นชม','นมัสการ','ตอบสนอง'].map(c=>`<option ${c===cat?'selected':''}>${c}</option>`).join('')}</select></div><div class="sl card" id="sl">${songList()}</div>`},
stage(){const m={},WD=['อา.','จ.','อ.','พ.','พฤ.','ศ.','ส.'];
S.ev.forEach(e=>(m[e.d]??=[]).push({t:e.t,s:e.k==='s',h:evName(e),ex:evMore(e),a:`data-act="ev" data-i="${e.id}" ${can.ev(e)?'':'disabled'}`}));S.rounds.forEach(r=>DAYS[r.d]&&(m[DAYS[r.d][0]]??=[]).push({t:r.t,h:'รอบจริง '+r.team,x:1,a:`data-go="round-${r.id}"`}));const cd=k=>DAYS.some(d=>d[0]===k);
const[y,mo]=mon.split('-').map(Number),first=new Date(y,mo-1,1).getDay(),last=new Date(y,mo,0).getDate(),key=d=>mon+'-'+String(d).padStart(2,'0');
let g='<span></span>'.repeat(first);for(let d=1;d<=last;d++){const k=key(d),a=m[k]||[],camp=cd(k);g+=`<button data-day="${k}" class="${camp?'camp':a.length?'has':''}" aria-pressed="${k===sel}" aria-label="${d} ${MN[mo-1]} ${camp?'วันค่าย ':''}${a.length?a.length+' รายการ':'ว่าง'}">${d}<i>${a.some(e=>e.s)?'<u class="st"></u>':''}${a.some(e=>!e.s&&!e.x)?'<u></u>':''}</i></button>`}
const ks=sel?[sel]:Object.keys(m).filter(k=>k.startsWith(mon)).sort();
return`<div class="head"><div><h1>ตารางนัดหมาย</h1><p>ซ้อม ประชุม และรอบของค่าย</p></div>${can.some()?'<button class="pri" data-act="ev">'+PL+'เพิ่มนัด</button>':''}</div><div class="card cal"><div class="mh"><button data-mon="-1" aria-label="เดือนก่อน"></button><h2>${MN[mo-1]} ${y}</h2><button data-mon="1" aria-label="เดือนถัดไป"></button></div><div class="cg">${WD.map(w=>`<b>${w}</b>`).join('')}${g}</div><p class="lg"><span><u class="st"></u>ใช้เวที</span><span><u></u>ประชุมหรือซ้อมที่อื่น</span><span><u class="cp"></u>วันค่าย</span></p></div>
<section><div class="row"><h2>${sel?'วันที่เลือก':'ทั้งเดือน'}</h2>${sel?'<button class="txt" data-day="">ดูทั้งเดือน</button>':''}</div><div class="card">${ks.map(k=>{const d=+k.slice(8);return`<div class="dy"><div class="tm ${cd(k)?'cp':''}"><small>${WD[new Date(y,mo-1,d).getDay()]}</small>${d}</div><div>${(m[k]||[]).sort((a,b)=>mins((a.t||'0:0').split('-')[0])-mins((b.t||'0:0').split('-')[0])).map(e=>`<button class="ev" ${e.a}><span>${tr(e.t||'ไม่ระบุเวลา')}</span><span>${e.x?'<b>':''}${esc(e.h)}${e.x?'</b>':''}</span></button>${e.ex||''}`).join('')||'<p class="mut">ว่าง ยังไม่มีนัดหมาย</p>'}</div></div>`}).join('')||'<p class="mut">เดือนนี้ยังไม่มีนัดหมาย</p>'}</div></section>`},
team(){return`<div class="head"><div><h1>ทีมงาน</h1><p>ใครดูแลอะไร วันไหน</p></div>${can.some()?'<button class="pri" data-act="person">'+PL+'เพิ่มคน</button>':''}</div><div class="tabs">${[['','ภาพรวมทุกทีม'],['1','ดูรายคน']].map(([k,l])=>`<button data-act="tv" data-v="${k}" aria-pressed="${k===tv}">${l}</button>`).join('')}</div>${tv?onePerson():roster()}`},
budget(){const f=n=>n.toLocaleString('th-TH'),T=S.bud.reduce((a,b)=>a+b.p*b.q,0),A=S.bud.reduce((a,b)=>a+(+b.a||0),0);return`<div class="head"><div><h1>งบประมาณ</h1><p>${A?`${A>T?'เกินงบ':'เหลือ'} ${f(Math.abs(T-A))} จาก ${f(T)} บาท`:`ตั้งไว้ ${f(T)} บาท`}</p></div>${can.admin()?'<button class="pri" data-act="item">'+PL+'เพิ่มรายการ</button>':''}</div><div class="card"><table><thead><tr><th>รายการ</th><th class="n">จำนวน</th><th class="n">งบ</th><th class="n" style="width:28%">จ่ายจริง</th></tr></thead><tbody>${S.bud.map((b,i)=>`<tr><td>${esc(b.n)}${can.admin()?`<br><button class="txt" data-act="item" data-i="${i}" aria-label="แก้ไข ${esc(b.n)}">แก้ไข</button>`:''}</td><td class="n">${b.q} ${esc(b.u)}</td><td class="n">${f(b.p*b.q)}</td><td><input class="n" id="a${i}" data-bud="${i}" type="number" min="0" inputmode="decimal" aria-label="จ่ายจริง ${esc(b.n)}" value="${esc(b.a)}" ${can.admin()?'':'disabled'}></td></tr>`).join('')||'<tr><td colspan="4">ยังไม่มีรายการ</td></tr>'}</tbody></table></div>`}};
// ---------- ภาพรวมทีมงานแยกตามทีมและตำแหน่ง
const TEAMS=[['Worship Team',{coord:'Coordinator'}],['Microphone',{mic:'ผู้ดูแลไมค์'}],['Sound',{mixer:'Mixer',sound:'Monitor'}],['Lighting',{board:'Stage',hall:'Hall'}]];
let tv='';
const lab=k=>CREW[k]||ROLE[k],shown1=v=>v.split('/').map(x=>{const[n,m]=x.trim().split('#');return`<span class="mic">${esc(n)}${m?`<b>ไมค์ ${esc(m)}</b>`:''}</span>`}).join('');
const litRows=(d,s,need=1)=>LK.map(k=>{const v=lit(d,s,k);return`<button class="ro" data-act="light" data-d="${d}" data-s="${s}" data-k="${k}" ${can.admin()?'':'disabled'}><span>${CREW[k]}</span><span>${v?shown1(v):need?'<span class="bad">ยังไม่ระบุ</span>':'<span class="mut">–</span>'}</span></button>`}).join('');
function roster(){const by=new Map,at=(d,s)=>S.rounds.filter(r=>r.d===d&&r.s===s).sort(byT);let need=0,done=0;
const add=(k,v,t,r)=>{for(const n of new Set(names(v)))if(n!=='ไม่มี'){const a=S.people.filter(p=>p.n===n),p=a.find(p=>p.g===CG[k])||r&&a.find(p=>duty(p,r).includes(k))||a.find(p=>GROUPS.includes(p.g))||a[0],id=p?.id||'?'+n,o=by.get(id)||{n,id:p?.id,k:{},c:0};(o.k[k]??=[]).push(t);o.c++;by.set(id,o)}};
const cell=(v,on,a,t,sub='')=>`<button ${a} ${on?'':'disabled'} aria-label="${esc(t+' '+(v?clean(v):'ยังไม่ระบุ'))}">${sub?`<small>${esc(sub)}</small>`:''}${v?shown1(v):'<span class="bad">ยังไม่ระบุ</span>'}</button>`;
const row=(d,k,l)=>`<tr><th scope="row">${l}</th>${[0,1,2].map(s=>{const a=at(d,s),w=slotName(d,s);
 if(LK.includes(k)){const v=lit(d,s,k);if(v||a.length){need++;if(v)done++}add(k,v,w);const b=`data-act="light" data-d="${d}" data-s="${s}" data-k="${k}"`;return`<td>${v||a.length?cell(v,can.admin(),b,CREW[k]+' '+w):`<button ${b} ${can.admin()?'':'disabled'} aria-label="${CREW[k]} ${w} ไม่มีรอบ"><span class="mut">–</span></button>`}</td>`}
 return`<td>${a.map(r=>{need++;if(r[k])done++;add(k,r[k],r.team,r);return cell(r[k],can.round(r.id),`data-role="${k}" data-r="${r.id}"`,CREW[k]+' '+r.team,a.length>1?r.team:'')}).join('')||'<span class="mut">–</span>'}</td>`}).join('')}</tr>`;
const body=DAYS.map((x,d)=>{const n0=need,d0=done,rows=TEAMS.map(([t,ks])=>`<tbody><tr class="tg"><th colspan="4" scope="rowgroup">${t}</th></tr>${Object.entries(ks).map(([k,l])=>row(d,k,l)).join('')}</tbody>`).join(''),n=need-n0,ok=done-d0;
 return`<section><h2>${x[1]}</h2><div class="card"><table class="mx"><thead><tr><th scope="col">${n?`<span class="pill ${ok<n?'':'ok'}">${ok<n?'ยังขาด '+(n-ok):'ครบแล้ว'}</span>`:''}</th>${[0,1,2].map(s=>`<th scope="col"><b>${SLOT[s]}</b><small>${at(d,s).map(r=>esc(r.team)).join('<br>')||'ไม่มีรอบ'}</small></th>`).join('')}</tr></thead>${rows}</table></div></section>`}).join('');
return`${need?`<p class="mut ty">จัดแล้ว ${done} จาก ${need} ตำแหน่ง</p>`:''}${body}<section class="fu"><h2>สรุปรายคน</h2><div class="card sm">${[...by.values()].sort((a,b)=>b.c-a.c||a.n.localeCompare(b.n,'th')).map(o=>`<button class="rd nt" ${o.id?`data-act="who" data-i="${o.id}"`:'disabled'}><span><b>${esc(o.n)}</b>${Object.entries(o.k).map(([k,a])=>`<span class="mut">${CREW[k]}: ${esc(a.join(', '))}</span>`).join('')}</span><span class="pill info">${o.c} งาน</span></button>`).join('')||'<p class="mut">ยังไม่มีใครถูกจัดลงตำแหน่ง</p>'}</div></section>`}
function onePerson(){const w=P(who)||S.people[0];if(!w)return'<div class="card"><p class="mut">ยังไม่มีรายชื่อ</p></div>';who=w.id;
const D=DAYS.map((d,i)=>[d[1],S.rounds.filter(r=>r.d===i).sort(byT).map(r=>[r,duty(w,r)]).filter(x=>x[1].length)]),n=D.reduce((a,d)=>a+d[1].length,0),L=litBy(w);
return`<label for="who">เลือกชื่อ</label><select id="who">${pplOpts(who)}</select><div class="card pf wh"><span class="av">${face(w.n)}</span><div><b>${esc(w.n)}</b><span class="mut">${esc(gl(w.g))}</span><span class="pill ${n||L.length?'info':'no'}">${[n&&n+' รอบ',L.length&&L.length+' ช่วง'].filter(Boolean).join(' และ ')||'ยังไม่มีงาน'}</span></div>${can.admin()?`<button class="txt" data-act="person" data-i="${who}">แก้ไข</button>`:''}</div>${n||L.length?D.map(([d,a],i)=>`<section><h2>${d}</h2><div class="card">${L.filter(x=>x[0]===i).map(([,s,k])=>`<div class="rd du"><span class="tm sl1">${SLOT[s]}</span><span><b>${k.map(lab).join(', ')}</b><span class="mut">ดูแลทั้งช่วง${SLOT[s]}</span></span></div>`).join('')+a.map(([r,k])=>`<button class="rd du" data-go="round-${r.id}"><span class="tm">${r.sc.split('-')[0]}<small>มาถึง</small></span><span><b>${esc(r.team)}</b><span class="mut">${k.map(lab).join(', ')}<br>รอบ${SLOT[r.s]} เริ่ม ${r.t.split('-')[0]} น.</span></span></button>`).join('')||'<p class="mut">ไม่มีงานวันนี้</p>'}</div></section>`).join(''):''}`}
function songList(){const a=[...all()].sort((a,b)=>(b.i>1e6)-(a.i>1e6)||(a.i>1e6?b.i-a.i:a.i-b.i)).filter(p=>(!cat||p.c===cat)&&p.n.toLowerCase().includes(q.toLowerCase()));return a.map(p=>{const u=S.rounds.filter(r=>r.set.some(s=>pool(s)?.n===p.n)).map(r=>r.team);return`<div><span><b>${esc(p.n)}</b><span class="mut">${p.c}${u.length?' · ใช้ใน '+esc(u.join(', ')):''}</span><span class="lk">${refs(urls(p.m),p.n)}${httpOK(p.u)?`<a href="${esc(p.u)}" target="_blank" rel="noopener">คอร์ดและเนื้อ</a>`:''}${can.admin()?`<button class="txt" data-act="song" data-i="${all().indexOf(p)}" aria-label="แก้ไข ${esc(p.n)}">แก้ไข</button>`:''}</span></span>${team().length?`<button data-act="use" data-i="${all().indexOf(p)}">${PL}ใส่ในรอบ</button>`:''}</div>`}).join('')||`<p class="mut">${!all().length?'ยังไม่มีเพลงในคลัง':'ไม่พบเพลงนี้ ลองคำที่สั้นลง'+(can.some()?' หรือเพิ่มเข้าคลัง':'')}</p>${q&&can.some()?`<button class="txt" data-act="song" data-n="1">${PL}เพิ่ม “${esc(q)}”</button>`:''}`}
const NAV=[['home','รอบ'],['songs','เพลง'],['stage','ตาราง'],['team','ทีมงาน'],['budget','งบ'],['account','บัญชี']];
let shown='';
// ตัวอักษรแรกของชื่อ วางกึ่งกลางตามรูปตัวอักษรจริง ไม่ใช่ตามกล่องฟอนต์
const AF="700 42px Arial,Arimo,Thonburi,'Noto Sans Thai Looped',sans-serif",AC=document.createElement('canvas').getContext('2d');
function face(n){const c=(n.match(/[^\s\p{P}เแโใไ]/u)||[''])[0].toUpperCase();AC.font=AF;const m=AC.measureText(c);
return`<svg viewBox="0 0 100 100" aria-hidden="true"><text x="${(50-(m.actualBoundingBoxRight-m.actualBoundingBoxLeft)/2).toFixed(2)}" y="${(50+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2).toFixed(2)}" fill="currentColor" style="font:${AF}">${esc(c)}</text></svg>`}
// รูปโปรไฟล์ Google วางทับตัวอักษร ถ้าโหลดไม่ได้จะเห็นตัวอักษรแทน
const myName=()=>me?.name||user?.name||user?.email||'';
const pic=()=>face(myName())+(/^https:/.test(user?.photo||'')?`<img src="${esc(user.photo)}" alt="" referrerpolicy="no-referrer">`:'');
document.addEventListener('error',e=>{if(e.target.matches?.('#me img,.av img'))e.target.remove()},true);
// เมนูที่รูปโปรไฟล์
function menu(on){const m=$('#mm');m.hidden=!on;$('#me').setAttribute('aria-expanded',!!on);if(on)m.innerHTML=`<p><b>${esc(myName())}</b><span class="mut">${esc(user.email)}</span></p>${S.camp?'<button data-go="account">จัดการบัญชี</button>'+(can.admin()?'<button data-go="users">จัดการผู้ใช้</button>':''):''}<button class="red" data-gate="logout">ออกจากระบบ</button>`}
// ที่อยู่เว็บ: #ชื่อค่าย/หน้า เช่น #bc2027/stage  หน้าแรกของค่ายคือ #bc2027
const plainName=n=>String(n||'').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,'-').replace(/^-+|-+$/g,'');
const isPage=x=>x.startsWith('round-')||Object.hasOwn(V,x)&&!['round','setup'].includes(x);
const base1=c=>{const n=plainName(c.name);return!n?'camp':isPage(n)?'camp-'+n:n};
// ชื่อซ้ำกัน ค่ายที่สร้างทีหลังได้เลขต่อท้าย เช่น bc2027-2
function slug(id){const all=raw.camps||[],c=all.find(x=>x.id===id);if(!c)return'';const b=base1(c),n=all.filter(x=>base1(x)===b).sort((x,y)=>(x.i||0)-(y.i||0)).indexOf(c);return n?b+'-'+(n+1):b}
const dec=x=>{try{x=decodeURIComponent(x)}catch{}return x.normalize('NFC')};
function part(x){x=dec(x).replace(/\/+$/,'');const i=x.indexOf('/'),a=i<0?x:x.slice(0,i),b=i<0?'':x.slice(i+1);
if(i<0&&(!a||isPage(a)))return{page:a};const k=a.toLowerCase(),cs=raw.camps||[];return{camp:cs.find(c=>slug(c.id)===k)?.id,page:isPage(b)?b:'home'}}
// ปุ่มในเว็บใช้ #หน้า แล้ว draw() เปลี่ยนเป็นที่อยู่เต็มให้ ตัวอย่าง (mockup) ไม่มี DB.root จึงใช้ # ตลอด
function route(){const h=part(location.hash.slice(1)),p=DB.root?part(location.pathname.slice(DB.root.length)):{};return{camp:h.camp||p.camp,page:h.page||p.page||'home'}}
const link=k=>slug(cid)+(k==='home'?'':'/'+k);
const show1=k=>{const u=(DB.root||'#')+link(k);if(dec(DB.root?location.pathname+location.hash:location.hash)!==u)history.replaceState(null,'',u)};
function draw(){const at=route(),h=at.page,rd=h.startsWith('round-');document.body.dataset.st=st;const M=$('#me');M.innerHTML=user?`<i>${pic()}</i>`:'เข้าสู่ระบบ';M.classList.toggle('in0',!user);user?M.setAttribute('aria-label','บัญชี '+myName()):M.removeAttribute('aria-label');menu(false);S.camp&&/^(account|users)$/.test(h)?M.setAttribute('aria-current','page'):M.removeAttribute('aria-current');
if(st!=='in'){$('#nav').innerHTML='';$('#app').innerHTML=GATE[st]();shown='';return}
if(!S.camp){$('#nav').innerHTML='';$('#app').innerHTML=V.setup();shown='';return}
if(!loaded()){$('#app').innerHTML=GATE.load();shown='';return}
if(!at.camp||at.camp===cid)show1(h);
const key=h+rt,open=shown===key?[...document.querySelectorAll('#app details')].map(e=>e.open):[];
$('#nav').innerHTML=NAV.map(([k,l])=>`<a href="#${k}" ${k===(rd||h==='camps'?'home':h==='users'?'account':h)?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[k]}"/></svg>${l}</a>`).join('');
$('#app').innerHTML=rd?V.round(h.slice(6)):V[h]();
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
const put=(r,p,sec)=>{r.set.push({sec,t:p.n,key:p.k||'',bpm:p.b||'',flow:'',who:'',note:'',media:urls(p.m),chord:p.u});r.set.sort((a,b)=>SEC.indexOf(a.sec)-SEC.indexOf(b.sec));save('เพิ่มเพลงในรอบ '+r.team+' แล้ว')};
const team=()=>S.rounds.filter(r=>!r.show&&can.round(r.id)).map(r=>[r.id,r.team]);
function live(r,i){const s=r.set[i],n=r.set[i+1],d=$('#live');d.innerHTML=`<p>${esc(r.team)} · ${s.sec} · เพลง ${i+1} จาก ${r.set.length}</p><h2>${esc(s.t)}</h2><div class="big"><div><small>คีย์</small>${esc(s.key||'–')}</div><div><small>ความเร็ว (BPM)</small>${esc(s.bpm||'–')}</div></div>${flow(s.flow)}<p>${n?'ต่อไป: '+esc(n.t)+(n.key?' (คีย์ '+esc(n.key)+')':''):'เพลงสุดท้าย'}</p><div class="row"><button id="lx">ออก</button><span><button id="lp" ${i?'':'disabled'}>ก่อนหน้า</button> <button id="ln" ${n?'':'disabled'}>ถัดไป</button></span></div>`;$('#lx').onclick=()=>d.close();$('#lp').onclick=()=>live(r,i-1);$('#ln').onclick=()=>live(r,i+1);d.onkeydown=e=>{if(e.key==='ArrowRight'&&n)live(r,i+1);if(e.key==='ArrowLeft'&&i)live(r,i-1)};if(!d.open)d.showModal()}
function roundForm(r,v,err,day='0'){const e=r||{},[a,b]=(e.sc||'').split('-'),[c,d]=(e.t||'').split('-');
v=v||{team:e.team||'',kind:kind(e),d:String(e.d??day),a:a||'',b:b||'',c:c||'',e:d||'',theme:e.theme||''};
form(r?'แก้ไขรอบ':'เพิ่มรอบ',[['team','ชื่อทีม',v.team],['kind','ประเภท',v.kind,opts(['รอบนมัสการ','รอบระดมพล'])],['d','วัน',v.d,DAYS.map((x,i)=>[String(i),x[1]])],['a','เช็กเสียง เริ่ม',v.a,'time'],['b','เช็กเสียง ถึง',v.b,'time'],['c','เริ่มรอบ',v.c,'time'],['e','จบรอบ',v.e,'time'],['theme','หัวข้อ (ไม่บังคับ)',v.theme]],o=>{
const bad=!o.team?'ใส่ชื่อทีมก่อน':o.b<=o.a?'เวลาเช็กเสียงต้องจบหลังเวลาเริ่ม':o.e<=o.c?'เวลาจบรอบต้องอยู่หลังเวลาเริ่มรอบ':o.c<o.b?'เวลาเริ่มรอบต้องอยู่หลังเช็กเสียง':'';if(bad)return roundForm(r,o,bad);
const x=r||{id:nid(),set:[]},sc=o.a+'-'+o.b;if(r&&r.sc!==sc)delete x.formSc;Object.assign(x,{team:o.team,g:o.kind==='รอบระดมพล'?1:0,show:o.kind==='รอบระดมพล'&&x.show?1:0,d:+o.d,s:o.c<'12:00'?0:o.c<'17:00'?1:2,sc,t:o.c+'-'+o.e,theme:o.theme});if(!r)S.rounds.push(x);ro='';
const hit=issues().some(i=>i.k==='เวลาชน'&&i.go?.startsWith('round-')&&(i.r===x||i.x.includes(x.team)));save(hit?'บันทึกแล้ว แต่เวลาชนกับรอบอื่น':r?'บันทึกแล้ว':'เพิ่มรอบแล้ว');location.hash='round-'+x.id},
r&&can.admin()&&(()=>form('ลบรอบ '+r.team+'?',[],()=>{S.rounds=S.rounds.filter(x=>x!==r);S.ev=S.ev.filter(x=>x.r!==r.id);save('ลบรอบแล้ว');location.hash='home'},null,'เพลง ทีม และนัดซ้อมของรอบนี้จะถูกลบด้วย','ลบรอบ')),err)}
function songForm(x,v,err){const e=x||{};v=v||{n:e.n||'',c:e.c||'ชื่นชม',k:e.k||'',b:e.b||'',m:e.m||'',u:e.u||''};
form(x?'แก้ไขเพลง':'เพิ่มเพลงในคลัง',[['n','ชื่อเพลง',v.n],['c','หมวด',v.c,opts(['ชื่นชม','นมัสการ','ตอบสนอง'])],['k','คีย์ (ไม่บังคับ)',v.k],['b','ความเร็ว BPM (ไม่บังคับ)',v.b,'number'],['m','Media Reference (ไม่บังคับ) ใส่ได้หลายลิงก์ บรรทัดละ 1 ลิงก์',v.m,'area'],['u','ลิงก์คอร์ดและเนื้อ (ไม่บังคับ)',v.u]],o=>{
const lc=t=>sq(t).toLowerCase(),bad=!o.n?'ใส่ชื่อเพลงก่อน':(!x||lc(x.n)!==lc(o.n)||x.c!==o.c)&&all().some(p=>p!==x&&p.c===o.c&&lc(p.n)===lc(o.n))?'มีเพลงนี้ในหมวด'+o.c+'แล้ว':[...o.m.split(/\s+/),o.u].some(l=>l&&!httpOK(l))?'ลิงก์ต้องขึ้นต้นด้วย https://':'';if(bad)return songForm(x,o,bad);
const was=urls(x?.m),now=urls(o.m);o.m=now.join('\n');
if(x){for(const r of S.rounds)for(const t of r.set)if(pool(t)===x){if(!same(was,now))t.media=[...new Set([...now,...t.media.filter(u=>!was.includes(u))])];if(o.n!==x.n||!o.u)t.t=o.n;t.chord=o.u}Object.assign(x,o)}else{S.songs.push({id:nid(),...o});q='';cat=''}save(x?'บันทึกแล้ว':'เพิ่มเพลงในคลังแล้ว')},
x&&(()=>form('ลบเพลง '+x.n+'?',[],()=>{S.songs=S.songs.filter(p=>p!==x);save('ลบเพลงแล้ว')},null,'เพลงจะหายจากคลัง แต่รอบที่ใส่เพลงนี้ไว้แล้วจะยังอยู่','ลบเพลง')),err)}
function move(d,by){const s=R(d.r).set,i=+d.i;let j=i+by;while(s[j]&&s[j].sec!==s[i].sec)j+=by;if(!s[j])return;[s[j],s[i]]=[s[i],s[j]];document.querySelectorAll('#app details').forEach(e=>e.open=false);save();const b=$(`[data-act="edit"][data-i="${j}"]`);b.closest('details').open=true;(b.parentNode.querySelector(`[data-act="${d.act}"]`)||b).focus()}
const KIND=[['s','ใช้เวที'],['p','ซ้อมที่อื่น'],['m','ประชุมหรืองานอื่น']],plain=n=>!n||/^ซ้อม(บนเวที)?$/.test(n);
// ลิงก์ประชุมและรายละเอียดของนัดหมาย ทุกคนในทีมเห็น
const evMore=e=>e.note||httpOK(e.u)?`<div class="ex">${e.note?`<p>${esc(e.note)}</p>`:''}${httpOK(e.u)?`<a href="${esc(e.u)}" target="_blank" rel="noopener">${/^https?:\/\/([\w-]+\.)*(zoom\.us|meet\.google\.com|teams\.(microsoft|live)\.com|webex\.com)([\/:?]|$)/i.test(e.u)?'เข้าประชุมออนไลน์':'เปิดลิงก์'}</a>`:''}</div>`:'';
const evName=e=>{const t=R(e.r)?.team;return t&&plain(e.n)?(e.k==='s'?'ซ้อมบนเวที ':e.k==='p'?'ซ้อม ':'')+t:(e.n||'ซ้อม')+(t?' · '+t:'')+(e.k==='s'?' (ใช้เวที)':'')};
function evForm(x,v,err){const e=x||{},[a,b]=(e.t||'').split('-');v=v||{k:e.k||'s',r:x?e.r||'':team()[0]?.[0]||'',n:plain(e.n)?'':e.n,d:e.d||sel||mon+'-01',a:x?a||'':'17:00',b:x?b||'':'18:30',u:e.u||'',note:e.note||''};
form(x?'แก้ไขนัดหมาย':'เพิ่มนัดหมาย',[['k','ประเภท',v.k,KIND],['r','ทีม',v.r,[...(can.admin()?[['','ไม่ระบุทีม']]:[]),...S.rounds.filter(r=>can.round(r.id)).map(r=>[r.id,r.team])]],['n','ชื่องานและสถานที่ (ถ้าไม่ใช่การซ้อม)',v.n],['d','วันที่',v.d,'date'],['a','เริ่ม (ไม่บังคับ)',v.a,'time?'],['b','ถึง (ไม่บังคับ)',v.b,'time?'],['u','ลิงก์ประชุมหรือแผนที่ (ไม่บังคับ)',v.u],['note','รายละเอียด (ไม่บังคับ)',v.note,'area']],o=>{
if(o.u&&!/^[a-z][a-z\d+.-]*:/i.test(o.u))o.u='https://'+o.u;const okU=!o.u||/^https?:\/\/[^\s\/]+\.[^\s\/]+(\/\S*)?$/.test(o.u);
const t=o.a+(o.b?'-'+o.b:'');let bad=!o.r&&!o.n?'เลือกทีมหรือใส่ชื่องานก่อน':o.k==='m'&&!o.n?'ใส่ชื่องานก่อน':o.k==='s'&&(!o.a||!o.b)?'จองเวทีต้องใส่เวลาเริ่มและจบ':o.b&&!o.a?'ใส่เวลาเริ่มก่อน':o.b&&o.b<=o.a?'เวลาจบต้องอยู่หลังเวลาเริ่ม':!okU?'ลิงก์ไม่ถูกต้อง ลองคัดลอกมาวางใหม่':'';
if(!bad&&o.k==='s'){const c=S.ev.find(y=>y!==x&&y.k==='s'&&y.d===o.d&&over(y.t,t)),g=S.rounds.find(r=>DAYS[r.d]?.[0]===o.d&&(over(r.sc,t)||over(r.t,t)));bad=c?`เวทีไม่ว่าง ${c.t} (${evName(c)})`:g?`เวทีไม่ว่าง ทีม ${g.team} เช็กเสียง ${g.sc} และขึ้นรอบ ${g.t}`:''}
if(bad)return evForm(x,o,bad);
const y=x||{id:nid()};if(y.t!==t||y.d!==o.d)delete y.f;Object.assign(y,{k:o.k,r:o.r||undefined,n:o.n||(o.k==='s'?'ซ้อมบนเวที':'ซ้อม'),d:o.d,t,u:o.u,note:o.note});if(!x)S.ev.push(y);mon=o.d.slice(0,7);if(sel||!x)sel=o.d;save(x?'บันทึกแล้ว':'เพิ่มนัดหมายแล้ว')},
x&&(()=>form('ลบนัดหมายนี้?',[],()=>{S.ev=S.ev.filter(y=>y!==x);save('ลบนัดหมายแล้ว')},null,`${evName(x)} วันที่ ${sd(x.d)} ${x.t}`,'ลบนัดหมาย')),err)}
function itemForm(x,v,err){const e=x||{};v=v||{n:e.n||'',p:e.p??'',q:e.q??1,u:e.u||'ชิ้น'};
form(x?'แก้ไขรายการ':'เพิ่มรายการ',[['n','รายการ',v.n],['p','ราคาต่อหน่วย (บาท)',v.p,'number'],['q','จำนวน',v.q,'number'],['u','หน่วย',v.u]],o=>{const bad=!o.n?'ใส่ชื่อรายการก่อน':!(+o.q>0)?'จำนวนต้องมากกว่า 0':'';if(bad)return itemForm(x,o,bad);
const y=x||{id:nid(),a:''};Object.assign(y,{n:o.n,p:+o.p||0,q:+o.q,u:o.u});if(!x)S.bud.push(y);save(x?'บันทึกแล้ว':'เพิ่มแล้ว')},
x&&(()=>form('ลบ '+x.n+'?',[],()=>{S.bud=S.bud.filter(y=>y!==x);save('ลบรายการแล้ว')},null,x.a?`ยอดจ่ายจริง ${x.a} บาทของรายการนี้จะหายไปด้วย`:'รายการนี้จะหายจากงบ','ลบรายการ')),err)}
const campWhen=(c=S.camp)=>{const a=dt(c.from),b=dt(c.to),y=b.getFullYear();return c.from===c.to?`${a.getDate()} ${MN[a.getMonth()]} ${y}`:c.from.slice(0,7)===c.to.slice(0,7)?`${a.getDate()}–${b.getDate()} ${MN[b.getMonth()]} ${y}`:`${sd(c.from)}${a.getFullYear()!==y?' '+a.getFullYear():''} – ${sd(c.to)} ${y}`};
function campForm(v,err){v=v||S.camp;form('ตั้งค่าค่าย',[['name','ชื่อค่าย',v.name],['from','วันแรก',v.from,'date'],['to','วันสุดท้าย',v.to,'date'],['place','สถานที่ (ไม่บังคับ)',v.place],['img','ภาพประจำค่าย (ไม่บังคับ)',v.img,'img']],o=>{
const n=o.to<o.from?0:daysOf(o.from,o.to).length,lost=S.rounds.filter(r=>r.d>=n),bad=!o.name?'ใส่ชื่อค่ายก่อน':!n?'วันสุดท้ายต้องไม่อยู่ก่อนวันแรก':n>14?'ค่ายยาวได้ไม่เกิน 14 วัน':lost.length?`มีรอบอยู่ในวันที่จะหายไป: ${lost.map(r=>r.team).join(', ')} ย้ายวันหรือลบรอบก่อน`:'';if(bad)return campForm(o,bad);
Object.assign(S.camp,o);DAYS=daysOf(o.from,o.to);mon=o.from.slice(0,7);sel='';save('บันทึกแล้ว')},()=>dropCamp(),err)}
// ลบทั้งค่าย: ต้องพิมพ์ชื่อค่ายให้ตรงก่อน ลบข้อมูลข้างในให้หมดแล้วจึงลบตัวค่าย ถ้าเน็ตหลุดกลางทางกดลบซ้ำได้
function dropCamp(err){const c=S.camp,id=cid,n=[[S.rounds.length,'รอบ'],[S.ev.length,'นัดหมาย'],[S.people.length,'รายชื่อ'],[S.bud.length,'รายการงบ']].filter(x=>x[0]).map(x=>x.join(' ')).join(', ');
form('ลบค่าย '+c.name+'?',[['n',`${n?`ข้อมูลที่จะหายไป: ${n}<br>`:''}คลังเพลงยังอยู่ ลบแล้วกู้คืนได้จากไฟล์สำรองเท่านั้น<br><b>พิมพ์ชื่อค่ายเพื่อยืนยัน</b>`,'']],async o=>{if(plainName(o.n)!==plainName(c.name)||!o.n)return dropCamp('ชื่อค่ายไม่ตรง');if(!navigator.onLine)return toast('ต้องมีเน็ตก่อนจึงจะลบค่ายได้');
toast('กำลังลบ…');try{const path='camps/'+id,ops=(await Promise.all(COLL.map(async k=>(await DB.list(path+'/'+k)).map(x=>({type:'delete',path:path+'/'+k+'/'+x.id}))))).flat();ops.push({type:'delete',path});
for(let i=0;i<ops.length;i+=400)await DB.commit(ops.slice(i,i+400),me.name);location.hash='camps';toast('ลบค่าย '+c.name+' แล้ว')}catch(e){console.error(e);toast('ลบไม่สำเร็จ ลองอีกครั้ง')}},null,err,'ลบค่าย')}
const groups=()=>[...GROUPS,...S.rounds.filter(r=>!r.show||S.people.some(p=>p.g===r.id)).map(r=>r.id)];
function pplOpts(cur,first){const g=groups(),o=first?[first,...g.filter(x=>x!==first)]:g,h=(l,a)=>a.length?`<optgroup label="${esc(l)}">${a.map(p=>`<option value="${p.id}" ${p.id===cur?'selected':''}>${esc(p.n)}</option>`).join('')}</optgroup>`:'';return o.map(x=>h(gl(x),S.people.filter(p=>p.g===x))).join('')+h('อื่น ๆ',S.people.filter(p=>!g.includes(p.g)))}
function rename(p,n){const sw=v=>v.split('/').map(x=>x.trim()).map(x=>clean(x)===p.n?n+(x.match(/#\s*\d+/)?.[0]||''):x).filter((x,i,a)=>a.findIndex(y=>clean(y)===clean(x))===i).join(' / '),L=litBy(p);
for(const r of S.rounds)for(const k of duty(p,r))r[k]=sw(r[k]);
for(const[d,s,ks]of L)for(const k of ks)setLit(d,s,k,sw(lit(d,s,k)))}
const setLit=(d,s,k,v)=>{const l=S.camp.shift,i=d+'-'+s;S.camp.shift=LIGHT({...l,[i]:{...l[i],[k]:v}})};
function personForm(x,v,err){const gs=groups().filter(g=>can.admin()||can.round(g));v=v||{n:x?.n||'',g:x?.g||gs[0]};if(!gs.includes(v.g))gs.push(v.g);
form(x?'แก้ไขชื่อ':'เพิ่มคน',[['n','ชื่อที่ใช้เรียก',v.n],['g','กลุ่มหรือทีม',v.g,gs.map(g=>[g,gl(g)])]],o=>{const n=clean(o.n),bad=!n?'ใส่ชื่อก่อน':/[\/#]/.test(n)?'ชื่อต้องไม่มีเครื่องหมาย / หรือ #':'';if(bad)return personForm(x,o,bad);
const same=S.people.find(p=>p!==x&&p.n===n&&p.g===o.g);if(same&&!x)return personForm(x,o,'มีชื่อนี้ในกลุ่มนี้แล้ว');
if(same)return form('รวมเป็นคนเดียวกัน?',[],()=>{rename(x,n);S.people=S.people.filter(p=>p!==x);who=same.id;save('รวมชื่อแล้ว')},null,`มี “${n}” ในกลุ่มนี้อยู่แล้ว งานทั้งหมดของ “${x.n}” จะเปลี่ยนเป็นของ “${n}”`,'รวมชื่อ');
if(x){if(n!==x.n)rename(x,n);Object.assign(x,{n,g:o.g})}else{const y={id:nid(),n,g:o.g};S.people.push(y);who=y.id}save(x?'บันทึกแล้ว':'เพิ่มคนแล้ว')},
x&&(()=>{const c=S.rounds.filter(r=>duty(x,r).length).length,ls=litBy(x).length;form('ลบ '+x.n+' จากรายชื่อ?',[],()=>{S.people=S.people.filter(p=>p!==x);save('ลบชื่อแล้ว')},null,c||ls?`ยังมีงานอยู่ ${[c&&c+' รอบ',ls&&ls+' ช่วง'].filter(Boolean).join(' และ ')} ชื่อจะยังอยู่จนกว่าจะแก้ตรงนั้น`:'คนนี้ยังไม่มีงานในรอบไหน','ลบชื่อ')}),err)}
const CG={mixer:'Mixer',sound:'Monitor',mic:'Microphone',board:'Stage Lighting',hall:'Hall Lighting'};
function pick(r,k,l,put=v=>r[k]=v){const d=$('#dlg'),mic=k==='leader'||k==='vocal',own=CG[k]||r.id,fresh=[];let a=(r[k]||'').split('/').map(x=>x.trim()).filter(Boolean).map(x=>({n:x.replace(/#\s*\d+/,'').trim(),m:x.match(/#\s*(\d+)/)?.[1]||''}));
const add=n=>{if(n==='ไม่มี')a=[];else a=a.filter(x=>x.n!=='ไม่มี');if(!a.some(x=>clean(x.n)===clean(n)))a.push({n,m:''})};
const show=f=>{d.innerHTML=`<form class="pk"><h2>${esc(l)} · ${esc(r.team)}</h2><ul>${a.map((x,i)=>`<li><b>${esc(x.n)}</b>${mic&&x.n!=='ไม่มี'?`<label>ไมค์ <input type="number" min="1" inputmode="numeric" data-m="${i}" value="${esc(x.m)}" aria-label="เลขไมค์ ${esc(x.n)}"></label>`:''}<button type="button" class="txt red" data-x="${i}" aria-label="เอา ${esc(x.n)} ออก">เอาออก</button></li>`).join('')||'<li class="mut">ยังไม่ได้เลือกใคร</li>'}</ul><div><label for="pk">เลือกจากรายชื่อ</label><select id="pk"><option value="">กดเพื่อเลือก</option><option value="-">ไม่มีตำแหน่งนี้ใน${LK.includes(k)?'ช่วงนี้':'รอบ'}</option>${pplOpts('',own)}</select></div><div><label for="pn">ชื่อใหม่ที่ยังไม่มีในรายชื่อ</label><div class="pn"><input id="pn" type="text"><button type="button" id="pa">${PL}เพิ่ม</button></div></div><p class="bad" id="pe" role="alert"></p><div class="row"><button type="button" id="no">ยกเลิก</button><button class="pri">บันทึก</button></div></form>`;
d.querySelectorAll('[data-m]').forEach(e=>e.oninput=()=>a[e.dataset.m].m=e.value);d.querySelectorAll('[data-x]').forEach(e=>e.onclick=()=>{a.splice(e.dataset.x,1);show('#pk')});
$('#pk').onchange=e=>{const v=e.target.value;if(v){add(v==='-'?'ไม่มี':P(v).n);show('#pk')}};
const nw=()=>{const n=clean($('#pn').value);if(!n)return true;if(/[\/#]/.test(n)){$('#pe').textContent='ใส่ทีละชื่อ และไม่ใช้เครื่องหมาย / หรือ #';return false}if(!S.people.some(p=>p.n===n)&&!fresh.includes(n))fresh.push(n);add(n);return true};
$('#pa').onclick=()=>{if($('#pn').value.trim()&&nw())show('#pn')};$('#pn').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#pa').click()}};
$('#no').onclick=()=>d.close();d.querySelector('form').onsubmit=e=>{e.preventDefault();if(!nw())return;fresh.filter(n=>a.some(x=>x.n===n)).forEach((n,i)=>S.people.push({id:nid(),n,g:can.admin()?own:r.id}));put(a.map(x=>x.n+(x.m?'#'+x.m:'')).join(' / '));d.close();save('บันทึกแล้ว')};if(f)$(f).focus()};
show();if(!d.open)d.showModal()}
const RN={view:'ดูอย่างเดียว',lead:'ผู้ประสานงาน',admin:'ผู้ดูแล'};
const ROLES=[['lead','ผู้ประสานงาน แก้รอบของตัวเอง'],['admin','ผู้ดูแล แก้ได้ทุกอย่าง']];
const inApp=/\bLine\/|FBAN|FBAV|Instagram/i.test(navigator.userAgent);
const box=(h,p,b='')=>`<div class="gate"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="none" stroke="#1a4490" stroke-width="1.8"/><path d="M11.5 16 18 32.5 24 18.5 30 32.5 36.5 16" fill="none" stroke="#1a4490" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><h1>${h}</h1><p>${p}</p>${b}</div>`;
const GATE={load:()=>box('Worship Planner','กำลังเปิดข้อมูล…'),
 config:()=>box('ยังไม่ได้เชื่อมต่อ Firebase','ใส่ค่าโปรเจกต์ใน config.js ก่อน วิธีทำอยู่ใน README.md'),
 error:()=>box('เปิดข้อมูลไม่ได้','ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง','<button class="pri" data-gate="reload">ลองอีกครั้ง</button>'),
 out:()=>box('Worship Planner',inApp?'Google ไม่ให้เข้าสู่ระบบจากในแอปนี้ กดเมนูมุมจอแล้วเลือกเปิดใน Safari หรือ Chrome':'ตารางรอบ เพลง และทีมนมัสการ',inApp?'':'<button class="pri" data-gate="login">เข้าสู่ระบบด้วย Google</button>'),
 none:()=>box('ยังไม่มีสิทธิ์เข้าใช้',`ส่งอีเมลนี้ให้ผู้ดูแลเพื่อเพิ่มชื่อคุณ หน้านี้จะเปิดเองเมื่อเพิ่มแล้ว<br><b>${esc(user?.email)}</b>`,'<button data-gate="logout">ใช้บัญชีอื่น</button>')};
const DOOR={login:()=>DB.login().catch(e=>{if(!/popup-closed|cancelled/.test(e.code))toast(e.code==='auth/popup-blocked'?'เบราว์เซอร์ปิดหน้าต่าง Google ไว้ อนุญาตป๊อปอัปแล้วลองใหม่':e.code==='auth/unauthorized-domain'?'ยังไม่ได้เพิ่มที่อยู่เว็บนี้ใน Firebase':'เข้าสู่ระบบไม่สำเร็จ ลองอีกครั้ง')}),
 logout:()=>{location.hash='home';DB.logout()},reload:()=>location.reload()};
// ค่ายที่ยังไม่จบเรียงตามวันที่จัด ค่ายที่จบแล้วอยู่ท้าย ล่าสุดก่อน
const byDate=a=>{const n=new Date(),t=[n.getFullYear(),n.getMonth()+1,n.getDate()].map(x=>String(x).padStart(2,'0')).join('-'),old=c=>c.to<t;return[...a].sort((x,y)=>old(x)-old(y)||(old(x)?y.from.localeCompare(x.from):x.from.localeCompare(y.from)))};
V.camps=()=>`<div class="head"><div><h1>ค่ายทั้งหมด</h1><p class="mut">กดค่ายที่อยากดู คลังเพลงใช้ร่วมกันทุกค่าย</p></div>${can.admin()?'<button class="pri" data-act="newcamp">'+PL+'เริ่มค่ายใหม่</button>':''}</div><div class="card">${byDate(S.camps).map(c=>`<button class="rd du" data-act="opencamp" data-i="${c.id}">${thumb(c)}<span><b>${esc(c.name)}</b><span class="mut">${campWhen(c)}${c.place?' · '+esc(c.place):''}</span>${c.id===cid?'<span class="pls"><span class="pill info">กำลังดู</span></span>':''}</span></button>`).join('')}</div>`;
const LOGIN=()=>inApp?'<p>เปิดเว็บนี้ใน Safari หรือ Chrome ก่อน เพราะ Google ไม่ให้เข้าสู่ระบบจากในแอปนี้</p>':'<button class="pri" data-gate="login">เข้าสู่ระบบด้วย Google</button>';
// คนที่ดูอย่างเดียว: ยังไม่เข้าสู่ระบบ หรือเข้าแล้วแต่ยังไม่มีชื่อในรายการผู้ใช้
const guest=()=>`<div class="head"><div><h1>บัญชี</h1><p>${user?'ข้อมูลและสิทธิ์ของคุณ':'ดูได้ทุกหน้า ไม่ต้องเข้าสู่ระบบ'}</p></div></div>${user?`<div class="card pf"><span class="av">${pic()}</span><div><b>${esc(myName())}</b>${user.name?`<span class="mut">${esc(user.email)}</span>`:''}<span class="pill info">${RN.view}</span></div></div><div class="card bk"><div><b>ถ้าคุณเป็นผู้ประสานงาน</b><p class="mut">ส่งอีเมลนี้ให้ผู้ดูแลเพื่อเพิ่มสิทธิ์ เพิ่มแล้วจะแก้ไขได้ทันที</p></div></div><div class="ha"><button class="red" data-gate="logout">ออกจากระบบ</button></div>`:`<div class="card bk"><p>สำหรับผู้ประสานงานและผู้ดูแล<span class="mut">เข้าสู่ระบบเมื่อต้องการแก้ไขข้อมูล</span></p><div class="ha">${LOGIN()}</div></div>`}`;
V.account=()=>{if(!me)return guest();const mine=S.rounds.filter(r=>me.role==='lead'&&can.round(r.id)).sort((a,b)=>a.d-b.d||byT(a,b));
return`<div class="head"><div><h1>บัญชี</h1><p>ข้อมูลและสิทธิ์ของคุณ</p></div></div><div class="card pf"><span class="av">${pic()}</span><div><b>${esc(me.name)}</b><span class="mut">${esc(user.email)}</span><span class="pill info">${RN[me.role]||''}</span></div></div>
${me.role==='lead'?`<section><h2>รอบที่คุณดูแล</h2><div class="card">${mine.map(r=>`<button class="rd du" data-go="round-${r.id}"><span class="tm">${esc(r.t.split('-')[0])}<small>รอบ${SLOT[r.s]}</small></span><span><b>${esc(r.team)}</b><span class="mut">${DAYS[r.d]?.[1]||''}</span></span></button>`).join('')||'<p class="mut">ยังไม่มีรอบที่คุณดูแลในค่ายนี้</p>'}</div></section>`:''}
${can.admin()?`<section><h2>สำรองข้อมูล</h2><div class="card bk"><p>เก็บทุกค่ายและคลังเพลงเป็นไฟล์ไว้ในเครื่อง ใช้กู้คืนได้ถ้ามีคนลบผิด<span class="mut">${localStorage.getItem('bcw-bak')?'เครื่องนี้สำรองล่าสุด '+sd(DT(localStorage.getItem('bcw-bak')))+' '+DT(localStorage.getItem('bcw-bak')).slice(0,4):'เครื่องนี้ยังไม่เคยสำรอง'}</span></p><div class="ha"><button class="pri" data-act="backup">ดาวน์โหลดไฟล์สำรอง</button><label class="up">กู้คืนจากไฟล์<input type="file" id="seed" accept=".json,application/json"></label></div></div></section>`:''}
<div class="ha">${can.admin()?'<button data-go="users">จัดการผู้ใช้</button>':''}<button class="red" data-gate="logout">ออกจากระบบ</button></div>`};
V.users=()=>can.admin()?`<a class="back" href="#account">บัญชี</a><div class="head"><div><h1>ผู้ใช้</h1><p class="mut">คนในรายการนี้แก้ไขได้ คนอื่นดูได้อย่างเดียว</p></div><button class="pri" data-act="user">${PL}เพิ่มผู้ใช้</button></div><div class="card">${S.members.map(m=>`<button class="rd nt" data-act="user" data-i="${esc(m.id)}" ${m.id===user.email?'disabled':''}><span><b>${esc(m.name)}${m.id===user.email?' (คุณ)':''}</b><span class="mut">${esc(m.id)}</span>${m.role==='lead'?`<span class="mut">ดูแล ${esc(m.rounds.map(id=>R(id)?.team).filter(Boolean).join(', '))||'ยังไม่ได้เลือกรอบในค่ายนี้'}</span>`:''}</span><span class="pill info">${RN[m.role]||''}</span></button>`).join('')}</div>`:V.home();
V.setup=()=>can.admin()?S.camps.length||!loaded()?GATE.load():box('เริ่มใช้งาน','เริ่มค่ายใหม่ หรือนำข้อมูลเดิมเข้ามาก่อน','<button class="pri" data-act="newcamp">'+PL+'เริ่มค่ายใหม่</button><label class="up">นำเข้าไฟล์ข้อมูลหรือไฟล์สำรอง<input type="file" id="seed" accept=".json,application/json"></label>'):loaded()?box('ยังไม่มีข้อมูลค่าย','รอผู้ดูแลตั้งค่าค่ายก่อน',user?'<button data-gate="logout">ใช้บัญชีอื่น</button>':LOGIN()):GATE.load();
function userForm(x,v,err){v=v||{mail:x?.id||'',name:x?.name||'',role:x?.role||'lead',rounds:x?.rounds||[]};
form(x?'แก้ไขผู้ใช้':'เพิ่มผู้ใช้',[...(x?[]:[['mail','อีเมล Google',v.mail,'email']]),['name','ชื่อที่ใช้เรียก',v.name],['role','สิทธิ์',v.role,v.role==='view'?[['view',RN.view],...ROLES]:ROLES],['rounds','รอบที่ดูแล (สำหรับผู้ประสานงาน)',v.rounds,{checks:S.rounds.map(r=>[r.id,r.team])}]],o=>{
const id=x?.id||o.mail.toLowerCase(),bad=!/^[^\s@\/"'<>&]+@[^\s@\/"'<>&]+\.[^\s@\/"'<>&]+$/.test(id)?'อีเมลไม่ถูกต้อง':!x&&S.members.some(m=>m.id===id)?'มีอีเมลนี้แล้ว':!o.name?'ใส่ชื่อก่อน':o.role==='lead'&&!o.rounds.length?'เลือกรอบที่ดูแลอย่างน้อย 1 รอบ':'';if(bad)return userForm(x,{mail:id,...o},bad);
const old=(x?.rounds||[]).filter(r=>!R(r)),y=x||{id};Object.assign(y,{name:o.name,role:o.role,rounds:[...old,...o.rounds]});if(!x)S.members.push(y);save(x?'บันทึกแล้ว':'เพิ่มผู้ใช้แล้ว')},
x&&(()=>form('เอา '+x.name+' ออก?',[],()=>{S.members=S.members.filter(m=>m!==x);save('เอาผู้ใช้ออกแล้ว')},null,'คนนี้จะแก้ไขไม่ได้อีก แต่ยังเปิดดูได้ ข้อมูลที่เคยแก้ไว้ยังอยู่','เอาออก')),err)}
function newCampForm(v,err){v=v||{name:'',from:'',to:'',place:'',keep:'1'};
form('เริ่มค่ายใหม่',[['name','ชื่อค่าย',v.name],['from','วันแรก',v.from,'date'],['to','วันสุดท้าย',v.to,'date'],['place','สถานที่ (ไม่บังคับ)',v.place],['img','ภาพประจำค่าย (ไม่บังคับ)',v.img,'img'],...(S.camp?[['keep','รายชื่อทีมเสียง ไฟ และทีมกลาง',v.keep,[['1','คัดลอกจากค่ายนี้'],['','เริ่มใหม่ทั้งหมด']]]]:[])],o=>{
const n=o.to<o.from?0:daysOf(o.from,o.to).length,bad=!o.name?'ใส่ชื่อค่ายก่อน':!n?'วันสุดท้ายต้องไม่อยู่ก่อนวันแรก':n>14?'ค่ายยาวได้ไม่เกิน 14 วัน':'';if(bad)return newCampForm(o,bad);
const id=nid(),{keep,...camp}=o,ops=[{type:'set',path:'camps/'+id,data:{...camp,i:Date.now()}}];
if(keep)S.people.filter(p=>GROUPS.includes(p.g)).forEach(p=>ops.push({type:'set',path:`camps/${id}/people/${nid()}`,data:{n:p.n,g:p.g,i:p.i}}));
made=id;DB.commit(ops,me.name).then(()=>toast('เริ่มค่ายใหม่แล้ว ค่ายเดิมยังเปิดดูได้')).catch(fail);location.hash='home'},null,err)}
// ---------- สำรองและกู้คืน (ผู้ดูแลเท่านั้น) ไม่รวมรายชื่อผู้ใช้ เพราะมีอีเมล
const BAK='worship-backup-1',bare=({by,at,...x})=>x;
async function backup(){if(!navigator.onLine)return toast('ต้องมีเน็ตก่อนจึงจะสำรองข้อมูลได้');toast('กำลังเตรียมไฟล์…');
try{const camps=await Promise.all((await DB.list('camps')).map(async c=>({...bare(c),...Object.fromEntries(await Promise.all(COLL.map(async k=>[k,(await DB.list(`camps/${c.id}/${k}`)).map(bare)])))}))),songs=(await DB.list('songs')).map(bare);
const day=iso(new Date()),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({format:BAK,at:new Date().toISOString(),camps,songs})],{type:'application/json'}));a.download=`worship-planner-${day}.json`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
localStorage.setItem('bcw-bak',day);draw();toast(`สำรองแล้ว ${camps.length} ค่าย ${songs.length} เพลง`)}catch(e){console.error(e);toast('สำรองข้อมูลไม่สำเร็จ ลองอีกครั้ง')}}
function restoreForm(o){const list=x=>Array.isArray(x)?x.filter(d=>d&&typeof d.id==='string'&&okId(d)&&!d.id.includes('/')):[],camps=list(o.camps),songs=list(o.songs);if(!camps.length)return toast('ไม่มีค่ายในไฟล์นี้');
form('กู้คืนจากไฟล์สำรอง',[['c','ค่าย',camps.some(c=>c.id===cid)?cid:camps[0].id,camps.map(c=>[c.id,String(c.name)])],['m','วิธีกู้คืน','',[['','เฉพาะที่หายไป'],['1','ที่หายไป และย้อนที่แก้หลังสำรอง']]]],async v=>{
try{const c=camps.find(x=>x.id===v.c),{rounds,ev,people,bud,...camp}=c,path='camps/'+c.id,sets=[['camps',[camp]],['songs',songs],...COLL.map(k=>[path+'/'+k,list(c[k])])];
toast('กำลังเทียบข้อมูล…');const now=await Promise.all(sets.map(([p])=>DB.list(p)));let lost=0,back=0;const ops=[];
sets.forEach(([p,a],i)=>{const m=new Map(now[i].map(x=>[x.id,bare(x)]));for(const x of a){const{id,...data}=bare(x),y=m.get(id);if(!y)lost++;else if(v.m&&!same(sorted(y),sorted({id,...data})))back++;else continue;ops.push({type:'set',path:p+'/'+id,data})}});
if(!ops.length)return toast('ข้อมูลครบอยู่แล้ว ไม่มีอะไรต้องกู้คืน');
form('กู้คืน '+c.name+'?',[],async()=>{try{toast('กำลังกู้คืน…');for(let i=0;i<ops.length;i+=400)await DB.commit(ops.slice(i,i+400),me.name);toast(`กู้คืนแล้ว ${lost+back} รายการ`)}catch(e){fail(e)}},null,`นำกลับที่หายไป ${lost} รายการ${v.m?` และย้อนที่แก้หลังสำรอง ${back} รายการ`:''} (รวมคลังเพลง) สิ่งที่เพิ่มใหม่หลังสำรองจะยังอยู่`,'กู้คืน')}catch(e){console.error(e);toast('อ่านข้อมูลไม่สำเร็จ ตรวจเน็ตแล้วลองอีกครั้ง')}},null,null,'ถัดไป')}
const sorted=x=>Array.isArray(x)?x.map(sorted):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,sorted(x[k])])):x;
async function importFile(f){try{const o=JSON.parse(await f.text());document.activeElement?.blur();if(o.format===BAK)return restoreForm(o);if(S.camps.length)throw 0;if(o.format!=='worship-bc-1'||!o.camp||!Array.isArray(o.rounds))throw 0;const id=nid(),ops=[{type:'set',path:'camps/'+id,data:{...o.camp,i:0}}];
for(const c of [...COLL,'songs'])for(const{id:x,...data}of o[c]||[])ops.push({type:'set',path:(c==='songs'?'':`camps/${id}/`)+c+'/'+x,data});
if(ops.length>500)throw 0;toast('กำลังนำเข้า…');await DB.commit(ops,me.name);toast(`นำเข้าแล้ว ${ops.length} รายการ`)}catch(e){e?.code?fail(e):toast('ไฟล์นี้ใช้ไม่ได้ เลือกไฟล์สำรองของ Worship Planner')}}
const ACT={
newcamp(){newCampForm()},backup(){backup()},light(d){const day=+d.d,s=+d.s,k=d.k;pick({id:'',team:DAYS[day][1]+' ช่วง'+SLOT[s],[k]:lit(day,s,k)},k,CREW[k],v=>setLit(day,s,k,v))},
tv(d){tv=d.v;draw();$(`[data-act="tv"][data-v="${tv}"]`).focus()},who(d){who=d.i;tv='1';draw();scrollTo(0,0)},
opencamp(d){location.hash=slug(d.i)},
user(d){userForm(d.i?S.members.find(m=>m.id===d.i):null)},
song(d){d.i!=null?songForm(all()[d.i]):songForm(null,d.n?{n:q,c:cat||'ชื่นชม',k:'',b:'',m:'',u:''}:null)},
round(d){roundForm(d.r?R(d.r):null,null,'',d.d)},
live(d){live(R(d.r),0)},
up(d){move(d,-1)},down(d){move(d,1)},
pip(d){openPip(d.u,d.n)},unpip(){closePip()},
edit(d,v,err){const r=R(d.r),s=r.set[d.i],c=v||s;form(s.t,[['key','คีย์',c.key],['bpm','ความเร็ว (BPM)',c.bpm,'number'],['who','ผู้นำเพลง',c.who],['flow','ลำดับท่อน (คั่นด้วย /)',c.flow,'area'],['media','Media Reference (ไม่บังคับ) ใส่ได้หลายลิงก์ บรรทัดละ 1 ลิงก์',v?v.media:s.media.join('\n'),'area'],['note','หมายเหตุ',v?v.note:s.note]],o=>{if(o.media.split(/\s+/).some(l=>l&&!httpOK(l)))return ACT.edit(d,o,'ลิงก์ต้องขึ้นต้นด้วย https://');Object.assign(s,{...o,media:urls(o.media)});save('บันทึกแล้ว')},()=>form('ลบ '+s.t+' ออกจากรอบ?',[],()=>{r.set.splice(d.i,1);save('ลบเพลงออกจากรอบแล้ว')},null,'คีย์ ลำดับท่อน และหมายเหตุของเพลงนี้ในรอบจะหายไป เพลงในคลังยังอยู่','ลบเพลง'),err)},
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
document.addEventListener('change',e=>{const i=e.target.dataset.bud;if(e.target.id==='seed'&&e.target.files[0]){importFile(e.target.files[0]);e.target.value=''}if(e.target.id==='who'){who=e.target.value;draw();$('#who').focus()}if(i!=null){S.bud[i].a=e.target.value;setTimeout(()=>save('บันทึกยอดแล้ว'))}});
const moved=()=>{const c=route().camp;if(c&&c!==cid){openCamp(c);if(loaded())sync()}draw();scrollTo(0,0)};
addEventListener('hashchange',moved);addEventListener('popstate',()=>{if(DB.root&&!location.hash)moved()});
if(DB.root){document.querySelectorAll('link[rel*=icon],link[rel=manifest]').forEach(l=>l.href=l.href);const q=new URLSearchParams(location.search),go=q.get('go');if(go!=null){q.delete('go');history.replaceState(null,'',DB.root+go.replace(/^[\/\\]+/,'')+(q.size?'?'+q:'')+location.hash)}}
;draw();
// ---------- เริ่มระบบ
const loaded=()=>raw.camps&&raw.songs&&(!cid||COLL.every(c=>raw[c]));
const stop=a=>{a.forEach(f=>f());a.length=0};
const lost=e=>{console.error(e);if(e?.code!=='permission-denied')st='error';else if(!me)st=user?'none':'out';else return;draw()};
const put1=c=>x=>{raw[c]=x;if(loaded())sync()};
function openCamp(id){if(id===cid&&campSubs.length)return;stop(campSubs);if(cid&&$('#dlg').open)$('#dlg').close();COLL.forEach(c=>delete raw[c]);cid=id;mon='';sel='';who='';
 if(id)COLL.forEach(c=>campSubs.push(DB.watch(`camps/${id}/${c}`,put1(c),lost)))}
// เปิดค่ายที่ใกล้ถึงที่สุดให้เอง ถ้ากดดูค่ายอื่นไว้จะอยู่ค่ายนั้นจนปิดแท็บ
const nearest=()=>byDate(raw.camps.map(c=>TIDY.camps(copy(c))))[0]?.id||'';
// ค่ายที่ต้องเปิด: ค่ายที่เพิ่งสร้าง > ค่ายในลิงก์ > ค่ายที่ใกล้ถึงที่สุด
let made='';
function follow(){const fresh=raw.camps.some(c=>c.id===made)&&made;if(fresh){made='';history.replaceState(null,'',(DB.root||'#')+slug(fresh))}openCamp(fresh||route().camp||nearest())}
function enter(){stop(subs);stop(campSubs);raw={};cid='';
 subs.push(DB.watch('camps',x=>{raw.camps=x;follow();if(loaded())sync()},lost),DB.watch('songs',put1('songs'),lost));
 if(can.admin())subs.push(DB.watch('members',put1('members'),lost))}
let mine=null;
function view(){me=null;st='in';enter();draw()}
function onUser(u){user=u;mine?.();mine=null;stop(subs);stop(campSubs);me=null;if(!u)return view();
 st='load';draw();mine=DB.watchDoc('members/'+u.email,(m,cached)=>{if(!m){if(cached)return;if(me||st!=='in'){$('#dlg').close();view()}return}
  const fresh=!me||me.role!==m.role;me=m;if(fresh){st='in';enter();if(!loaded()){$('#app').innerHTML=GATE.load()}}else sync()},e=>{console.error(e);view()})}
$('#me').onclick=()=>{if(user)menu($('#mm').hidden);else location.hash='account'};
document.addEventListener('click',e=>{if(!e.target.closest('#me'))setTimeout(()=>menu(false))});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#mm').hidden){menu(false);$('#me').focus()}});
$('#dlg').addEventListener('close',later);document.addEventListener('focusout',later);
if(/\bLine\//.test(navigator.userAgent)&&!/openExternalBrowser=1/.test(location.search))location.replace(location.pathname+'?openExternalBrowser=1'+location.hash);
if(!DB.ready){st='config';draw()}else DB.init(onUser).catch(e=>{console.error(e);st='error';draw()});
