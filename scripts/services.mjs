import {rmSync,cpSync,mkdirSync,writeFileSync} from 'node:fs';
// Operate only inside an ephemeral Pages build checkout.
if(process.env.CF_PAGES !== '1') throw Error('Requires Pages build');
for(const file of ['space500.woff2','space700.woff2','jersey.woff2','valley.webp','valley-small.webp','robots.txt']){
  cpSync('public/'+file,'studio/'+file);
}
rmSync('public',{recursive:true});
cpSync('studio','public',{recursive:true});
rmSync('functions',{recursive:true});
mkdirSync('functions/api/auth',{recursive:true});
writeFileSync('functions/api/auth/callback.js',`export function onRequestGet({request}){
  const target=new URL('https://odstudios-games.pages.dev/api/auth/callback');
  target.search=new URL(request.url).search;
  return new Response(null,{status:302,headers:{Location:target.href,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
}`);

