import { readFileSync,readdirSync,existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { routes,getPage } from '../src/lib/legacy.mjs';
for(const slug of routes) {
  const {original,main,tail}=getPage(slug);
  const output=readFileSync(resolve('dist',slug,'index.html'),'utf8');
  for(const [label,fragment] of Object.entries({head:original.head,header:original.header,main,footer:original.footer,tail})) {
    if(fragment && !output.includes(fragment)) throw new Error('Output differs in '+(slug||'/')+' '+label);
  }
  console.log('Verified source fragments: /'+slug);
}
for(const asset of readdirSync('.astro-public')) if(!existsSync(resolve('dist',asset))) throw new Error('Missing asset: '+asset);
console.log('All 8 routes and copied assets checked. Browser tests still required.');
