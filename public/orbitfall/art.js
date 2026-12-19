const $=id=>document.getElementById(id);
const icons={
cup:'M5 2h14v2h4v8h-4v2h-3v2h-3v3h5v3H6v-3h5v-3H8v-2H5v-2H1V4h4zm0 4H3v4h2zm14 0v4h2V6z',
rank:'M1 11h6v11H1zm8-9h6v20H9zm8 6h6v14h-6z',
help:'M6 1h12v3h3v3h2v10h-2v3h-3v3H6v-3H3v-3H1V7h2V4h3zm2 5v4h3V8h3v3h-3v4h3v-2h3V6zm3 11v3h3v-3z',
pause:'M4 3h6v18H4zm10 0h6v18h-6z',
sound:'M1 8h5l6-6v20l-6-6H1zm14 0h3v8h-3zm4-4h2v3h2v10h-2v3h-2z',
music:'M8 4l14-3v16h-2v2h-5v-2h-2v-3h2v-2h4V7l-8 2v10H9v2H4v-2H2v-4h2v-1h4z',
x:'M3 5l2-2 7 7 7-7 2 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7z',
spark:'M10 1l3 8 8 3-8 3-3 8-3-8-7-3 7-3zM20 0l1 3 3 1-3 1-1 3-1-3-3-1 3-1z',
swap:'M2 5h14V1l7 6-7 6V9H2zm20 10H8v-4l-7 6 7 6v-4h14z',
clear:'M2 5h4V2h14v3h3v12h-4v4H6v-3H3v-7h4V8h10v6h-6v-2H9v4h8v-2h2V6H6v2H2z'
}
for(let i of document.querySelectorAll('i'))i.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="'+icons[i.dataset.icon]+'"/></svg>';
const names=['Ember','Luna','Mint','Mars','Terra','Candy','Jupiter','Saturn','Sol','Supernova','Black hole'];
const colors=['ffa2bb ff527e c42867 761945','ffeab4 ffc04a f38227 a8413b','9cffdf 38e2bb 12aaa9 266478','ffb580 ff7854 e5443f 962549','9aeaff 4aabff 4166df 34319a','fbb6ff cd7df6 9644d1 52248a','ffdfaa e9945d b95642 762c42','ffb2d9 f567b0 bf448c 75206d','fffecd ffe744 ff9727 d74517','ffce8b ff6833 f62866 9e1949','946cff 391977 1b0b41 070521'].map(s=>s.split(' ').map(x=>'#'+x));
function sprite(t){
 let a=document.createElement('canvas'),n=16+Math.min(t,8)*2,r=n/2,h=n,g=a.getContext('2d'),p=colors[t];
 a.width=a.height=n*2;
 function rect(x,y,w,v,c){g.fillStyle=c;g.fillRect(h+Math.round(x),h+Math.round(y),w,v)}
 function ring(front){
 for(let x=-r*1.48;x<r*1.48;x+=.3){
 let y=-.35*x+(front?1:-1)*r*.32*Math.sqrt(Math.max(0,1-(x/(r*1.48))**2));
 rect(x,y,1,3,'#502067');rect(x,y,1,2,t===7?'#ffb374':'#ac74ff');rect(x,y,1,1,'#fff3bd')
 }}
 if([5,7,10].includes(t))ring(false)
 for(let y=-r-1;y<=r;y++)for(let x=-r-1;x<=r;x++){
 let X=(x+.5)/r,Y=(y+.5)/r,d=Math.hypot(X,Y);
 if(d>1.055)continue;
 let k=Math.hypot(X+.27,Y+.43),s=k<.63?0:k<1?1:k<1.32?2:3,c=p[s],v=Y-X*.21+.09*Math.sin(5*X+Y);
 if(t===4&&Math.sin(X*6+Y*5)+Math.cos(Y*9-X*3)+Math.sin(X*8-Y*3)>.55)c=colors[2][s];
 if([3,6,7].includes(t)&&Math.cos(v*13)>.35)c=p[Math.min(3,s+1)];
 if([0,1,2,5].includes(t)&&[[.38,-.5,.15],[-.55,.42,.18],[.57,.35,.1],[.11,-.65,.09]].some(([u,v,z])=>Math.hypot(X-u,Y-v)<z))c=p[Math.min(3,s+1)];
 if(t===9&&Math.sin(X*12)*Math.cos(Y*16)>.28)c=p[Math.min(3,s+1)];
 if(t===10)c=d<.7?'#120728':d<.78?'#fff1b0':d<.9?'#ff84da':'#a45eff';
 if(d>.9&&t!==10)c=Y+X<-.2?p[0]:p[3];
 if(d>.995)c='#150e35';
 rect(x,y,1,1,c)
 }
 if(t!==10){rect(-.62*r,-.55*r,2,2,'#fff9de');rect(-.46*r,-.69*r,3,1,'#fff9de');
 for(let j of [-1,1]){
 let x=j*Math.round(r*.34)-1;
 rect(x,-1,2,Math.round(r*.27)+1,'#180e31');rect(x,-1,1,1,'#fff');rect(x+j*2,Math.round(r*.24),2,1,'#ff8191')
 }
 rect(-1,Math.round(r*.21),2,1,'#321639');rect(-2,Math.round(r*.21)-1,1,1,'#321639');rect(1,Math.round(r*.21)-1,1,1,'#321639')}
 if([5,7,10].includes(t))ring(true)
 return a
}
const sprites=names.map((_,i)=>sprite(i));
function drawBall(g,t,x,y,r,angle=0){
 g.save();g.translate(x,y);g.rotate(angle);g.imageSmoothingEnabled=false;
 g.drawImage(sprites[t],-2*r,-2*r,r*4,r*4);g.restore()
}
sprites.forEach((a,t)=>{let b=document.createElement('canvas');b.width=b.height=80;b.title=names[t]+' · '+2**(t+1);b.setAttribute('aria-label',b.title);drawBall(b.getContext('2d'),t,40,40,22+t*1.15);$('tiers').append(b)})
// A prismatic orb with a bright central star, distinct from every planet.
{
 const a=document.createElement('canvas');a.width=a.height=80;
 const c=a.getContext('2d');
 for(let x=-21;x<=21;x++)for(let y=-21;y<=21;y++){
  const r=Math.hypot(x,y);
  if(r>20.8)continue;
  const hue=200+x*6+y*7;
  c.fillStyle=r>19.7?'#1c103a':r>18?'white':'hsl('+hue+',95%,'+(67-y*.9)+'%)';
  if(Math.sqrt(Math.abs(x))+Math.sqrt(Math.abs(y))<3.8)c.fillStyle='#fff';
  c.fillRect(40+x,40+y,1,1)
 }
 sprites.push(a)
}
