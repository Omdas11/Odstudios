// Original 16-bar loop "Ultraviolet Lake", 84 BPM. Notes in MIDI pitch.
const audio=(()=>{
 const chord=[[45,52,60,64,71],[41,48,57,60,67],[48,55,59,64,67],[43,50,57,59,62],[45,52,59,60,67],[41,48,55,60,64],[38,45,53,60,64],[43,50,55,59,69]];
 const tune=[76,0,79,81,0,79,76,0,72,0,74,0,76,0,0,0,71,0,72,76,0,79,0,83,81,0,79,0,74,0,0,0,76,0,84,83,0,79,76,0,72,0,0,74,76,0,79,0,77,0,76,0,72,69,0,72,71,0,74,0,67,0,71,0];
 // Render one seamless PCM loop once. Native media playback keeps the music
 // independent of animation frames, timer throttling and the effects context.
 function render(){
 const rate=22050,step=30/84,total=Math.round(rate*step*128);
 const samples=new Float32Array(total);
 function voice(midi,time,length,gain,attack=.012){
  const start=Math.round(time*rate),omega=2*Math.PI*440*2**((midi-69)/12)/rate;
  const fall=Math.exp(-6/(length*rate));
  let amp=gain;
  for(let i=0;i<rate*length;i++){
   samples[(start+i)%total]+=Math.sin(i*omega)*amp*Math.min(1,i/(attack*rate));amp*=fall
  }
 }
 for(let beat=0;beat<128;beat++){
  let b=beat%16,c=chord[Math.floor(beat/16)],n=tune[Math.floor(beat/2)],at=beat*step;
  if(!b)c.forEach(k=>voice(k,at,6.5,.17,.35));
  if(b%4===0){voice(c[0]-12,at,1.6,.22);voice(c[0],at,1.3,.1)}
  voice(c[[1,3,2,4,2,3,1,3][b%8]],at,.86,.11);
  if(beat%2===0&&n){voice(n,at,1.75,.24);voice(n+12,at,.23,.05);voice(n,at+.53,1.2,.075)}
 }
 const data=new ArrayBuffer(total*2+44),wav=new DataView(data);
 const tag=(i,str)=>[...str].forEach((c,j)=>wav.setUint8(i+j,c.charCodeAt(0)));
 tag(0,'RIFF');tag(8,'WAVEfmt ');tag(36,'data');
 for(const [i,v] of [[4,data.byteLength-8],[16,16],[24,rate],[28,rate*2],[40,total*2]])wav.setUint32(i,v,true);
 for(const [i,v] of [[20,1],[22,1],[32,2],[34,16]])wav.setUint16(i,v,true);
 for(let i=0;i<total;i++)wav.setInt16(44+2*i,Math.tanh(samples[i]*1.7)*31000,true);
 return URL.createObjectURL(new Blob([data],{type:'audio/wav'}))
 }
 const track=$('track');
 let ctx,fx=true,music=true,hold=false,begun=false,timer;
 track.volume=.72;
 function feedback(msg){
  $('notice').textContent=msg;$('notice').hidden=false;
  clearTimeout(timer);timer=setTimeout(()=>$('notice').hidden=true,1900)
 }
 function display(){
  const playing=!track.paused&&!hold;
  $('music').classList.toggle('off',!music);
  $('music').setAttribute('aria-pressed',String(playing));
  $('music').title=playing?'Mute music':'Play music';
  $('sound').setAttribute('aria-pressed',String(fx));
  $('sound').classList.toggle('off',!fx)
 }
 function sync(){
  if(!music||hold||!begun){track.pause();display();return}
  if(!track.src)track.src=render();
  if(track.paused)track.play().catch(err=>{
   if(err.name==='AbortError')return;
   music=false;display();feedback('Music paused · Tap the note to retry')
  });
  display()
 }
 track.onplaying=track.onpause=display;
 function start(){
  begun=true;sync();
  const Ctx=window.AudioContext||window.webkitAudioContext;
  if(!Ctx||!fx)return;
  try{ctx??=new Ctx();if(ctx.state!=='running')ctx.resume().catch(()=>{})}catch{}
 }
 function play(t){
  if(!ctx||!fx||hold)return;
  (t<0?[0]:[0,7,12]).forEach((k,j)=>{
   const n=t<0?52:60+[0,2,4,7,9,12,14,16,19,21,24][t]+k;
   const o=ctx.createOscillator(),g=ctx.createGain(),at=ctx.currentTime+j*.066;
   o.type=t<0?'triangle':'sine';o.frequency.value=440*2**((n-69)/12);
   o.connect(g);g.connect(ctx.destination);g.gain.setValueAtTime(0,at);
   g.gain.linearRampToValueAtTime(.09,at+.009);g.gain.exponentialRampToValueAtTime(.0001,at+(t<0?.16:.45));
   o.start(at);o.stop(at+.48)
  })
 }
 $('music').onclick=()=>{
  music=track.paused;begun=true;sync();feedback(music?'♫ Ultraviolet Lake':'Music off')
 };
 $('sound').onclick=()=>{fx=!fx;display();if(fx){start();play(0)}};
 display();
 return {start,play,pause:v=>{hold=v;sync()}}
})();
