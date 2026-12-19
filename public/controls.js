const full=document.getElementById('full');
function fsState(){
 const active=!!(document.fullscreenElement||document.webkitFullscreenElement);
 full.setAttribute('aria-pressed',String(active));full.title=active?'Exit fullscreen':'Fullscreen';full.setAttribute('aria-label',full.title)
}
full.onclick=async()=>{
 const el=document.documentElement;
 try{
 if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
 else await (el.requestFullscreen||el.webkitRequestFullscreen).call(el);
 }catch{alert('Fullscreen is unavailable in this browser. Try opening the site in Chrome or adding it to your home screen.')}
};
document.addEventListener('fullscreenchange',fsState);document.addEventListener('webkitfullscreenchange',fsState);fsState()
