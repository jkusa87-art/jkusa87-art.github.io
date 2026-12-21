// Desktop/Android bridge simulation; no physical device or native installer claim.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
try {
 for(const mobile of [false,true]){
  const context=await browser.newContext({locale:'pl-PL',viewport:mobile?{width:360,height:800}:{width:1200,height:800}});
  const page=await context.newPage(),errors=[],requests=[],packs=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.exposeFunction('nativeRequest',async(method,args)=>{
   requests.push(method);
   if(method==='savePack'){packs.push(args);return {status:'saved'};}
   if(method==='pick')return {id:'root',kind:'folder',name:'Test'};
   if(method==='list')return [{id:'file',kind:'file',name:'private-report.pdf',size:100,modified:0}];
   throw Error('unexpected native request: '+method);
  });
  await page.addInitScript(({mobile})=>{if(mobile)window.AndroidFiles={request(id,method,json){window.nativeRequest(method,JSON.parse(json)).then(v=>window.fileReply(id,true,v),()=>window.fileReply(id,false,null));}};else window.desktopFiles={request:(method,...args)=>window.nativeRequest(method,args)};},{mobile});
  await page.goto(pathToFileURL(path.resolve(__dirname,'../shared/index.html')).href);
  await page.locator('#pick').click();await page.getByText('private-report.pdf',{exact:true}).click();
  await page.locator('#taskRecommend').click();await page.locator('#cancel').click();
  assert.equal(await page.locator('#assistant').isHidden(),true);
  await page.locator('#taskRecommend').click();await page.locator('#approve').click();
  await page.waitForFunction(()=>document.querySelector('#reply').textContent.includes('Czytnik PDF by Paker'));
  assert.equal(await page.locator('#taskLearning').getAttribute('aria-pressed'),'false');
  await page.locator('#taskLearning').click();await page.locator('#approve').click();
  await page.waitForFunction(()=>document.querySelector('#taskLearning').getAttribute('aria-pressed')==='true');
  await page.locator('#taskRecommend').click();await page.locator('#approve').click();
  assert.match(await page.locator('#taskHints').textContent(),/Brak/);
  await page.locator('#taskRecommend').click();await page.locator('#approve').click();
  await page.waitForFunction(()=>document.querySelector('#taskHints').textContent.includes('Czytnik PDF by Paker'));
  const local=await page.evaluate(()=>JSON.stringify(localStorage));
  assert.ok(!local.includes('private-report')&&!local.includes('pdf-reader')&&!local.includes('documents'));
  await page.locator('#packOpen').click();
  assert.equal(await page.locator('#packList input:checked').count(),0);
  assert.equal(await page.locator('#packSave').isDisabled(),true);
  assert.equal(await page.locator('#packList input').first().getAttribute('value'),'pdf-reader');
  assert.equal(await page.locator('#packList input[value="partition-tools"]').count(),mobile?0:1);
  assert.equal(await page.locator('#packDialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  await page.locator('#packList input[value="pdf-reader"]').check();
  await page.selectOption('#packGroup','archive');
  await page.locator('#packList input[value="paker"]').check();
  await page.selectOption('#packGroup','selected');
  assert.equal(await page.locator('#packList input:checked').count(),2);
  await page.locator('#packSave').click();await page.locator('#cancel').click();
  assert.deepEqual(packs,[]);
  await page.locator('#packOpen').click();
  await page.evaluate(()=>window.pakerBack());
  assert.equal(await page.locator('#packDialog').isVisible(),false);
  await page.locator('#packOpen').click();
  // Back and immediate reopen can run before the previous dialog's close event.
  await page.evaluate(()=>{window.pakerBack();document.querySelector('#packOpen').click()});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  assert.equal(await page.locator('#packDialog').isVisible(),true);
  assert.equal(await page.locator('#packList input[value="office"]').count(),1);
  await page.locator('#packList input[value="pdf-reader"]').check();
  await page.locator('#packList input[value="office"]').check();
  await page.locator('#packSave').click();await page.locator('#approve').click();
  await page.waitForFunction(()=>document.querySelector('#packStatus').textContent.includes('zapisany'));
  assert.deepEqual(packs,[['{"format":1,"apps":["pdf-reader","office"]}']]);
  assert.ok(!JSON.stringify(packs).includes('private-report'));
  await page.locator('#taskLearning').click();assert.equal(await page.locator('#taskHints').textContent(),'');
  assert.deepEqual(requests,['pick','list','savePack']);assert.deepEqual(errors,[]);
  await page.reload();assert.equal(await page.locator('#taskLearning').getAttribute('aria-pressed'),'false');
  await context.close();console.log(mobile?'PASS: Android bridge simulation, approved pack only, no persistence':'PASS: desktop bridge, local consent and no persistence');
 }
} finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
