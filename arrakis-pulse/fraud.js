// Spice Ledger: fraud detection (all data is made up)
const NAMES=['Sietch Traders','Shield Wall Co','Deep Desert Guild','New Dune Brokers'];
// delivery, quality, feedback, clean record, history (null = new seller)
const FACTORS=[[95,90,85,100,80],[80,85,70,75,60],[50,55,40,35,40],null];
const WEIGHT=[.3,.25,.2,.15,.1];
const BUYERS={'Arrakeen Depot':200,'Carthag Market':150,'Unknown buyer':0}; // usual quantity, 0 = new
const START_SALES=[[0,'Arrakeen Depot',200,10,'10:15'],[1,'Carthag Market',150,10,'11:00'],[2,'Carthag Market',650,15,'13:20'],
 [3,'Unknown buyer',100,10,'02:00'],[3,'Unknown buyer',100,10,'02:03'],[3,'Unknown buyer',250,10,'02:06'],[2,'Unknown buyer',400,5,'23:30']];
let ledger=[];
const mins=t=>+t.slice(0,2)*60+ +t.slice(3);
const text=r=>[r.s,r.b,r.q,r.p,r.t].join('|');
async function sha(x){const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x));return[...new Uint8Array(h)].map(n=>n.toString(16).padStart(2,'0')).join('')}
async function addSale(s,b,q,p,t){const r={s,b,q,p,t,done:''},prev=ledger.length?ledger[ledger.length-1].hash:'start';r.hash=await sha(prev+text(r));ledger.push(r)}
function trust(s){const base=FACTORS[s]?FACTORS[s].reduce((a,v,i)=>a+v*WEIGHT[i],0):50;
 return Math.max(0,Math.round(base-10*ledger.filter(r=>r.s==s&&r.done=='Block').length))}
function spiceStock(){return 1500+(sim?Math.floor(sim.mined):0)} // includes spice mined in the worm mission
function score(r,sold){
 let risk=0;const why=[],add=(n,w)=>{risk+=n;why.push(w)},usual=BUYERS[r.b],hour=+r.t.slice(0,2),over=sold>spiceStock();
 if(over)add(40,'more spice than we have');
 if(usual&&r.q>3*usual)add(20,'over 3x usual amount');
 if(Math.abs(r.p-10)>3)add(20,'unusual price');
 if(!usual&&r.q>=200)add(15,'new buyer, large order');
 if(ledger.filter(x=>x.s==r.s&&Math.abs(mins(x.t)-mins(r.t))<=10).length>=3)add(15,'many quick sales');
 if(hour<5||hour>=23)add(10,'odd hour');
 risk=Math.min(100,risk);const t=trust(r.s);
 let final=Math.round(Math.max(0,Math.min(100,risk+.3*(50-t))));if(over)final=Math.max(40,final);
 return{risk,t,final,why:why.join(', ')||'nothing unusual',act:final>=70?'Block':final>=40?'Investigate':'Approve'}}
const cls={Approve:'good',Investigate:'warn',Block:'stop'};
async function drawLedger(){
 let prev='start',broken=0,sold=0,rows='';const count={Approve:0,Investigate:0,Block:0};
 for(let i=0;i<ledger.length;i++){const r=ledger[i];
  if(!broken&&await sha(prev+text(r))!=r.hash)broken=i+1;prev=r.hash;
  if(r.done!='Block')sold+=r.q;
  const x=score(r,sold),state=r.done||x.act;count[state]++;
  rows+=`<tr class="${broken?'cut':''}"><td>#${i+1} ${NAMES[r.s]}<br><small>to ${r.b}, ${r.t}</small></td><td>${r.q} at ${r.p}</td><td>${x.t}</td><td>${x.risk}</td><td><b class="pill ${cls[x.act]}">${x.final} ${x.act}</b></td><td class="why">${x.why}</td><td>${Object.keys(cls).map(a=>`<button class="act ${r.done==a?cls[a]:''}" data-i="${i}" data-a="${a}">${a}</button>`).join('')}</td><td><code class="hx" data-h="${r.hash}" title="${r.hash} (click to copy)">${r.hash.slice(0,4)}...${r.hash.slice(-4)}</code></td></tr>`}
 $('ft').innerHTML='<thead><tr><th>Sale</th><th>Spice and price</th><th>Trust</th><th>Risk</th><th>Final</th><th>Reason</th><th>Decision</th><th>Hash</th></tr></thead><tbody>'+rows+'</tbody>';
 $('fc').innerHTML=[['Spice mined and stored',spiceStock(),''],['Approved',count.Approve,'g'],['To investigate',count.Investigate,'w'],['Blocked',count.Block,'r']].map(([n,v,c])=>`<div class="tile ${c}"><b>${v}</b><span>${n}</span></div>`).join('');
 $('fs').innerHTML=NAMES.map((n,i)=>{const t=trust(i);return`<div class="tile ${t>=70?'g':t>=50?'w':'r'}"><b>${t}</b><span>${n}${FACTORS[i]?'':' (new)'}<br>Trust score</span></div>`}).join('');
 $('banner').classList.toggle('hide',!broken);
 $('fm').className=broken?'stop':'good';
 $('fm').textContent=broken?`Tampering detected: record #${broken} was changed. Records from #${broken} on cannot be trusted.`:'Ledger verified: no record has been changed.'}
async function resetLedger(){ledger=[];for(const s of START_SALES)await addSale(...s);drawLedger()}
const opts=a=>a.map((n,i)=>`<option value="${i}">${n}</option>`).join('');
$('as').innerHTML=opts(NAMES);$('ab').innerHTML=opts(Object.keys(BUYERS));
$('add').onclick=async()=>{const q=+$('aq').value,p=+$('ap').value;if(q>0&&p>0&&$('at').value){await addSale(+$('as').value,Object.keys(BUYERS)[$('ab').value],q,p,$('at').value);drawLedger()}};
$('ft').onclick=e=>{const d=e.target.dataset;if(d.h){const el=e.target;navigator.clipboard?.writeText(d.h).then(()=>el.textContent='Copied',()=>{})}if(d.a){ledger[d.i].done=d.a;drawLedger()}};
$('tam').onclick=()=>{ledger[1].q+=500;drawLedger()};
$('fr').onclick=resetLedger;
document.querySelector('[data-go="fin"]').addEventListener('click',drawLedger);
resetLedger();
