(async()=>{
 const q=s=>document.querySelector(s)
 const games=[['orbitfall','Orbitfall','orbit.webp','orbitbest'],['missile-io','Missile.io','flight.webp','missileio_scorebest'],['pocket','Glowflight','pocket/forest.webp','od.best']]
 function duration(ms){
   const s=Math.floor(ms/1000)
   return s>=3600?Math.floor(s/3600)+'h '+Math.floor(s/60)%60+'m':s>=60?Math.floor(s/60)+'m '+s%60+'s':s+'s'
 }
 let data={}
 try{const r=await fetch('/api/player',{cache:'no-store'});if(r.ok)data=await r.json()}catch{}
 const owner=data.user?.id||'guest'
 if(data.user)q('#player').textContent=data.user.name||'Player profile'
 q('#join').hidden=!!data.user
 q('#scope').textContent=(data.user?'Signed-in play syncs across devices.':'Guest records are saved on this browser.')+' Time counts active play from this update onward.'
 let total=0
 for(const [game,name,image,key] of games){
   const devices=new Map()
   let best=0
   for(const row of data.records||[]){
     const [,id,device]=row.game.split(':')
     if(id===game)devices.set(device,JSON.parse(row.data))
   }
   try{
     const local=JSON.parse(localStorage['od.record.'+owner+'.'+game]||'{}')
     const device=localStorage.odDevice,remote=devices.get(device)
     devices.set(device,{ms:Math.max(local.ms||0,remote?.ms||0),best:Math.max(local.best||0,remote?.best||0)})
     if(!data.user)best=Number(localStorage[key])||0
   }catch{}
   let ms=0
   for(const r of devices.values()){ms+=r.ms;best=Math.max(best,r.best)}
   total+=ms
   const el=document.createElement('a')
   el.href='/'+game+'/'
   el.innerHTML=`<img src="/${image}" alt=""><h3>${name}</h3><div>High score<strong>${best.toLocaleString()}</strong></div><div>Time played<strong>${duration(ms)}</strong></div><span aria-hidden="true">▶</span>`
   q('#stats').append(el)
 }
 q('#total').textContent=duration(total)+' played across 3 games'
})()
