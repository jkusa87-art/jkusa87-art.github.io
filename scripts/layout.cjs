const {chromium}=require('playwright-core'), assert=require('node:assert');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 const page=await browser.newPage({locale:'pl-PL',colorScheme:'light'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://api.github.com/**',r=>r.abort());
 await page.goto('http://127.0.0.1:8155/',{waitUntil:'domcontentloaded'});
 await page.waitForSelector('#catalog:visible',{timeout:10000});
 console.log('cards',await page.locator('.apps .app').count());
 for(const width of [390,768,1366]){
 await page.setViewportSize({width,height:900});
 for(const mode of ['light','dark']){
 if(await page.evaluate(()=>document.documentElement.classList.contains('dark'))!==(mode==='dark')) await page.click('#theme');
 await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
 const contrast=await page.evaluate(async()=> (await axe.run({runOnly:['color-contrast']})).violations.flatMap(v=>v.nodes.map(n=>[n.target,n.failureSummary])));
 console.log(width,mode,contrast.slice(0,3));
 if(contrast.length) errors.push('contrast');
 for(const tab of await page.locator('.tabs a').all()){
 await tab.click();
 const problem=await page.evaluate(()=>{
 let cards=[...document.querySelectorAll('.apps:not(.off) .app')];
 return [document.documentElement.scrollWidth>innerWidth,new Set(cards.map(c=>c.offsetHeight)).size!==1,cards.some(c=>c.scrollWidth>c.clientWidth+1),cards.some(c=>!c.querySelector('.links'))];
 });
 if(problem.some(Boolean)) errors.push([width,mode,await tab.innerText(),problem]);
 }
 }
 }
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForSelector('#catalog:visible');
 assert(await page.evaluate(()=>document.documentElement.classList.contains('dark')));
 await page.fill('#search','PDF');
 assert(await page.locator('.app:visible').count()>1);
 await page.fill('#search','qqqxyz000');
 assert(await page.isVisible('#empty'));
 await page.click('.tabs a');
 await page.click('#privacy-index');
 assert(await page.isVisible('#policy'));
 for(const code of await page.locator('#lang option').evaluateAll(os=>os.map(o=>o.value))){
 await page.selectOption('#lang',code);
 if(await page.evaluate(()=>innerWidth<document.documentElement.scrollWidth))errors.push(code);
 }
 const apps=require('../apps.json').apps;
 for(const ua of ['Windows NT 10.0','Android 14','Mac OS X']){
 const p=await browser.newPage({userAgent:ua,locale:'pl-PL'});
 await p.route('https://api.github.com/**',r=>r.abort());
 await p.goto('http://127.0.0.1:8155/',{waitUntil:'domcontentloaded'});
 await p.waitForSelector('#catalog:visible');
 const links=await p.locator('.app a').evaluateAll(as=>as.map(a=>a.href));
 for(const app of apps){
 if(app.repo&&!app.game)assert(links.includes('https://github.com/'+app.repo+'/releases/latest'), app.id);
 if(app.store&&ua.startsWith('Win'))assert(links.includes(app.store),app.id);
 if(app.web)assert(links.some(link=>link.endsWith(app.web.replace(/^https:\/\/(pakersoft.com|jkusa87-art.github.io)\//,''))),app.id);
 }
 for(const app of apps.filter(a=>a.privacy)){
 await p.selectOption('#product',app.id);
 assert.equal(await p.getAttribute('#policy','href'),app.privacy);
 assert((await p.getAttribute('#mgr-feedback','href')).includes(app.id));
 }
 console.log(ua,links.length,'links verified for catalog, feedback and privacy');
 await p.close();
 }
 console.log('errors',errors);
 assert.equal(errors.length,0);
 }finally{await browser.close()}
})()