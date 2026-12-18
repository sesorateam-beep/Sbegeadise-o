import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
export const routes = ['','servicios','mtc-system','contacta','blog','blog/ia-analitica-gestion-club','blog/patrocinio-partner-estrategico','blog/profesionalizar-estructura-club'];
const read = slug => readFileSync(resolve(process.cwd(),slug,'index.html'),'utf8');
function parse(slug) {
  const html = read(slug);
  const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1];
  const body = html.match(/<body>([\s\S]*)<\/body>/i)?.[1];
  const header = body?.match(/<header\b[\s\S]*?<\/header>/i)?.[0];
  const footer = body?.match(/<footer\b[\s\S]*?<\/footer>/i)?.[0];
  if (head == null || !body || !header || !footer || !body.startsWith(header)) throw new Error('Unsupported legacy page structure: '+slug);
  const logo='<img class="sb-signature" src="/sbegea-logo-negro.webp" width="1024" height="276" alt="SB&amp;EGEA">';
  const brand=part=>part.replace(/<img class="brand-mark"[^>]+><span class="brand-name">[\s\S]*?<\/small><\/span>/,logo);
  const signed=brand(footer).replaceAll('href="https://www.instagram.com/"','href="https://www.instagram.com/mejoratuclub/"').replaceAll('href="https://www.linkedin.com/"','href="https://www.linkedin.com/company/mejoratuclub/posts/?feedView=all"').replace(/(<a [^>]+>)SB&amp;EGEA<\/a>(?:<p>Mejora tu club<\/p>)?/,'$1'+logo+'</a>');
  const nav=brand(header);
  return {head,body:body.replace(header,()=>nav).replace(footer,()=>signed),header:nav,footer:signed};
}
const home = parse('');
export const sharedHeader = home.header;
export const sharedFooter = home.footer;
const footerStyle = home.head.match(/<style id="original-footer">[\s\S]*?<\/style>/)?.[0];
if (!footerStyle) throw new Error('Missing Home footer styles');
function originalHeaderFor(active) {
  return active ? sharedHeader.replaceAll('href="'+active+'"','href="'+active+'" aria-current="page"') : sharedHeader;
}
export function headerFor(active) {
  const links=[['/','Home'],['/servicios/','Servicios'],['/mtc-system/','MTC System'],['/sobre-nosotros/','Nosotros'],['/blog/','Blog']];
  const contact='<a class="nav-contact" href="/contacta/"'+(active==='/contacta/'?' aria-current="page"':'')+'>Hablemos</a>';
  const items=links.map(([href,label])=>'<a href="'+href+'"'+((active||'/')===href?' aria-current="page"':'')+'>'+label+'</a>').join('');
  return sharedHeader.replace('</nav>','</nav>'+contact).replace(/(<nav class="nav-pill"[^>]*>)[\s\S]*?(<\/nav>)/,'$1'+items+'$2').replace(/(<div id="menu-panel"[^>]*>)[\s\S]*?(<\/div>)/,'$1'+items+'$2');
}
export function getPage(slug) {
  const page = parse(slug);
  const active = page.header.match(/href="([^"]+)" aria-current="page"/)?.[1] ?? '';
  if (originalHeaderFor(active) !== page.header) throw new Error('Header differs: '+slug);
  const head = page.head.includes('.footer-stage') ? page.head : page.head + footerStyle;
  const afterHeader = page.body.slice(page.header.length);
  const index = afterHeader.indexOf(page.footer);
  if (index < 0) throw new Error('Missing footer for '+slug);
  return {head,active,hasSharedFooter:true,main:afterHeader.slice(0,index),tail:afterHeader.slice(index+page.footer.length),original:page};
}
