const W=45,H=30,C=16,SP=.6,CONV=1.5,CAP=120,DT=.12,BASE=[22,28],RISKHI=.4;
let seed=11;const rnd=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const $=i=>document.getElementById(i),cv=$('cv'),g=cv.getContext('2d');
const SITES=[[8,6,420,30],[18,4,780,45],[32,8,260,22],[39,4,610,38],[12,16,350,28],[24,15,540,34],[34,20,900,50],[6,25,300,25],[21,23,470,32],[37,26,680,42],[1,28,180,15]].map((a,i)=>({id:i+1,x:a[0],y:a[1],amt:a[2],mt:a[3]}));
const soft=(x,y)=>.5+.5*Math.sin(x*.7+Math.sin(y*.5)*2)*Math.cos(y*.6+x*.2);
const SENS=[];for(const x of[5,16,28,39])for(const y of[5,15,25])SENS.push([x,y]);
const START=[{x:14,y:10},{x:33,y:15}];
let worms,heat,hmax,pg,est=[],trk=[],ph=null,manual=null,mid=[],topS,sel,decoys=[],distract=false,di=0,sim=null;
let activeSensor=-1,usedSensors=new Set(),sensorSwitches=0;
let hov=null,hk=0,hraf=0,inspOpen=false;
const tier=r=>r<.2?{n:'Low',c:'#22C55E'}:r<RISKHI?{n:'Medium',c:'#F59E0B'}:r<.6?{n:'High',c:'#F97316'}:{n:'Extreme',c:'#EF4444'};
const SENSOR_SAFE_RADIUS=3.2;
const dist=(a,b,c,d)=>Math.hypot(a-c,b-d);
function perceive(){heat=new Float32Array(W*H);const R=13;
 for(const s of SENS){let m=1e9;for(const w of worms)m=Math.min(m,dist(w.x,w.y,s[0],s[1]));
  if(m<R){const e=Math.max(0,m+(rnd()-.5)*1.6);for(let y=0;y<H;y++)for(let x=0;x<W;x++)heat[y*W+x]+=Math.exp(-((dist(x,y,s[0],s[1])-e)**2)/5.8)}}
 if(ph)for(let i=0;i<heat.length;i++)heat[i]=ph[i]*.7+heat[i]*.3;ph=heat;hmax=Math.max(...heat,1e-9);est=[];const h2=Float32Array.from(heat);
 for(let k=0;k<2;k++){let b=0;for(let i=1;i<h2.length;i++)if(h2[i]>h2[b])b=i;if(h2[b]<.45*hmax)break;const bx=b%W,by=b/W|0;est.push({x:bx,y:by});for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(dist(x,y,bx,by)<6)h2[y*W+x]=0}
 const raw=est;trk.forEach(t=>t.u=0);raw.forEach(r=>{let b=null,bd=12;trk.forEach(t=>{if(!t.u){const d=dist(t.x,t.y,r.x,r.y);if(d<bd){bd=d;b=t}}});if(b){b.u=1;const k=Math.min(.2*bd,SP*DT*3);if(bd>.001){b.x+=(r.x-b.x)/bd*k;b.y+=(r.y-b.y)/bd*k}}else if(trk.length<2)trk.push({x:r.x,y:r.y,u:1})});est=trk;pg=new Float32Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let p=heat[y*W+x]/hmax*.8;for(const e of est)p=Math.max(p,Math.exp(-dist(x,y,e.x,e.y)/4.5));pg[y*W+x]=Math.min(1,p)}}
function route(a,b){const N=W*H,D=new Float32Array(N).fill(1e9),P=new Int16Array(N).fill(-1),V=new Uint8Array(N);D[a[1]*W+a[0]]=0;
 for(;;){let u=-1,m=1e9;for(let i=0;i<N;i++)if(!V[i]&&D[i]<m){m=D[i];u=i}if(u<0)break;V[u]=1;const ux=u%W,uy=u/W|0;if(ux==b[0]&&uy==b[1])break;
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){if(!dx&&!dy)continue;const x=ux+dx,y=uy+dy;if(x<0||y<0||x>=W||y>=H)continue;const v=y*W+x,c=(dx&&dy?1.414:1)*(1+.5*soft(x,y))+14*pg[v];if(D[u]+c<D[v]){D[v]=D[u]+c;P[v]=u}}}
 const path=[];let c=b[1]*W+b[0];while(c>=0){path.unshift([c%W,c/W|0]);c=P[c]}
 let len=0,sf=0,wc=0,sv=1;path.forEach((p,i)=>{if(i)len+=dist(p[0],p[1],path[i-1][0],path[i-1][1]);const q=pg[p[1]*W+p[0]];sf+=soft(p[0],p[1]);wc+=14*q;sv*=1-.12*q});
 return{path,cost:D[b[1]*W+b[0]],len,wc,risk:1-sv,carry:Math.round(CAP*(1-.5*sf/path.length)*(1-.012*len))}}
function plan(){const T=topS;T.need=T.mt+T.rt.len/CONV+4;T.win=T.d/SP;T.dreq=T.need*SP;decoys=[];let d=T.d,n=0,p=est.length?est.reduce((a,e)=>dist(e.x,e.y,T.x,T.y)<dist(a.x,a.y,T.x,T.y)?e:a):null;
 if(p&&T.win<T.need){let pos=p,L=0;const tgt=T.need*SP*1.2;while(n<4){let best=null,bs=-1;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const dp=dist(x,y,pos.x,pos.y),ds=dist(x,y,T.x,T.y);if(dp>=6&&dp<=20&&ds>=13&&decoys.every(q=>dist(q.x,q.y,x,y)>7)){const sc=dp+ds*.6;if(sc>bs){bs=sc;best={x,y}}}}if(!best)break;L+=dist(pos.x,pos.y,best.x,best.y);best.eta=L/SP;decoys.push(best);pos=best;n++;if(n>=2&&L+dist(pos.x,pos.y,T.x,T.y)>=tgt)break}d=L+dist(pos.x,pos.y,T.x,T.y)}
 T.after=d/SP;T.nd=n;T.ok=T.after>=T.need||T.win>=T.need;T.sched=n?decoys.map((q,i)=>`decoy ${i+1} in ${Math.round(q.eta)} min`).join(', ')+`, site in ${Math.round(T.after)} min`:'';}
function initSensorChain(){
 usedSensors=new Set();sensorSwitches=0;activeSensor=-1;
 if(!distract||!worms||!worms.length)return;
 let best=-1,bd=Infinity;
 SENS.forEach((p,i)=>{const d=Math.min(...worms.map(q=>dist(q.x,q.y,p[0],p[1])));if(d<bd){bd=d;best=i}});
 activeSensor=best;
}
function advanceSensor(){
 if(!distract||activeSensor<0)return;
 if(!worms.some(w=>dist(w.x,w.y,SENS[activeSensor][0],SENS[activeSensor][1])<=SENSOR_SAFE_RADIUS))return;
 usedSensors.add(activeSensor);sensorSwitches++;
 let best=-1,bestScore=Infinity;
 worms.forEach(w=>SENS.forEach((p,i)=>{
  if(usedSensors.has(i))return;
  const near=dist(w.x,w.y,p[0],p[1]);
  const sitePenalty=topS?Math.max(0,14-dist(p[0],p[1],topS.x,topS.y))*.45:0;
  const score=near+sitePenalty;
  if(score<bestScore){bestScore=score;best=i}
 }));
 if(best<0){usedSensors.clear();SENS.forEach((p,i)=>{const near=Math.min(...worms.map(w=>dist(w.x,w.y,p[0],p[1])));if(near<bestScore){bestScore=near;best=i}})}
 activeSensor=best;
}
function analyse(){perceive();SITES.forEach(s=>{s.d=est.length?Math.min(...est.map(e=>dist(e.x,e.y,s.x,s.y))):40;s.risk=Math.exp(-s.d/13.5);s.rt=route(BASE,[s.x,s.y])});
 SITES.forEach(s=>s.score=s.amt*(1-s.risk)/s.rt.cost);mid=[...SITES].sort((a,b)=>b.score-a.score);mid.forEach((s,i)=>s.pri=i+1);topS=manual||mid[0];sel=sel||topS;plan();ui();draw()}
const f=(v,n=0)=>v.toFixed(n);
const cat0=s=>{const hy=s.amt>=450,hr=s.risk>=RISKHI;return hy&&!hr?{c:'#2e9e4f',n:'Rich and safe',t:'#fff'}:hy?{c:'#f2c230',n:'Rich but risky',t:'#2a1c00'}:hr?{c:'#8b5a2b',n:'Poor and risky',t:'#fff'}:{c:'#9ccf6b',n:'Poor but safe',t:'#1a2a0a'}};
const cat=s=>({n:cat0(s).n,c:tier(s.risk).c,t:'#0B0A09'});
function bars(it,max,fm){const w=360,h=170,bw=w/it.length;let s=`<svg viewBox="0 0 ${w} ${h}" role="img">`;it.forEach((o,i)=>{const bh=(h-44)*o.v/max,x=i*bw+4,ww=bw-8;s+=`<rect x="${x}" y="${h-22-bh}" width="${ww}" height="${bh}" rx="3" fill="${o.c}"/><text x="${x+ww/2}" y="${h-26-bh}" text-anchor="middle" class="t">${fm(o.v)}</text><text x="${x+ww/2}" y="${h-6}" text-anchor="middle" class="t">${o.l}</text>`});return s+'</svg>'}
function ui(){const T=topS;$('tt').textContent=manual?'Chosen site':'Top site';const all=[...SITES].sort((a,b)=>b.amt-a.amt);
 $('c1').innerHTML=bars(all.map(s=>({v:s.amt,l:'#'+s.id,c:cat(s).c})),900,v=>v);
 $('c2').innerHTML=bars(mid.map(s=>({v:s.risk*100,l:'#'+s.id,c:tier(s.risk).c})),100,v=>f(v)+'%');
 $('top').innerHTML=`<dl><dt>Site</dt><dd><b>#${T.id}</b></dd><dt>Spice available</dt><dd>${T.amt} units</dd><dt>Average mining time</dt><dd>${T.mt} min</dd><dt>Worm distance</dt><dd>${f(T.d,1)} cells (risk ${f(T.risk*100)}%)</dd><dt>Route</dt><dd>${f(T.rt.len,1)} cells, cost ${f(T.rt.cost,1)}</dd><dt>Carry per trip</dt><dd>${T.rt.carry} units</dd><dt>Score</dt><dd>${f(T.score,1)}</dd></dl>
 <h3>Distraction plan</h3><dl><dt>Time needed</dt><dd>${f(T.need)} min (mining + return trip + margin)</dd><dt>Worm speed</dt><dd>${SP} cells/min</dd><dt>Window now</dt><dd class="${T.win>=T.need?'ok':'bad'}">${f(T.win)} min</dd><dt>Decoys planned</dt><dd>${T.nd}</dd><dt>Window with decoys</dt><dd class="${T.after>=T.need?'ok':'bad'}">${f(T.after)} min</dd></dl>
 <div class="note">${T.win>=T.need?'The worm is already far enough. No decoy is needed.':T.after>=T.need?`Lure the worm through ${T.nd} chained decoy${T.nd>1?'s':''} before it turns to the site.`:'Decoys alone cannot buy enough time. Pick another site.'}${T.sched?`<br>Worm schedule once decoys start (${SP} cells/min): ${T.sched}.`:''}</div>`;
 $('bd').className='btn'+(distract?' on':'');$('bd').textContent=distract?'Sensor chain armed':'Arm sensor chain';
 $('tb').innerHTML='<thead><tr><th>Priority</th><th>Site</th><th>Spice</th><th>Risk</th><th>Route length</th><th>Route cost</th><th>Carry</th><th>Score</th></tr></thead><tbody>'+mid.map(s=>`<tr data-id="${s.id}" class="${sel&&sel.id==s.id?'sel':''}"><td><i class="dot" style="background:${cat(s).c}"></i>#${s.pri}</td><td>#${s.id}${s==T?(manual?' (chosen)':' (top)'):''}</td><td>${s.amt}</td><td>${f(s.risk*100)}%</td><td>${f(s.rt.len,1)}</td><td>${f(s.rt.cost,1)}</td><td>${Math.min(s.rt.carry,s.amt)}</td><td>${f(s.score,1)}</td></tr>`).join('')+'</tbody>';
 
 const r=sel.rt;$('rt').innerHTML=`<h3>Safest route to site #${sel.id}</h3><dl><dt>Distance</dt><dd>${f(r.len,1)} cells</dd><dt>Total route cost</dt><dd>${f(r.cost,1)} (worm penalty ${f(r.wc,1)})</dd><dt>Risk factor</dt><dd>${f(r.risk*100)}%</dd><dt>Carry along this route</dt><dd>${Math.min(r.carry,sel.amt)} units</dd></dl>`}
const TERR=(()=>{const o=document.createElement('canvas');o.width=720;o.height=480;const q=o.getContext('2d'),im=q.createImageData(720,480),d=im.data;
for(let y=0;y<480;y++)for(let x=0;x<720;x++){const h=soft(x/C,y/C),line=Math.floor(h*9)!=Math.floor(soft((x+1)/C,y/C)*9)||Math.floor(h*9)!=Math.floor(soft(x/C,(y+1)/C)*9),i=(y*720+x)*4;d[i]=line?92:24+h*34;d[i+1]=line?68:19+h*23;d[i+2]=line?44:15+h*13;d[i+3]=255}
q.putImageData(im,0,0);q.font='10px monospace';q.lineWidth=1;for(let c=0;c<W;c+=5){const p=c*C+C/2;q.fillStyle='rgba(14,165,233,.14)';q.fillRect(p,0,1,480);q.fillStyle='#7dbfdd';q.fillText(c,p+3,11)}
for(let r=5;r<H;r+=5){const p=r*C+C/2;q.fillStyle='rgba(14,165,233,.14)';q.fillRect(0,p,720,1);q.fillStyle='#7dbfdd';q.fillText(r,3,p-3)}
return o})();
const blob=(s,cx,cy,r,sc)=>{g.beginPath();const rot=s.id*.7;for(let i=0;i<=40;i++){const a=i/40*6.283,k=(1+.28*Math.sin(a*3+s.id)+.18*Math.sin(a*5+s.id*2.3))*r*sc,px=Math.cos(a)*k*1.25,py=Math.sin(a)*k*.85;g[i?'lineTo':'moveTo'](cx+px*Math.cos(rot)-py*Math.sin(rot),cy+px*Math.sin(rot)+py*Math.cos(rot))}g.closePath()};
function draw(){g.drawImage(TERR,0,0);est.forEach(e=>[[.6,'#EF4444'],[RISKHI,'#F97316']].forEach(([r,c])=>{g.beginPath();g.arc(e.x*C+C/2,e.y*C+C/2,-13.5*Math.log(r)*C,0,7);g.setLineDash([4,6]);g.strokeStyle=c;g.lineWidth=1.5;g.stroke();g.setLineDash([])}));g.filter='blur(7px)';
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const p=heat[y*W+x]/hmax;if(p>.12){g.fillStyle=`rgba(229,57,53,${p*.45})`;g.fillRect(x*C,y*C,C,C)}}
 g.filter='none';SENS.forEach((s,i)=>{const x=s[0]*C+C/2,y=s[1]*C+C/2;const active=distract&&i===activeSensor,done=usedSensors.has(i);g.beginPath();g.arc(x,y,active?11:8,0,Math.PI*2);g.fillStyle=active?'#27c6a5':done?'#687782':'#e9eef2';g.fill();g.strokeStyle=active?'#064e40':'#33414e';g.lineWidth=active?3:1.5;g.stroke();if(active){g.beginPath();g.arc(x,y,16,0,Math.PI*2);g.strokeStyle='rgba(39,198,165,.55)';g.lineWidth=2;g.stroke()}g.fillStyle=active?'#062f28':done?'#fff':'#33414e';g.font='bold 9px system-ui';g.textAlign='center';g.fillText(active?'ON':done?'OFF':'S',x,y+3)});
 const line=(p,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();p.forEach((q,i)=>g[i?'lineTo':'moveTo'](q[0]*C+C/2,q[1]*C+C/2));g.stroke()};
 if(sel){line(sel.rt.path,'rgba(255,255,255,.8)',7);line(sel.rt.path,'#1b7fa8',4)}
 g.fillStyle='#fff';g.strokeStyle='#333';g.lineWidth=2;g.fillRect(BASE[0]*C+4,BASE[1]*C+4,C-8,C-8);g.strokeRect(BASE[0]*C+4,BASE[1]*C+4,C-8,C-8);
 g.font='bold 13px system-ui';g.textAlign='center';
 [...SITES].sort((a,b)=>(a==hov)-(b==hov)).forEach(s=>{const cx=s.x*C+C/2,cy=s.y*C+C/2,r=(9+s.amt/60)*(s==hov?1+.08*hk:1),kc=cat(s).c;const gr=g.createRadialGradient(cx,cy,r*.3,cx,cy,r*2.4);gr.addColorStop(0,kc+'88');gr.addColorStop(1,kc+'00');g.fillStyle=gr;blob(s,cx,cy,r,1.9);g.fill();const fg=g.createRadialGradient(cx-r*.3,cy-r*.3,1,cx,cy,r*1.4);fg.addColorStop(0,'#ffffffaa');fg.addColorStop(.4,kc);fg.addColorStop(1,kc);blob(s,cx,cy,r,1);g.fillStyle=kc;g.fill();g.fillStyle=fg;g.fill();g.strokeStyle='rgba(40,25,10,.8)';g.lineWidth=1.5;g.stroke();if(s==hov||(inspOpen&&s==sel)){g.save();g.shadowColor=kc;g.shadowBlur=20;g.strokeStyle=s==hov?kc:'#fff';g.lineWidth=3;g.stroke();g.restore()}for(let k=0;k<7;k++){const a=Math.sin(s.id*5+k*9)*6.28,q2=Math.abs(Math.sin(s.id*3+k*4))*r*.7;g.fillStyle=k%2?'rgba(120,50,0,.5)':'rgba(255,225,150,.7)';g.beginPath();g.arc(cx+Math.cos(a)*q2,cy+Math.sin(a)*q2*.8,1.6,0,7);g.fill()}if(s==topS){blob(s,cx,cy,r,1.5);g.strokeStyle='#ffc400';g.lineWidth=3;g.stroke()}g.fillStyle=cat(s).t;g.fillText(s.id,cx,cy+5);});
 if(distract&&decoys.length){g.setLineDash([6,5]);g.strokeStyle='rgba(27,127,168,.9)';g.lineWidth=2;g.beginPath();const p0=est.length?est.reduce((a,e)=>dist(e.x,e.y,topS.x,topS.y)<dist(a.x,a.y,topS.x,topS.y)?e:a):decoys[0];g.moveTo(p0.x*C+C/2,p0.y*C+C/2);decoys.forEach(q=>g.lineTo(q.x*C+C/2,q.y*C+C/2));g.lineTo(topS.x*C+C/2,topS.y*C+C/2);g.stroke();g.setLineDash([])}if(distract)decoys.forEach((d,i)=>{const cx=d.x*C+C/2,cy=d.y*C+C/2;g.beginPath();g.moveTo(cx,cy-9);g.lineTo(cx+9,cy);g.lineTo(cx,cy+9);g.lineTo(cx-9,cy);g.closePath();g.fillStyle='#1b7fa8';g.fill();if(i==di&&sim&&sim.run&&sim.state=='mining'){[14,22].forEach(r=>{g.beginPath();g.arc(cx,cy,r,0,7);g.strokeStyle='rgba(27,127,168,.6)';g.lineWidth=2;g.stroke()})}g.fillStyle='#fff';g.fillText(i+1,cx,cy+4);g.fillStyle='#0f2f45';g.fillText('+'+Math.round(d.eta)+' min',cx,cy+23)});
 if(sim&&(sim.state=='mining'||sim.state=='travel')){let px=topS.x*C+C/2,py=topS.y*C+C/2,sc=1;if(sim.state=='travel'){sc=.4;const pa=topS.rt.path,sg=i=>dist(pa[i-1][0],pa[i-1][1],pa[i][0],pa[i][1]);let a=sim.dist,i=1;while(i<pa.length-1&&a>sg(i)){a-=sg(i);i++}const u=Math.min(1,a/Math.max(.01,sg(i)));px=(pa[i-1][0]+(pa[i][0]-pa[i-1][0])*u)*C+C/2;py=(pa[i-1][1]+(pa[i][1]-pa[i-1][1])*u)*C+C/2}g.fillStyle='#fff';g.strokeStyle='#222';g.lineWidth=1;[[-9,-9],[9,-9],[0,10]].forEach(o=>{g.fillRect(px+o[0]*sc-3,py+o[1]*sc-3,6,6);g.strokeRect(px+o[0]*sc-3,py+o[1]*sc-3,6,6)})}
 est.forEach(e=>{const ex=e.x*C+C/2,ey=e.y*C+C/2,gw=g.createRadialGradient(ex,ey,6,ex,ey,30);gw.addColorStop(0,'rgba(229,57,53,.45)');gw.addColorStop(1,'rgba(229,57,53,0)');g.fillStyle=gw;g.beginPath();g.arc(ex,ey,30,0,7);g.fill();g.beginPath();g.arc(ex,ey,15,0,7);g.fillStyle='#e53935';g.fill();g.strokeStyle='#fff';g.lineWidth=3;g.stroke();g.beginPath();g.arc(ex,ey,9,0,7);g.strokeStyle='rgba(120,0,0,.6)';g.lineWidth=2;g.stroke();g.fillStyle='#fff';g.font='bold 13px system-ui';g.fillText('W',ex,ey+4.5);g.font='bold 11px system-ui'});
 g.fillStyle='#fff';g.font='bold 11px system-ui';g.fillText('BASE',BASE[0]*C+C/2,BASE[1]*C+C+10);
 if(hov){const x=Math.min(720-176,hov.x*C+28),y=Math.max(4,hov.y*C-58);g.fillStyle='rgba(21,19,17,.94)';g.fillRect(x,y,170,52);g.strokeStyle=tier(hov.risk).c;g.lineWidth=1.5;g.strokeRect(x,y,170,52);g.textAlign='left';g.fillStyle='#fff';g.font='bold 12px monospace';[`Site #${hov.id}, priority ${hov.pri}`,`${hov.amt} spice units`,`${tier(hov.risk).n} risk, ${f(hov.risk*100)}%`].forEach((t,i)=>g.fillText(t,x+8,y+15+i*15));g.textAlign='center'}
 inspect()}
function status(m,c){$('st').innerHTML=m;$('st').className='note '+(c||'')}
function tick(){const T=topS,s=sim;s.t+=DT;if(s.state=='travel'){s.dist+=CONV*DT;if(s.dist>=T.rt.len){s.state='mining';s.dist=T.rt.len}else{status(`Minute ${Math.floor(s.t)}. Crew travelling to site #${T.id}: ${f(s.dist,1)} / ${f(T.rt.len,1)} cells. ${distract?'Decoys switch on at arrival.':'No decoys armed.'}`);draw();return}}
 if(s.state=='mining'){s.el+=DT;s.mined=Math.min(T.amt,T.amt*s.el/T.mt)}
 for(const w of worms){const src=[];const dec=s.state=='mining'&&distract&&di<decoys.length;if(s.state=='mining'&&!dec)src.push({x:T.x,y:T.y,s:1});if(dec)src.push({x:decoys[di].x,y:decoys[di].y,s:3.5});
  if(distract&&activeSensor>=0){const p=SENS[activeSensor];src.push({x:p[0],y:p[1],s:8})}
  let b=null,bv=0;src.forEach(q=>{const v=q.s/(dist(w.x,w.y,q.x,q.y)**2+1);if(v>bv){bv=v;b=q}});
  if(b){const d=dist(w.x,w.y,b.x,b.y),st=Math.min(SP*DT,d);if(d>.01){w.x+=(b.x-w.x)/d*st;w.y+=(b.y-w.y)/d*st}}}
 if(distract)advanceSensor();
 if(s.state=='mining'&&distract&&di<decoys.length&&worms.some(w=>dist(w.x,w.y,decoys[di].x,decoys[di].y)<1.5))di++;
 perceive();const pw=e=>{if(!(distract&&di<decoys.length))return dist(e.x,e.y,T.x,T.y)/SP;let L=dist(e.x,e.y,decoys[di].x,decoys[di].y);for(let k=di;k<decoys.length-1;k++)L+=dist(decoys[k].x,decoys[k].y,decoys[k+1].x,decoys[k+1].y);return(L+dist(decoys[decoys.length-1].x,decoys[decoys.length-1].y,T.x,T.y))/SP},win=est.length?Math.min(...est.map(pw)):80;
 if(s.state=='mining'&&worms.some(w=>dist(w.x,w.y,T.x,T.y)<1.5)){s.state='lost';end('Harvesters lost. A worm reached the site. Use decoys earlier.','bad')}
 else if(s.state=='mining'&&s.el>=T.mt){s.state='done';end(`Mission complete. ${f(s.mined)} units mined; ${Math.min(s.mined,T.rt.carry)} carried per trip.`,'ok')}
 else if(s.state=='mining'){const need=T.mt-s.el+T.rt.len/CONV+3;
  if(win<need){s.state='evac';const a=$('alert');a.style.display='block';a.textContent=`EVACUATE site #${T.id}: worm window ${f(win)} min is shorter than the ${f(need)} min needed to finish and leave.`;end(`Evacuated after ${Math.floor(s.el)} min with ${f(s.mined)} units mined.`,'bad')}
  else status(`Minute ${Math.floor(s.t)}. Mined ${f(s.mined)} / ${T.amt} units. Worm window ${f(win)} min (need ${f(need)}). ${distract?`Sensor ${activeSensor>=0?activeSensor+1:'—'} active; ${sensorSwitches} safe handoffs.`:'Sensor chain off.'}`)}
 draw()}
function end(m,c){clearInterval(sim.h);sim.run=false;status(m,c)}
function reset(){clearInterval(sim&&sim.h);sim=null;seed=11;di=0;worms=START.map(w=>({...w}));trk=[];ph=null;initSensorChain();$('alert').style.display='none';status('Press Start mission. The crew travels first; decoys switch on when they reach the site.');analyse()}
$('bd').onclick=()=>{distract=!distract;di=0;if(distract)initSensorChain();else{activeSensor=-1;usedSensors.clear();sensorSwitches=0}ui();draw()};
$('bs').onclick=()=>{reset();sim={t:0,el:0,mined:0,dist:0,state:'travel',run:true};sim.h=setInterval(tick,100);status('Crew leaving base camp. Decoys start once the crew reaches the site.')};
$('br').onclick=()=>{inspOpen=false;sel=null;manual=null;reset()};
let cmS=null;const hideCm=()=>$('cm').classList.add('hide');
function siteAt(e){const b=cv.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*W-.5,y=(e.clientY-b.top)/b.height*H-.5;let best=null,bd=3;SITES.forEach(s=>{const d=dist(x,y,s.x,s.y);if(d<bd){bd=d;best=s}});return best}
cv.oncontextmenu=e=>{e.preventDefault();const s=siteAt(e);if(!s){hideCm();return}cmS=s;$('cmi').innerHTML=`<b>Site #${s.id}</b> (${cat(s).n})<br>Priority: #${s.pri} of ${SITES.length}<br>Coordinates: (${s.x}, ${s.y})<br>Spice: ${s.amt} units<br>Sandworm risk: ${f(s.risk*100)}%<br>Route length: ${f(s.rt.len,1)} cells<br>Mining time: ${s.mt} min`;$('cm1').textContent=`Mine site #${s.id}`;const m=$('cm');m.classList.remove('hide');m.style.left=Math.max(4,Math.min(e.clientX,innerWidth-m.offsetWidth-8))+'px';m.style.top=Math.max(4,Math.min(e.clientY,innerHeight-m.offsetHeight-8))+'px'};
$('cm1').onclick=()=>{manual=cmS;sel=cmS;distract=true;reset();status(`Site #${cmS.id} chosen and decoys planned for it. Press Start mission.`);hideCm()};
$('cm2').onclick=()=>{sel=cmS;ui();draw();hideCm()};
document.addEventListener('click',e=>{if(!e.target.closest('#cm'))hideCm()});
addEventListener('keydown',e=>{if(e.key=='Escape')hideCm()});
$('tb').onclick=e=>{const r=e.target.closest('tr[data-id]');if(r){sel=SITES[r.dataset.id-1];ui();draw()}};
cv.onclick=e=>{const b=cv.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*W-.5,y=(e.clientY-b.top)/b.height*H-.5;let best=null,bd=3;SITES.forEach(s=>{const d=dist(x,y,s.x,s.y);if(d<bd){bd=d;best=s}});if(best){sel=best;inspOpen=true;ui();draw()}};
function show(t){const nm={worm:'Resource Extraction & Threat Control',fin:'Financial Security & Ledger Integrity',water:'Water Management & Distribution'};if(nm[t])$('hd').querySelector('h1').textContent=nm[t];['home','worm','fin','water'].forEach(i=>$(i).classList.toggle('hide',i!=t));$('tabs').classList.toggle('hide',t=='home');$('hd').classList.toggle('hide',t=='home');[...$('tabs').children].forEach(b=>b.classList.toggle('on',b.dataset.t==t));scrollTo(0,0)}
$('tabs').onclick=e=>{const t=e.target.dataset.t;if(t)show(t)};
document.querySelectorAll('.opt').forEach(b=>b.onclick=()=>show(b.dataset.go));show('home');
function inspect(){const p=$('insp');p.classList.toggle('hide',!inspOpen);$('top').classList.toggle('hide',inspOpen);$('tt').classList.toggle('hide',inspOpen);if(!inspOpen||!sel)return;const s=sel,t=tier(s.risk),path=s.rt.path,drag=path.reduce((a,q)=>a+soft(q[0],q[1]),0)/path.length;
 const near=(l,x)=>l.reduce((a,q,i)=>{const d=dist(x.x,x.y,q.x??q[0],q.y??q[1]);return d<a.d?{d,i}:a},{d:1e9,i:-1});
 const n=near(SENS,s),w=near(est,s),d=near(decoys,s),state=distract&&n.i==activeSensor?'active':usedSensors.has(n.i)?'used':'standby';
 const rows=[['Coordinates',`(${s.x}, ${s.y})`],['Spice amount',`${s.amt} units`],['Mining time',`${s.mt} min`],['Risk score',`${f(s.risk*100)}%`],['Category',cat(s).n],['Nearest worm now',w.i<0?'none detected':`${f(w.d,1)} cells`],['Soft sand here',`${f(soft(s.x,s.y)*100)}%`],['Average drag on route',`${f(drag*100)}%`],['Route from base',`${f(s.rt.len,1)} cells, cost ${f(s.rt.cost,1)}`],['Nearest sensor',`#${n.i+1}, ${state}`],['Decoys',distract&&d.i>=0?`armed, nearest is #${d.i+1} at ${f(d.d,1)} cells`:distract?'armed, none needed':'not armed']];
 $('ib').innerHTML=`<p><b>Top site is #${mid[0].id}</b></p><h3>Site #${s.id}${s==topS?(manual?' (chosen)':' (top pick)'):''}</h3><span class="chip" style="background:${t.c}">${t.n} risk</span><dl>${rows.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`}
function hover(s){if(s==hov)return;hov=s;cv.style.cursor=s?'pointer':'default';cancelAnimationFrame(hraf);const t0=performance.now(),step=t=>{hk=Math.max(0,Math.min(1,(t-t0)/150));draw();if(hk<1)hraf=requestAnimationFrame(step)};hraf=requestAnimationFrame(step)}
cv.onmousemove=e=>hover(siteAt(e));cv.onmouseleave=()=>hover(null);
$('ix').onclick=()=>{inspOpen=false;draw()};
$('im').onclick=()=>{cmS=sel;$('cm1').onclick()};
$('ir').onclick=()=>{ui();draw();cv.scrollIntoView({block:'nearest'})};
reset();
