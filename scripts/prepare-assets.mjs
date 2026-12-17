import { readdir, mkdir, copyFile, rm, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const root = process.cwd();
const dest = resolve(root,'.astro-public');
await rm(dest,{recursive:true,force:true});
await mkdir(dest,{recursive:true});
const assets = (await readdir(root,{withFileTypes:true})).filter(f=>f.isFile() && /\.(png|jpe?g|webp|avif|gif|svg|ico|mp4|webm|woff2?)$/i.test(f.name));
if (!assets.length) throw new Error('No original static assets found');
await Promise.all(assets.map(f=>copyFile(resolve(root,f.name),resolve(dest,f.name))));
console.log('Copied '+assets.length+' original assets');

import { createHash } from 'node:crypto';
const filmParts = resolve(root,'assets-source/header-film');
const partNames = (await readdir(filmParts)).filter(name=>name.endsWith('.b64')).sort();
const encoded = (await Promise.all(partNames.map(name=>readFile(resolve(filmParts,name),'utf8')))).join('');
const film=Buffer.from(encoded,'base64');
const gitHash=createHash('sha1').update('blob '+film.length+'\0').update(film).digest('hex');
if(gitHash!=='f9bdf745c95992d1a64774b1329a8a016afd30dc')throw new Error('Home hero video integrity check failed');
await writeFile(resolve(dest,'video-header-desktop.mp4'),film);
console.log('Verified and reconstructed original home film');

const servicesParts=resolve(root,'assets-source/services-film');
const servicesNames=(await readdir(servicesParts)).filter(name=>name.endsWith('.b64')).sort();
const servicesEncoded=(await Promise.all(servicesNames.map(name=>readFile(resolve(servicesParts,name),'utf8')))).join('');
const servicesFilm=Buffer.from(servicesEncoded,'base64');
const servicesHash=createHash('sha1').update('blob '+servicesFilm.length+'\0').update(servicesFilm).digest('hex');
if(servicesHash!=='8c6be7a1a1aab6d237ea025dccc8a3134d56215e')throw new Error('Services original video integrity check failed');
await writeFile(resolve(dest,'services-film.mp4'),servicesFilm);
console.log('Verified and reconstructed original services film');
