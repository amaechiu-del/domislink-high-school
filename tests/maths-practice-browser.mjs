import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const playwright=process.env.HIGHSCHOOL_PLAYWRIGHT;
const binary=process.env.HIGHSCHOOL_CHROMIUM;
if(!playwright||!binary)throw Error('Set HIGHSCHOOL_PLAYWRIGHT and HIGHSCHOOL_CHROMIUM');
const {chromium}=await import(pathToFileURL(playwright).href);
const browser=await chromium.launch({executablePath:binary,args:['--no-sandbox','--disable-dev-shm-usage']});
const source=readFileSync(new URL('../maths-practice/index.html',import.meta.url),'utf8');
const checks=[];
function pass(label){checks.push(label);console.log('PASS',label)}
try{
 const page=await browser.newPage({viewport:{width:320,height:900},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(()=>{Math.random=()=>.3});
 await page.route('**/*',r=>r.request().url()==='http://highschool-test.local/'?r.fulfill({contentType:'text/html',body:source}):r.abort());
 await page.goto('http://highschool-test.local/');
 for(const width of [320,360,390,768,1440]){
  await page.setViewportSize({width,height:900});
  const d=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
  assert.ok(d.scroll<=d.width+1,'page overflow at '+width+'px');
 }
 pass('320–1440 px document stays within viewport');
 const grades=['jss1','jss2','jss3','sss1','sss2','sss3'];
 const titles=['Order of operations','Percentages','Linear equations','Arithmetic sequences','Quadratic equations','Differentiation'];
 const solutions=[23,20,5,19,9,43];
 for(let i=0;i<grades.length;i++){
  await page.locator('#level-toggle').selectOption(grades[i]);
  assert.equal(await page.locator('#topic').textContent(),titles[i]);
  assert.equal(await page.locator('#answer').getAttribute('inputmode'),'decimal');
  await page.locator('#answer').fill(String(solutions[i]+1));
  await page.getByRole('button',{name:'Check answer'}).click();
  assert.match(await page.locator('#feedback').textContent(),/Try again/);
  assert.equal(await page.locator('#score').textContent(),String(i*10)+' XP');
  await page.locator('#answer').fill(String(solutions[i]));
  await page.getByRole('button',{name:'Check answer'}).click();
  assert.equal(await page.locator('#feedback').textContent(),'Correct! +10 XP');
  assert.equal(await page.locator('#score').textContent(),String((i+1)*10)+' XP');
  assert.equal(await page.locator('#check').isDisabled(),true);
  assert.equal(await page.locator('#answer').isDisabled(),true);
  assert.equal(await page.locator('#next').evaluate(el=>document.activeElement===el),true);
  await page.locator('form').evaluate(f=>f.dispatchEvent(new Event('submit',{cancelable:true})));
  assert.equal(await page.locator('#score').textContent(),String((i+1)*10)+' XP');
  pass('correct and incorrect answers, single XP award '+grades[i]);
 }
 await page.getByRole('button',{name:/Next question/}).click();
 assert.equal(await page.locator('#question').evaluate(el=>document.activeElement===el),true);
 assert.equal(await page.locator('#answer').isDisabled(),false);
 assert.equal(await page.locator('#check').isDisabled(),false);
 // Toggle the working on and off before the asynchronous toggle event runs.
 await page.locator('summary').evaluate(s=>{s.click();s.click()});
 await page.locator('#answer').fill('43');
 await page.locator('#check').click();
 assert.equal(await page.locator('#score').textContent(),'60 XP');
 assert.equal(await page.locator('#feedback').textContent(),'Correct! Try the next one independently.');
 pass('working viewed never awards independent-answer XP, even if immediately hidden');
 await page.reload();
 assert.equal(await page.locator('#level-toggle').inputValue(),'sss3');
 assert.equal(await page.locator('#topic').textContent(),'Differentiation');
 assert.equal(await page.locator('#score').textContent(),'60 XP');
 pass('remembered grade and existing XP survive reload');
 await page.evaluate(()=>{localStorage.setItem('mathXP','Infinity');localStorage.setItem('mathPracticeLevel','invalid')});
 await page.reload();
 assert.equal(await page.locator('#score').textContent(),'0 XP');
 assert.equal(await page.locator('#level-toggle').inputValue(),'jss1');
 pass('invalid local storage recovers safely');
 await page.evaluate(()=>localStorage.setItem('mathXP','170'));
 await page.reload();
 assert.equal(await page.locator('#score').textContent(),'170 XP');
 pass('existing valid legacy XP preserved');
 assert.equal(await page.getByRole('link',{name:/OneLink/}).getAttribute('href'),'https://domislink.com/');
 assert.deepEqual(errors,[]);
 pass('canonical OneLink navigation, no browser errors');
 console.log('Maths Practice browser acceptance:',checks.length+'/'+checks.length);
}finally{await browser.close()}
