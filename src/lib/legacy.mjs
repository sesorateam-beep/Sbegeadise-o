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
  return {head,body,header,footer};
}
const home = parse('');
export const sharedHeader = home.header;
export const sharedFooter = home.footer;
function originalHeaderFor(active) {
  return active ? sharedHeader.replaceAll('href="'+active+'"','href="'+active+'" aria-current="page"') : sharedHeader;
}
export function headerFor(active) {
  const header = originalHeaderFor(active === '/sobre-nosotros/' ? '' : active).replaceAll('href="/#nosotros"','href="/sobre-nosotros/"');
  return active === '/sobre-nosotros/' ? header.replaceAll('href="/sobre-nosotros/"','href="/sobre-nosotros/" aria-current="page"') : header;
}
export function getPage(slug) {
  const page = parse(slug);
  const active = page.header.match(/href="([^"]+)" aria-current="page"/)?.[1] ?? '';
  if (originalHeaderFor(active) !== page.header) throw new Error('Header differs: '+slug);
  const hasSharedFooter = page.footer === sharedFooter;
  const afterHeader = page.body.slice(page.header.length);
  const index = afterHeader.indexOf(page.footer);
  return {head:page.head,active,hasSharedFooter,main:hasSharedFooter ? afterHeader.slice(0,index) : afterHeader,tail:hasSharedFooter ? afterHeader.slice(index+page.footer.length) : '',original:page};
}
