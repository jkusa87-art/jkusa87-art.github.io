// Desktop/Android bridge simulation; no physical device or native installer claim.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
try {
 for(const mobile of [false,true]){
  const context=await browser.newContext({locale:'pl-PL',viewport:mobile?{width:360,height:800}:{width:1200,height:800}});
  const page=await context.newPage(),errors=[],requests=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.exposeFunction('nativeRequest',async(method,args)=>{
   requests.push(method);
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
  await page.waitForFunction(()=>document.querySelector('#reply').textContent.includes('PDF Reader by Paker'));
  assert.equal(await page.locator('#taskLearning').getAttribute('aria-pressed'),'false');
  await page.locator('#taskLearning').click();await page.locator('#approve').click();
  await page.waitForFunction(()=>document.querySelector('#taskLearning').getAttribute('aria-pressed')==='true');
  await page.locator('#taskRecommend').click();await page.locator('#approve').click();
  assert.match(await page.locator('#taskHints').textContent(),/Brak/);
  await page.locator('#taskRecommend').click();await page.locator('#approve').click();
  await page.waitForFunction(()=>document.querySelector('#taskHints').textContent.includes('PDF Reader by Paker'));
  const local=await page.evaluate(()=>JSON.stringify(localStorage));
  assert.ok(!local.includes('private-report')&&!local.includes('pdf-reader')&&!local.includes('documents'));
  await page.locator('#taskLearning').click();assert.equal(await page.locator('#taskHints').textContent(),'');
  assert.deepEqual(requests,['pick','list']);assert.deepEqual(errors,[]);
  await page.reload();assert.equal(await page.locator('#taskLearning').getAttribute('aria-pressed'),'false');
  await context.close();console.log(mobile?'PASS: Android bridge simulation, no extra native calls or persistence':'PASS: desktop bridge, local consent and no persistence');
 }
} finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
