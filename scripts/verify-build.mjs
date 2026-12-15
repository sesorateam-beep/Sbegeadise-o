import { readFileSync,readdirSync,existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { routes,getPage,headerFor } from '../src/lib/legacy.mjs';
for(const slug of routes) {
  const {original,main,tail,active}=getPage(slug);
  const home = !slug;
  const galleryStart = home ? main.indexOf('<section class="gallery" id="galeria">') : -1;
  const galleryClose = galleryStart >= 0 ? main.indexOf('</section>',galleryStart) : -1;
  if (home && (galleryStart < 0 || galleryClose < galleryStart)) throw new Error('Legacy home gallery boundaries missing');
  const galleryEnd = galleryClose + '</section>'.length;
  const cut = slug === 'mtc-system' ? main.indexOf('<div class="ai-demo">') : galleryStart;
  const output=readFileSync(resolve('dist',slug,'index.html'),'utf8');
  for(const [label,fragment] of Object.entries({head:original.head,header:headerFor(active),main:cut<0?main:main.slice(0,cut),after:cut<0?'':main.slice(home ? galleryEnd : cut),footer:original.footer,tail})) {
    if(fragment && !output.includes(fragment)) throw new Error('Output differs in '+(slug||'/')+' '+label);
  }
  if (home) {
    const gallery = output.match(/<section\b[^>]*\bdata-sport-film(?:[\s=>])[^>]*>[\s\S]*?<\/section>/)?.[0];
    if (!gallery) throw new Error('Missing replacement sports gallery');
    if ((output.match(/\bid="galeria"/g)||[]).length !== 1) throw new Error('Expected exactly one home gallery');
    if (!(output.indexOf(main.slice(0,cut)) < output.indexOf(gallery) && output.indexOf(gallery) < output.indexOf(main.slice(galleryEnd)))) throw new Error('Incorrect home gallery placement');
    for (const marker of ['data-film-fallback','data-film-canvas','data-film-prev','data-film-next','La pasión nos mueve','La gente nos une','La visión nos impulsa','/file_0000000051988210ae6ef6385795d37d.png','/file_00000000e614821088b78e176eae8878.png','/file_000000008e788210b661471cd1c3393b.png']) {
      if (!gallery.includes(marker)) throw new Error('Missing sports gallery content: '+marker);
    }
    console.log('Verified intentional home gallery replacement and preserved surrounding content');
  }
  console.log('Verified source fragments: /'+slug);
}
for(const asset of readdirSync('.astro-public')) if(!existsSync(resolve('dist',asset))) throw new Error('Missing asset: '+asset);
const about = readFileSync('dist/sobre-nosotros/index.html','utf8');
for (const name of ['joana','cayetano','santi','cristopher','alex']) if (!about.includes('/team-'+name+'.webp')) throw new Error('Missing team portrait '+name);
for (const marker of ['data-team-collage','hero-team-frame','people-intro-copy']) if (!about.includes(marker)) throw new Error('Missing editorial team hero: '+marker);
if (about.includes('data-team-pass')) throw new Error('Accreditation should not appear in the team hero');
const mtc = readFileSync('dist/mtc-system/index.html','utf8');
for (const marker of ['animacion-ia-esfera-2.mp4','mtc-crm-onboarding-04.png','mtc-film']) if(!mtc.includes(marker)) throw new Error('Missing MTC media '+marker);
console.log('9 routes, original fragments and curated assets checked. Browser tests still required.');
