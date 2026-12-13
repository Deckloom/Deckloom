// Run with Playwright: node tests/workspace.cjs Deckloom.html
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {pathToFileURL}=require('node:url');

async function test(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
  const folder=fs.mkdtempSync(path.join(os.tmpdir(),'deckloom-workspace-'));
  const write=(file,text)=>fs.writeFileSync(path.join(folder,file),text);
  try{
    const p=await browser.newPage({viewport:{width:1024,height:740},reducedMotion:'reduce'});
    const errors=[];
    p.on('pageerror',error=>errors.push(error));
    p.setDefaultTimeout(4500);
    const shot=async(name,page=p)=>{if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,'deck-'+name+'.png')})};
    write('01 Forest layers.md','# Above the **forest floor**\n\nFirstAnswer <!-- .element: class="fragment" -->\n\nSecondAnswer <!-- .element: class="fragment" -->\n\n<!-- PersonalComment -->\n\nNote: PrivateNotes\n\n\n# Following the light\n\n\n# In the undergrowth\n\n\n# Moss and lichen');
    write('02 Wildlife.md','# Animal tracks');
    write('03 Seasons.md','# Four seasons');
    write('04 Fieldwork.md','<style>/* PrivateCSS */</style>\n\n# SecretChapter');
    await p.goto(pathToFileURL(path.resolve(process.argv[2]||'Deckloom.html')).href);
    await p.setInputFiles('#folder',folder);
    await p.waitForFunction(()=>pages.length===7);
    await p.click('#organize');
    await p.locator('#chapter-choices button').last().click();
    await p.waitForFunction(()=>pages.length===6);
    await p.click('#bookmark');
    await p.mouse.move(800,200);
    await p.evaluate(()=>document.querySelector('#hide-notice').hidden=true);
    await shot('main');
    await p.click('#theme-picker');
    await p.click('[data-pane="palette"]');
    await shot('theme');
    await p.click('#close-themes');
    await p.keyboard.press('Control+k');
    await p.fill('#find-input','Moss');
    await p.keyboard.press('Enter');
    assert.equal(await p.evaluate(()=>pages[index].title),'Moss and lichen');
    await p.locator('#chapters [data-slide="0"]').click();
    await p.click('#present-options');
    const [speaker]=await Promise.all([p.waitForEvent('popup'),p.click('#speaker')]);
    speaker.on('pageerror',error=>errors.push(error));
    speaker.setDefaultTimeout(5000);
    await speaker.waitForSelector('#reveal iframe');
    const visible=slot=>speaker.frameLocator('#'+slot+' iframe').locator('.fragment.visible').count();
    assert.equal(await visible('current'),0);
    assert.equal(await visible('reveal'),1);
    assert.equal(await speaker.frameLocator('#upcoming iframe').locator('h1').innerText(),'Following the light');
    assert.match(await speaker.innerText('#notes'),/PrivateNotes/);
    assert.doesNotMatch(await p.innerText('body'),/PrivateNotes|FirstAnswer/);
    await shot('speaker',speaker);
    await speaker.click('#forward');
    assert.equal(await visible('current'),1);
    assert.equal(await visible('reveal'),2);
    await speaker.click('#forward');
    assert.equal(await speaker.isVisible('#reveal'),false);
    assert.equal(await speaker.isVisible('#upcoming'),true);
    await speaker.click('#audience');
    await speaker.close();
    for(const id of ['static-html','handout','export-index','export-talk']){
      await p.click('#save-menu');
      await p.click('#'+id);
      if(id==='static-html' || id==='handout')await p.uncheck('#include-reveals');
      if(id==='static-html')await shot('export');
      const [download]=await Promise.all([p.waitForEvent('download'),p.click('#export-confirm')]);
      const text=fs.readFileSync(await download.path(),'utf8');
      if(id==='export-index')assert.equal(download.suggestedFilename(),'deckloom-index.md');
      else if(id==='export-talk'){
        assert.match(text,/SecretChapter/);
        assert.match(text,/PrivateNotes/);
      }else{
        assert.match(text,/Following the light/);
        assert.doesNotMatch(text,/PrivateNotes|FirstAnswer|SecondAnswer|PersonalComment|SecretChapter|PrivateCSS/);
      }
    }
    await p.click('#save-menu');
    await p.click('#worksheet');
    assert.equal(await p.isChecked('#include-reveals'),false);
    await p.keyboard.press('Escape');
    const worksheet=await p.evaluate(()=>staticSlides(false,true));
    assert.match(worksheet,/class="worksheet-space"/);
    assert.doesNotMatch(worksheet,/FirstAnswer|PrivateNotes|SecretChapter/);
    assert.match(await p.evaluate(()=>staticSlides()),/FirstAnswer/);
    const print=await browser.newPage();
    await print.setContent(worksheet);
    await print.emulateMedia({media:'print'});
    assert.equal(await print.locator('.worksheet-space').count(),6);
    assert.ok(await print.locator('.worksheet-space').first().evaluate(el=>el.clientHeight>0));
    if(process.env.SHOTS)await print.pdf({path:path.join(process.env.SHOTS,'deck-worksheet.pdf'),preferCSSPageSize:true});
    await print.close();
    await p.click('#present-options');
    const [practice]=await Promise.all([p.waitForEvent('popup'),p.click('#rehearse')]);
    await practice.waitForSelector('#run-clock:not([hidden])',{timeout:5000});
    await practice.click('#run-control');
    await practice.click('#audience');
    await practice.close();
    await p.click('#location');
    assert.match(await p.innerText('#location'),/%/);
    await p.click('#slide-details');
    assert.ok(await p.isVisible('#all-settings'));
    await p.click('#close-details');
    await p.click('#edit-source');
    assert.ok(await p.isVisible('#source-text'));
    await p.click('#present');
    assert.equal(await p.isVisible('#source-text'),false);
    await p.setViewportSize({width:390,height:810});
    await shot('phone');
    assert.equal(await p.evaluate(()=>document.body.scrollWidth<=innerWidth),true);
    assert.deepEqual(errors,[]);
    console.log('Workspace, presenter, audience exports, worksheet and privacy checks passed.');
  }finally{
    await browser.close();
    fs.rmSync(folder,{recursive:true,force:true});
  }
}
test().catch(error=>{console.error(error);process.exitCode=1});
