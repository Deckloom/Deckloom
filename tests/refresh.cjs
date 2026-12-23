// Exercise the directory handle path with real browser files, and the folder input fallback.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'deckloom-refresh-'));
  const app=pathToFileURL(path.resolve(process.argv[2]||'Deckloom.html')).href;
  try{
    for(const handles of [true,false]){
      const p=await browser.newPage({reducedMotion:'reduce'});
      p.setDefaultTimeout(4000);
      p.on('pageerror',err=>{throw err});
      if(handles)await p.route('http://localhost/',route=>route.fulfill({contentType:'text/html',body:fs.readFileSync(new URL(app))}));
      await p.goto(handles?'http://localhost/':app);
      assert.equal(await p.isVisible('#refresh-content'),false);
      if(handles)await p.evaluate(async()=>{
        const root=await navigator.storage.getDirectory();
        const folder=await root.getDirectoryHandle('Workshop',{create:true});
        window.showDirectoryPicker=async()=>folder;
      });
      else await p.evaluate(()=>{window.showDirectoryPicker=undefined});
      const write=async(text,width)=>{
        const files={'intro.md':text,'image.svg':'<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="60"></svg>'};
        if(handles)await p.evaluate(async data=>{
          const folder=await window.showDirectoryPicker();
          for(const [name,value] of Object.entries(data)){
            const stream=await (await folder.getFileHandle(name,{create:true})).createWritable();
            await stream.write(value);await stream.close();
          }
        },files);
        else for(const [name,value] of Object.entries(files))fs.writeFileSync(path.join(dir,name),value);
      };
      async function pick(id){
        if(handles)return p.click(id);
        const [picker]=await Promise.all([p.waitForEvent('filechooser'),p.click(id)]);
        await picker.setFiles(dir);
      }
      const source='# Start\n\n\n# Next\n\n![Image](image.svg)\n\n<!-- .element: class="fragment" -->\n\n';
      await write(source+'Old',70);
      await pick('#welcome-open');
      await p.waitForSelector('#refresh-content');
      await p.click('#next');await p.click('#next');
      await p.waitForSelector('#page-2 .fragment.visible');
      await write('# Earlier\n\n\n'+source+'New',160);
      await pick('#refresh-content');
      await p.waitForSelector('#page-3 .fragment.visible');
      assert.equal(await p.innerText('#page-3 .fragment'),'New');
      await p.waitForFunction(()=>document.querySelector('#page-3 img').naturalWidth===160);
      await write(source.replace('# Next','# Renamed')+'Edited',200);
      await pick('#refresh-content');
      await p.waitForSelector('#page-2 .fragment.visible');
      assert.equal(await p.innerText('#page-2 h1'),'Renamed');
      await p.click('#edit-source');
      await p.fill('#source-text',source+'Unsaved');
      await p.click('#refresh-content');
      assert.match(await p.innerText('#setup-status'),/Save intro|Finish your Markdown/);
      assert.ok((await p.inputValue('#source-text')).endsWith('Unsaved'));
      console.log(handles?'Directory handle':'Reselect folder','passed');
      await p.close();
    }
  }finally{await browser.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(err=>{console.error(err);process.exitCode=1});
