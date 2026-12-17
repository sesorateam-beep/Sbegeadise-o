import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, stat, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';

const root = resolve('dist');
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.mjs':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.png':'image/png', '.webp':'image/webp', '.avif':'image/avif', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.mp4':'video/mp4', '.webm':'video/webm', '.woff2':'font/woff2' };
const server = createServer(async (req,res) => {
  try {
    let path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
    if(path!==root&&!path.startsWith(root+sep)){res.writeHead(403).end();return}
    if((await stat(path)).isDirectory())path=resolve(path,'index.html');
    const data=await readFile(path);
    if(path.endsWith('.mp4') && req.headers.range){
      const [,start,end]=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range)||[];
      if(start!==undefined && +start<data.length){
        const last=end?Math.min(+end,data.length-1):data.length-1;
        res.writeHead(206,{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Range':`bytes ${start}-${last}/${data.length}`,'Content-Length':last-start+1});res.end(data.subarray(+start,last+1));return;
      }
    }
    res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream'});res.end(data);
  } catch { res.writeHead(404).end('Not found'); }
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const routes=['/','/servicios/','/mtc-system/','/sobre-nosotros/','/contacta/','/blog/','/blog/ia-analitica-gestion-club/','/blog/patrocinio-partner-estrategico/','/blog/profesionalizar-estructura-club/'];
const profiles=[{name:'desktop',viewport:{width:1440,height:900},reducedMotion:'no-preference'},{name:'mobile',viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'no-preference'},{name:'reduced-motion',viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'}];
await mkdir('browser-review',{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.GITHUB_ACTIONS ? {channel:'chrome'} : {})});
const report=[];
try {
  for(const profile of profiles){
    const {name,...options}=profile;
    const context=await browser.newContext(options);
    for(const route of routes){
      const page=await context.newPage();
      const entry={profile:name,route,issues:[],warnings:[]};
      const issue=m=>{if(!entry.issues.includes(m))entry.issues.push(m)};
      const warn=m=>{if(!entry.warnings.includes(m))entry.warnings.push(m)};
      const slug=route.split('/').filter(Boolean).join('-')||'home';
      page.on('pageerror',e=>issue('JavaScript: '+e.message));
      page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)issue('HTTP '+r.status()+': '+new URL(r.url()).pathname)});
      try {
        const response=await page.goto(base+route,{waitUntil:'domcontentloaded',timeout:30000});
        if(response?.status()!==200)issue('Page response: '+response?.status());
        await page.waitForTimeout(1000);
        const metrics=()=>page.evaluate(()=>({width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,bodyWidth:document.body.scrollWidth,height:document.documentElement.scrollHeight,h1:document.querySelectorAll('h1').length,title:document.title,main:!!document.querySelector('main')}));
        entry.initial=await metrics();
        if(entry.initial.h1!==1)warn('Expected one h1; found '+entry.initial.h1);
        if(!entry.initial.main)warn('Missing main landmark');
        if(!entry.initial.title)issue('Missing page title');
        const menu=page.locator('.menu-trigger').first();
        const navLinks=await page.locator('.nav-pill a').evaluateAll(nodes=>nodes.map(a=>[a.getAttribute('href'),a.textContent.trim()]));
        const panelLinks=await page.locator('#menu-panel a').evaluateAll(nodes=>nodes.map(a=>[a.getAttribute('href'),a.textContent.trim()]));
        if(navLinks.map(x=>x[1]).join('|')!=='Home|Servicios|MTC System|Nosotros|Blog')issue('Navigation order');
        const contactLink=page.locator('header .nav-contact');
        if(!await contactLink.isVisible()||await contactLink.getAttribute('href')!=='/contacta/')issue('Missing contact action');
        if(JSON.stringify(navLinks)!==JSON.stringify(panelLinks)||navLinks.length!==5)issue('Desktop and mobile navigation differ');
        if(name==='desktop'&&await menu.isVisible())issue('Desktop menu toggle should be hidden');
        if(name!=='desktop'&&!(await menu.isVisible()))issue('Mobile menu toggle should be visible');
        if(await menu.isVisible()){
          await menu.click();
          if(await menu.getAttribute('aria-expanded')!=='true')warn('Menu does not expose open state');
          await page.keyboard.press('Escape');
          if(await menu.getAttribute('aria-expanded')==='true')await menu.click();
          if(await menu.getAttribute('aria-expanded')==='true')warn('Menu remains open');
        }
        await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
        await page.waitForTimeout(650);
        if(name!=='reduced-motion')await page.screenshot({path:'browser-review/'+name+'-'+slug+'-top.png',timeout:15000});
        if(route==='/'){
          await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo({top:430,behavior:'instant'})});
          await page.waitForTimeout(600);
          if(await page.locator('header.floating-nav').evaluate(n=>n.getBoundingClientRect().bottom>0))issue('Nav visible going down');
          await page.evaluate(()=>window.scrollTo({top:260,behavior:'instant'}));
          await page.waitForTimeout(600);
          if(await page.locator('header.floating-nav').evaluate(n=>n.getBoundingClientRect().top<0))issue('Nav hidden going up');
        }
        // Scroll gradually to exercise IntersectionObserver, lazy loading and scroll-driven effects.
        let maxOverflow=0;
        for(let y=0,steps=0;steps<55;y+=Math.round(options.viewport.height*.8),steps++){
          await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),y);
          await page.waitForTimeout(100);
          const m=await metrics();
          maxOverflow=Math.max(maxOverflow,m.scrollWidth-m.width,m.bodyWidth-m.width);
          if(y>=m.height-options.viewport.height)break;
        }
        entry.maxHorizontalOverflow=maxOverflow;
        if(maxOverflow>3)issue('Horizontal overflow: '+maxOverflow+'px');
        await page.evaluate(async()=>{for(const img of document.images)img.loading='eager';await Promise.race([Promise.allSettled([...document.images].map(img=>img.decode())),new Promise(r=>setTimeout(r,3500))])});
        if(name!=='reduced-motion'){
          const capture=async (target,label)=>{
            await target.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
            await page.waitForTimeout(800);
            await page.screenshot({path:'browser-review/'+name+'-'+label+'.jpg',quality:84});
          };
          const align=async(selector,reference)=>{
            const delta=await page.evaluate(([sel,ref])=>{
              const a=document.querySelector(sel).getBoundingClientRect(),b=document.querySelector(ref).getBoundingClientRect();
              return Math.abs(a.x+a.width/2-b.x-b.width/2);
            },[selector,reference]);
            if(delta>4)issue('Off center '+selector+' '+delta);
          };
          if(route==='/'){
            await capture(page.locator('#metodologia a.cta'),'method');
            await capture(page.locator('#mtc .mtc-introduction'),'mtc-intro');
            await capture(page.locator('#mtc .mtc-product-screen'),'mtc-screen');
            await capture(page.locator('#mtc .mtc-chapter-close'),'mtc-closing');
            if(await page.locator('main a[href="/mtc-system/"].mtc-action').count()!==1||await page.locator('#mtc a.mtc-action').count()!==1)issue('Unified product CTA');
            if(await page.locator('#mtc .mtc-product-screen img').count()!==1)issue('Repeated product screen');
            if(!await page.locator('#mtc .mtc-product-screen img').evaluate(i=>i.complete&&i.naturalWidth>0))issue('Product image unavailable');
            if(name!=='desktop')await align('#mtc .mtc-action','#mtc .mtc-close-copy');
            if(await page.locator('.home-people').count())issue('Duplicate team section on home');
            if(!await page.locator('#mtc').evaluate(e=>e.style.getPropertyValue('--cinema-progress')!==''))issue('MTC cinematic scroll');
            await capture(page.locator('#faq'),'faq');
            const scenes=page.locator('#galeria .shot');
            for(let i=0;i<3;i++){await capture(scenes.nth(i),'gallery'+i);if(await scenes.nth(i).locator('picture').evaluate(e=>getComputedStyle(e).clipPath)!=='none')issue('Gallery frame clipping '+i);if(!await scenes.nth(i).evaluate(e=>e.classList.contains('gallery-arrived')))issue('Gallery reveal '+i);}
            if(name==='desktop'){
              await scenes.nth(2).locator('picture').hover();
              await page.waitForTimeout(900);
              await page.screenshot({path:'browser-review/gallery-hover.jpg'});
            }
            await capture(page.locator('.home-decisions'),'home-decisions');
            if(await page.locator('.home-decisions img').count())issue('Repeated needs images');
            if(await page.locator('.decision-piece').count()!==4)issue('Decision visual pieces');
            if(!await page.locator('#necesidades').evaluate(e=>e.style.getPropertyValue('--decision-distance')!==''))issue('Decision visual scroll');
            if(await page.locator('#mtc .mtc-scene-labels span').count()!==3||await page.locator('#mtc .mtc-float').count()||await page.locator('#mtc .mtc-scene-number').count())issue('Product showcase differentiation');
            if(await page.locator('#contacto').count())issue('Duplicate MTC closing');
            if(await page.locator('#mtc .manifesto-line').count())issue('Manifesto must be independent');
            if(await page.locator('#manifiesto .manifesto-line').count()!==4)issue('Home manifesto count');
            await capture(page.locator('#manifiesto .manifesto-line').nth(1),'home-manifesto');
            if(!await page.locator('.manifesto-line').first().evaluate(e=>e.style.getPropertyValue('--manifest-progress')!==''))issue('Home manifesto motion');
            const links=page.locator('.arena-services a.arena-service');
            if(await links.count()!==5)issue('Service count');
            for(let i=0;i<5;i++)if(await links.nth(i).getAttribute('href')!=='/servicios/#servicio-'+(i+1))issue('Service destination');
            await capture(links.nth(1),'serviceLinks');
            await capture(page.locator('.method-route'),'progress');
            if(await page.locator('#blog .cta').count())issue('Duplicate blog action');
            if(await page.locator('video[data-emblem]').count())issue('Duplicate logo video on Home');
            await align('#metodologia a.cta','#metodologia');
          }
          if(route==='/mtc-system/'){
            const scenes=page.locator('.product-tour .tour-scene');
            if(await scenes.count()!==2)issue('Product tour scenes');
            for(const i of [0,1]){
              const scene=scenes.nth(i);
              await capture(scene,'product-tour'+i);
              if(!await scene.evaluate(e=>e.classList.contains('in-view')))issue('Product tour reveal '+i);
              if(i===0&&!await scene.locator('img').evaluate(i=>i.complete&&i.naturalWidth>0))issue('Product tour image');
              if(i===1&&(await scene.locator('.signal-step').count()!==3||await scene.locator('.signal-step small').count()))issue('Product tour signal sequence');
            }
            if(await scenes.locator('img').count()!==1)issue('Product tour should have one screenshot');
            await page.locator('[aria-controls="module-1"]').click({timeout:4000});
            await capture(page.locator('#module-1'),'module-1');
            if(!await page.locator('#module-1').isVisible())issue('Missing module-1');
            const profiles=page.locator('.plan-comparison .plan-profile');
            if(await profiles.count()!==3)issue('Plan comparison count');
            for(const profile of await profiles.all())if(!await profile.isVisible())issue('Plan hidden');
            await profiles.nth(2).locator('button').click({timeout:4000});
            await capture(profiles.nth(2),'plan-2');
            if(await profiles.nth(2).locator('button').getAttribute('aria-pressed')!=='true')issue('Plan selection');
            if(!await page.locator('[data-plan-context]').textContent().then(s=>s.includes('Club 360')))issue('Plan context');
            const faq=page.locator('.mtc-faq-list details');
            if(await faq.count()!==5)issue('MTC FAQ count');
            await faq.nth(0).locator('summary').click({timeout:4000});
            if(!await faq.nth(0).evaluate(e=>e.open))issue('MTC FAQ did not open');
            await faq.nth(1).locator('summary').click({timeout:4000});
            if(!await faq.nth(1).evaluate(e=>e.open)||await faq.nth(0).evaluate(e=>e.open))issue('MTC FAQ exclusive expansion');
            await capture(page.locator('.mtc-faq-editorial'),'mtc-faq');
            const action=page.locator('.next-actions summary').nth(1);
            if(name==='desktop')await action.hover();else await action.click();
            await capture(page.locator('.ai-demo'),'next');
            if(!await page.locator('.next-actions details').nth(1).evaluate(d=>d.open))issue('Inscription action');
            await capture(page.locator('.mtc-film__stage'),'ink');
          }
          if(route==='/contacta/'&&name==='desktop'){
            const mark=page.locator('.contact-hero .hero-mark');
            await mark.hover({timeout:4000});
            await page.waitForTimeout(800);
            if(await mark.evaluate(el=>Number(getComputedStyle(el).opacity)<.95))issue('Contact mark hover');
            await page.screenshot({path:'browser-review/contact-gold.jpg'});
          }
          if(route==='/sobre-nosotros/'){
            await capture(page.locator('.people-intro .heritage-film video'),'heritage');
            if(await page.locator('.heritage-film video').evaluate(v=>v.paused||v.currentTime===0))issue('Logo playback stalled');
            await capture(page.locator('.people-close'),'close');
            await align('.people-close .cta','.people-close p');
            await capture(page.locator('.people-lead'),'joana');
            for(const [i,portrait] of (await page.locator('.people-portrait').all()).entries())
              await capture(portrait,'portrait-'+i);
          }
          if(route==='/'){
            const hero=page.locator('.home-film');
            await hero.evaluate(v=>v.scrollIntoView({block:'center',behavior:'instant'}));
            await page.waitForFunction(()=>{
              const v=document.querySelector('.home-film');
              return v && !v.paused && v.readyState>=2 && v.classList.contains('is-playing');
            },null,{timeout:8000});
            const start=await hero.evaluate(v=>v.currentTime);
            await page.waitForFunction(t=>document.querySelector('.home-film').currentTime!==t,start,{timeout:5000});
            entry.hero=await hero.evaluate(v=>({width:v.videoWidth,time:v.currentTime,paused:v.paused,loop:v.loop,controls:v.controls,local:v.currentSrc===location.origin+'/video-header-desktop.mp4'}));
            if(!entry.hero.loop || entry.hero.controls || !entry.hero.local || entry.hero.paused)issue('Expected local looping home film without controls');
            await capture(hero,'boot');
          }
          if(route==='/mtc-system/'){
            const film=page.locator('.mtc-film__original video');
            await capture(film,'sphere');
            const initialTime=await film.evaluate(v=>v.currentTime);
            await page.waitForTimeout(500);
            if(await film.evaluate((v,start)=>v.paused||v.currentTime===start,initialTime))issue('Ball playback stalled');
            entry.sphere=await film.evaluate(v=>({width:v.videoWidth,time:v.currentTime,paused:v.paused,error:v.error?.code}));
          }
          if(!entry.sphere?.time && route==='/mtc-system/') issue('Original MTC film did not play');
          if(route==='/servicios/'){
            entry.services=[];
            for(const story of await page.locator('.story').all()){
              const label=await story.evaluate(el=>el.classList[1]);
              await capture(story,label);
              const transforms=()=>story.evaluate(el=>Array.from(el.querySelectorAll('*'),node=>getComputedStyle(node).transform));
              const before=await transforms();
              await page.evaluate(()=>scrollBy({top:innerHeight*.28,behavior:'instant'}));
              await page.waitForTimeout(450);
              entry.services.push({label,changed:(await transforms()).filter((value,i)=>value!==before[i]).length});
            }
          }
        }
        if(name==='desktop'&&['/','/mtc-system/'].includes(route)){
          for(const sel of route==='/'?['footer']:['.ai-editorial']){
            const section=page.locator(sel);
            await section.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
            await page.waitForTimeout(1000);
            await page.mouse.move(110,345);
            await page.mouse.move(430,470,{steps:10});
            if(sel==='footer'){
              const behind=await section.evaluate(el=>{
                const ink=el.querySelector('.sb-fluid'),content=el.querySelector('.editorial-container');
                return ink && getComputedStyle(ink).pointerEvents==='none' && Number(getComputedStyle(ink).zIndex)<Number(getComputedStyle(content).zIndex);
              });
              if(!behind)issue('Splash must remain behind the form');
              for(const id of ['nombre','club','email','mensaje']){
                const field=page.locator('#footer-'+id);
                await field.click({timeout:3500});
                await field.pressSequentially('Club');
                await field.press('Control+a');
                await field.press('X');
                if(await field.inputValue()!=='X')issue('Editing failed: '+id);
                await field.fill('');
                await field.press('Tab');
              }
            }
            entry.ink=await section.evaluate(el=>{
              const box=el.getBoundingClientRect(),canvas=el.querySelector('.sb-fluid canvas')?.getBoundingClientRect();
              return [box.width,box.height,canvas?.width,canvas?.height];
            });
            await page.screenshot({path:'browser-review/'+slug+'-splash.jpg'});
          }
        }
        if(route==='/sobre-nosotros/'&&name==='desktop'){
          const orbit=page.locator('[data-crest-orbit]');
          await orbit.scrollIntoViewIfNeeded();
          await page.mouse.move(1,1);
          await page.evaluate(()=>document.activeElement?.blur?.());
          await page.waitForTimeout(500);
          const position=()=>orbit.locator('[data-orbit-card]').first().evaluate(el=>el.style.getPropertyValue('--orbit-x'));
          const before=await position();await page.waitForTimeout(850);const after=await position();
          if(!before||before===after)issue('Crest orbit did not animate');
          const card=orbit.locator('[data-orbit-card]').first();
          const point=()=>card.evaluate(el=>{const r=el.getBoundingClientRect();return [r.x,r.y]});
          const a=await point();
          await page.waitForTimeout(600);
          const b=await point();
          entry.crestTravel=Math.hypot(b[0]-a[0],b[1]-a[1]);
          if(entry.crestTravel<2)issue('Crests did not move on screen');
          if(name==='desktop'){
            const box=await orbit.boundingBox();
            await page.mouse.move(box.x+box.width*.5,Math.min(box.y+box.height*.5,800));
            await page.mouse.down();
            await page.mouse.move(box.x+box.width*.65,Math.min(box.y+box.height*.5,800),{steps:8});
            await page.mouse.up();
            await page.mouse.move(1,1);
            const released=await position();
            await page.waitForTimeout(700);
            if(released===await position())issue('Crest orbit stalled after release');
          }
        }
        if(route==='/sobre-nosotros/'&&name!=='desktop'){
          const orbit=page.locator('[data-crest-orbit]');await orbit.scrollIntoViewIfNeeded();await page.waitForTimeout(900);
          const cards=orbit.locator('[data-orbit-card]');
          if(await cards.count()!==10)issue('Mobile crest count');
          const widths=await cards.evaluateAll(els=>els.map(e=>e.clientWidth));if(Math.max(...widths)-Math.min(...widths)>2)issue('Mobile crest unequal sizes');
          if(name==='mobile'){
            if(await orbit.locator('[data-crest-copy]').count()!==10)issue('Mobile crest loop copies missing');
            const sample=()=>orbit.evaluate(el=>el.scrollLeft);
            const a=await sample();await page.waitForTimeout(1000);const b=await sample();
            if(Math.abs(b-a)<8)issue('Mobile crest autonomous movement missing');
            if(await page.locator('[data-motion-control]').isVisible())issue('Mobile crest pause button visible');
            await orbit.evaluate(el=>el.dispatchEvent(new MouseEvent('click',{bubbles:true})));const stopped=await sample();await page.waitForTimeout(600);if(Math.abs((await sample())-stopped)>2)issue('Mobile crest tap pause failed');
            await orbit.evaluate(el=>el.dispatchEvent(new MouseEvent('click',{bubbles:true})));await page.waitForTimeout(700);if(Math.abs((await sample())-stopped)<4)issue('Mobile crest tap resume failed');
            if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))issue('Mobile crest page overflow');
          }else{
            if(await orbit.locator('[data-crest-copy]').count())issue('Reduced-motion crest loop active');
            if(await page.locator('[data-motion-control]').isVisible())issue('Reduced-motion crest pause visible');
          }
          const boxes=await cards.evaluateAll(els=>els.map(e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom}}));
          if(name!=='mobile'&&boxes.some(a=>a.left<0||a.right>options.viewport.width+1))issue('Mobile crest outside viewport');
          if(boxes.some((a,i)=>boxes.slice(i+1).some(b=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)))issue('Mobile crest overlap');
          await page.screenshot({path:'browser-review/'+name+'-crest-gallery.png'});
        }
        if(route==='/sobre-nosotros/'){
          const heritage=page.locator('.heritage-portrait');await heritage.scrollIntoViewIfNeeded();await page.waitForTimeout(1500);
          if(await heritage.locator('[data-count]').innerText()!=='25')issue('Heritage counter');
          if(await heritage.locator('h2').count()!==1)issue('Heritage editorial composition');
          if(await heritage.locator('.heritage-image img').count()!==1)issue('Heritage photograph missing');
          await page.screenshot({path:'browser-review/'+name+'-heritage.png'});
        }
        if(route==='/servicios/'){
          if(await page.locator('.index-links').count())issue('Duplicated service index');
          if(await page.locator('.service-bridge').count()!==1)issue('Service transition missing');
          if(await page.locator('section.story[id^="servicio-"]').count()!==5)issue('Service sections missing');
        }
        const broken=await page.evaluate(()=>[...document.images].filter(i=>i.complete&&i.naturalWidth===0&&i.getAttribute('src')).map(i=>i.getAttribute('src')).filter(x=>!x.startsWith('data:')));
        for(const src of broken)issue('Broken image: '+src);
        if(name!=='reduced-motion'){
          await page.evaluate(()=>window.scrollTo({top:Math.max(0,(document.documentElement.scrollHeight-innerHeight)*.5),behavior:'instant'}));
          await page.waitForTimeout(900);
          await page.screenshot({path:'browser-review/'+name+'-'+slug+'-middle.png',timeout:15000});
        }
      } catch(e){issue(e.message)}
      finally{report.push(entry);await page.close()}
    }
    await context.close();
  }
} finally{
  await browser.close();await new Promise(r=>server.close(r));
  await writeFile('browser-review/report.json',JSON.stringify(report,null,2));
  for(const x of report)console.log(x.profile+' '+x.route+': '+(x.issues.length?'FAIL '+x.issues.join('; '):'PASS')+(x.warnings.length?' | '+x.warnings.join('; '):''));
}
if(report.some(x=>x.issues.length))process.exitCode=1;
