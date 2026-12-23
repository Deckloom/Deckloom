const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'deckloom-folders-'));
  function write(file,text){
    const target=path.join(dir,file);
    fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,text);
  }
  try{
    write('A/10.md','# Last');
    write('A/2.md','# First\n\n![Logo](../shared.svg)');
    write('A/Sub/intro.md','# Sub');
    write('B/intro.md','# Different');
    write('A/deckloom-index.md','# Index');
    write('A/setup.md','<!-- deckloom-setup -->\n# Setup');
    write('.git/hidden.md','# Ignore');
    write('node_modules/doc.md','# Ignore');
    write('shared.svg','<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"/>');
    const page=await browser.newPage({reducedMotion:'reduce'});
    page.setDefaultTimeout(5000);
    async function open(){
      await page.goto(pathToFileURL(path.resolve(process.argv[2]||'Deckloom.html')).href);
      await page.setInputFiles('#folder',dir);
    }
    await open();
    await page.waitForFunction(()=>pages.length);
    assert.deepEqual(await page.evaluate(()=>pages.map(p=>p.chapter.file)),['A/2.md','A/10.md','A/Sub/intro.md','B/intro.md']);
    await page.waitForFunction(()=>pages[0].body.querySelector('img')?.naturalWidth===160);
    write('root.md','# Root');
    const order=['B/intro.md','root.md'];
    write('deckloom-index.md','<!-- deckloom-index -->\n\n# Deckloom folder index\n\n```json\n'+JSON.stringify({version:1,talks:[],designs:[['Short',order]],active:'Short'})+'\n```');
    await open();
    await page.click('#lib-current');
    assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('#lib-order> *')].map(e=>e.title)),order);
    assert.equal(await page.locator('.lib-chapter').count(),5);
    assert.equal(await page.locator('.lib-folder').count(),3);
    const heading=page.locator('summary[title="A/"]');
    await heading.click();
    await page.fill('#library-search','Sub/intro');
    assert.equal(await page.locator('.lib-chapter:visible').count(),1);
    await page.fill('#library-search','');
    assert.equal(await heading.evaluate(h=>h.parentNode.open),false);
    console.log('Nested folders, shared media, index order and folder filtering passed.');
  }finally{await browser.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(err=>{console.error(err);process.exitCode=1});
