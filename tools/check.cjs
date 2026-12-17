const { chromium }=require("playwright"), path=require("path"), {pathToFileURL}=require("url"), fs=require("fs"), assert=require('node:assert/strict');
(async()=>{
 const base=process.argv[2], url=pathToFileURL(process.argv[3]||path.join(base,'index.html')).href;
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
 const page=await browser.newPage({acceptDownloads:true});let errors=[];
 page.on("pageerror",e=>errors.push(String(e)));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 async function snap(k,w){
  await page.waitForTimeout(120);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow at '+w+k);
  if([1366,390].includes(w))await page.screenshot({path:k+w+'.png',fullPage:true});
 }
 for(const width of [1366,390,320,768,430,1024]){
  await page.setViewportSize({width,height:width>800?850:844});
  await page.goto(url);
  await snap('home',width);
  await page.click('.start',{timeout:3000});
  await page.waitForSelector('#detail dl',{timeout:3000});
  async function checkNote(id,endpoint){
   await page.click('[data-api="'+id+'"]');
   assert.equal(await page.innerText('#endpoint'),endpoint);
   await page.click('#api button');
   assert.equal(await page.locator('dialog').isVisible(),false);
  }
  await snap('map',width);
  await checkNote('01','GET /api/stores');
  await checkNote('02','GET /api/nearby');
  for(const [s,n] of [['B',6],['C',3],['A',4]]){
   await page.locator('.pin[data-site='+s+']').click({timeout:2200});
   assert.equal(await page.locator('.dot.near').count(),n);
   if(width===390 && s==='B')await page.screenshot({path:'B.png',fullPage:true});
   assert((await page.innerText('#detail')).includes(s+' 铺'));
  }
  await page.click('#zoom');await page.click('#choices [data-site=C]');assert((await page.innerText('#detail')).includes('超预算'));
  await page.click('#zoom');await page.click('.compare');await page.waitForSelector('.winner');
  await checkNote('03','POST /api/report');
  assert((await page.innerText('#insight')).includes('2,000'));
  await snap('result',width);await page.click('summary');await snap('rules',width);
  if(width===1366 && process.env.PRINT==='yes')await page.pdf({path:path.join(base,'GeoSite-report.pdf'),printBackground:true,preferCSSPageSize:true});
  let [file]=await Promise.all([page.waitForEvent('download',{timeout:3000}),page.click('a[download]')]);
  assert.equal((await file.failure()),null);assert(fs.readFileSync(await file.path()).equals(fs.readFileSync(path.join(base,'GeoSite-report.pdf'))));
  await page.click('.secondary');await page.waitForSelector('#map:visible');
  assert((await page.innerText('#detail')).includes('C 铺'));
  await page.click('nav a[href="#home"]');await page.waitForSelector('#home:visible');
  await page.click('nav a[href="#map"]');await page.waitForSelector('#map:visible');
  console.log(width,'passed');
 }
 console.log(errors);assert.equal(errors.length,0);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
