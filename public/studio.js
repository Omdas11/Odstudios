const toggle=document.querySelector('#sound');
let enabled=false,audio;
function chime(notes){
 if(!enabled||!audio)return;
 notes.forEach((n,i)=>{
  const at=audio.currentTime+i*.075,node=audio.createOscillator(),gain=audio.createGain();
  node.type='square';node.frequency.value=n;
  gain.gain.setValueAtTime(.025,at);gain.gain.exponentialRampToValueAtTime(.0001,at+.16);
  node.connect(gain);gain.connect(audio.destination);node.start(at);node.stop(at+.17)
 })
}
toggle.onclick=()=>{
 if(!window.AudioContext){toggle.title='Audio unavailable';return}
 audio??=new AudioContext();audio.resume();
 enabled=!enabled;toggle.setAttribute('aria-pressed',String(enabled));
 toggle.querySelector('span').textContent=enabled?'Music on':'Music off';
 chime([392,494,587,784])
};
const games=[...document.querySelectorAll('.card')];
if(games.length&&document.querySelector('#random'))document.querySelector('#random').onclick=()=>{location.assign(games[Math.floor(Math.random()*games.length)].href)};
document.querySelectorAll('a,#random').forEach(el=>{
 el.addEventListener('pointerenter',()=>chime([523]));
 el.addEventListener('click',()=>chime([659,880]))
});
// Sunny Circuit, 112 BPM
let clockId,tick=0,when=0;
function tone(pitch,time,duration,volume,wave){
 const osc=audio.createOscillator(),gain=audio.createGain();
 osc.type=wave;osc.frequency.value=440*2**((pitch-69)/12);
 gain.gain.setValueAtTime(0,time);gain.gain.linearRampToValueAtTime(volume,time+.009);gain.gain.exponentialRampToValueAtTime(.0001,time+duration);
 osc.connect(gain);gain.connect(audio.destination);osc.start(time);osc.stop(time+duration+.01)
}
function schedule(){
 const melody=[76,79,81,0,79,76,72,0,74,76,79,0,74,0,71,0,72,76,81,84,0,81,79,76,74,0,72,0,69,0,0,0,76,79,84,0,83,79,76,0,74,79,83,0,81,79,74,0,72,76,77,81,0,77,76,72,74,0,71,0,72,0,0,0];
 const chords=[[48,55,64],[43,50,59],[45,52,60],[41,48,57],[48,55,64],[43,50,59],[41,48,57],[43,50,59]];
 when=Math.max(audio.currentTime,when);
 while(when<audio.currentTime+.12){
 const c=chords[Math.floor(tick/8)%8],n=melody[tick%64];
 if(n)tone(n,when,.32,.038,'square');
 if(tick%2===0)tone(c[0],when,.47,.13,'triangle');
 tone(c[tick%3]+12,when+.12,.15,.018,'triangle');
 tick++;when+=30/112
 }}
toggle.addEventListener('click',()=>{
 clearInterval(clockId);
 if(enabled){schedule();clockId=setInterval(schedule,75)}
});
document.addEventListener('visibilitychange',()=>{if(audio&&enabled)document.hidden?audio.suspend():audio.resume()})
if(document.getElementById('login'))fetch('/api/auth/me').then(r=>r.json()).then(({user})=>{
 if(!user)return;
 const login=document.getElementById('login');
 document.getElementById('account').textContent='Signed in as '+user.name+'. In Orbitfall, open Pause → Save & transfer to save or load your run.';
 login.textContent='Sign out';login.onclick=async e=>{e.preventDefault();if((await fetch('/api/auth/logout',{method:'POST'})).ok)location.reload()}
}).catch(()=>{})

const vc=document.getElementById('visitor-count');
if(vc)fetch('/api/visits',{method:'POST'}).then(r=>r.json()).then(({count})=>{
 if(typeof count==='number')vc.textContent=count.toLocaleString('en-IN')+' visitors so far'
}).catch(()=>{})
