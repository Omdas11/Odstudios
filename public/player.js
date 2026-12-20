// One active-time clock per game document. Menus, pauses and background time do not count.
(()=>{
 const game=location.pathname.split('/')[1],q=s=>document.querySelector(s)
 const shown=id=>q(id)&&!q(id).classList.contains('hidden')
 const missile=game==='missile-io',orbit=game==='orbitfall'
 const active=()=>missile?shown('#hud')&&!shown('#paused'):orbit?!screen&&!over&&q('#launch').hidden:state==='play'
 const pointsNow=()=>missile?Number(q('#score')?.textContent)||0:orbit?points||0:score
 const embedded=window.frameElement?.id==='od-screen'
 if(orbit&&embedded){
   const fit=()=>{q('main').style.zoom=String(Math.min(1,innerHeight/558))}
   fit();window.addEventListener('resize',fit)
 }
 const pauseGame=()=>{if(active())q(missile?'#btn-pause':'#pause').click()}
 window.odPause=pauseGame
 if(game==='pocket'&&embedded){
   let previousMode
   window.odUseCase=()=>{
     if(previousMode===parent.odHost.pocket)return
     previousMode=parent.odHost.pocket
     mode=parent.odHost.pocket?2:+pref('mode')||0;layout();if(state==='ready')menu(state)}
   window.odUseCase()
 }
 window.odInput=(key,down)=>{
   if(missile){
     if(shown('#hud')&&['left','right','a','b'].includes(key)){
       const code=key==='left'||key==='b'?'ArrowLeft':'ArrowRight'
       window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key:code}))
     }else if(down&&['start','a'].includes(key)){
       q(shown('#paused')?'#btn-resume':shown('#hud')?'#btn-pause':shown('#over')?'#btn-retry':'#btn-start')?.click()
     }
   }else if(down&&orbit){
     if(!q('#launch').hidden&&!q('dialog').open){if(key==='a'||key==='start')q('#playOrbit').click();return}
     if(q('dialog').open){if(['a','start','b'].includes(key))(q('#again')||q('#resume')||q('#back')||q('#close')).click();return}
     if(key==='a')drop(aim,45)
     if(key==='start'||key==='b')pauseGame()
     if(['left','right'].includes(key))aim=clamp(aim+(key==='left'?-10:10))
   }else if(down){
     if(key==='start')pause()
     else action(['left','down','b'].includes(key)?'b':'a')
   }
 }
 function missileControls(){
   const music=q('#btn-music')
   if(!music||!music.onclick)return false
   const label=document.createElement('button'),note=document.createElement('button')
   label.className='ghost-btn';label.id='od-music'
   note.className='icon-btn';note.id='od-note'
   note.innerHTML='<svg viewBox="0 0 16 16" width="20" height="20" fill="currentColor"><path d="M6 2h8v10h-2v2H8v-4h4V6H6v7H4v2H0v-4h4V2z"/></svg>'
   q('#hud-right').prepend(note)
   const row=document.createElement('div')
   row.style='display:flex;justify-content:center;align-items:center;gap:12px;margin:6px 0'
   const back=document.createElement('a');back.href='/games/';back.textContent='‹ ODStudios';back.style='color:inherit;font-weight:bold;white-space:nowrap;font-size:14px'
   label.style='height:34px;width:auto;min-width:0;min-height:32px;font-size:15px;padding:4px 10px'
   row.append(back,label);q('#page-home .actions').after(row)
   const style=document.createElement('style')
   style.textContent='#od-note[aria-pressed=false]{opacity:.5} @media(max-width:480px){#hud-right .icon-btn{width:31px;height:34px;padding:4px}#hud-right{gap:3px;right:4px}} @media(max-height:540px){#page-home{overflow:auto;justify-content:flex-start}#page-home .intro{flex-shrink:0;margin:auto}}'
   document.head.append(style)
   function paint(){
     const on=music.getAttribute('aria-pressed')==='true'&&localStorage.missileio_mute!=='1'
     label.textContent=on?'♫ Music on':'♫ Music off'
     for(const btn of [label,note]){btn.ariaLabel='Music';btn.title=label.textContent;btn.setAttribute('aria-pressed',String(on))}
   }
   note.onclick=label.onclick=()=>{
     const muted=localStorage.missileio_mute==='1'
     if(muted)q('#btn-mute').click()
     if(!muted||music.getAttribute('aria-pressed')!=='true')music.click()
     paint()
   }
   new MutationObserver(paint).observe(music,{attributes:true})
   new MutationObserver(paint).observe(q('#btn-mute'),{attributes:true})
   paint();return true
 }
 if(missile){
   let retries=0
   const id=setInterval(()=>{if(missileControls()||++retries>200)clearInterval(id)},100)
 }
 let last=performance.now(),was=false,dirty=false,owner='',key='',record={ms:0,best:0}
 const put=()=>{
   if(!key)return
   try{localStorage[key]=JSON.stringify(record)}catch{}
 }
 function tick(){
   const now=performance.now()
   if(was){
     record.ms+=Math.min(1500,Math.round(now-last))
     record.best=Math.max(record.best,pointsNow());dirty=true;put()
   }
   last=now;was=!document.hidden&&active()
 }
 let device
 try{device=localStorage.odDevice||crypto.randomUUID();localStorage.odDevice=device}catch{}
 function sync(){
   tick()
   if(!dirty||!owner||!device)return
   dirty=false
   fetch('/api/player',{method:'PUT',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({game,owner,device,...record})}).then(r=>{if(!r.ok)dirty=true}).catch(()=>dirty=true)
 }
 fetch('/api/auth/me').then(r=>r.json()).catch(()=>({})).then(({user})=>{
   owner=user?.id||''
   key='od.record.'+(owner||'guest')+'.'+game
   try{const previous=JSON.parse(localStorage[key]||'{}');record.ms+=previous.ms||0;record.best=Math.max(record.best,previous.best||0)}catch{}
   put()
 })
 setInterval(tick,500);setInterval(sync,30000)
 document.addEventListener('visibilitychange',()=>{if(document.hidden){sync();was=false}else tick()})
 window.addEventListener('pagehide',sync)
})()
