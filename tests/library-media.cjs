// With Playwright and its Chromium installed, run: node tests/library-media.cjs Deckloom.html
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {pathToFileURL}=require('node:url');

async function test(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
  const folder=fs.mkdtempSync(path.join(os.tmpdir(),'deckloom-regression-'));
  const write=(file,text)=>fs.writeFileSync(path.join(folder,file),text);
  try{
    const page=await browser.newPage({reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',error=>errors.push(error));
    page.setDefaultTimeout(10000);
    await page.addInitScript(()=>Object.defineProperty(window,'showSaveFilePicker',{value:undefined}));
    const open=async(dir=folder)=>{
      await page.goto(pathToFileURL(path.resolve(process.argv[2]||'Deckloom.html')).href);
      await page.setInputFiles('#folder',dir);
    };
    const malformed=path.join(folder,'.malformed');
    fs.mkdirSync(malformed);
    const original=['---','name: Example','---','<!-- .slide: data-background="unclosed -->',
      '<!-- .slide: class="glow-slide" -->','# First','','','## Other',
      '<!-- .element: class="fragment -->','','Text <!-- .element: class="fragment" -->',
      '','More <!-- .element: class="  " -->'].join('\r\n');
    write('.malformed/A.md',original);
    write('.malformed/B.md','# Last');
    await open(malformed);
    await page.waitForFunction(()=>pages.length || document.querySelector('#welcome-status').textContent);
    assert.equal(await page.textContent('#welcome-status'),'');
    assert.deepEqual(await page.evaluate(()=>pages.map(p=>p.title)),['First','Other','Last']);
    assert.equal(await page.evaluate(()=>pages[0].settings.class),'glow-slide');
    assert.equal(await page.evaluate(()=>pages[1].body.querySelector('.fragment').textContent.trim()),'Text');
    await page.click('#overview');
    await page.click('#check-talk');
    await page.waitForFunction(()=>document.querySelector('#check-status').textContent.includes('slides checked'));
    const warnings=await page.innerText('#check-results');
    assert.match(warnings,/A\.md.*line 4.*\.slide/);
    assert.match(warnings,/A\.md.*line 10.*\.element/);
    assert.equal(fs.readFileSync(path.join(malformed,'A.md'),'utf8'),original);
    write('A.md','---\nname: Start\ncover: images/shared.svg\ntags: [math, exercises]\nduration: 5\n---\n# First\n\n\n# Second');
    fs.mkdirSync(path.join(folder,'images'));
    for(const [name,color] of [['shared','green'],['50% #1','red'],['custom','blue']]){
      write('images/'+name+'.svg','<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="'+color+'"/></svg>');
    }
    write('B.md','# Video\n\n![Clip](bad.mp4)\n\n\n![Missing](lost.png)\n\n\n<!-- .slide: data-background-image="bad.jpg" -->\n# Image');
    write('bad.mp4','invalid');
    write('bad.jpg','invalid');
    await open();
    await page.waitForFunction(()=>pages.length===5);
    assert.equal(await page.isVisible('#library-dialog'),false);
    await page.click('#library');
    await page.click('#library-new');
    await page.fill('#lib-name','Lesson');
    await page.fill('#library-search','exercises');
    await page.click('.lib-chapter button');
    await page.fill('#library-search','');
    await page.locator('.lib-chapter').last().dragTo(page.locator('.lib-row').first());
    assert.match(await page.innerText('#lib-selection'),/5 slides/);
    await page.click('#lib-set-cover');
    await page.fill('#cover-search','50%');
    await page.click('#cover-grid button');
    await page.locator('.lib-chapter').last().locator('.lib-change-cover').click();
    await page.click('#cover-grid [title="images/custom.svg"]');
    const [download]=await Promise.all([page.waitForEvent('download'),page.click('#lib-save')]);
    assert.equal(download.suggestedFilename(),'deckloom-index.md');
    await download.saveAs(path.join(folder,download.suggestedFilename()));
    await page.waitForSelector('#library-dialog',{state:'hidden'});
    assert.deepEqual(await page.evaluate(()=>chapters.map(c=>c.file)),['B.md','A.md']);
    const saved=await page.evaluate(()=>captureSetup());
    assert.equal(saved.cover,'images/50%25%20%231.svg');
    assert.deepEqual(saved.chapterCovers,{'B.md':'images/custom.svg'});
    assert.equal(await page.locator('#viewport .cover-tile').count(),0);
    await page.click('#overview');
    assert.equal(await page.locator('#map-grid .cover-tile img').count(),2);
    await page.locator('#map-grid .map-toggle').first().click();
    assert.equal(await page.locator('#map-grid .cover-tile img').count(),1);
    await page.click('#check-talk');
    await page.waitForFunction(()=>document.querySelector('#check-status').textContent.includes('slides checked'));
    const findings=await page.innerText('#broken-slides');
    for(const media of ['bad.mp4','bad.jpg','lost.png'])assert.ok(findings.includes(media),findings);
    assert.equal(await page.isVisible('#check-empty'),false);
    await page.click('.broken-row > button:last-child');
    assert.equal(await page.innerText('#source-file'),'B.md');
    assert.match(await page.innerText('#shared-usage'),/2 presentations/);
    const index=await page.evaluate(()=>{
      jump(4);
      const setup=captureSetup();
      const names=[...collection.lists];
      names.push(['Unavailable',['gone.md']]);
      return settingsMarkdown(indexMarker,'Deckloom folder index',{version:1,active:'Lesson',talks:[['Lesson',setup]],designs:names});
    });
    write('deckloom-index.md',index);
    write('C.md','# Added later');
    await open();
    await page.waitForSelector('#library-dialog[open]');
    assert.equal(await page.evaluate(()=>pages.length),0);
    assert.equal(await page.locator('.lib-tile').count(),3);
    assert.match(await page.innerText('#lib-items'),/gone.md/);
    await page.getByRole('button',{name:'Open Lesson at its saved position'}).click();
    assert.equal(await page.evaluate(()=>captureSetup().cover),saved.cover);
    assert.equal(await page.evaluate(()=>captureSetup().chapterCovers['B.md']),'images/custom.svg');
    assert.equal(await page.evaluate(()=>pages[index].title),'Second');
    await page.click('#library');
    await page.click('#lib-current');
    assert.match(await page.innerText('#lib-items'),/C\.md/);
    await page.click('#library-back');
    await page.getByRole('button',{name:'Present Lesson from the beginning'}).click();
    assert.deepEqual(await page.evaluate(()=>[index,document.body.classList.contains('presenting')]),[0,true]);
    assert.deepEqual(errors,[]);
    console.log('Library, index round trip, missing references, slide selection and media checks passed.');
  }finally{
    await browser.close();
    fs.rmSync(folder,{recursive:true,force:true});
  }
}
test().catch(error=>{console.error(error);process.exitCode=1});
