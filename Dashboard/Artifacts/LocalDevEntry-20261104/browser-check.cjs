const fs=require('fs'),path=require('path'),{createRequire}=require('module');
const rr=createRequire('/Users/xiaomei/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/package.json');
const {chromium}=rr('playwright');
const out='/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/LocalDevEntry-20261104';
(async()=>{
 const result={at:new Date().toISOString(),checks:[],errors:[],badResponses:[],api:[]};let browser;
 function check(name,value,detail){result.checks.push({name,pass:!!value,detail});if(!value)throw Error(name)}
 try{
  browser=await chromium.launch({channel:'chrome',headless:true});const ctx=await browser.newContext({viewport:{width:1440,height:1000}});const page=await ctx.newPage();
  page.on('pageerror',e=>result.errors.push(e.message.slice(0,240)));
  page.on('response',async r=>{const u=new URL(r.url());if(u.origin!=='http://127.0.0.1:7070')return;if(r.status()>=400)result.badResponses.push({path:u.pathname,status:r.status()});if(u.pathname.startsWith('/api/')){let v;try{v=await r.json()}catch{};result.api.push({path:u.pathname,status:r.status(),code:v?.code,dataCount:Array.isArray(v?.data)?v.data.length:undefined});}});
  await page.goto('http://127.0.0.1:7070/#/workbranch/index',{waitUntil:'domcontentloaded',timeout:60000});
  await page.locator('input[autocomplete="new-password"]').waitFor({state:'visible',timeout:60000});check('login-form',true);
  await page.screenshot({path:path.join(out,'login-page.png')});
  const credentials=JSON.parse(fs.readFileSync('/Users/xiaomei/Documents/projects/dataease/classpath:substitule.json','utf8'));
  await page.locator('.login-form input').first().fill('admin');await page.locator('input[autocomplete="new-password"]').fill(credentials.pwd);
  await page.locator('button.submit').click();
  await page.waitForFunction(()=>!location.hash.startsWith('#/login')&&!document.querySelector('input[autocomplete="new-password"]'),{},{timeout:60000});
  await page.waitForTimeout(3000);check('authenticated-workbench',!page.url().includes('/login'),{url:page.url()});
  await page.screenshot({path:path.join(out,'workbench.png')});
  await page.getByText('数据准备',{exact:true}).hover();await page.waitForTimeout(500);
  const dataset=page.getByText('数据集',{exact:true});await dataset.last().click();await page.waitForTimeout(4000);
  check('dataset-page-opened',!page.url().includes('/workbranch/'),{url:page.url()});await page.screenshot({path:path.join(out,'datasets.png')});
  await page.goto('http://127.0.0.1:7070/?entry-check=latest#/dashboard?resourceId=1312476889213964288',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForTimeout(12000);const body=await page.locator('body').innerText();
  check('dashboard-loaded',await page.locator('canvas').count()>0||await page.locator('.canvas-main').count()>0,{url:page.url(),canvasCount:await page.locator('canvas').count()});
  await page.screenshot({path:path.join(out,'s02-dashboard.png')});
  check('real-business-read',result.api.some(a=>a.path.includes('chartData/getData')&&a.status===200&&(a.code===0||a.code===undefined)));
  await page.getByText('基础柱状图',{exact:true}).first().click();await page.waitForTimeout(1800);
  const copy=page.getByTestId('chart-filter-copy');await copy.waitFor({state:'attached',timeout:15000});await copy.scrollIntoViewIfNeeded();
  check('latest-dev-filter-copy-controls',await copy.isVisible()&&await page.getByTestId('chart-filter-paste').count()>0);
  await page.screenshot({path:path.join(out,'latest-filter-controls.png')});
  result.latest_frontend={devFeatureSource:'VITE_FILTER_COPY_DEV_VALIDATION=true',copyControlsMounted:await page.getByTestId('chart-filter-copy').count(),filterMvpText:body.includes('开发权限')||body.includes('过滤条件')};
  result.browser_check_scope='真实登录、工作台、数据集入口和S02仪表盘读取；无业务保存，不作全部功能验收';
 }catch(e){result.failure=e.message;try{const pages=browser?.contexts()[0]?.pages();if(pages?.length)await pages[0].screenshot({path:path.join(out,'browser-failure.png')})}catch{}}
 finally{fs.writeFileSync(path.join(out,'browser-checks.json'),JSON.stringify(result,null,2)+'\n');if(browser)await browser.close();process.stdout.write(JSON.stringify({checks:result.checks,errors:result.errors,badResponses:result.badResponses,latest_frontend:result.latest_frontend,failure:result.failure})+'\n');if(result.failure)process.exitCode=1;}
})();
