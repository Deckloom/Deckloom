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
      '## Existing layout\n\n![Square](square.svg)',
      '![Square](square.svg)',
      '![Film](clip.webm)',
      '<!-- .slide: class="split-left" -->\n\n# Left image\n\nShort text\n\n![Tall](tall.svg)',
      '<!-- .slide: class="split-right" -->\n\n![Tall](tall.svg)\n\n## Right image',
      '## Automatic\n\n![Tall](tall.svg)\n\nShort text',
      '- Apples\n- Pears'+separator+'1. One\n2. Two',
      '<!-- .slide: data-text-align="left" -->\n\n- Left'
    ].join('\n\n\n'));
    fs.writeFileSync(path.join(dir,'square.svg'),'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100"/></svg>');
    fs.writeFileSync(path.join(dir,'tall.svg'),'<svg xmlns="http://www.w3.org/2000/svg" width="300" height="900"><rect width="300" height="900"/></svg>');
    const page=await browser.newPage({reducedMotion:'reduce'});
    await page.goto(pathToFileURL(path.resolve(process.argv[2]||'Deckloom.html')).href);
    const version=await page.innerText('#welcome-title small');
    assert.match(version,/^v[.]0[.][0-9]+$/);
    await page.setInputFiles('#welcome-folder',dir);
    await page.waitForSelector('.rail-version');
    assert.ok((await page.innerText('.rail-version')).includes(version));
    await page.evaluate(()=>document.querySelector('#theme-picker').click());
    await page.click('#theme-align [value="center"]');
    await page.fill('#media-padding','5');
    await page.selectOption('#padding-unit','px');
    assert.equal(await page.inputValue('#media-padding'),'36');
    await page.fill('#media-padding','42');
    await page.click('#close-themes');
    const margins=await page.evaluate(()=>{
      const setup=captureSetup();
      validateTypography(setup.typography);
      return setup.typography[setup.theme].padding;
    });
    assert.equal(margins,42);
    for(const [key,visible] of [['o',false],['m',true],['o',true],['m',false]]){
      await page.keyboard.press(key);
      assert.equal(await page.isVisible('#map'),visible);
    }
    await page.keyboard.press('e');
    assert.equal(await page.isVisible('#source-text'),true);
    for(const key of ['e','m','f','p'])await page.keyboard.press(key);
    assert.ok((await page.inputValue('#source-text')).includes('emfp'));
    await page.keyboard.press('Control+z');
    await page.locator('#edit-source').focus();
    await page.keyboard.press('e');
    assert.equal(await page.isVisible('#source-text'),false);
    for(const key of ['f','p','f'])await page.keyboard.press(key);
    assert.equal(await page.locator('body.presenting').count(),1);
    const cards=page.locator('#viewport .card');
    assert.equal(await cards.count(),12);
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
    for(let i=0;i<3;i++)await page.keyboard.press('Space');
    const caption=cards.nth(3).locator('h2'),image=cards.nth(3).locator('img');
    await image.evaluate(img=>img.decode());
    const mobile=await caption.boundingBox();
    assert.ok((await image.boundingBox()).y>=mobile.y+mobile.height);
    await page.setViewportSize({width:1280,height:800});
    const text=await caption.boundingBox(),picture=await image.boundingBox();
    assert.ok(text.x<picture.x && picture.height>text.height*2);
    const center=rect=>rect.y+rect.height/2;
    assert.ok(Math.abs(center(text)-center(picture))<1,'Caption should be vertically centered beside the image');
    for(let i=0;i<2;i++)await page.keyboard.press('Space');
    assert.equal(await cards.nth(5).evaluate(c=>getComputedStyle(c).paddingTop),'42px');
    await page.evaluate(()=>{
      const unit=document.querySelector('#padding-unit'),field=document.querySelector('#media-padding');
      unit.value='%';unit.oninput();field.value='3.5';field.oninput();
    });
    for(const i of [5,6]){
      if(i===6)await page.keyboard.press('Space');
      for(const [width,height,padding] of [[390,844,13.65],[1920,1080,37.8],[3840,2160,75.6]]){
        await page.setViewportSize({width,height});
        const box=await cards.nth(i).locator('img,video').boundingBox();
        assert.ok(Math.abs(box.y-padding)<=1 && Math.abs(height-box.y-box.height-padding)<=1);
      }
    }
    await page.setViewportSize({width:1280,height:800});
    for(const i of [7,8,9]){
      await page.keyboard.press('Space');
      const card=cards.nth(i);
      await card.locator('img').evaluate(img=>img.decode());
      const media=await card.locator('img').boundingBox();
      const blocks=card.locator('.content > :not(.exhibit-media)');
      const first=await blocks.first().boundingBox(),last=await blocks.last().boundingBox();
      const mid=(first.y+last.y+last.height)/2;
      assert.equal(first.x>media.x,i===7);
      assert.ok(Math.abs(mid-center(media))<2,'Slide '+(i+1)+' text center '+mid+' vs image '+center(media));
    }
    await page.keyboard.press('Space');
    assert.deepEqual(await cards.nth(10).locator('li').evaluateAll(rows=>rows.map(li=>getComputedStyle(li).listStylePosition)),Array(4).fill('inside'));
    await page.keyboard.press('Space');
    assert.equal(await cards.nth(11).locator('li').evaluate(li=>getComputedStyle(li).listStylePosition),'outside');
    console.log('Columns, fragments, literal code and legacy split layout passed.');
  }finally{await browser.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(err=>{console.error(err);process.exitCode=1});
