// Real fresh-browser startup and tutorial command regression, no saved data.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  for(const hints of [true,false]){
   const page=await browser.newPage({viewport:{width:hints?390:1280,height:800}});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(value=>localStorage.setItem('wilds_hints',JSON.stringify(value)),hints);
   await page.goto((process.env.WW_BASE_URL||'http://127.0.0.1:8000').replace(/\/$/,'')+'/index.html',{waitUntil:'domcontentloaded',timeout:60000});
   await page.waitForFunction(()=>typeof window.areHintsEnabled==='function'&&window.game&&window.pyscript_ready===true,undefined,{timeout:120000});
   assert.equal(await page.evaluate(()=>window.areHintsEnabled()),hints);
   assert.equal(await page.locator('#audio-forest').getAttribute('preload'),'none');
   assert.match(await page.locator('#out').innerText(),/Tutorial Step 1\/6/);
   assert.equal(await page.locator('#ghost-command').isVisible(),hints);
   await page.locator('#cmd').fill('look');await page.locator('#send').click();
   await page.waitForFunction(()=>document.querySelector('#out').textContent.includes('Tutorial Step 2/6'),undefined,{timeout:15000});
   assert.doesNotMatch(await page.locator('body').innerText(),/Traceback \(most recent call last\)|AttributeError: areHintsEnabled|PythonError/);
   assert.deepEqual(errors,[]);
   console.log('PASS fresh tutorial startup, look and step 2; hints='+hints);
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
