
const cloudEnabled=true;
function snapshot(){
 return {v:1,points,best,active,charges,orbs:[...balls].map(b=>[b.t,b.position.x,b.position.y,b.angle,b.velocity.x,b.velocity.y,b.angularVelocity])}
}
function saveNow(){
 if(over)return;
 try{localStorage.setItem('orbit-v1',JSON.stringify(snapshot()));return true}catch{return false}
}
function restore(data){
 const num=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
 if(data?.v!==1||!num(data.points,1e9)||!num(data.best,1e9)||!num(data.active,3)||!num(data.charges?.wild,1)||!num(data.charges?.clear,1)||!Array.isArray(data.orbs)||data.orbs.length>250||!data.orbs.every(a=>Array.isArray(a)&&a.length===7&&a.every(Number.isFinite)&&num(a[0],11)&&a[1]>=0&&a[1]<=420&&a[2]>=-200&&a[2]<=596&&a.slice(4).every(n=>Math.abs(n)<100)))throw Error('Invalid backup');
 reset();points=data.points;active=data.active;best=Math.max(best,data.best,points);
 level=goals.filter(n=>n<=points).length;
 charges={wild:data.charges.wild,clear:data.charges.clear};
 for(let [t,x,y,a,vx,vy,w] of data.orbs){
 const b=ball(t,x,y);Body.setAngle(b,a);Body.setVelocity(b,{x:vx,y:vy});Body.setAngularVelocity(b,w)
 }
 started=balls.size>0||points>0;action('');updateUI();try{localStorage.orbitbest=best}catch{}
 saveNow();if(started)pause()
}
function restoreLocal(){
 try{const s=localStorage.getItem('orbit-v1');if(s)restore(JSON.parse(s))}catch{}
 setInterval(()=>{if(!screen&&started)saveNow()},1500);
 window.addEventListener('pagehide',saveNow);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)saveNow()})
}
function loadBackup(data){
 if(confirm('Replace this run with the saved run?'))restore(data)
}
function saveMenu(){
 const ok=saveNow();
 modal('Save & transfer','<p>'+(ok?'Your run is saved in this browser.':'Device storage is unavailable. Download a backup.')+'</p><button id="download">Download backup</button><button id="importRun">Load backup</button><input id="file" type="file" accept=".json" hidden>'+(cloudEnabled?'<p>Save a private copy to your ODStudios account or load one from another device.</p><button id="uploadG">Save online</button><button id="restoreG">Load online</button>':'')+'<p id="saveMsg" role="status"></p><button id="back">Back</button>');
 $('back').onclick=pause;
 $('download').onclick=()=>{const a=document.createElement('a');a.download='orbitfall-save.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(snapshot())],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
 $('importRun').onclick=()=>$('file').click();
 $('file').onchange=async e=>{try{const f=e.target.files[0];if(f.size>100000)throw Error();loadBackup(JSON.parse(await f.text()))}catch{$('saveMsg').textContent='Choose a valid Orbitfall backup.'}e.target.value=''};
 if(cloudEnabled){
 $('uploadG').onclick=()=>googleBackup(true);
 $('restoreG').onclick=()=>googleBackup(false)
 }
}
async function googleBackup(write){
 const msg=$('saveMsg');
 try{
 const path='/api/saves/orbitfall';
 const r=await fetch(path);
 if(r.status===401){saveNow();msg.innerHTML='<a href="/api/auth/google">Sign in with Google</a> then reopen Orbitfall to finish.';return}
 if(!r.ok)throw Error();
 const data=await r.json();
 if(!write){if(data)loadBackup(data);else msg.textContent='No online save yet.';return}
 if(data&&!confirm('Overwrite your online save?'))return;
 const uploaded=await fetch(path,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(snapshot())});
 if(!uploaded.ok)throw Error();msg.textContent='Saved online.'
 }catch{msg.textContent='Online saves unavailable. Download a backup instead.'}
}
