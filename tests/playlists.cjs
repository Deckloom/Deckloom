const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'deckloom-playlists-'));
  const app=pathToFileURL(path.resolve(process.argv[2]||'Deckloom.html')).href;
  const shared='chapters/Addition.md',first='presentations/Short.md',second='presentations/Long.md';
  const data={
    [first]:'---\nname: Quick math\ntheme: Midnight\n---\n\n# Quick start\n\n---\n\n!include chapters/Addition.md\n\n---\n\n# Thanks',
    [second]:'---\nname: Lesson\ntheme: Pale Sage & Pine\n---\n\n# Welcome\n\n!include chapters/Addition.md\n!include chapters/More math.md',
    [shared]:'# Addition\n\n\n# More',
    'chapters/More math.md':'# Practice'
  };
  try{
    for(const handles of [false,true]){
      const p=await browser.newPage({reducedMotion:'reduce'});
      p.setDefaultTimeout(4500);p.on('pageerror',err=>{throw err});
      if(handles){
        await p.route('http://localhost/',route=>route.fulfill({contentType:'text/html',body:fs.readFileSync(new URL(app))}));
        await p.goto('http://localhost/');
        await p.evaluate(async data=>{
          const root=await navigator.storage.getDirectory();
          window.showDirectoryPicker=async()=>root;
          for(const [path,text] of Object.entries(data)){
            const [dir,file]=path.split('/');
            const folder=await root.getDirectoryHandle(dir,{create:true});
            const writer=await (await folder.getFileHandle(file,{create:true})).createWritable();
            await writer.write(text);await writer.close();
          }
        },data);
        await p.click('#welcome-open');
      }else{
        for(const [file,text] of Object.entries(data)){
          const target=path.join(dir,file);
          fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,text);
        }
        await p.goto(app);await p.setInputFiles('#folder',dir);
      }
      await p.waitForSelector('#library-dialog[open]');
      assert.equal(await p.locator('.lib-tile').count(),2);
      await p.getByRole('button',{name:'Open Quick math at its saved position'}).click();
      const slides=()=>p.evaluate(()=>pages.map(p=>p.title));
      assert.deepEqual(await slides(),['Quick start','Addition','More','Thanks']);
      assert.equal(await p.inputValue('#theme'),'Midnight');
      await p.selectOption('#talk-choice','Lesson');
      assert.deepEqual(await slides(),['Welcome','Addition','More','Practice']);
      assert.equal(await p.inputValue('#theme'),'Forest');
      await p.selectOption('#talk-choice','Quick math');
      await p.click('#library');await p.click('#lib-current');
      assert.equal(await p.locator('.lib-chapter').count(),4);
      await p.locator('.lib-row').first().getByRole('button',{name:/later/}).click();
      let saved;
      if(handles){
        await p.click('#lib-save');await p.waitForSelector('#library-dialog',{state:'hidden'});
        const read=file=>p.evaluate(async path=>{
          const [dir,file]=path.split('/');
          const folder=await (await window.showDirectoryPicker()).getDirectoryHandle(dir);
          return (await (await folder.getFileHandle(file)).getFile()).text();
        },file);
        saved=await read(first);
        assert.equal(await read(shared),data[shared]);assert.equal(await read(second),data[second]);
      }else{
        const [download]=await Promise.all([p.waitForEvent('download'),p.click('#lib-save')]);
        assert.equal(download.suggestedFilename(),'Short.md');
        saved=fs.readFileSync(await download.path(),'utf8');
      }
      assert.ok(saved.indexOf('!include chapters/Addition.md')<saved.indexOf('# Quick start'));
      assert.ok(!saved.includes('# Addition'));
      assert.deepEqual(await slides(),['Addition','More','Quick start','Thanks']);
      assert.deepEqual(await p.evaluate(()=>playlistParts('~~~md\n!include example.md\n---\n~~~').map(p=>p.text)),['~~~md\n!include example.md\n---\n~~~']);
      assert.equal(await p.evaluate(()=>{try{readPlaylist('presentations/test.md','!include ../secret.md');return false}catch{return true}}),true);
      await p.click('#library');await p.click('#library-new');
      await p.fill('#lib-name','Custom');
      await p.click('#lib-inline summary');
      await p.fill('#lib-inline-text','# A different opening');
      await p.click('#lib-inline-add');
      await p.locator('.lib-chapter').filter({hasText:'Addition.md'}).locator('button').first().click();
      await p.click('#lib-save');await p.waitForSelector('#library-dialog',{state:'hidden'});
      assert.deepEqual(await slides(),['A different opening','Addition','More']);
      assert.equal(await p.inputValue('#talk-choice'),'Custom');
      if(handles){
        await p.click('#edit-source');
        await p.fill('#source-text','# Edited');
        await p.click('#write-source');
        await p.waitForFunction(()=>document.querySelector('#source-status').textContent.includes('Saved '));
        await p.click('#edit-source');
        await p.click('#open');
        await p.getByRole('button',{name:'Open Custom at its saved position'}).click();
        assert.deepEqual(await slides(),['Edited','Addition','More']);
      }
      console.log(handles?'Playlist direct save passed':'Playlist download passed');
    }
  }finally{await browser.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(err=>{console.error(err);process.exitCode=1});
