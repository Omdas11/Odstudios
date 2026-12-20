const {Engine,Bodies,Body,Composite,Sleeping}=Matter;
const W=420,H=596,line=96,R=[17,22,28,35,43,51,60,69,80,92,107,23],canvas=$('world'),g=canvas.getContext('2d'),dialog=document.querySelector('dialog'),article=document.querySelector('article');
g.scale(2,2);
const stars=Array.from({length:87},()=>[Math.random()*W,Math.random()*H,Math.random()*6]);
let eng,balls,active,level,aim,points,best=0,chain,lastMerge,clock,ready,danger,mode,charges,over,particles,started,pointer,screen,gameID;
try{best=Number(localStorage.orbitbest)||0}catch{}
const goals=[100,300,600,1000,1600,2500,4000,6000,8500,12000],WILD=11;
let levelTimer;
function progress(){
 const previous=level;
 while(level<goals.length&&points>=goals[level])level++;
 const target=goals[level],base=goals[level-1]||0;
 $('stage').textContent=target?'LEVEL '+(level+1):'ENDLESS';
 $('goal').textContent=target?'Goal '+target.toLocaleString('en-US'):'No limit';
 $('meter').max=target?target-base:1;
 $('meter').value=target?points-base:1;
 if(level>previous){
  charges={wild:1,clear:1};
  $('levelUp').textContent=(target?'Level '+(level+1):'Endless unlocked')+' · Powers refilled';
  $('levelUp').hidden=false;
  clearTimeout(levelTimer);levelTimer=setTimeout(()=>$('levelUp').hidden=true,2000)
 }
}
function ball(t,x,y){
 const b=Bodies.polygon(x,y,32,R[t],{friction:.32,frictionStatic:.65,frictionAir:.006,restitution:.22,density:.0015,slop:.035,sleepThreshold:65});b.circleRadius=R[t];
 b.t=t;b.born=clock;balls.add(b);Composite.add(eng.world,b);return b
}
function reset(){
 eng=Engine.create({enableSleeping:true,positionIterations:9,velocityIterations:7});eng.gravity.y=1.32;
 balls=new Set;clock=0;particles=[];points=0;started=false;chain=0;lastMerge=-5000;
 gameID=Array.from(crypto.getRandomValues(new Uint32Array(4)),a=>a.toString(16).padStart(8,'0')).join('');
 over=false;ready=0;danger=0;aim=W/2;active=0;level=0;charges={wild:1,clear:1};pointer=null;acc=0;
 clearTimeout(levelTimer);$('levelUp').hidden=true;
 for(let [x,y,w,h] of [[-30,300,60,1600],[450,300,60,1600],[210,H+30,520,60]])Composite.add(eng.world,Bodies.rectangle(x,y,w,h,{isStatic:true,friction:.55}));
 action('');updateUI();$('hint').hidden=false;closeDialog()
}
function updateUI(){
 $('score').textContent=points.toLocaleString('en-US');$('best').textContent=best.toLocaleString('en-US');
 progress();
 const hasTargets=[...balls].some(b=>b.t!==WILD);
 for(let key in charges){$(key).disabled=!charges[key]||!hasTargets;$(key).querySelector('em').textContent=charges[key]}
}
function action(key){
 mode=key;for(let id in charges)$(id).classList.toggle('on',mode===id);
 $('tip').hidden=!mode;$('tip').textContent=mode==='wild'?'Drop to match the first planet you hit':'Tap a planet to remove all of its type';
 $('hint').hidden=started||!!mode
}
function burst(x,y,t,msg){
 for(let i=0;i<16;i++){let a=i*Math.PI/8,v=1+Math.random()*2;particles.push({x,y,vx:v*Math.cos(a),vy:v*Math.sin(a),life:460,c:colors[t][i%3]})}
 if(msg)particles.push({x,y:y-18,vx:0,vy:-.85,life:920,c:'#fff4af',msg})
}
function remove(b){balls.delete(b);Composite.remove(eng.world,b)}
function wake(){for(let b of balls)Sleeping.set(b,false)}
function fuse(a,b){
 let t=Math.min(a.t,b.t)+1,m=a.mass+b.mass;
 let avg=(k,d)=>(a[k][d]*a.mass+b[k][d]*b.mass)/m,x=avg('position','x'),y=avg('position','y');
 remove(a);remove(b);wake();
 if(t<WILD){
 let r=R[t],p=ball(t,Math.max(r,Math.min(W-r,x)),Math.min(H-r,y));
 Body.setVelocity(p,{x:avg('velocity','x'),y:avg('velocity','y')});Body.setAngularVelocity(p,(a.angularVelocity+b.angularVelocity)/2);
 }else{for(let p of balls)if(Math.hypot(p.position.x-x,p.position.y-y)<230)remove(p)}
 chain=clock-lastMerge<1120?Math.min(chain+1,8):1;lastMerge=clock;
 let add=2**(t+1)*chain;points+=add;
 if(points>best){best=points;try{localStorage.orbitbest=best}catch{}}
 burst(x,y,t%11,t===11?'SINGULARITY!':'+'+add+(chain>1?'  ×'+chain:''));audio.play(Math.min(t,10));updateUI()
}
const step=1000/120;
function tick(){
 clock+=step;Engine.update(eng,step);
 for(let pair of eng.pairs.list.slice()){
 let a=pair.bodyA,b=pair.bodyB;
 if(pair.isActive&&balls.has(a)&&balls.has(b)&&(a.t===b.t||a.t===WILD||b.t===WILD)&&!(a.t===WILD&&b.t===WILD))fuse(a,b)
 }
 let high=false;
 for(let b of balls)if(b.position.y-R[b.t]<line&&clock-b.born>650)high=true;
 danger=high?danger+step:0;
 if(danger>=2400){over=true;finish()}
 particles=particles.filter(p=>{p.x+=p.vx*.5;p.y+=p.vy*.5;p.life-=step;return p.life>0})
}
function held(){return mode==='wild'?WILD:active}
function clamp(x){let r=R[held()];return Math.max(r+1,Math.min(W-r-1,x))}
function drop(x,y){
 if(over||screen||clock<ready)return;
 audio.start();
 if(mode==='clear'){
 const selected=[...balls].find(b=>b.t!==WILD&&Math.hypot(x-b.position.x,y-b.position.y)<R[b.t]+4);
 if(!selected)return;
 for(let b of balls)if(b.t===selected.t){burst(b.position.x,b.position.y,b.t);remove(b)}
 wake();charges.clear--;action('');audio.play(4);updateUI();return
 }
 const t=held();aim=clamp(x);
 if([...balls].some(b=>Math.hypot(aim-b.position.x,45-b.position.y)<R[t]+R[b.t]))return;
 ball(t,aim,45);started=true;ready=clock+490;audio.play(-1);
 if(t===WILD)charges.wild--;
 else active=[0,0,0,1,1,1,2,2,3][Math.floor(Math.random()*9)];
 action('');aim=clamp(aim);updateUI()
}
for(let id of ['wild','clear'])$(id).onclick=()=>{
 if(screen||over||!charges[id])return;
 audio.start();action(id===mode?'':id);aim=clamp(aim);canvas.focus({preventScroll:true})
}
function pos(e){let rect=canvas.getBoundingClientRect();return [(e.clientX-rect.left)*W/rect.width,(e.clientY-rect.top)*H/rect.height]}
canvas.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;pointer=e.pointerId;canvas.setPointerCapture(pointer);if(mode!=='clear')aim=clamp(pos(e)[0])}
canvas.onpointermove=e=>{if(mode!=='clear'&&(pointer===e.pointerId||e.pointerType==='mouse'))aim=clamp(pos(e)[0])}
canvas.onpointercancel=()=>pointer=null;
canvas.onpointerup=e=>{if(e.pointerId===pointer){pointer=null;let [x,y]=pos(e);if(y>=0&&y<=H)drop(x,y)}}
document.onkeydown=e=>{
 if(screen)return;
 if(e.key==='Escape'||e.key==='p')return mode?action(''):pause();
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){aim=clamp(aim+(e.key==='ArrowLeft'?-10:10));e.preventDefault()}
 if(e.code==='Space'&&!e.repeat&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();drop(aim,45)}
}
function draw(){
 g.clearRect(0,0,W,H);
 for(let [x,y,a] of stars){g.fillStyle='rgba(200,186,255,'+(.3+.19*Math.sin(a+clock*.001))+')';g.fillRect(x,y,2,2);if(a>5.5){g.fillRect(x-3,y,8,2);g.fillRect(x,y-3,2,8)}}
 g.save();g.strokeStyle=danger?'#ff5278':'#e489b5';g.setLineDash([7,7]);g.lineWidth=2;g.beginPath();g.moveTo(0,line);g.lineTo(W,line);g.stroke();g.restore();
 if(mode!=='clear'&&clock>=ready){
 let t=held();
 let end=H;for(let b of balls){let dx=aim-b.position.x,r=R[b.t]+R[t];if(Math.abs(dx)<r)end=Math.min(end,b.position.y-Math.sqrt(r*r-dx*dx)+R[t])}
 g.fillStyle='#c6bcff8f';for(let y=53;y<end;y+=12)g.fillRect(aim-1.5,y,3,5);
 drawBall(g,t,aim,45,R[t]);g.fillStyle='#ffdf87';for(let i=0;i<4;i++)g.fillRect(aim-7+i*2,42+R[t]+8+i*2,14-i*4,2)
 }
 for(let b of balls){let {x,y}=b.position;drawBall(g,b.t,x,y,R[b.t],b.angle);if(mode==='clear'&&b.t!==WILD){g.strokeStyle='#ffec96';g.lineWidth=2;g.beginPath();g.arc(x,y,R[b.t]+1,0,7);g.stroke()}}
 g.textAlign='center';g.font='700 22px UI';
 for(let p of particles){g.globalAlpha=Math.min(1,p.life/280);g.fillStyle=p.c;if(p.msg){g.lineWidth=5;g.strokeStyle='#241637';g.strokeText(p.msg,p.x,p.y);g.fillText(p.msg,p.x,p.y)}else g.fillRect(p.x,p.y,5,5)}
 g.globalAlpha=1;
 if(danger){g.fillStyle='#ff6a86';g.fillRect(0,0,W,5);g.fillText('Overflow in '+((2400-danger)/1000).toFixed(1)+'s',W/2,line+26)}
}
let last=0,acc=0;
function frame(time){
 if(!screen){acc+=Math.min(64,time-last);while(acc>=step&&!over){tick();acc-=step}draw()}
 last=time;requestAnimationFrame(frame)
}
function modal(title,body,lock=false){
 screen=title;audio.pause(true);$('close').hidden=lock;$('close').style.display=lock?'none':'';
 article.innerHTML='<h2>'+title+'</h2>'+body;if(!dialog.open)dialog.showModal()
}
function closeDialog(){
 dialog.close();
 if(!$('launch').hidden){screen='title';menuFocus.focus({preventScroll:true});return}
 screen='';audio.pause(false);canvas.focus({preventScroll:true})}
$('close').onclick=closeDialog;dialog.oncancel=e=>{e.preventDefault();if(!over)closeDialog()}
function pause(){
 modal('Paused','<button class="primary" id="resume">Resume</button><button id="saveMenu">Save &amp; transfer</button><button id="new">Restart</button><button id="rules">How to play</button><p><a href="/#games">Back to ODStudios</a></p>');
 $('resume').onclick=closeDialog;$('saveMenu').onclick=saveMenu;$('new').onclick=()=>{reset();saveNow()};$('rules').onclick=help
}
$('pause').onclick=pause;
document.onvisibilitychange=()=>{if(document.hidden&&!screen)pause()}
function help(){
 modal('How to play','<p>Drag across the sky and release to drop. On desktop, use ← → and Space. Match two identical planets to evolve them.</p><p>Follow the row below the board from left to right. Two black holes create a singularity that clears nearby planets.</p><p>Chain merges within 1.12 seconds for up to 8× points. Keep the pile below the pink line. You have 2.4 seconds to recover.</p><p>Reach each goal to refill both powers. Your jar and score carry over. Finish level 10 at 12,000 to play Endless.</p><p><strong>Universal orb</strong> merges with the first planet it touches. Your usual drop stays on hold. <strong>Clear type</strong> lets you tap a planet to remove every matching one. Tap a power again to cancel.</p><p>Tap the music note to toggle the soundtrack.</p><button class="primary" id="resume">Play</button><p><small>Music · Ultraviolet Lake<br><a href="MIT.txt">Matter.js</a> · <a href="fonts.txt">Fonts</a> · <a href="https://github.com/Omdas11/Orbitfall">Game source & hosting guide</a></small></p>');
 $('resume').onclick=closeDialog
}
$('help').onclick=help;
function submitScore(score){
 if(!Number.isInteger(score)||score<=0)return;
 fetch('/api/leaderboard/orbitfall',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({score})}).catch(()=>{});
}
function finish(){
 submitScore(Math.max(points,best));
 try{localStorage.removeItem('orbit-v1')}catch{}
 let runs=[];
 try{runs=JSON.parse(localStorage.orbitRuns||'[]')}catch{}
 runs.push(points);runs.sort((a,b)=>b-a);
 try{localStorage.orbitRuns=JSON.stringify(runs.slice(0,10))}catch{}
 modal('Orbit over','<p>'+$('stage').textContent+'</p><p>Score <strong>'+points.toLocaleString()+'</strong> · Best '+best.toLocaleString()+'</p><button id="again">Play again</button><p><a href="/#games">Back to ODStudios</a></p>',true);
 $('again').onclick=reset;
}
async function ranks(){
 let runs=[];
 try{runs=JSON.parse(localStorage.orbitRuns||'[]')}catch{}
 modal('High scores','<small>Global leaderboard - best score per player, saved automatically</small><div id="list">Loading...</div><small>Top runs on this device</small><div id="devlist"></div><button id="back">Back to game</button>');
 $('back').onclick=closeDialog;
 const dev=$('devlist');
 if(!runs.length)dev.textContent='Finish a game to record your score.';
 runs.forEach((n,i)=>{const row=document.createElement('p');row.textContent=(i+1)+'. '+Number(n).toLocaleString();dev.append(row)});
 const list=$('list');
 try{
  const r=await fetch('/api/leaderboard/orbitfall');
  if(!r.ok)throw Error();
  const top=await r.json();
  list.textContent='';
  if(!top.length)list.textContent='No scores yet. Sign in and finish a game to be first.';
  top.forEach((e,i)=>{const row=document.createElement('p');row.textContent=(i+1)+'. '+e.name+' - '+Number(e.score).toLocaleString();list.append(row)});
 }catch{list.textContent='Leaderboard unavailable right now.'}
}
$('ranks').onclick=ranks;

// Keep physics, input and autosave dormant until the player enters the board.
screen='title';
let menuFocus=$('playOrbit');
let preview=7;
function showPlanet(delta){
 preview=(preview+delta+names.length)%names.length;
 const c=$('planetPreview').querySelector('canvas').getContext('2d');
 c.clearRect(0,0,400,400);
 drawBall(c,preview,200,200,preview===7?123:150);
 $('planetName').textContent=names[preview]+' · '+(preview+1)+'/11';
}
showPlanet(0);
$('prevPlanet').onclick=()=>showPlanet(-1);
$('planetPreview').onclick=$('nextPlanet').onclick=()=>showPlanet(1);
$('record').textContent='BEST  '+best.toLocaleString();
try{
 const saved=JSON.parse(localStorage.getItem('orbit-v1'));
 if(saved?.v===1 && (saved.orbs?.length || saved.points>0)){
  $('playOrbit').textContent='▶ Continue';
  $('record').textContent+='  ·  SAVED '+Number(saved.points).toLocaleString();
 }
}catch{}
$('learnOrbit').onclick=e=>{
 menuFocus=e.currentTarget;
 help();
 $('resume').textContent='Back to menu';
};
$('orbitScores').onclick=e=>{
 menuFocus=e.currentTarget;
 ranks();
 $('back').textContent='Back to menu';
};
$('playOrbit').onclick=()=>{
 $('launch').hidden=true;
 document.querySelector('main').hidden=false;
 reset();
 restoreLocal();submitScore(best);
 if(screen==='Paused')closeDialog();
 audio.start();
 requestAnimationFrame(frame);
};
