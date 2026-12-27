import {readdirSync, readFileSync, writeFileSync} from 'node:fs';
for (const file of readdirSync('public',{recursive:true})) {
  if (file==='import.js' || !/\.(html|txt|xml|js)$/.test(file)) continue;
  const path='public/'+file;
  let src=readFileSync(path,'utf8').replaceAll('https://odstudios.pages.dev','https://odstudios-games.pages.dev');
  if(file==='index.html') src=src.replace('</section></main>',`<p style="margin-top:24px"><button class="btn" id="import">Import old guest saves</button> <span role="status" id="report"></span></p>
  <script src="/import.js"></script></section></main>`);
  if(file.endsWith('.html')) src=src.replace('Built with GPT 6.3 Astra','<a href="https://odstudios.pages.dev/">Studio services ↗</a>');
  writeFileSync(path,src);
}

