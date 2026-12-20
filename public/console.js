// Keep the outer document alive when changing games in fullscreen.
(()=>{
const q=s=>document.querySelector(s),embedded=window.frameElement?.id==='od-screen'
const routes=['/','/games/','/profile/','/projects/','/about/','/orbitfall/','/missile-io/','/pocket/']
let shell,display,pocket=false
try{pocket=localStorage.odConsole==='1'}catch{}
const studio=!!q('header .tools')
const full=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
const icon='<svg viewBox="0 0 20 20" width="21" height="21" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M3 0h14v18h-2v2H3zm2 2v8h10V2zm2 10v1H5v2h2v2h2v-2h2v-2H9v-1zm6 1v2h2v-2z"/></svg>'
function paint(){
 shell?.classList.toggle('handheld',pocket)
 display?.contentWindow?.odUseCase?.()
 const child=display?.contentDocument
 child?.documentElement.classList.toggle('od-compact',pocket)
 const fs=child?.querySelector('#full')
 if(fs){
   fs.setAttribute('aria-pressed',String(!!document.fullscreenElement))
   fs.title=fs.ariaLabel=document.fullscreenElement?'Exit fullscreen':'Fullscreen'
 }
 const button=display?.contentDocument?.querySelector('#console-switch')||q('#console-switch')
 if(button){button.querySelector('span').textContent=pocket?'Web':'Pocket';button.title=button.ariaLabel=pocket?'Website view':'Pocket view';button.setAttribute('aria-pressed',String(pocket))}
}
function toggle(){
 pocket=!pocket
 try{localStorage.odConsole=+pocket}catch{}
 if(!shell)mount(location.href)
 paint()
}
function go(url,record=true){
 if(!shell)return mount(url)
 if(record&&url!==location.href)history.pushState({studio:true},'',url)
 display.contentWindow.location.replace(url)
}
function route(e){
 const a=e.target.closest('a[href]')
 if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||a.target||e.button!==0)return
 const url=new URL(a.href)
 if(url.origin!==location.origin)return
 if(url.pathname.startsWith('/api/auth/')&&embedded){e.preventDefault();top.location.assign(url.href);return}
 if(!routes.includes(url.pathname))return
 if(url.pathname===location.pathname&&url.hash){
   if(embedded||shell){e.preventDefault();(embedded?document:display.contentDocument).getElementById(url.hash.slice(1))?.scrollIntoView()}
   return
 }
 if(embedded){e.preventDefault();parent.odHost.go(url.href)}
 else if(document.fullscreenElement||shell){e.preventDefault();go(url.href)}
}
document.addEventListener('click',route)
if(studio){
 const button=document.createElement('button')
 button.id='console-switch';button.innerHTML=icon+'<span>Pocket</span>'
 q('.tools').prepend(button)
 button.onclick=()=>embedded?parent.odHost.toggle():toggle()
 const random=q('#random')
 if(random)random.onclick=()=>{
 const cards=[...document.querySelectorAll('.card')]
 cards[Math.floor(Math.random()*cards.length)]?.click()
 }
}
if(embedded){
 document.addEventListener('click',e=>{
   if(e.target.closest('#btn-signin,#btn-signin-2')){
     e.stopImmediatePropagation();e.preventDefault();top.location.assign('/api/auth/google')
   }
 },true)
 if(q('#full'))q('#full').onclick=()=>parent.odHost.full()
 parent.odHost.paint()
 return
}
if(!studio)return
window.odHost={go,toggle,paint,full,get pocket(){return pocket}}
function mount(url){
 if(q('#sound')?.getAttribute('aria-pressed')==='true')q('#sound').click()
 shell=document.createElement('div');shell.id='od-shell'
 shell.innerHTML=`<div class="od-case"><div class="od-lid"><iframe title="ODStudios" id="od-screen" allow="fullscreen; autoplay"></iframe></div>
 <div class="od-pad">
 <button type="button" id="od-exit" aria-label="Exit Pocket mode" title="Return to website view">EXIT</button>
 ${['up','left','right','down','full','b','a','select','start'].map(key=>'<button data-pad="'+key+'" aria-label="'+({select:'Menu',full:'Fullscreen'}[key]||key)+'"></button>').join('')}
 </div></div>
 <dialog id="od-menu"><h2>OD Pocket</h2><button data-do="resume">Resume</button><button data-do="switch">Website view</button><button data-do="full">Fullscreen</button><a href="/games/">Games</a><a href="/profile/">Profile</a><a href="/">Home</a></dialog>`
 document.body.append(shell)
 document.documentElement.classList.add('od-running')
 display=q('#od-screen')
 display.onload=()=>{paint();display.focus();document.title=display.contentDocument.title}
 paint()
 q('#od-exit').onclick=()=>{if(pocket)toggle();display.focus()}
 const menu=q('#od-menu')
 function options(){
 const d=display.contentWindow
 d.odPause?.()
 q('[data-do=switch]').textContent=pocket?'Website view':'Pocket view'
 menu.showModal()
 }
 shell.addEventListener('click',e=>{
 if(e.target.closest('a'))menu.close()
 const op=e.target.dataset.do
 if(!op)return
 menu.close()
 if(op==='switch')toggle()
 if(op==='full')full()
 display.focus()
 })
 function send(key,down){
 const w=display.contentWindow,d=w.document
 if(key==='select'){if(down)options();return}
 if(key==='full'){if(down)full();return}
 if(w.odInput)return w.odInput(key,down)
 if(!down)return
 if(key==='start')return options()
 if(key==='b')return go(new URL('/games/',location).href)
 const items=[...d.querySelectorAll('.card,main a,main button,summary,nav a')].filter(x=>x.offsetWidth)
 if(key==='a')return (items.includes(d.activeElement)?d.activeElement:items.find(x=>x.matches('.card'))||items[0])?.click()
 const n=items.indexOf(d.activeElement),delta=['left','up'].includes(key)?-1:1
 const next=items[n<0?0:(n+delta+items.length)%items.length]
 next?.focus();next?.scrollIntoView({block:'center'})
 }
 for(const b of shell.querySelectorAll('[data-pad]')){
 let hold
 b.onpointerdown=e=>{
 e.preventDefault();b.setPointerCapture(e.pointerId)
 const key=b.dataset.pad
 send(key,true)
 if(['left','right'].includes(key)&&display.contentWindow.location.pathname==='/orbitfall/')hold=setInterval(()=>send(key,true),85)
 }
 b.onlostpointercapture=()=>{clearInterval(hold);send(b.dataset.pad,false)}
 b.onclick=e=>{if(e.detail===0){send(b.dataset.pad,true);send(b.dataset.pad,false)}}
 }
 window.onpopstate=()=>go(location.href,false)
 go(url)
}
document.addEventListener('fullscreenchange',paint)
if(pocket)mount(location.href)
else paint()
})()
