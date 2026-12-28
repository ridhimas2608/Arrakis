// Water Balance & Distribution: reads mission state only, never changes it. All values are made up.
(()=>{
const MAX=1000,CYCLE=2,DAY=10,TIERS={Low:'#22C55E',Medium:'#F59E0B',High:'#F97316',Extreme:'#EF4444'};
const NAMES={harvest:'Harvesting',crew:'Crew and base',cooling:'Cooling',emergency:'Diversion / emergency'};
let waterState,run=null,last=0,decoyUsed=false,evacUsed=false,log='',target=1,seen='';
const sum=a=>a.reduce((x,v)=>x+v,0);
const blank=()=>({reserve:MAX,maxReserve:MAX,minFloor:150,totalConsumed:0,cycleCount:0,burnHistory:[],buckets:{harvest:0,crew:0,cooling:0,emergency:0},highIntensityFlag:false,leakSimulated:false,conserve:false,shortageLevel:'Low',cyclesRemaining:99,spikeDetected:false,recommendations:[]});
const st=()=>waterState; // one shared base tank for every site
function view(id){target=id;if(waterState)render()}
function resetWater(){waterState=blank();decoyUsed=evacUsed=false;log='';render()}
function updateWaterCycle(context={}){
 const on=!context.manual&&!!(sim&&sim.run),w=st(on?topS.id:target),mining=on&&sim.state=='mining',T=topS;
 const drag=T?soft(T.x,T.y):0,load=T?T.amt/T.mt:0,b={harvest:0,crew:w.reserve>0?12:0,cooling:0,emergency:0};
 if(on){b.harvest=(mining?18:10)*(1+drag)+T.rt.len*.2;if(sim.state=='travel'&&!decoyUsed)decoyUsed=false}
 if(mining){b.cooling=load>=12?16:9;if(distract&&!decoyUsed){b.emergency+=30;decoyUsed=true}}
 if(on&&!evacUsed&&getComputedStyle($('alert')).display!='none'){b.emergency+=35;evacUsed=true}
 if(w.conserve){b.harvest*=.8;b.cooling*=.6}
 if(!on)Object.assign(b,siteUse(SITES[target-1]));
 const spare=Math.max(0,w.reserve-w.minFloor-b.crew-b.emergency),want=b.harvest+b.cooling;
 if(want>spare){b.harvest*=spare/want;b.cooling*=spare/want}
 const leak=w.leakSimulated?45:0,step=sum(Object.values(b))+leak,actual=Math.min(w.reserve,step);
 w.highIntensityFlag=on||b.emergency>0||!!context.action;
 w.spikeDetected=w.leakSimulated||(w.burnHistory.length>=2&&step>1.5*sum(w.burnHistory)/w.burnHistory.length&&!w.highIntensityFlag);
 w.reserve-=actual;w.totalConsumed+=actual;w.cycleCount++;w.buckets=b;
 w.lastSite=on?topS.id:target;w.burnHistory=[...w.burnHistory,step].slice(-10);render()}
// planned mission water for one site, using the same draw rules as a cycle
function plan(s){const d=soft(s.x,s.y),k=st(s.id).conserve,travel=12+((10*(1+d))+s.rt.len*.2)*(k?.8:1),mine=12+(18*(1+d)+s.rt.len*.2)*(k?.8:1)+(s.amt/s.mt>=12?16:9)*(k?.6:1),total=travel*s.rt.len/CONV/CYCLE+mine*s.mt/CYCLE;return{mine,total,unit:total/s.amt,score:s.amt*(1-s.risk)/total,d}}
const kind=s=>`${s.amt>=600?'High':s.amt>=350?'Moderate':'Low'} yield, ${level(s.risk).toLowerCase()} risk`;
// mission average per cycle plus a diversion allowance that grows with worm risk
const daily=s=>Math.round((plan(s).total/(s.rt.len/CONV/CYCLE+s.mt/CYCLE)+30*s.risk)*DAY);
// one working cycle at a site: adds up to that site's daily estimate over DAY cycles
function siteUse(s){const p=plan(s),n=s.rt.len/CONV/CYCLE+s.mt/CYCLE,cooling=(s.amt/s.mt>=12?16:9)*(st(s.id).conserve?.6:1)*(s.mt/CYCLE)/n;return{harvest:p.total/n-12-cooling,crew:12,cooling,emergency:30*s.risk}}
const level=r=>r<.2?'Low':r<RISKHI?'Medium':r<.6?'High':'Extreme';
function render(){
 const w=waterState,avg=sum(Object.values(siteUse(SITES[target-1])))+(w.leakSimulated?45:0); // per cycle at the viewed site
 w.cyclesRemaining=avg>0?Number((w.reserve/avg).toFixed(1)):99;
 const c=w.cyclesRemaining,low=w.reserve<=w.minFloor;
 w.shortageLevel=low||c<3?'Extreme':c<6?'High':c<=10?'Medium':'Low';
 const list=[...SITES].sort((a,b)=>plan(b).score-plan(a).score),best=list[0],T=SITES[target-1],p=plan(T),bp=plan(best),r=[];
 if(w.spikeDetected)r.push('Check lines for pressure loss or unexplained drain before any long route.');
 if(low)r.push(`Reserve is at the ${w.minFloor} floor: stop harvesting. Keep water for crew and emergencies.`);
 else if(w.shortageLevel=='High'||w.shortageLevel=='Extreme')r.push(`Cap cooling and pause low-efficiency sites such as #${list.at(-1).id} (${f(plan(list.at(-1)).unit,2)} water per spice).`);
 r.push(best==T?`Site #${T.id} gives the best risk-adjusted spice per water. Keep it as the target.`:`Shift from site #${T.id} (${f(p.unit,2)} water per spice) to #${best.id} (${f(bp.unit,2)}), ranked best after worm risk.`);
 if(p.total>w.reserve-w.minFloor)r.push(`Site #${T.id} needs about ${Math.round(p.total)} units, more than the ${Math.max(0,Math.round(w.reserve-w.minFloor))} available above the floor.`);
 r.push(`Keep at least ${w.minFloor} units for crew survival and worm emergencies.`);
 w.recommendations=r.slice(0,3);
 ['wb','pb'].forEach(i=>$(i).classList.toggle('hide',w.shortageLevel=='Low'));
 $('wsel').value=target;
 $('wsn').textContent=`Site #${T.id}`;
 $('wty').textContent=`${T.amt>=600?'High':T.amt>=350?'Moderate':'Low'} yield with ${level(T.risk).toLowerCase()} risk and ${p.d<.35?'low':p.d<.65?'moderate':'high'} drag`;
 const lastUse=siteUse(T),leakNow=w.leakSimulated?45:0;
 $('wlt').textContent=w.cycleCount?`Last Water Cycle (Site #${w.lastSite})`:'Last Water Cycle (estimate)';
 $('wlc').textContent=`${Math.round(w.cycleCount?w.burnHistory.at(-1):sum(Object.values(lastUse)))} units`;
 $('wday').textContent=`${daily(T)} units / day`;
 const max=Math.max(...SITES.map(daily));
 $('wg2').innerHTML=SITES.map(s=>{const id=String(s.id).padStart(2,'0'),v=daily(s),tip=`Site #${id}: ${v} units/day, ${kind(s)}`;return`<button class="bar${s==T?' sel':''}" data-id="${s.id}" title="${tip}" aria-label="${tip}" aria-pressed="${s==T}"><span>#${id}</span><i><u style="width:${v/max*100}%"></u></i><span>${v}</span><small>${kind(s)}</small></button>`}).join('');
 $('wal').classList.toggle('hide',!w.spikeDetected);
 $('wx').innerHTML=[['Coordinates',`(${T.x}, ${T.y})`],['Worm risk',`${level(T.risk)}, ${f(T.risk*100)}%`],['Terrain drag',`${f(p.d*100)}%`],['Water per mining cycle',p.mine.toFixed(1)]].map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')+(sim&&sim.run&&topS!=T?`<dt>Mission now drawing water</dt><dd>Site #${topS.id}</dd>`:'');
 $('pr').textContent=`${Math.round(w.reserve)} / ${w.maxReserve}`;$('pb').textContent=w.shortageLevel.toUpperCase();$('pb').style.background=TIERS[w.shortageLevel];
 $('wb').textContent=w.shortageLevel.toUpperCase();$('wb').style.background=TIERS[w.shortageLevel];
 $('ws').classList.toggle('hide',!w.spikeDetected);
 $('wf').style.cssText=`width:${w.reserve/w.maxReserve*100}%;background:${TIERS[w.shortageLevel]}`;
 $('wl').textContent=`${Math.round(w.reserve)} / ${w.maxReserve} units · ${c} cycles left`;
 $('wn').textContent=`This site: ${avg.toFixed(1)} per cycle · used ${Math.round(w.totalConsumed)} · cycle ${w.cycleCount} · protected floor ${w.minFloor}`;
 $('wd').innerHTML=Object.entries(NAMES).map(([k,n])=>`<dt>${n}</dt><dd>${lastUse[k].toFixed(1)}</dd>`).join('')+(leakNow?`<dt>Unexplained loss</dt><dd>${leakNow.toFixed(1)}</dd>`:'');
 $('wt').innerHTML=w.recommendations.map(t=>`<li>${t}</li>`).join('');
 $('wg').textContent=log;
 $('wk').classList.toggle('on',w.leakSimulated);$('wm').classList.toggle('on',w.conserve)}
$('wsel').innerHTML=SITES.map(s=>`<option value="${s.id}">Site #${s.id}</option>`).join('');
$('wg2').onclick=e=>{const b=e.target.closest('[data-id]');if(b){view(+b.dataset.id)}};
$('wsel').onchange=e=>{view(+e.target.value)};
// follow the map selection, or the top site when nothing is selected
function sync(){const s=sel||topS,key=s.id+':'+topS.id;if(key!=seen){seen=key;view(s.id)}}
setInterval(()=>{sync();if(sim!==run){run=sim;last=0;decoyUsed=evacUsed=false}if(sim&&sim.run&&sim.t-last>=CYCLE){last=sim.t;updateWaterCycle()}},100);
$('wc').onclick=()=>updateWaterCycle({manual:true});
$('wk').onclick=()=>{waterState.leakSimulated=!waterState.leakSimulated;if(waterState.leakSimulated)updateWaterCycle({manual:true});else{waterState.spikeDetected=false;render()}};
$('wm').onclick=()=>{waterState.conserve=!waterState.conserve;log=waterState.conserve?'Conservation on: harvesting water cut 20%, cooling cut 40%. Crew and emergency unchanged.':'Conservation off: normal allocation restored.';render()};
$('wr').onclick=resetWater;
$('br').addEventListener('click',resetWater);
document.querySelector('[data-go="water"]').addEventListener('click',render);
resetWater();sync();
})();
