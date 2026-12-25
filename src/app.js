{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic=n=>`<svg class="i" viewBox="0 0 24 24"><use href="#i-${n}"/></svg>`;
const SYM={5:'!!!',4:'!',3:'?',2:'↓',1:'–'},PN={5:'Altíssima',4:'Alta',3:'Média',2:'Baixa',1:'Não ir'},PW={5:5,4:3,3:1.8,2:1,1:.4};
const pr=p=>`<span class="pr p${p}" title="Prioridade ${PN[p]}">${SYM[p]}</span>`;
const TY={coaster:['Montanha-russa',3],water:['Água',5],dark:['Dark ride',6],drop:['Torre de queda',2],flat:['Brinquedo',3],show:['Show',30],train:['Trem',10],walk:['Visita a pé',12],vr:['Simulador',6],kids:['Infantil',3],tower:['Mirante',4]};
const WD=['dom','seg','ter','qua','qui','sex','sáb'],WL=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'],MO=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const dt=d=>{const[y,m,a]=d.split('-').map(Number);return new Date(y,m-1,a)};
const dl=d=>{const x=dt(d);return WD[x.getDay()]+' '+x.getDate()+' '+MO[x.getMonth()]};
const fmt=m=>{m=Math.round(m);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(((m%60)+60)%60).padStart(2,'0')};
const nm=r=>r.s||r.n;
const VIS={pl:{k:'pl',d:'2027-03-30'},hp:{k:'hp',d:'2027-04-06'},ep1:{k:'ep',d:'2027-04-12',n:'Dia 1'},ep2:{k:'ep',d:'2027-04-13',n:'Dia 2'}};
const RB={};for(const k in DATA)for(const r of DATA[k].rides){r.k=k;RB[r.id]=r}

/* ---------- estado salvo ---------- */
const KEY='parques-alemanha-v1';
const fresh=()=>({v:2,visit:'pl',plan:{},ex:{},ts:{},pos:{},sim:{},last:{},cur:{},mode:null,base:{},hours:{},sched:{},gap:10,lunch:{},auto:false,only:true,sort:'p',hideNo:true,log:{},lv:{}});
let S=fresh();
function load(o){if(o.v===2)return{...fresh(),...o};
 const n=fresh();const mv={pl:'pl',hp:'hp',ep:'ep1'};for(const k in mv){if(o.plan?.[k]?.length)n.plan[mv[k]]=o.plan[k];if(o.pos?.[k])n.pos[mv[k]]=o.pos[k]}
 for(const id in o.st||{})if(RB[id]&&o.st[id].done!=null)n.ts[mv[RB[id].k]+'|'+id]={done:o.st[id].done};
 n.log=o.log||{};if(o.clock?.sim)for(const k in mv)if(o.clock.sim[k])n.sim[mv[k]]=o.clock.sim[k];n.visit=mv[o.park]||'pl';return n}
try{const o=JSON.parse(localStorage.getItem(KEY)||'null');if(o)S=load(o)}catch(e){}
/* segunda cópia no aparelho (IndexedDB); ao abrir vale a mais recente */
function newDay(){for(const v in VIS)if(VIS[v].d===today()&&S.run?.[v]!==today()){const vs=v==='ep2'&&S.run?.ep1!==VIS.ep1.d?['ep1','ep2']:[v];for(const x of vs){for(const y in S.ts)if(y.startsWith(x+'|'))for(const f of['done','live','nb','why'])delete S.ts[y][f];for(const m of['pos','last','cur','sim'])delete S[m][x];if(S.lunch[x])delete S.lunch[x].done}S.run={...S.run,[v]:today()}}}
const BOOT=S.at||0;const DBP=new Promise(ok=>{try{const q=indexedDB.open('alemanparks',1);q.onupgradeneeded=()=>q.result.createObjectStore('s');q.onsuccess=()=>ok(q.result);q.onerror=q.onblocked=()=>ok(null)}catch(e){ok(null)}});
let DBR=null;DBP.then(d=>DBR=d);
const idb=(m,v)=>{try{return DBR.transaction('s',m).objectStore('s')}catch(e){return null}};
let READY=false,REV=0;const save=()=>{REV++;S.at=Date.now();const j=JSON.stringify(S);try{localStorage.setItem(KEY,j)}catch(e){}if(READY)try{idb('readwrite')?.put(j,'s')}catch(e){}};
const recover=()=>new Promise(ok=>{setTimeout(()=>ok(false),1500);DBP.then(()=>{const st=idb('readonly');if(!st)return ok(false);const q=st.get('s');q.onsuccess=()=>{try{const o=JSON.parse(q.result||'null');if(o&&o.v===2&&(o.at||0)>BOOT){S={...fresh(),...o};for(const v in VIS)if(VIS[v].d===today())S.visit=v;return ok(true)}}catch(e){}ok(false)};q.onerror=()=>ok(false)})});
try{navigator.storage?.persist?.()}catch(e){}
addEventListener('pagehide',()=>{if(READY)save()});
const DF=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin'}),TF=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const today=()=>DF.format(new Date()),berlin=d=>{const[h,m]=TF.format(d).split(':').map(Number);return h*60+m};
for(const v in VIS)if(VIS[v].d===today())S.visit=v;

const V=()=>S.visit,K=(v=V())=>VIS[v].k,P=(v=V())=>DATA[K(v)],R=(v=V())=>P(v).rides;
/* horário de funcionamento de hoje: fora das datas da viagem, o app entra ao vivo sozinho enquanto o parque está aberto */
const tod=(k=K())=>S.tod?.[k]?.day===today()?S.tod[k]:null;
const openNow=()=>{const h=tod()?.h;if(!h)return false;const m=berlin(new Date());return m>=h[0]&&m<h[1]};
const isVisit=()=>VIS[V()].d===today();
const isReal=()=>S.mode!=='sim'+today()&&(S.mode==='real'+today()||isVisit()||openNow());
const hours=(v=V())=>v===V()&&!isVisit()&&isReal()&&tod()?.h||S.hours[K(v)]||S.sched[v]||P(v).hours;
const oM=(v=V())=>hours(v)[0],cM=(v=V())=>hours(v)[1];
const now=()=>isReal()?berlin(new Date()):(S.sim[V()]??oM());
const T=(id,v=V())=>S.ts[v+'|'+id]||{},TW=(id,v=V())=>S.ts[v+'|'+id]||(S.ts[v+'|'+id]={});
const other=v=>v==='ep1'?'ep2':v==='ep2'?'ep1':null;
const doneAny=(id,v=V())=>T(id,v).done!=null?v:(other(v)&&T(id,other(v)).done!=null?other(v):null);
const lunch=(v=V())=>({at:840,dur:60,...S.lunch[v]});
const plan=(v=V())=>S.plan[v]=(S.plan[v]||[]).filter(id=>RB[id]&&RB[id].k===K(v)&&!RB[id].x);
const pend=(v=V())=>plan(v).filter(id=>!doneAny(id,v)).map(id=>RB[id]);
const curPos=(v=V())=>S.pos[v]||P(v).ent;

/* ---------- histórico: leituras reais em blocos de 15 min, das 9h às 18h ---------- */
const val=c=>c==='.'||c==='-'||c===undefined?null:parseInt(c,36)*5;
const sets=(k=K())=>DATA[k].sets;
const NAV={};const nav=(k=K())=>NAV[k]||(NAV[k]={s:0,d:-1});
const base=(k=K())=>S.base[k]||{s:0,d:-1};
const HC=new Map();
function series(r,s,d){if(!r.h)return null;const key=r.id+'|'+s+'|'+d;if(HC.has(key))return HC.get(key);let o;
 if(d>=0)o=[...(r.h[s][d]||'')].map(val);
 else{o=[];for(let b=0;b<36;b++){const x=r.h[s].map(q=>val(q[b])).filter(z=>z!=null);o.push(x.length>=Math.min(2,r.h[s].length)?x.reduce((a,z)=>a+z,0)/x.length:null)}}
 if(!o.some(z=>z!=null))o=null;HC.set(key,o);return o}
function stat(r,s,d){const o=series(r,s,d);if(!o)return null;const x=o.filter(z=>z!=null);let m=Math.max(...x),up;
 if(d<0){const pk=r.h[s].map(q=>[...q].map(val).filter(z=>z!=null)).filter(q=>q.length).map(q=>Math.max(...q));m=pk.reduce((a,z)=>a+z,0)/pk.length}
 else{const q=r.h[s][d];const on=[...q].filter(c=>c!=='.'&&c!=='-').length,of=[...q].filter(c=>c==='-').length;up=on/(on+of)*100}
 return{a:x.reduce((a,z)=>a+z,0)/x.length,m,up}}
const bs=r=>{const b=base(r.k);return series(r,b.s,b.d)||series(r,0,-1)||(r.h?r.h.map((_,i)=>series(r,i,-1)).find(Boolean):null)};
const bstat=r=>{const b=base(r.k);return stat(r,b.s,b.d)||stat(r,0,-1)};
/* hora em que a atração costuma abrir (mediana dos dias da base) */
const OC=new Map();
function opens(r){if(!r.h)return 0;const b=base(r.k),key=r.id+b.s;if(OC.has(key))return OC.get(key);
 const f=r.h[b.s].map(q=>[...q].findIndex(c=>c!=='.'&&c!=='-')).filter(i=>i>=0).sort((x,y)=>x-y);const v=f.length?540+15*f[f.length>>1]:0;OC.set(key,v);return v}
const noq=r=>r.ty==='show'||(!r.h&&(r.ty==='walk'));
const GC=new Map();
function hist(r,t){if(noq(r))return 0;const b=base(r.k),key=r.id+'|'+b.s+'|'+b.d;let g=GC.get(key);
 if(!g){const o=bs(r);g=[];for(let m=480;m<=1320;m+=5){if(!o){g.push(5);continue}const x=(m-547.5)/15;let i=Math.floor(x),f=x-i;const at=j=>{j=Math.max(0,Math.min(35,j));if(o[j]!=null)return o[j];for(let q=1;q<36;q++){if(o[j+q]!=null)return o[j+q];if(o[j-q]!=null)return o[j-q]}return 5};g.push(at(i)+(at(i+1)-at(i))*f)}GC.set(key,g)}
 return g[Math.max(0,Math.min(g.length-1,Math.round((t-480)/5)))]}
/* fila ao vivo: aparelho -> ThemeParks.wiki */
const TP={pl:'abb67808-61e3-49ef-996c-1b97ed64fac6',hp:'66e12a41-3a09-40cd-8f55-8d335d9d7d93',ep:'639738d3-9574-4f60-ab5b-4c392901320b'};
const LV={};for(const k in S.lv||{})if(S.lv[k].day===today())LV[k]=S.lv[k];
let NET=null;
const nz=x=>String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/^show:\s*/,'').replace(/\(show\)/,'').replace(/[^a-z0-9]+/g,' ').trim();
function logW(id,t,w,src){const L=S.log[id]||(S.log[id]=[]),l=L[L.length-1];if(l&&l[3]===today()&&l[1]===w&&Math.abs(l[0]-t)<4)return;L.push([Math.round(t),w,src,today()]);if(L.length>400)L.splice(0,L.length-400)}
async function pull(k=K()){try{const j=await(await fetch('https://api.themeparks.wiki/v1/entity/'+TP[k]+'/live',{cache:'no-store'})).json();const at=berlin(new Date()),out={},rs=DATA[k].rides;let last='',n=0,op=0;
 for(const e of j.liveData||[]){if(e.lastUpdated>last)last=e.lastUpdated;const x=nz(e.name);if(x.length<3)continue;const w=e.queue?.STANDBY?.waitTime;if(typeof w==='number')n++;if(e.status==='OPERATING'&&e.entityType==='ATTRACTION')op++;
  const r=rs.find(r=>nz(r.n)===x||(r.q&&nz(r.q)===x))||rs.find(r=>{const m=nz(r.n);return m.length>6&&x.length>6&&(m.startsWith(x+' ')||x.startsWith(m+' '))});if(!r||out[r.id])continue;
  out[r.id]={w:typeof w==='number'?w:null,s:String(e.status||''),at,sh:(e.showtimes||[]).filter(z=>z.startTime).map(z=>berlin(new Date(z.startTime)))}}
 LV[k]={r:out,at,day:today(),last,n,op};S.lv={...S.lv,[k]:LV[k]};NET=true;const h=DATA[k].hours;if(op&&at>=h[0]-60&&at<=h[1]+240)for(const id in out)if(out[id].w!=null&&out[id].s==='OPERATING')logW(id,at,out[id].w,'a');save()}catch(e){NET=false}}
const getS=async(k,y,m)=>(await(await fetch(`https://api.themeparks.wiki/v1/entity/${TP[k]}/schedule/${y}/${String(m).padStart(2,'0')}`)).json()).schedule||[];
const oph=z=>[berlin(new Date(z.openingTime)),berlin(new Date(z.closingTime))];
async function todayS(k){if(tod(k)&&!tod(k).err)return;try{const[y,m]=today().split('-').map(Number),f=a=>a.filter(z=>z.type==='OPERATING'&&z.date>=today()).sort((a,b)=>a.date<b.date?-1:1);let a=f(await getS(k,y,m));if(!a.some(z=>z.date>today()))a=a.concat(f(await getS(k,m>11?y+1:y,m>11?1:m+1)));const h=a.find(z=>z.date===today()),n=a.find(z=>z.date>today());S.tod={...S.tod,[k]:{day:today(),h:h?oph(h):null,nx:n?[n.date,oph(n)[0]]:null}};save()}catch(e){}}
async function sched(){for(const v in VIS){try{const[y,m]=VIS[v].d.split('-');const x=(await getS(K(v),y,+m)).find(z=>z.date===VIS[v].d&&z.type==='OPERATING');if(x)S.sched[v]=oph(x)}catch(e){}}save()}
const todT=(k=K())=>{const t=tod(k);return!t?'':t.h?`hoje ${fmt(t.h[0])} às ${fmt(t.h[1])}`:t.nx?`fechado hoje, reabre ${dl(t.nx[0])}, ${fmt(t.nx[1])}`:'fechado hoje'};
const lvr=r=>LV[r.k]?.r[r.id]||null;
const liveNow=r=>{const x=lvr(r);return isReal()&&x&&now()-x.at<45?x:null};
const seen=r=>{let L=T(r.id).live;const x=liveNow(r);if(x&&x.w!=null&&x.s==='OPERATING'&&(!L||L[1]<=x.at))L=[x.w,x.at];return L};
let FC=[-1,1];
function factor(){const t=now(),key=REV+'|'+t+V();if(FC[0]===key)return FC[1];const a=[];for(const r of R()){const L=seen(r);if(L&&t>=L[1]&&t-L[1]<90){const h=hist(r,L[1]);if(h>=8)a.push(L[0]/h)}}a.sort((x,y)=>x-y);const f=a.length<3?1:Math.max(.6,Math.min(1.8,1+(a[a.length>>1]-1)*.6));FC=[key,f];return f}
let PC=new Map(),PK='';
function pred(r,t){if(noq(r))return 0;const k=REV+'|'+now()+V();if(k!==PK){PC=new Map();PK=k}const c=r.id+Math.round(t/5);let v=PC.get(c);if(v!==undefined)return v;
 const b=hist(r,t),L=seen(r);if(L&&t>=L[1]-5){const h=Math.max(3,hist(r,L[1]));const d=Math.exp(-Math.max(0,t-L[1])/90);v=b*(1-d)+L[0]*d*(b/h)*.6+L[0]*d*.4}else v=b*factor();
 v=Math.max(0,Math.round(v));PC.set(c,v);return v}
const lvl=(r,q)=>{if(q<=10)return 0;const s=bstat(r);const a=Math.max(5,s?s.a:15);const k=q/a;return k<.75?0:k<=1.25?1:2};
const COL=['#557f63','#a67c36','#a34a3a'];
const dur=r=>(r.d||TY[r.ty][1])+(r.ty==='show'||r.ty==='walk'?0:4);
const down=r=>{const s=T(r.id);if(s.nb>now())return s.nb;const x=liveNow(r);if(x&&/CLOSED|DOWN|REFURB/.test(x.s)&&now()>=oM()+75&&now()<cM())return now()+30;return 0};

/* ---------- caminhos ---------- */
const dec=s=>{const o=[];let x=0,y=0;s.split(' ').forEach((p,i)=>{const[a,b]=p.split(',').map(Number);x=i?x+a:a;y=i?y+b:b;o.push([x,y])});return o};
const GR={};
function graph(k){if(GR[k])return GR[k];const m=new Map(),pts=[],adj=[];const id=(x,y)=>{const q=x+','+y;let i=m.get(q);if(i===undefined){i=pts.length;m.set(q,i);pts.push([x,y]);adj.push([])}return i};
 for(const s of DATA[k].map.pw){const p=dec(s);for(let i=1;i<p.length;i++){const a=id(...p[i-1]),b=id(...p[i]),d=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);if(a!==b){adj[a].push([b,d]);adj[b].push([a,d])}}}
 for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){const d=Math.abs(pts[i][0]-pts[j][0])+Math.abs(pts[i][1]-pts[j][1]);if(d<9){adj[i].push([j,d]);adj[j].push([i,d])}}
 const cp=new Int32Array(pts.length).fill(-1),sz=[];for(let i=0;i<pts.length;i++)if(cp[i]<0){const c=sz.length,q=[i];cp[i]=c;let n=0;while(q.length){const u=q.pop();n++;for(const[v]of adj[u])if(cp[v]<0){cp[v]=c;q.push(v)}}sz.push(n)}const mc=sz.indexOf(Math.max(...sz));
 return GR[k]={pts,adj,ok:i=>cp[i]===mc,sp:{},sn:{}}}
function snap(g,xy){const q=xy.join();if(g.sn[q])return g.sn[q];let b=-1,d=1e9;g.pts.forEach((p,i)=>{if(!g.ok(i))return;const e=Math.hypot(p[0]-xy[0],p[1]-xy[1]);if(e<d){d=e;b=i}});return g.sn[q]=[b,d]}
function sssp(g,s){if(g.sp[s])return g.sp[s];const n=g.pts.length,D=new Float64Array(n).fill(1/0),pv=new Int32Array(n).fill(-1),H=[[0,s]];D[s]=0;
 const up=e=>{H.push(e);let i=H.length-1;while(i){const p=(i-1)>>1;if(H[p][0]<=H[i][0])break;[H[p],H[i]]=[H[i],H[p]];i=p}},po=()=>{const t=H[0],l=H.pop();if(H.length){H[0]=l;let i=0;for(;;){const a=2*i+1,b=a+1;let m=i;if(a<H.length&&H[a][0]<H[m][0])m=a;if(b<H.length&&H[b][0]<H[m][0])m=b;if(m===i)break;[H[m],H[i]]=[H[i],H[m]];i=m}}return t};
 while(H.length){const[d,u]=po();if(d>D[u])continue;for(const[v,w]of g.adj[u])if(d+w<D[v]){D[v]=d+w;pv[v]=u;up([d+w,v])}}return g.sp[s]={D,pv}}
const WC={};
function walk(k,a,b){const q=k+a.join()+'|'+b.join();if(WC[q])return WC[q];const e=Math.hypot(a[0]-b[0],a[1]-b[1]);let o={m:e*1.3/62,l:[a,b]};const g=graph(k),[sa,da]=snap(g,a),[sb,db]=snap(g,b);
 if(da<110&&db<110){const{D,pv}=sssp(g,sa),d=D[sb]+da+db;if(isFinite(d)&&d<e*4+150){const l=[b];let u=sb;while(u!==-1){l.push(g.pts[u]);u=pv[u]}l.push(a);o={m:d/62,l:l.reverse()}}}return WC[q]=o}

/* ---------- simulação do dia: caminhada + intervalo + abertura da atração + fila + passeio, com almoço ---------- */
function sim(order,c){let t=c.t0,p=c.pos,cost=0,wT=0,qT=0,ate=c.lunch.done!=null||c.lunch.off,first=true,gap0=c.last!=null?Math.max(0,c.last+c.gap-c.t0):0;const out=[],L=c.lunch;
 const eat=()=>{out.push({lunch:1,arr:t,end:t+L.dur,p});t+=L.dur;ate=true;gap0=0;first=true};
 for(const r of order){const s=T(r.id,c.v);
  if(c.cur&&c.cur.id===r.id&&!out.length){const q=pred(r,c.cur.t),end=Math.max(t,c.cur.t+q+dur(r));out.push({r,arr:c.cur.t,q,w:0,g:0,end,inq:1});qT+=q;t=end;if(r.xy)p=r.xy;first=false;continue}
  let w=r.xy?walk(c.k,p,r.xy).m:5,g=first?gap0:c.gap;
  if(!ate&&t<L.at+150){const e=t+w+g,z=Math.max(e,c.op(r)),f=z+pred(r,z)+dur(r);if(t>=L.at-15||(t>=L.at-75&&f-L.at>L.at-t)){eat();g=0}}
  let a=t+w+g;const op=Math.max(c.op(r),s.nb||0);if(a<op){cost+=(op-a)*.7;a=op}
  if(s.fix){const f=s.fix-(r.ty==='show'?15:0);if(a<f)a=f;else cost+=(a-f)*20}
  const q=pred(r,a),end=a+q+dur(r),k=PW[r.p];
  const late=a>c.close-10||end>c.close+20;if(late)cost+=k*k*45+(end-c.close)*.6;cost+=k*.012*(end-c.t0);wT+=w;qT+=q;out.push({r,arr:a,q,w,g,end,late});t=end;first=false;if(r.xy)p=r.xy}
 if(!ate&&t>=L.at-60&&t<L.at+90)eat();
 return{out,end:t,cost:cost+t-c.t0,wT,qT}}
const ctx=(v=V())=>{const act=v===V();const t=act?now():oM(v);return{v,k:K(v),t0:Math.max(t,oM(v)),pos:curPos(v),last:act&&S.last[v]!=null&&t-S.last[v]<60?S.last[v]:null,cur:S.cur[v]||null,lunch:lunch(v),gap:S.gap,close:cM(v),op:r=>{const x=act&&liveNow(r);return x&&x.s==='OPERATING'?0:opens(r)}}};
const cs=(o,c)=>sim(o,c).cost;
function optim(order,c,passes=6){if(order.length<2)return order.slice();let head=[];if(c.cur&&order.some(r=>r.id===c.cur.id)){head=order.filter(r=>r.id===c.cur.id);order=order.filter(r=>r.id!==c.cur.id)}
 const full=o=>head.concat(o);let best=order.slice(),bc=cs(full(best),c);
 const rest=order.slice(),g=[];let t=c.t0,p=c.pos;while(rest.length){let bi=0,b=1e9;rest.forEach((r,i)=>{const w=r.xy?walk(c.k,p,r.xy).m:5,a=Math.max(t+w,c.op(r));const x=(a-t+pred(r,a))/Math.sqrt(PW[r.p]);if(x<b){b=x;bi=i}});const r=rest.splice(bi,1)[0];const a=Math.max(t+(r.xy?walk(c.k,p,r.xy).m:5),c.op(r));t=a+pred(r,a)+dur(r)+c.gap;if(r.xy)p=r.xy;g.push(r)}
 const gc=cs(full(g),c);if(gc<bc){best=g;bc=gc}const h5=best.filter(r=>r.p>4).concat(best.filter(r=>r.p<=4)),hc=cs(full(h5),c);if(hc<bc){best=h5;bc=hc}
 for(let z=0;z<passes;z++){let im=false;
  for(let i=0;i<best.length;i++)for(let j=0;j<best.length;j++){if(i===j)continue;const o=best.slice(),[x]=o.splice(i,1);o.splice(j,0,x);const n=cs(full(o),c);if(n<bc-.05){best=o;bc=n;im=true}}
  for(let i=0;i<best.length-1;i++)for(let j=i+2;j<=best.length;j++){const o=best.slice(0,i).concat(best.slice(i,j).reverse(),best.slice(j));const n=cs(full(o),c);if(n<bc-.05){best=o;bc=n;im=true}}
  for(let i=0;i<best.length;i++)for(let j=i+1;j<best.length;j++){const o=best.slice();[o[i],o[j]]=[o[j],o[i]];const n=cs(full(o),c);if(n<bc-.05){best=o;bc=n;im=true}}
  if(!im)break}
 return full(best)}
/* divide as atrações do Europa-Park entre os dois dias */
function twoDays(rs){const a=ctx('ep1'),b=ctx('ep2');const score=(x,y)=>{const p=sim(x,a),q=sim(y,b);return p.cost+q.cost+Math.max(p.end,q.end)*.4};
 let win=null;for(const f of [r=>r.xy?r.xy[1]:0,r=>r.xy?-r.xy[1]:0]){const o=rs.slice().sort((x,y)=>f(x)-f(y)),h=Math.ceil(o.length/2);let A=optim(o.slice(0,h),a,3),B=optim(o.slice(h),b,3),sc=score(A,B);
  for(let z=0;z<3;z++){let im=false;for(const r of rs){const inA=A.includes(r),F=(inA?A:B).filter(x=>x!==r),G=inA?B:A;let bb=null;for(let i=0;i<=G.length;i++){const H=G.slice();H.splice(i,0,r);const n=inA?score(F,H):score(H,F);if(n<sc-.1&&(!bb||n<bb[0]))bb=[n,H]}
    if(bb){sc=bb[0];if(inA){A=F;B=bb[1]}else{B=F;A=bb[1]}im=true}}if(!im)break}
  A=optim(A,a,4);B=optim(B,b,4);sc=score(A,B);if(!win||sc<win[0])win=[sc,A,B]}
 return win}
const want=v=>R(v).filter(r=>r.p>=4&&!r.x&&r.ty!=='show'&&!doneAny(r.id,v)&&!(S.ex[K(v)]||[]).includes(r.id)&&!(r.id==='hp14'));
let SUG=null,CK='',CV=null;
function compute(){const c=ctx(),pe=pend(),key=REV+'|'+now()+'|'+V();if(key===CK)return CV;const cur=sim(pe,c);SUG=null;
 if(pe.length>1){const o=optim(pe,c),s=sim(o,c);if(cur.cost-s.cost>6&&o.some((r,i)=>r!==pe[i]))SUG={o,end:Math.round(cur.end-s.end),q:Math.round(cur.qT-s.qT)}}
 if(SUG&&S.auto){setPend(SUG.o);return compute()}
 CK=key;return CV=cur}
function setPend(o,v=V()){S.plan[v]=plan(v).filter(id=>doneAny(id,v)).concat(o.map(r=>r.id));save()}

/* ---------- mapa ---------- */
let VB=null,ZF=1,MK=null;
const D=a=>'M'+a.map(p=>p.join(' ')).join('L');
const inPoly=(x,y,q)=>{let c=false;for(let i=0,j=q.length-1;i<q.length;j=i++)if((q[i][1]>y)!==(q[j][1]>y)&&x<(q[j][0]-q[i][0])*(y-q[i][1])/(q[j][1]-q[i][1])+q[i][0])c=!c;return c};
const segd=(x,y,a,b)=>{const u=b[0]-a[0],w=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(y-a[1])*w)/(u*u+w*w||1)));return Math.hypot(a[0]+t*u-x,a[1]+t*w-y)};
function statics(){const m=P().map,ol=dec(m.ol),bd=m.bd.map(dec),wa=m.wa.map(dec),pw=m.pw.map(dec),tc=m.tc.map(dec);let h=`<path class="gnd" d="${D(ol)}Z"/>`+wa.map(q=>`<path class="wa" d="${D(q)}Z"/>`).join('');
 const pd=pw.map(D).join('');h+=`<path class="pc" d="${pd}"/><path class="pw" d="${pd}"/>`;
 const sg=[];pw.concat(tc).forEach(l=>{for(let i=1;i<l.length;i++)sg.push([l[i-1],l[i]])});const xs=ol.map(p=>p[0]),ys=ol.map(p=>p[1]);let tr='',n=7;const rnd=()=>(n=(n*16807)%2147483647)/2147483647;
 for(let x=Math.min(...xs);x<Math.max(...xs);x+=17)for(let y=Math.min(...ys);y<Math.max(...ys);y+=17){const a=x+rnd()*13,b=y+rnd()*13;if(rnd()<.35||!inPoly(a,b,ol)||bd.some(q=>inPoly(a,b,q)||q.some(z=>Math.hypot(z[0]-a,z[1]-b)<7))||wa.some(q=>inPoly(a,b,q)||q.some(z=>Math.hypot(z[0]-a,z[1]-b)<6))||P().rides.some(r=>r.xy&&Math.hypot(r.xy[0]-a,r.xy[1]-b)<11)||sg.some(q=>segd(a,b,q[0],q[1])<6.5))continue;const z=3+rnd()*2.2;tr+=`M${a.toFixed(1)} ${(b-z*2).toFixed(1)}l${z.toFixed(1)} ${(z*2.4).toFixed(1)}h${(-2*z).toFixed(1)}z`}
 h+=`<path class="tr" d="${tr}"/>`;
 let sd='',tp='';const H=5;bd.sort((a,b)=>Math.max(...a.map(p=>p[1]))-Math.max(...b.map(p=>p[1]))).forEach(q=>{q.forEach((a,i)=>{const b=q[(i+1)%q.length];sd+=`M${a[0]} ${a[1]}L${b[0]} ${b[1]}V${b[1]-H}L${a[0]} ${a[1]-H}Z`});tp+=D(q.map(p=>[p[0],p[1]-H]))+'Z'});
 h+=`<path class="bs" d="${sd}"/><path class="bt" d="${tp}"/><path class="tm" d="${m.tm.map(x=>D(dec(x))).join('')}"/><path class="tk" d="${tc.map(D).join('')}"/>`;$('#ms').innerHTML=h}
function fit(){const p=P(),q=p.rides.filter(r=>r.xy&&r.p>1).map(r=>r.xy).concat([p.ent]);const x=q.map(a=>a[0]),y=q.map(a=>a[1]),x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y),y1=Math.max(...y);const e=$('#map'),W=e.clientWidth||390,H=e.clientHeight||640,top=80,bot=$('#next').offsetHeight+18;const s=Math.max((x1-x0)/(W-104),(y1-y0)/(H-top-bot-20));VB=[(x0+x1)/2-W*s/2,y0-(top+20)*s-((H-top-bot-20)*s-(y1-y0))/2,W*s,H*s];ZF=1/s}
let PINS=[];
function view(relayout){const e=$('#map');e.setAttribute('viewBox',VB.map(x=>x.toFixed(2)).join(' '));if(!relayout)return;const z=(e.clientWidth||390)/VB[2],k=1/z;
 const pw=Math.max(2.4*k,3.6);$('.pw')?.setAttribute('stroke-width',pw);$('.pc')?.setAttribute('stroke-width',pw+1.6*k);$$('.rt').forEach(a=>{a.setAttribute('stroke-width',(a.classList.contains('n')?3:1.8)*k);a.setAttribute('stroke-dasharray',a.classList.contains('n')?'none':`${5*k} ${4*k}`)});
 const box=[],hit=(a)=>box.some(b=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]);
 for(const p of PINS){const X=p.xy[0]*z,Y=p.xy[1]*z;let l=2;if(p.force)l=0;else for(l=p.min;l<2;l++){const w=l===0?p.w/2:11;if(!hit([X-w,Y-(l?26:41),X+w,Y-3]))break}
  if(l<2){const w=l===0?p.w/2:11;box.push([X-w,Y-(l?25:40),X+w,Y-4])}p.l=l;p.g.setAttribute('transform',`translate(${p.xy[0]} ${p.xy[1]}) scale(${k})`);p.g.innerHTML=p.h[l]}
 const zi=p=>p.id?(p.force?5:4-p.l*1.5):p.w?3:9,G=$('#mp');PINS.map((p,i)=>[zi(p),-i,p]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).forEach(x=>G.append(x[2].g))}
const useI=(ty,x,y,s,c)=>`<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.8"><use href="#i-${ty}"/></svg>`;
function pinH(r,q,o){const c=o.done?'#77746a':o.dn?'#6d7274':noq(r)?'#6d7274':COL[lvl(r,q)],bg=o.next?'#a4502f':'#1b1f21',tx=o.done?'✓':o.dn?'×':q,ww=o.done||!noq(r)||o.dn?(String(tx).length>2?24:String(tx).length>1?19:15):0;
 const tag=`<rect x="-20" y="-42" width="40" height="46" fill="transparent"/><path d="M-5 -6h10l-5 6z" fill="${bg}"/><rect x="-14" y="-33" width="28" height="28" fill="${bg}" stroke="#fbfaf7" stroke-width="1.2"/>${useI(r.ty,-10,-28,20,'#f7f4ec')}<rect x="-20" y="-40" width="14" height="14" fill="#fbfaf7" stroke="#1b1f21"/><text x="-13" y="-29.300" font-size="10.500" font-weight="600" fill="#1b1f21">${SYM[r.p]}</text>${ww?`<rect x="${20-ww}" y="-40" width="${ww}" height="14" fill="${c}" stroke="#fbfaf7"/><text x="${20-ww/2}" y="-29" font-size="11.500" font-weight="600" fill="#fff">${tx}</text>`:''}`;
 const sm=`<path d="M-3 -4h6l-3 4z" fill="#1b1f21"/><rect x="-10" y="-24" width="20" height="20" fill="#1b1f21" stroke="#fbfaf7"/>${useI(r.ty,-7,-22.500,14,'#f3efe6')}<rect x="-10" y="-7" width="20" height="3" fill="${c}"/>`;
 return{h:[tag,sm,`<rect x="-4" y="-4" width="8" height="8" fill="${c}" stroke="#fbfaf7" stroke-width="1.2"/>`],w:42}}
function renderMap(){if(MK!==K()){statics();MK=K();VB=null}const c=compute(),t=now(),k=K(),ids=c.out.filter(o=>o.r);let pos=curPos(),h='';ids.forEach((o,i)=>{if(!o.r.xy)return;h=`<path class="rt${i?'':' n'}" fill="none" d="${D(walk(k,pos,o.r.xy).l)}"/>`+h;pos=o.r.xy});$('#mr').innerHTML=h;
 renderNext(c);const pl=new Set(plan()),nx=ids[0]?.r;let rs=R().filter(r=>r.xy&&(!S.hideNo||r.p>1||pl.has(r.id)));
 const ord=new Map(ids.map((o,i)=>[o.r,i]));const rank=r=>r===nx?-1:ord.has(r)?ord.get(r):50+(5-r.p)*20;rs.sort((a,b)=>rank(a)-rank(b));
 PINS=[];const F=document.createDocumentFragment(),mk=(xy,cl)=>{const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.setAttribute('class',cl);F.prepend(g);return{g,xy}};
 for(const r of rs){const d=doneAny(r.id),x=!!r.x,q=pred(r,Math.max(t,oM())),o=pinH(r,q,{done:d,dn:x||down(r),next:r===nx});const p=mk(r.xy,'pin');p.id=r.id;Object.assign(p,o);p.force=r===nx;p.min=S.only&&pl.size&&!ord.has(r)?2:d||x?1:0;if(S.only&&pl.size&&!ord.has(r)&&!d)p.g.setAttribute('opacity','.75');PINS.push(p)}
 const e=mk(P().ent,'gate');e.force=1;e.min=0;e.w=74;e.h=[`<path d="M-4 -5h8l-4 5z" fill="#ece7dc"/><rect x="-37" y="-25" width="74" height="20" fill="#ece7dc" stroke="#1b1f21"/><text y="-11" font-size="12" font-weight="600" letter-spacing=".8" fill="#1b1f21">ENTRADA</text>`];PINS.splice(1,0,e);F.append(e.g);
 const me=mk(curPos(),'me');me.force=1;me.w=0;me.min=0;me.h=['<rect x="-5" y="-5" width="10" height="10" transform="rotate(45)" fill="#2f6fae" stroke="#fff" stroke-width="2"/>'];PINS.push(me);F.append(me.g);
 $('#mp').replaceChildren(F);if(!VB)fit();view(true);
 $('#where').innerHTML=`<b>${esc(P().name)}</b><span>${isReal()&&!isVisit()?'hoje':(VIS[V()].n?VIS[V()].n+', ':'')+dl(VIS[V()].d)}</span>`;$('#clk').innerHTML=`<b>${fmt(t)}</b><span>${isReal()?(NET&&LV[k]?'ao vivo':'agora'):'ensaio'}</span>`;$('#only').setAttribute('aria-pressed',S.only)}
{const m=$('#map'),pt=new Map();let st=null,mv=0,raf=0;const px=(x,y)=>{const b=m.getBoundingClientRect();return[VB[0]+(x-b.left)/b.width*VB[2],VB[1]+(y-b.top)/b.height*VB[3]]};
 const zoom=(f,x,y,v)=>{const b=m.getBoundingClientRect(),w=Math.max(70,Math.min(b.width/ZF*2,v[2]/f)),k=w/v[2],ax=v[0]+(x-b.left)/b.width*v[2],ay=v[1]+(y-b.top)/b.height*v[3];VB=[ax-(ax-v[0])*k,ay-(ay-v[1])*k,w,v[3]*k];cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>view(true))};
 m.addEventListener('pointerdown',e=>{pt.set(e.pointerId,[e.clientX,e.clientY]);if(pt.size===1)mv=0;st={v:VB.slice(),p:new Map(pt)}});
 addEventListener('pointermove',e=>{if(!pt.has(e.pointerId)||!st)return;pt.set(e.pointerId,[e.clientX,e.clientY]);const b=m.getBoundingClientRect();if(pt.size===1){const s=st.p.get(e.pointerId),dx=e.clientX-s[0],dy=e.clientY-s[1];mv=Math.max(mv,Math.hypot(dx,dy));if(mv<6)return;VB=[st.v[0]-dx/b.width*st.v[2],st.v[1]-dy/b.height*st.v[3],st.v[2],st.v[3]];view()}
  else if(pt.size===2){const[a,c]=[...pt.values()],[p,q]=[...st.p.values()];mv=99;const cx=(a[0]+c[0])/2,cy=(a[1]+c[1])/2,ox=(p[0]+q[0])/2,oy=(p[1]+q[1])/2;const v=[st.v[0]-(cx-ox)/b.width*st.v[2],st.v[1]-(cy-oy)/b.height*st.v[3],st.v[2],st.v[3]];zoom(Math.hypot(a[0]-c[0],a[1]-c[1])/Math.max(1,Math.hypot(p[0]-q[0],p[1]-q[1])),cx,cy,v)}});
 const up=e=>{if(pt.delete(e.pointerId))st=pt.size?{v:VB.slice(),p:new Map(pt)}:null};addEventListener('pointerup',up);addEventListener('pointercancel',up);
 m.addEventListener('click',e=>{if(mv>=8)return;const z=m.clientWidth/VB[2],[x,y]=px(e.clientX,e.clientY);let b=null,d=26;for(const p of PINS){if(!p.id)continue;const dx=Math.max(0,Math.abs(x-p.xy[0])*z-(p.l===0?16:4)),dy=Math.abs((y-p.xy[1])*z+(p.l===2?0:p.l?15:22)),q=Math.hypot(dx,dy)+(p.l?p.l*5:0);if(q<d){d=q;b=p}}if(b)openRide(b.id)});
 m.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?1.2:1/1.2,e.clientX,e.clientY,VB)},{passive:false});
 $('#fit').onclick=()=>{fit();view(true)};$('#only').onclick=()=>{S.only=!S.only;save();renderMap()};addEventListener('resize',()=>{if($('#vMap').classList.contains('on')){fit();view(true)}})}
const near=p=>P().food.map(f=>[f[0],walk(K(),p,[f[1],f[2]]).m]).sort((a,b)=>a[1]-b[1]).filter((f,i,a)=>a.findIndex(z=>z[0]===f[0])===i).slice(0,2).map(f=>`${esc(f[0])} (${Math.max(1,Math.round(f[1]))} min)`).join(', ');
function renderNext(c){const o=c.out[0];let h;
 if(!o)h=`<div class="nx"><div class="n">${pend().length||!plan().length?'Seu roteiro está vazio':'Roteiro concluído'}</div></div><div class="nb"><button class="p" data-a="gen">${VIS[V()].n?'Montar os dois dias':'Montar roteiro'}</button></div>`;
 else if(o.lunch)h=`<div class="nx"><div><div class="cap">Agora</div><div class="n">Almoço</div><div class="note">Perto: ${near(o.p)}</div></div><div class="big">${lunch().dur}<small>min</small></div></div><div class="nb"><button data-a="lskip">Pular</button><button class="p" data-a="ldone">Já almoçamos</button></div>`;
 else{const r=o.r,q=o.q;h=`<div class="nx"><div><div class="cap">${o.inq?'Na fila desde '+fmt(o.arr):`Próxima, ${fmt(o.arr)}`}</div><button class="n" style="min-height:32px;text-align:left" data-o="${r.id}">${esc(nm(r))} ${pr(r.p)}</button><div class="note">${o.inq?'Saída prevista '+fmt(o.end):`${Math.max(1,Math.round(o.w))} min a pé${o.g>1?`, ${Math.round(o.g)} min livres`:''}`}</div></div><div class="big ${noq(r)?'':'q'+lvl(r,q)}">${noq(r)?'–':q}<small>min</small></div></div><div class="nb">${o.inq?`<button data-a="unq" data-i="${r.id}">Saí da fila</button>`:`<button data-a="arr" data-i="${r.id}">Cheguei</button>`}<button class="p" data-a="done" data-i="${r.id}">Fui</button></div>`}
 $('#next').innerHTML=h;$('#cr').style.bottom=$('#next').offsetHeight+5+'px'}

/* ---------- roteiro ---------- */
function renderPlan(){const c=compute(),v=V(),t=now(),ids=c.out.filter(o=>o.r),dn=plan().filter(id=>doneAny(id)===v),ot=other(v),L=lunch(),ex=(S.ex[K()]||[]).filter(id=>RB[id]);const fits=ids.filter(o=>!o.late);
 let h=`<div class="hd"><div><h2>${esc(P().name)}</h2><span class="note">${isReal()&&!isVisit()?'Hoje':WL[dt(VIS[v].d).getDay()]+', '+dl(VIS[v].d).slice(4)}, ${fmt(oM())} às ${fmt(cM())}</span></div><button class="b" data-a="clock">${fmt(t)}</button></div>`;
 if(ot)h+=`<div class="seg">${['ep1','ep2'].map(x=>`<button data-k="${x}" aria-pressed="${x===v}">${VIS[x].n}, ${dl(VIS[x].d)}</button>`).join('')}</div>`;
 h+=`<div class="k"><div><b>${ids.length?fmt(c.out.filter(o=>!o.late).at(-1)?.end??c.end):'–'}</b><small>termina</small></div><div><b>${fits.reduce((a,o)=>a+o.q,0)}′</b><small>em filas</small></div><div><b>${Math.round(fits.reduce((a,o)=>a+o.w,0))}′</b><small>andando</small></div><div><b>${fits.length+dn.length}</b><small>atrações</small></div></div>`;
 if(SUG)h+=`<div class="sg"><div>Há uma ordem melhor${SUG.end>1?`: termina ${SUG.end} min antes`:SUG.q>1?`: ${SUG.q} min a menos em filas`:''}.</div><div class="note">Começa por ${SUG.o.slice(0,3).map(r=>esc(nm(r))).join(', ')}.</div><div class="row" style="margin-bottom:0"><button class="b p" data-a="apply">Aplicar</button></div></div>`;
 if(v==='ep2'){const m=plan('ep1').filter(id=>!doneAny(id,'ep1')&&!plan().includes(id));if(m.length&&(plan('ep1').some(id=>T(id,'ep1').done!=null)||today()>=VIS.ep2.d))h+=`<div class="sg">Faltaram ${m.length} do dia 1.<div class="row" style="margin-bottom:0"><button class="b p" data-a="carry">Trazer para hoje</button></div></div>`}
 let out='',div=false;c.out.forEach(o=>{if(o.lunch){out+=`<div class="it lu"><div class="t">${fmt(o.arr)}</div><button class="m" data-a="lunch"><b>Almoço</b><small>${L.dur} min. Perto: ${near(o.p)}</small></button><button data-a="lskip" aria-label="Tirar o almoço">${ic('x')}</button><span></span></div>`;return}
  const r=o.r,d=down(r),s=T(r.id);if(o.late&&!div){div=true;out+=`<div class="dv">Não cabe até ${fmt(cM())}</div>`}
  out+=`<div class="it" data-id="${r.id}"><div class="t">${o.late?'':fmt(o.arr)}</div><button class="m" data-o="${r.id}"><b>${esc(nm(r))} ${pr(r.p)}</b><small>${o.inq?'Você está na fila':noq(r)?TY[r.ty][0]:`<span class="q${lvl(r,o.q)}">${o.q?`fila ${o.q} min`:'sem fila'}</span>`}${o.w>=1?`, ${Math.round(o.w)} min a pé`:''}${s.fix?`, sessão ${fmt(s.fix)}`:''}${d?`, <span class="q2">${s.why==='later'?'adiada':'parada'} até ${fmt(d)}</span>`:''}</small></button><button data-a="del" data-i="${r.id}" aria-label="Excluir ${esc(nm(r))} do roteiro">${ic('x')}</button><button class="g" aria-label="Mover ${esc(nm(r))}: arraste ou use as setas do teclado">${ic('g')}</button></div>`});
 h+=`<div id="its">${out||'<p class="note" style="padding:18px 0">Nenhuma atração neste dia. Monte o roteiro pelas suas prioridades ou adicione pela aba Atrações.</p>'}</div>`;
 h+=`<div class="row"><button class="b ${ids.length?'':'p'}" data-a="gen">${ot?(ids.length?'Refazer os dois dias':'Montar os dois dias'):ids.length?'Completar pelas prioridades':'Montar roteiro'}</button>${ids.length>1?'<button class="b" data-a="opt">Reordenar</button>':''}${L.off||L.done!=null?`<button class="b" data-a="lon">${L.done!=null?'Almoço feito, desfazer':'Incluir almoço'}</button>`:''}</div>`;
 if(ot&&ids.length)h+=`<p class="note">Arraste para mudar a ordem. Para passar uma atração para o outro dia, toque nela.</p>`;
 if(dn.length)h+=`<h3>Feitas</h3>`+dn.map(id=>`<div class="dn"><span>${fmt(T(id).done)}&ensp;${esc(nm(RB[id]))}</span><button data-a="undo" data-i="${id}">Desfazer</button></div>`).join('');
 if(ex.length)h+=`<h3>Excluídas do roteiro</h3>`+ex.map(id=>`<div class="dn"><span>${esc(nm(RB[id]))}</span><button data-a="add" data-i="${id}">Repor</button></div>`).join('');
 const xs=R().filter(r=>r.x);if(xs.length)h+=`<h3>Fechadas na sua visita</h3>`+xs.map(r=>`<div class="dn" style="min-height:44px">${esc(nm(r))}</div>`).join('');
 $('#plan').innerHTML=h;drag()}
function move(i,j){const o=pend();if(j<0||j>=o.length)return;const[x]=o.splice(i,1);o.splice(j,0,x);setPend(o);render()}
function drag(){const box=$('#its'),its=[...box.querySelectorAll('.it[data-id]')];its.forEach((it,from)=>{const g=it.querySelector('.g');g.onkeydown=e=>{const d=e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0;if(d){e.preventDefault();move(from,from+d);$$('#its .g')[from+d]?.focus()}};
 g.onpointerdown=e=>{e.preventDefault();g.setPointerCapture(e.pointerId);const y=e.clientY,sc=$('#vPlan'),s0=sc.scrollTop,rc=its.map(x=>x.getBoundingClientRect());let to=from;it.classList.add('dr');
  const mv=e=>{const b=sc.getBoundingClientRect();if(e.clientY<b.top+60)sc.scrollTop-=10;if(e.clientY>b.bottom-60)sc.scrollTop+=10;const dy=e.clientY-y+sc.scrollTop-s0,cy=rc[from].top+rc[from].height/2+dy;to=rc.filter((r,i)=>i!==from&&r.top+r.height/2<cy).length;it.style.transform=`translateY(${dy}px)`;its.forEach((x,i)=>{if(x!==it)x.style.transform=from<to&&i>from&&i<=to?`translateY(${-rc[from].height}px)`:from>to&&i>=to&&i<from?`translateY(${rc[from].height}px)`:''})};
  const end=()=>{g.removeEventListener('pointermove',mv);its.forEach(x=>x.style.transform='');it.classList.remove('dr');if(to!==from)move(from,to)};g.addEventListener('pointermove',mv);g.addEventListener('pointerup',end,{once:true});g.addEventListener('pointercancel',end,{once:true})}})}

/* ---------- lista ---------- */
function renderList(){const t=Math.max(now(),oM()),q=nz($('#q').value),pos=curPos(),pl=new Set(plan());$$('#sort button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===S.sort));
 let rs=R().filter(r=>!q||nz(r.n+' '+r.r).includes(q));const w=r=>noq(r)?null:pred(r,t),ds=r=>r.xy?walk(K(),pos,r.xy).m:99;
 const row=r=>{const d=doneAny(r.id),x=w(r),dn=down(r);return`<div class="li" data-o="${r.id}">${ic(r.ty)}<div><b>${esc(nm(r))}</b><small>${r.x?'Fechada na sua visita':d?'Feita'+(d!==V()?' no '+VIS[d].n.toLowerCase():''):dn?'Fora do ar agora':esc(r.r)+(r.xy?`, ${Math.max(1,Math.round(ds(r)))} min`:'')}</small></div><div class="wt ${x==null||r.x?'':'q'+lvl(r,x)}">${r.x||x==null?'':x}</div>${r.x?'<span></span>':`<button class="ad" data-a="tog" data-i="${r.id}" aria-pressed="${pl.has(r.id)}" aria-label="${pl.has(r.id)?'Tirar do':'Pôr no'} roteiro">${pl.has(r.id)?'✓':'+'}</button>`}</div>`};
 let h='';if(S.sort==='p')for(const p of[5,4,3,2,1]){const g=rs.filter(r=>r.p===p);if(g.length)h+=`<div class="gh">${pr(p)}<span>${PN[p]}</span></div>`+g.sort((a,b)=>(!!a.x-!!b.x)||(w(b)??-1)-(w(a)??-1)).map(row).join('')}
 else{rs=rs.filter(r=>r.p>1&&!r.x&&(S.sort!=='w'||w(r)!=null));rs.sort((a,b)=>S.sort==='w'?w(a)-w(b)||b.p-a.p:ds(a)-ds(b));h=rs.map(row).join('')}
 $('#list').innerHTML=h||'<p class="note" style="padding:18px 0">Nada encontrado.</p>'}

/* ---------- navegação entre dias ---------- */
const setSeg=()=>sets().length>1?`<div class="seg">${sets().map((s,i)=>`<button data-ns="${i}" aria-pressed="${nav().s===i}">${s.l}</button>`).join('')}</div>`:'';
function navH(){const n=nav(),s=sets()[n.s],d=s.d[n.d];return setSeg()+`<div class="nav"><button data-nd="-1" aria-label="Dia anterior" ${n.d<0?'disabled':''}>${ic('l')}</button><div>${d?`<span>${WL[dt(d[0]).getDay()]}, ${dt(d[0]).getDate()} ${MO[dt(d[0]).getMonth()]} 2026</span><small>parque ${d[1]}% cheio</small>`:`<span>Média dos ${s.d.length} dias</span><small>${s.l}, 2026</small>`}</div><button data-nd="1" aria-label="Próximo dia" ${n.d>=s.d.length-1?'disabled':''}>${ic('r')}</button></div>`}
function step(d){const n=nav();n.d=Math.max(-1,Math.min(sets()[n.s].d.length-1,n.d+d));NA()}
let NA=()=>{};
const swipe=el=>{let x=null;el.addEventListener('pointerdown',e=>x=[e.clientX,e.clientY]);el.addEventListener('pointerup',e=>{if(!x)return;const d=e.clientX-x[0];if(Math.abs(d)>45&&Math.abs(d)>Math.abs(e.clientY-x[1])*1.5)step(d<0?1:-1);x=null})};
function yax(mx,Y,L,W){let g='';const st=mx>120?60:mx>60?30:mx>30?20:10;for(let v=0;v<=mx;v+=st)g+=`<path d="M${L} ${Y(v)}H${W}" stroke="#30373a"/><text x="${L-6}" y="${Y(v)+4}" text-anchor="end">${v}</text>`;return g}
/* gráfico do dia, no estilo do Queue-Times: leitura a cada 15 min, com as paradas marcadas */
function chart(r){const g=$('#c1');if(!g)return;const n=nav(),W=g.clientWidth||350,H=190,L=30,T0=12,B=24,av=series(r,n.s,-1),sr=n.d>=0?series(r,n.s,n.d):null,o=Math.min(oM(),540),c=Math.max(cM(),1080);
 const lg=(S.log[r.id]||[]).filter(e=>e[3]===today());const all=(sr||[]).concat(av||[]).filter(z=>z!=null).concat(n.d<0?lg.map(e=>e[1]):[]);const pk=n.d<0&&r.h?Math.max(...r.h[n.s].flatMap(q=>[...q].map(val).filter(z=>z!=null)),0):0;const mx=Math.max(20,...all,pk)*1.08,X=m=>L+(m-o)/(c-o)*(W-L-6),Y=v=>T0+(1-v/mx)*(H-T0-B);
 let h=yax(mx,Y,L,W-6);for(let m=o;m<=c;m+=120)h+=`<text x="${X(m)}" y="${H-5}" text-anchor="${m===c?'end':'middle'}">${m/60}h</text>`;
 const line=(a)=>{let d='',on=false;a.forEach((v,i)=>{if(v==null){on=false;return}d+=(on?'L':'M')+X(547.5+15*i).toFixed(1)+' '+Y(v).toFixed(1);on=true});return d};
 if(n.d<0){if(r.h){const lo=[],hi=[];for(let b=0;b<36;b++){const x=r.h[n.s].map(q=>val(q[b])).filter(z=>z!=null);if(x.length>1){lo.push([X(547.5+15*b),Y(Math.min(...x))]);hi.push([X(547.5+15*b),Y(Math.max(...x))])}}if(lo.length)h+=`<path d="${D(hi)}L${D(lo.reverse()).slice(1)}Z" fill="var(--acc)" opacity=".16"/>`}
  if(av)h+=`<path d="${line(av)}" fill="none" stroke="var(--acc)" stroke-width="2.2"/>`;
  const t=now();if(t>=o&&t<=c)h+=`<path d="M${X(t)} ${T0}V${H-B}" stroke="#ebe7de" stroke-dasharray="2 3"/><rect x="${X(t)-4}" y="${Y(pred(r,t))-4}" width="8" height="8" fill="#ebe7de"/>`;
  if(lg.length>1)h+=`<path d="${D(lg.map(e=>[X(e[0]),Y(e[1])]))}" fill="none" stroke="#7fb0de" stroke-width="2"/>`;lg.forEach(e=>h+=`<rect x="${X(e[0])-2.5}" y="${Y(e[1])-2.5}" width="5" height="5" fill="#7fb0de"/>`)}
 else{if(av)h+=`<path d="${line(av)}" fill="none" stroke="#6d7274" stroke-width="1.2" stroke-dasharray="3 3"/>`;const q=r.h[n.s][n.d]||'';[...q].forEach((ch,i)=>{if(ch==='-')h+=`<rect x="${X(540+15*i)}" y="${Y(0)-3}" width="${(X(555)-X(540)+.5).toFixed(1)}" height="6" fill="#b4503f"/>`});if(sr)h+=`<path d="${line(sr)}" fill="none" stroke="var(--acc)" stroke-width="2.2"/>`;else h+=`<text x="${W/2}" y="${H/2}" text-anchor="middle">Não funcionou neste dia</text>`}
 g.setAttribute('height',H);g.innerHTML=h}
function bars(r){const g=$('#c2');if(!g)return;const n=nav(),ds=sets()[n.s].d,W=g.clientWidth||350,H=130,B=36,st=ds.map((_,i)=>r?stat(r,n.s,i):{a:ds[i][1],m:ds[i][1]}),mx=Math.max(20,...st.filter(Boolean).map(s=>s.m)),bw=W/ds.length,Y=v=>16+(1-v/mx)*(H-B-16);
 g.setAttribute('height',H);g.innerHTML=ds.map((d,i)=>{const s=st[i],x=i*bw+bw*.17,w=bw*.66,on=n.d===i;return`<g class="db" data-day="${i}"><rect x="${i*bw}" y="0" width="${bw}" height="${H}" fill="${on?'#23282b':'transparent'}"/>${s?`${r?`<rect x="${x}" y="${Y(s.m)}" width="${w}" height="${Y(0)-Y(s.m)}" fill="var(--acc)" opacity=".28"/>`:''}<rect x="${x}" y="${Y(s.a)}" width="${w}" height="${Math.max(1,Y(0)-Y(s.a))}" fill="var(--acc)" opacity="${on?1:.8}"/><text x="${x+w/2}" y="${Y(r?s.m:s.a)-4}" text-anchor="middle" style="fill:var(--ink)">${Math.round(s.a)}${r?'':'%'}</text>`:`<text x="${x+w/2}" y="${Y(0)-4}" text-anchor="middle">–</text>`}<text x="${x+w/2}" y="${H-20}" text-anchor="middle" style="${on?'fill:var(--ink)':''}">${WD[dt(d[0]).getDay()]}</text><text x="${x+w/2}" y="${H-5}" text-anchor="middle" style="${on?'fill:var(--ink)':''}">${dt(d[0]).getDate()}/${dt(d[0]).getMonth()+1}</text></g>`}).join('')}

/* ---------- ficha da atração ---------- */
let OPEN=null,OT=0;
function openRide(id){OPEN=id;OT=Date.now();renderRide();$('#sh').scrollTop=0;show()}
const show=()=>{$('#sh').classList.add('on');$('#sc').classList.add('on')};
function closeAll(){OPEN=null;['#sh','#sc','#dr'].forEach(s=>$(s).classList.remove('on'));$('#menu').setAttribute('aria-expanded','false');NA=()=>render()}
const hd=(t,s='')=>`<div class="sh"><div><h2>${t}</h2>${s}</div><button data-a="close" aria-label="Fechar">${ic('x')}</button></div>`;
function renderRide(){const r=RB[OPEN];if(!r)return;NA=()=>{const s=$('#sh').scrollTop;renderRide();$('#sh').scrollTop=s};const t=Math.max(now(),oM()),s=T(r.id),n=nav(),inP=plan().includes(r.id),q=pred(r,t),d=doneAny(r.id),dn=down(r),sd=stat(r,n.s,n.d),x=lvr(r),ot=other(V()),op=opens(r);
 let h=hd(`${esc(nm(r))}`,`<div class="note" style="display:flex;gap:8px;align-items:center;margin-top:5px">${pr(r.p)} ${TY[r.ty][0]}, ${esc(r.r)}</div>`);h+=`<p>${esc(r.t)}</p>`;
 if(r.x){$('#sh').innerHTML=h+'<div class="sg">Estará fechada durante a sua visita, então fica fora dos roteiros.</div>'+(r.h?hh(r,sd):'');chart(r);bars(r);return}
 h+=`<div class="row">${d?`<button class="b" data-a="undo" data-i="${r.id}">Desfazer “fui”</button>`:`<button class="b p" data-a="done" data-i="${r.id}">Fui</button>${S.cur[V()]?.id===r.id?`<button class="b" data-a="unq" data-i="${r.id}">Saí da fila</button>`:`<button class="b" data-a="arr" data-i="${r.id}">Cheguei</button>`}`}${inP?`<button class="b" data-a="del" data-i="${r.id}">Excluir do roteiro</button>`:`<button class="b" data-a="add" data-i="${r.id}">Pôr no roteiro</button>`}${inP&&!d&&pend()[0]!==r?`<button class="b" data-a="first" data-i="${r.id}">Ir agora</button>`:''}${ot&&inP&&!d?`<button class="b" data-a="swap" data-i="${r.id}">Passar para o ${VIS[ot].n.toLowerCase()}</button>`:''}</div>`;
 if(!noq(r)){h+=`<div class="st"><div><b class="${dn?'q2':'q'+lvl(r,q)}">${dn?'×':q+'′'}</b><small>${dn?'fora do ar':(liveNow(r)?'agora':'previsão ')+(liveNow(r)?'':fmt(t))}</small></div><div><b>${sd?Math.round(sd.a)+'′':'–'}</b><small>média</small></div><div><b>${sd?Math.round(sd.m)+'′':'–'}</b><small>pico</small></div></div>`;
  if(x)h+=`<p class="note">Ao vivo às ${fmt(x.at)}: ${x.w!=null&&x.s==='OPERATING'?x.w+' min de fila':{OPERATING:'aberta, sem fila informada',DOWN:'parada',CLOSED:'fechada',REFURBISHMENT:'em reforma'}[x.s]||x.s}.</p>`;
  if(op>oM()+10)h+=`<p class="note">Costuma abrir só às ${fmt(op)}, e o roteiro já considera isso.</p>`;
  if(!d)h+=`<div class="lv" style="margin:12px 0"><input id="li" type="number" inputmode="numeric" min="0" max="300" placeholder="min" aria-label="Fila na placa, em minutos"><button class="b" data-a="live" data-i="${r.id}">Informar fila</button><button class="b" data-a="broke" data-i="${r.id}">${s.nb>now()&&s.why==='down'?'Voltou':'Quebrada'}</button><button class="b" data-a="later" data-i="${r.id}">Mais tarde</button></div>`}
 if(r.ty==='show'){const z=(x?.sh||[]).filter(m=>m>=now()-5);if(z.length)h+=`<h3>Sessões de hoje</h3><div class="row">${z.slice(0,8).map(m=>`<button class="b" data-fx="${m}">${fmt(m)}</button>`).join('')}</div>`;h+=`<div class="lv"><input id="fi" type="time" style="width:130px" value="${s.fix?fmt(s.fix):''}" aria-label="Horário da sessão"><button class="b" data-a="fix" data-i="${r.id}">Fixar horário</button></div>`}
 if(r.h)h+=hh(r,sd);$('#sh').innerHTML=h;if(r.h){chart(r);bars(r);swipe($('#c1'))}}
function hh(r,sd){const n=nav();return`<h3>Filas por dia</h3>${navH()}<svg class="ch" id="c1"></svg><p class="note">${n.d<0?`Linha: média de cada horário. Faixa: do dia mais vazio ao mais cheio.${(S.log[r.id]||[]).some(e=>e[3]===today())?' Azul: filas de hoje.':''}`:`Leituras do dia a cada 15 min. Tracejado: média do período.${sd&&sd.up<99?` Vermelho: parada (funcionou ${Math.round(sd.up)}% do tempo).`:''}`}</p><svg class="ch" id="c2" style="margin-top:14px"></svg><p class="note">Toque em um dia. Número: média; barra clara: pico.</p>`}

/* ---------- aba filas ---------- */
function renderData(){NA=()=>{const s=$('#vData').scrollTop;renderData();$('#vData').scrollTop=s};const n=nav(),b=base(),same=b.s===n.s&&b.d===n.d,o=oM()/60,c=Math.min(18,cM()/60),hs=[];for(let i=Math.floor(o);i<c;i++)hs.push(i);
 const rs=R().filter(r=>r.h&&!r.x).map(r=>[r,stat(r,n.s,n.d)]).filter(x=>x[1]).sort((a,b)=>b[1].a-a[1].a).slice(0,16);const mx=Math.max(20,...rs.map(x=>x[1].m));
 let h=`<div class="hd"><h2>${esc(P().name)}</h2></div>${navH()}<svg class="ch" id="c2"></svg><p class="note">Lotação do parque em cada dia. Toque para abrir.</p><div class="row">${same?`<span class="note">O roteiro usa ${n.d<0?'esta média':'este dia'} como base.</span>`:`<button class="b" data-a="base">Usar ${n.d<0?'esta média':'este dia'} no roteiro</button>`}</div>`;
 h+=`<h3>Hora a hora</h3><div class="hm" style="grid-template-columns:minmax(0,1fr) repeat(${hs.length},minmax(24px,30px))"><span></span>${hs.map(x=>`<span class="note">${x}</span>`).join('')}${rs.map(([r])=>{const q=series(r,n.s,n.d);return`<button class="n" data-o="${r.id}">${esc(nm(r))}</button>`+hs.map(x=>{const z=q.slice((x-9)*4,(x-9)*4+4).filter(v=>v!=null);if(!z.length)return'<span style="color:var(--line)">·</span>';const v=z.reduce((a,y)=>a+y,0)/z.length;return`<span style="background:color-mix(in srgb,var(--acc) ${Math.round(8+v/mx*85)}%,var(--bg));${v/mx>.62?'color:#15181a':''}">${Math.round(v)}</span>`}).join('')}).join('')}</div><p class="note" style="margin-top:8px">Fila média em minutos. Um ponto indica que estava fechada naquela hora.</p>`;
 h+=`<p class="note" style="margin-top:22px">Histórico: <a href="https://queue-times.com/" target="_blank" rel="noopener">Powered by Queue-Times.com</a>. Ao vivo: <a href="https://themeparks.wiki/" target="_blank" rel="noopener">ThemeParks.wiki</a>.</p>`;$('#data').innerHTML=h;bars(null)}

/* ---------- barra lateral e ajustes ---------- */
function drawer(){$('#dr').innerHTML=`<p class="cap">Parques da viagem</p>`+Object.entries(VIS).map(([v,x])=>`<button class="pk" data-k="${v}" aria-pressed="${v===V()}"><b>${esc(DATA[x.k].name)}${x.n?', '+x.n.toLowerCase():''}</b><small>${WL[dt(x.d).getDay()]}, ${dl(x.d).slice(4)}</small></button>`).join('')+`<button class="pk" data-a="cfg"><b>Ajustes</b><small>Hora, pausas, ao vivo, seus dados</small></button>`;$('#dr').classList.add('on');$('#sc').classList.add('on');$('#menu').setAttribute('aria-expanded','true');OT=Date.now()}
const ago=l=>{if(!l)return'';const m=Math.round((Date.now()-new Date(l))/6e4);return m<60?`há ${m} min`:m<2880?`há ${Math.round(m/60)} h`:`em ${new Date(l).toLocaleDateString('pt-BR')}`};
function clockH(){const t=Math.max(oM(),Math.min(cM(),now()));return`<div class="seg"><button data-a="real" aria-pressed="${isReal()}">Hora real</button><button data-a="simu" aria-pressed="${!isReal()}">Ensaio</button></div>${isReal()?`<p style="font-size:40px;font-weight:300;margin:10px 0 0">${fmt(now())}</p><p class="note">Horário da Alemanha, com as filas ao vivo.${isVisit()?'':' '+esc(P().name)+': '+(todT()||'horário de hoje indisponível')+'.'}</p>`:`<p style="font-size:40px;font-weight:300;margin:10px 0 0" id="ct">${fmt(t)}</p><input type="range" id="cr2" min="${oM()}" max="${cM()}" step="5" value="${t}" aria-label="Hora do ensaio"><p class="note">${todT()?esc(P().name)+': '+todT()+'. ':''}Com o parque aberto, e nos dias da visita, o app muda sozinho para a hora real.</p>`}`}
function wireClock(){const e=$('#cr2');if(e)e.oninput=()=>{S.sim[V()]=+e.value;$('#ct').textContent=fmt(+e.value);save();render()}}
function sheet(h){OPEN=null;$('#dr').classList.remove('on');$('#sh').innerHTML=h;$('#sh').scrollTop=0;OT=Date.now();show();wireClock()}
let SF=null;
function clockS(){SF=clockS;sheet(hd('Hora do parque')+clockH())}
function lunchS(){SF=lunchS;const L=lunch();sheet(hd('Almoço')+`<div class="f"><label for="la">Por volta das</label><input id="la" type="time" step="900" value="${fmt(L.at)}"></div><div class="f"><label for="ld">Duração</label><select id="ld">${[30,45,60,75,90].map(m=>`<option value="${m}" ${m===L.dur?'selected':''}>${m} min</option>`).join('')}</select></div>`);$('#la').onchange=e=>{const[h,m]=e.target.value.split(':').map(Number);if(!isNaN(h)){S.lunch[V()]={...L,at:h*60+m,dur:lunch().dur};save();render()}};$('#ld').onchange=e=>{S.lunch[V()]={...lunch(),dur:+e.target.value};save();render()}}
function cfgS(){SF=cfgS;const H=hours(),tm=m=>fmt(m);sheet(hd('Ajustes')+`<h3 style="margin-top:6px">Hora</h3>${clockH()}<h3>Ritmo do dia</h3><div class="f"><label for="gp">Intervalo entre atrações</label><select id="gp">${[0,5,10,15,20].map(m=>`<option value="${m}" ${m===S.gap?'selected':''}>${m} min</option>`).join('')}</select></div><div class="f"><span>Almoço, ${fmt(lunch().at)}, ${lunch().dur} min</span><button class="b" data-a="lunch">Mudar</button></div><div class="f"><label for="au">Reordenar sozinho quando algo mudar</label><input type="checkbox" id="au" ${S.auto?'checked':''}></div><div class="f"><label for="no">Mostrar “não ir” no mapa</label><input type="checkbox" id="no" ${S.hideNo?'':'checked'}></div>
 <h3>Horário do ${esc(P().name)}</h3><div class="f"><span>${S.hours[K()]?'Definido por você':S.sched[V()]||K()==='ep'?'Publicado para a sua data':'Baseado em 2026, o de 2027 ainda não saiu'}</span><span style="display:flex;gap:6px"><input type="time" id="ho" value="${tm(H[0])}" aria-label="Abre"><input type="time" id="hc" value="${tm(H[1])}" aria-label="Fecha"></span></div>
 <h3>Filas ao vivo</h3>${Object.keys(TP).map(k=>{const l=LV[k];return`<div class="f"><span>${esc(DATA[k].name)}</span><span class="note" style="text-align:right">${l?(todT(k)?todT(k)+(tod(k).h?`<br>${l.n} filas, dado de ${ago(l.last)}`:''):`último dado ${ago(l.last)}`):NET===false?'sem acesso daqui':'sem leitura ainda'}</span></div>`}).join('')}<div class="row"><button class="b" data-a="test">Testar agora</button></div>${NET===false?'<p class="note">Dentro do Claude a página não pode buscar as filas. No endereço do GitHub elas entram sozinhas.</p>':''}
 <h3>Seus dados</h3><p class="note">Tudo fica salvo neste aparelho a cada toque.</p><div class="row"><button class="b" data-a="bk">Copiar backup</button><button class="b" data-a="rs">Restaurar</button><button class="b" data-a="rz">Apagar…</button></div><div id="zz"></div><p class="note" style="margin-top:20px">Mapa e trilhos: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>. Prioridades: planilha Alemanha.</p>`);
 $('#gp').onchange=e=>{S.gap=+e.target.value;save();render()};$('#au').onchange=e=>{S.auto=e.target.checked;save();render()};$('#no').onchange=e=>{S.hideNo=!e.target.checked;save();render()};const hf=()=>{const p=s=>{const[h,m]=$(s).value.split(':').map(Number);return h*60+m},a=p('#ho'),b=p('#hc');if(b>a){S.hours[K()]=[a,b];save();render()}};$('#ho').onchange=$('#hc').onchange=hf}

/* ---------- ações ---------- */
let TT,UN=null;function toast(m,undo){UN=undo||null;$('#to').innerHTML=`<span>${esc(m)}</span>${undo?'<button data-a="undoT">Desfazer</button>':''}`;$('#to').classList.add('on');clearTimeout(TT);TT=setTimeout(()=>$('#to').classList.remove('on'),undo?5000:2600)}
const snapS=()=>{const j=JSON.stringify(S);return()=>{S=JSON.parse(j);save();render()}};
function gen(){const v=V(),u=snapS();if(other(v)){S.sim.ep1??=oM('ep1');const keep=plan('ep1').concat(plan('ep2')).filter(id=>!doneAny(id,'ep1'));const rs=[...new Set(want('ep1').concat(keep.map(id=>RB[id])))];const started=plan('ep1').concat(plan('ep2')).some(id=>doneAny(id,'ep1'));
  if(started&&v==='ep2'){const o=optim([...new Set(pend().concat(rs))],ctx());setPend(o);S.plan.ep1=plan('ep1').filter(id=>doneAny(id,'ep1'))}
  else{const[,A,B]=twoDays(rs);S.plan.ep1=plan('ep1').filter(id=>doneAny(id,'ep1'));S.plan.ep2=plan('ep2').filter(id=>doneAny(id,'ep2'));S.plan.ep1.push(...A.map(r=>r.id));S.plan.ep2.push(...B.map(r=>r.id))}}
 else setPend(optim([...new Set(pend().concat(want(v)))],ctx()));VB=null;save();render();toast(other(v)?'Atrações divididas entre os dois dias':'Roteiro montado',u)}
function act(a,id,el){const t=now(),v=V(),r=id&&RB[id],k=K();
 const A={close:closeAll,undoT(){$('#to').classList.remove('on');UN?.()},gen,cfg:cfgS,clock:clockS,lunch:lunchS,
  apply(){const u=snapS();setPend(SUG.o);toast('Nova ordem aplicada',u)},opt(){const u=snapS();setPend(optim(pend(),ctx()));toast('Roteiro reordenado',u)},
  arr(){if(!plan().includes(id))S.plan[v]=[...plan(),id];const o=pend().filter(x=>x!==r);if(!doneAny(id))setPend([r,...o]);const c=compute().out.find(o=>o.r===r);if(!isReal())S.sim[v]=Math.round(Math.max(t,S.last[v]!=null&&c?t+(c.w||0):c?c.arr:t));S.cur[v]={id,t:Math.max(now(),oM())};if(r.xy)S.pos[v]=r.xy;save();toast('Chegada registrada, horários recalculados')},
  unq(){delete S.cur[v];save()},
  done(){const u=snapS(),c=compute().out.find(o=>o.r===r);const e=isReal()?t:Math.round(c?c.end:Math.max(t,oM())+pred(r,t)+dur(r));if(!isReal())S.sim[v]=Math.min(cM(),e);const w=TW(id);w.done=e;delete w.nb;if(!plan().includes(id))S.plan[v].push(id);if(r.xy)S.pos[v]=r.xy;S.last[v]=e;delete S.cur[v];save();if(OPEN)closeAll();toast(`${nm(r)} feita às ${fmt(e)}`,u)},
  undo(){delete TW(id,doneAny(id)||v).done;if(!plan().includes(id))S.plan[v].push(id);save()},
  del(){const u=snapS();S.plan[v]=plan().filter(x=>x!==id);S.ex[k]=[...new Set([...(S.ex[k]||[]),id])];if(S.cur[v]?.id===id)delete S.cur[v];save();if(OPEN)closeAll();toast(`${nm(r)} saiu do roteiro`,u)},
  add(){if(doneAny(id))delete TW(id,doneAny(id)).done;S.ex[k]=(S.ex[k]||[]).filter(x=>x!==id);if(!plan().includes(id)){const o=pend(),c=ctx();let b=null;for(let i=0;i<=o.length;i++){const z=o.slice();z.splice(i,0,r);const n=cs(z,c);if(!b||n<b[0])b=[n,z]}setPend(b[1])}save();toast(`${nm(r)} no roteiro`)},
  tog(){plan().includes(id)?A.del():A.add()},first(){setPend([r,...pend().filter(x=>x!==r)]);closeAll()},
  swap(){const o=other(v);S.plan[v]=plan().filter(x=>x!==id);if(!plan(o).includes(id)){const p=pend(o),c=ctx(o);let b=null;for(let i=0;i<=p.length;i++){const z=p.slice();z.splice(i,0,r);const n=cs(z,c);if(!b||n<b[0])b=[n,z]}setPend(b[1],o)}save();closeAll();toast(`${nm(r)} passou para o ${VIS[o].n.toLowerCase()}`)},
  carry(){const m=plan('ep1').filter(x=>!doneAny(x,'ep1')&&!plan('ep2').includes(x));S.plan.ep1=plan('ep1').filter(x=>doneAny(x,'ep1'));setPend(optim(pend().concat(m.map(x=>RB[x])),ctx()))},
  live(){const n=parseInt($('#li').value,10);if(isNaN(n))return toast('Digite os minutos da placa');const h=Math.round(hist(r,Math.max(t,oM())));TW(id).live=[n,Math.max(t,oM())];logW(id,t,n,'m');save();toast(n>h*1.25?`Acima do normal para a hora (${h} min)`:n<h*.75?`Abaixo do normal para a hora (${h} min)`:'Dentro do normal para a hora')},
  broke(){const s=TW(id);if(s.nb>t&&s.why==='down'){delete s.nb;delete s.why}else{s.nb=Math.max(t,oM())+45;s.why='down';if(S.cur[v]?.id===id)delete S.cur[v];toast('O roteiro tenta de novo em 45 min')}save()},
  later(){const s=TW(id);s.nb=Math.max(t,oM())+60;s.why='later';if(S.cur[v]?.id===id)delete S.cur[v];save();toast('Adiada em 1 hora')},
  fix(){const x=$('#fi').value;if(x){const[h,m]=x.split(':').map(Number);TW(id).fix=h*60+m;if(!plan().includes(id))S.plan[v].push(id)}else delete TW(id).fix;save();toast(x?'Horário fixado':'Horário removido')},
  ldone(){const u=snapS();const c=compute().out.find(o=>o.lunch);if(!isReal()&&c)S.sim[v]=Math.min(cM(),Math.round(c.end));S.lunch[v]={...lunch(),done:now()};S.last[v]=null;save();toast('Almoço feito, horários recalculados',u)},
  lskip(){const u=snapS();S.lunch[v]={...lunch(),off:true};save();toast('Almoço fora do roteiro',u)},lon(){S.lunch[v]={at:lunch().at,dur:lunch().dur};save()},
  base(){S.base[k]={...nav()};save();toast('Base do roteiro atualizada')},
  real(){S.mode='real'+today();save();SF?.();refresh()},simu(){S.mode='sim'+today();save();SF?.()},
  async test(){toast('Consultando os três parques…');await Promise.all(Object.keys(TP).flatMap(x=>[pull(x),todayS(x)]));cfgS();render();toast(NET?'Conexão ao vivo funcionando':'Sem acesso ao vivo daqui')},
  bk(){const j=JSON.stringify(S),ok=()=>toast('Backup copiado, cole numa nota'),alt=()=>{const t=document.createElement('textarea');t.value=j;document.body.append(t);t.select();const r=document.execCommand('copy');t.remove();r?ok():toast('Não foi possível copiar')};navigator.clipboard?navigator.clipboard.writeText(j).then(ok,alt):alt()},
  rs(){$('#zz').innerHTML='<textarea id="rt" rows="4" aria-label="Backup" placeholder="Cole o backup"></textarea><button class="b p" data-a="rg">Restaurar</button>'},
  rg(){try{const o=JSON.parse($('#rt').value);if(!o.plan)throw 0;S=load(o);save();closeAll();toast('Dados restaurados')}catch(e){toast('Este texto não é um backup válido')}},
  rz(){$('#zz').innerHTML=`<p>Apagar não tem volta.</p><div class="row"><button class="b" data-a="z1">Só ${esc(P().name)}</button><button class="b" data-a="z2">Tudo</button></div>`},
  z1(){for(const x in VIS)if(K(x)===k){for(const m of['plan','pos','sim','last','cur','lunch'])delete S[m][x];for(const y in S.ts)if(y.startsWith(x+'|'))delete S.ts[y]}delete S.ex[k];for(const z of DATA[k].rides)delete S.log[z.id];save();closeAll();toast('Dados apagados')},z2(){S=fresh();save();closeAll();toast('Tudo apagado')}};
 const f=A[a];if(!f)return;f();if(!['close','undoT','gen','cfg','clock','lunch','bk','rs','rz','test','real','simu'].includes(a)||a==='close')render()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a],[data-o],[data-k],[data-v],[data-s],[data-nd],[data-ns],[data-day],[data-fx]');if(!b||b.disabled)return;const d=b.dataset;
 if(d.a)return act(d.a,d.i,b);if(d.o)return openRide(d.o);
 if(d.k){S.visit=d.k;save();closeAll();render();refresh();return}
 if(d.v){$$('.v').forEach(x=>x.classList.toggle('on',x.id===d.v));$$('nav button').forEach(x=>x.removeAttribute('aria-current'));b.setAttribute('aria-current','page');render();return}
 if(d.s){S.sort=d.s;save();renderList();return}
 if(d.nd)return step(+d.nd);if(d.ns){const n=nav();n.s=+d.ns;n.d=-1;return NA()}if(d.day){const n=nav();n.d=n.d===+d.day?-1:+d.day;return NA()}
 if(d.fx){TW(OPEN).fix=+d.fx;if(!plan().includes(OPEN))S.plan[V()].push(OPEN);save();toast('Sessão das '+fmt(+d.fx)+' no roteiro');render()}});
$('#menu').onclick=$('#where').onclick=drawer;$('#clk').onclick=clockS;$('#q').oninput=renderList;$('#sc').onclick=()=>{if(Date.now()-OT>450)closeAll()};addEventListener('keydown',e=>{if(e.key==='Escape')closeAll()});
function render(){document.documentElement.dataset.park=K();const v=$('.v.on').id;if(v==='vMap')renderMap();if(v==='vPlan')renderPlan();if(v==='vList')renderList();if(v==='vData')renderData();if(OPEN){const s=$('#sh').scrollTop;renderRide();$('#sh').scrollTop=s}}
async function refresh(){newDay();await Promise.all([pull(),todayS(K())]);render()}
render();document.fonts?.ready.then(()=>{if($('#vMap').classList.contains('on')&&VB){fit();view(true)}});
(async()=>{const got=await recover();READY=true;newDay();render();save();await refresh();if(NET){for(const k in TP)if(k!==K())await Promise.all([pull(k),todayS(k)]);await sched();render()}})();
setInterval(()=>{if(document.visibilityState==='visible')refresh()},300000);setInterval(()=>{if(isReal()&&document.visibilityState==='visible'&&!$('.dr'))render()},60000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){if(READY)save()}else refresh()});
if(location.hostname.endsWith('github.io')&&'serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
/* botão voltar do Android: fecha painel, depois volta ao mapa, depois sai */
window.__back=()=>{if($('#sh').classList.contains('on')||$('#dr').classList.contains('on')){closeAll();return true}if(!$('#vMap').classList.contains('on')){$('nav [data-v=vMap]').click();return true}return false};
window.__T={tod,todT,isReal,hours,get S(){return S},sim,ctx,pend,plan,compute,act,RB,VIS,opens,pred,hist,stat,nav,render,load,LV,pull,PINS:()=>PINS,doneAny,fmt,nm};
}
