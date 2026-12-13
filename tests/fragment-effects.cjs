// Run with Playwright and a standalone build.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'deckloom-fragments-'));
  try{
    fs.writeFileSync(path.join(dir,'sample.md'),[
      '<!-- .element: class="fragment highlight-current-red" data-fragment-index="2" -->\n\nLast',
      '<!-- .element: class="fragment fade-in-then-out" data-fragment-index="1" -->\n\nFirst',
      '<!-- .element: class="fragment fade-up" data-fragment-index="1" -->\n\nTogether',
      '<span class="fragment fade-out">Gone</span>'
    ].join('\n\n')+'\n\n\n<!-- .element: class="fragment r-fit-text" -->\n\n# Welcome');
    const page=await browser.newPage({reducedMotion:'reduce'});
    await page.goto(pathToFileURL(path.resolve(process.argv[2]||'Deckloom.html')).href);
    await page.setInputFiles('#welcome-folder',dir);
    await page.locator('#presentation-mode').click();
    const card=page.locator('#viewport .card:visible');
    const press=key=>page.keyboard.press(key);
    await press('Space');
    assert.equal(await card.locator('.current-fragment').count(),2);
    await press('Space');
    assert.equal(await card.locator('.current-fragment').innerText(),'Last');
    assert.equal(await card.locator('.fade-in-then-out').isVisible(),false);
    await press('Space');
    assert.equal(await card.locator('.fade-out').isVisible(),false);
    await press('ArrowUp');
    assert.equal(await card.locator('.fade-out').isVisible(),true);
    for(let i=0;i<3;i++)await press('Space');
    for(const [width,height] of [[390,844],[1280,720]]){
      await page.setViewportSize({width,height});
      await page.waitForFunction(()=>{const h=document.querySelector('#viewport .card:not([hidden]) .r-fit-text');return h?.style.fontSize && h.clientWidth>=h.scrollWidth-1 && h.clientWidth<innerWidth && h.clientWidth>innerWidth*.6});
      assert(await card.locator('.r-fit-text').evaluate(h=>h.clientHeight<parseFloat(getComputedStyle(h).fontSize)*1.5));
    }
  }finally{await browser.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(err=>{console.error(err);process.exitCode=1});
