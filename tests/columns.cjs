// Run with Playwright against the standalone HTML.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'deckloom-columns-'));
  try{
    const separator='\n\n<!-- column -->\n\n';
    fs.writeFileSync(path.join(dir,'sample.md'),[
      '## Left'+separator+'<!-- .element: class="fragment" -->\n\n**Right**',
      '<!-- .slide: class="columns" -->\n\nOne'+separator+'Two'+separator+'Three',
      '~~~markdown\n<!-- column -->\n~~~',
      '## Caption'+separator+'![Square](square.svg)',
      '## Existing layout\n\n![Square](square.svg)'
    ].join('\n\n\n'));
    fs.writeFileSync(path.join(dir,'square.svg'),'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100"/></svg>');
    const page=await browser.newPage({reducedMotion:'reduce'});
    await page.goto(pathToFileURL(path.resolve(process.argv[2]||'Deckloom.html')).href);
    const version=await page.innerText('#welcome-title small');
    assert.match(version,/^v[.]0[.][0-9]+$/);
    await page.setInputFiles('#welcome-folder',dir);
    await page.waitForSelector('.rail-version');
    assert.ok((await page.innerText('.rail-version')).includes(version));
    await page.click('#presentation-mode');
    const cards=page.locator('#viewport .card');
    assert.equal(await cards.count(),5);
    const cols=cards.first().locator('.deck-column');
    assert.equal(await cols.count(),2);
    assert.ok((await cols.nth(1).boundingBox()).x>(await cols.first().boundingBox()).x);
    assert.equal(await cols.locator('strong').isVisible(),false);
    await page.keyboard.press('Space');
    assert.equal(await cols.locator('strong').isVisible(),true);
    await page.setViewportSize({width:390,height:844});
    assert.ok((await cols.nth(1).boundingBox()).y>(await cols.first().boundingBox()).y);
    assert.ok(await cards.first().evaluate(c=>c.scrollHeight<=c.clientHeight));
    assert.equal(await cards.nth(1).locator('.deck-column').count(),3);
    assert.equal(await cards.nth(2).locator('.deck-column').count(),0);
    assert.equal(await cards.nth(3).locator('.deck-column img').count(),1);
    assert.equal(await cards.nth(4).locator('.exhibit-media').count(),1);
    console.log('Columns, fragments, literal code and legacy split layout passed.');
  }finally{await browser.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(err=>{console.error(err);process.exitCode=1});
