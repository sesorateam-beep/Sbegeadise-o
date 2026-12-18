import { readFileSync,readdirSync,existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { routes,getPage,headerFor } from '../src/lib/legacy.mjs';
for(const slug of routes) {
  const {original,main,tail,active}=getPage(slug);
  const cut = slug === 'mtc-system' ? main.indexOf('<div class="ai-demo">') : -1;
  const output=readFileSync(resolve('dist',slug,'index.html'),'utf8');
  for(const [label,fragment] of Object.entries({head:original.head,header:headerFor(active),main:slug===''?'':cut<0?main:main.slice(0,cut),after:cut<0?'':main.slice(cut),footer:original.footer,tail})) {
    if(fragment && !output.includes(fragment)) throw new Error('Output differs in '+(slug||'/')+' '+label);
  }
  if(slug==='') {
    const hero=main.match(/<section class="hero"[^>]*>[\s\S]*?<\/section>/)?.[0];
    if(!hero||!output.includes(hero))throw new Error('Approved home hero changed');
    const renderedMain=output.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0]??'';
    const ids=['nosotros','galeria','necesidades','servicios','metodologia','mtc','faq','manifiesto','blog'];
    let last=-1;
    for(const id of ids){const marker='id="'+id+'"';const index=renderedMain.indexOf(marker);if(index<=last||renderedMain.split(marker).length!==2)throw new Error('Home section missing, duplicated or reordered: '+id);last=index}
    if((renderedMain.match(/<section\b/g)||[]).length!==10)throw new Error('Home section count changed');
    if(!renderedMain.includes('decision-editorial')||!renderedMain.includes('decision-phrase')||!renderedMain.includes('decision-payoff'))throw new Error('Home editorial decision statement missing');
  }
  console.log('Verified source fragments: /'+slug);
}
for(const asset of readdirSync('.astro-public')) if(!existsSync(resolve('dist',asset))) throw new Error('Missing asset: '+asset);
const about = readFileSync('dist/sobre-nosotros/index.html','utf8');
for (const name of ['joana','cayetano','santi','cristopher','alex']) if (!about.includes('/team-'+name+'.webp')) throw new Error('Missing team portrait '+name);
for (const marker of ['people-intro-copy','data-team-grid','people-lead-photo']) if (!about.includes(marker)) throw new Error('Missing editorial team section: '+marker);
if (about.includes('data-team-collage')) throw new Error('Duplicate team portraits in hero');
for (const name of ['joana','cayetano','santi','cristopher','alex']) if (about.split('src="/team-'+name+'.webp"').length !== 2) throw new Error('Team portrait should appear once: '+name);
if (about.includes('data-team-pass')) throw new Error('Accreditation should not appear in the team hero');
const mtc = readFileSync('dist/mtc-system/index.html','utf8');
for (const marker of ['animacion-ia-esfera-2.mp4','mtc-crm-onboarding-04.png','mtc-film','data-original-mtc-film','ambient-loop-video']) if(!mtc.includes(marker)) throw new Error('Missing MTC media '+marker);
console.log('9 routes, original fragments and curated assets checked. Browser tests still required.');

const servicesPage=readFileSync('dist/servicios/index.html','utf8');
if(!servicesPage.includes('id="film-servicios"')||!servicesPage.includes('data-src="/services-film.mp4"')||!existsSync(resolve('dist','services-film.mp4'))||!existsSync(resolve('dist','services-film-poster.webp')))throw new Error('Services video missing');
