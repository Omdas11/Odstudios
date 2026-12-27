const studio = 'https://odstudios.pages.dev';
const report = document.querySelector('#report');
let source;
document.querySelector('#import').onclick = () => {
  source = window.open(studio+'/transfer','_blank','popup,width=440,height=360');
  report.textContent = source ? 'Check the transfer window.' : 'Allow pop-ups and try again.';
};
window.addEventListener('message',event=>{
  if(!source || event.origin!==studio || event.source!==source || event.data?.type!=='guest-saves') return;
  source=null;
  let count=0;
  try {
    for(const [key,value] of Object.entries(event.data.entries)){
      if(!/^(orbitbest|orbitRuns|orbit-v1|od\.best|od\.record\.guest\.(orbitfall|pocket|missile-io))$/.test(key))continue;
      if(localStorage.getItem(key)===null){localStorage.setItem(key,value);count++}
      else if(key==='od.best'||key==='orbitbest'){
        if(+value>+localStorage[key]){localStorage[key]=value;count++}
      }else if(key.startsWith('od.record.')){
        const a=JSON.parse(localStorage[key]),b=JSON.parse(value);
        if(b.ms>a.ms||b.best>a.best){
          localStorage[key]=JSON.stringify({ms:Math.max(a.ms,b.ms),best:Math.max(a.best,b.best)});count++
        }
      }
    }
    report.textContent=count?'Guest data imported.':'No new guest saves found.';
  }catch{report.textContent='Could not finish importing. Check browser storage.'}
});
